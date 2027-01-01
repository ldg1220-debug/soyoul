"""Hold the real same-origin lock until both tabs finish. No timing race needed."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_award_retry import settled
from test_web_build import Quiet, root


def hold_database(page):
    # Keep a real read/write transaction active without adding any record.
    page.evaluate("""()=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('soyoul.awards.v1',1);
        open.onupgradeneeded=()=>open.result.createObjectStore('queue');
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
            const db=open.result;
            const tx=db.transaction('queue','readwrite');
            const store=tx.objectStore('queue');
            let held=true;
            window.releaseAwards=()=>held=false;
            tx.onabort=()=>reject(tx.error);
            tx.oncomplete=()=>db.close();
            function wait(){
                const count=store.count();
                count.onsuccess=()=>{
                    if(count.result!==0)return reject(Error('unexpected record'));
                    resolve();
                    if(held)wait();
                };
            }
            wait();
        };
    })""")


NO_LOCKS="Object.defineProperty(navigator,'locks',{value:undefined})"


def hold(page):
    page.evaluate("""()=>new Promise((resolve,reject)=>{
        navigator.locks.request('soyoul.awards.v1',()=>new Promise(release=>{
            window.releaseAwards=release;
            resolve();
        })).catch(reject);
    })""")


def prepare(page,url,level):
    page.set_default_timeout(12000)
    page.goto(url,timeout=90000)
    page.tap('#sound')
    page.tap('.card.bubbles')
    page.tap(f'.level[data-level="{level}"]')
    page.locator('.bubble').first.wait_for()
    page.evaluate("""()=>{
        window.readAwards=()=>['soyoul.stars.v1','soyoul.stickers.v1'].map(k=>JSON.parse(localStorage.getItem(k)));
        window.finishWith=draw=>{
            document.querySelectorAll('.bubble').forEach(b=>b.click());
            const random=Math.random;
            Math.random=()=>draw;
            document.querySelector('.done').click();
            Math.random=random;
        };
    }""")


def concurrent(browser,url,draw=.99,near_full=False,*,fallback=False):
    with browser.new_context(has_touch=True,reduced_motion='reduce',offline=url.startswith('file:')) as context:
        if fallback:context.add_init_script(NO_LOCKS)
        pages=[context.new_page(),context.new_page()]
        errors=[]
        for i,page in enumerate(pages):
            page.on('pageerror',lambda e:errors.append(str(e)))
            prepare(page,url,i)
        first,second=pages
        initial=list(range(11)) if near_full else None
        if near_full:
            first.evaluate("ids=>localStorage.setItem('soyoul.stickers.v1',JSON.stringify(ids))",initial)
            second.wait_for_function('readAwards()[1]?.length===11')
        (hold_database if fallback else hold)(first)
        try:
            first.evaluate('finishWith(.99)')
            second.evaluate('draw=>finishWith(draw)',draw)
            for page in pages:
                assert page.get_attribute('#album','aria-busy')=='true'
                assert page.evaluate('readAwards()')==[None,initial]
                assert page.is_visible('.reward')
            first.locator('.award-saving').wait_for()
        finally:
            first.evaluate('releaseAwards()')
        for page in pages:
            settled(page)
            assert not page.is_visible('.award-recovery')
            page.wait_for_function('n=>readAwards()[0]?.length===2 && readAwards()[1]?.length===n',arg=12 if near_full else 2)
            stars,stickers=page.evaluate('readAwards()')
            assert sorted(stars)==['bubbles-0','bubbles-1'],stars
            assert sorted(stickers)==list(range(12 if near_full else 2)),stickers
        first.reload(timeout=90000)
        first.tap('#album')
        assert first.locator('.star-row .lit').count()==2
        first.tap('[data-view=stickers]')
        assert first.locator('.book .sticker').count()==(12 if near_full else 2)
        assert not errors,errors
        print(url,'queued stars and stickers passed',draw,near_full,'IndexedDB' if fallback else 'Web Locks',flush=True)


def holder_closed(browser,url):
    # Closing the tab that holds the lock should let the waiting tab proceed.
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        holder=context.new_page()
        holder.goto(url)
        page=context.new_page()
        prepare(page,url,2)
        hold(holder)
        page.evaluate('finishWith(.99)')
        assert page.get_attribute('#album','aria-busy')=='true'
        page.tap('.more')
        page.tap('#album')
        page.tap('[data-view=stickers]')
        holder.close()
        settled(page)
        assert page.evaluate('readAwards()')==[['bubbles-2'],[0]]
        assert page.is_visible('.stickers-panel') and page.locator('.book .sticker').count()==1
        assert not page.is_visible('.retry-awards')
        print('holder closed while the other tab opened the album passed',flush=True)


def recovery(browser,url,*,fallback=False):
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        page=context.new_page()
        if fallback:page.add_init_script(NO_LOCKS)
        prepare(page,url,0)
        (hold_database if fallback else hold)(page)
        try:
            page.evaluate('finishWith(.99)')
            page.locator('.award-recovery button').wait_for()
            assert page.evaluate('readAwards()')==[None,None]
        finally:
            page.evaluate('releaseAwards()')
        if fallback:
            # A request finally admitted after timeout must not save on its own.
            hold_database(page)
            page.evaluate('releaseAwards()')
            assert page.evaluate('readAwards()')==[None,None]
        page.tap('.award-recovery button')
        settled(page)
        assert page.evaluate('readAwards()')==[['bubbles-0'],[0]]
        assert '저장했어요' in page.inner_text('.award-recovery')
        print('lock timeout and retry passed',fallback,flush=True)
    if not fallback:return
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        page=context.new_page()
        page.add_init_script(NO_LOCKS+";Object.defineProperty(window,'indexedDB',{value:undefined})")
        prepare(page,url,1)
        page.evaluate('finishWith(.99)')
        settled(page)
        assert page.evaluate('readAwards()')==[['bubbles-1'],[0]]
        print('single-tab fallback passed',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            if arg=='source':
                concurrent(browser,base,0)
                concurrent(browser,base,near_full=True)
                recovery(browser,base,fallback=True)
                recovery(browser,base)
                holder_closed(browser,base)
                url=base
            else:
                url=Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/'
            concurrent(browser,url,fallback=True)
            concurrent(browser,url)
        browser.close()
