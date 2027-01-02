"""Exercise an actual reload while a different tab holds the award lock."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_award_lock import NO_LOCKS, hold, hold_database, prepare
from test_award_retry import settled
from test_web_build import Quiet, root


def saved(page):
    return page.evaluate("""['soyoul.stars.v1','soyoul.stickers.v1'].map(k=>JSON.parse(localStorage.getItem(k)))""")


def reload_waiting(browser,url,timeout=False,*,fallback=False):
    with browser.new_context(has_touch=True,reduced_motion='reduce',offline=url.startswith('file:')) as context:
        if fallback:context.add_init_script(NO_LOCKS)
        errors=[]
        holder=context.new_page()
        holder.goto(url,timeout=90000)
        page=context.new_page()
        page.on('pageerror',lambda error:errors.append(str(error)))
        prepare(page,url,1)
        (hold_database if fallback else hold)(holder)
        try:
            page.evaluate('finishWith(.99)')
            assert page.get_attribute('#album','aria-busy')=='true'
            assert saved(page)==[None,None]
            # Separate unloading from the cost of parsing a large offline HTML.
            # In the timeout case keep the lock until the retry UI appears.
            page.reload(wait_until='commit',timeout=90000)
            assert saved(holder)==[None,None]
            if timeout:
                page.wait_for_load_state('load',timeout=90000)
                settled(page)
                assert saved(page)==[None,None]
                assert '저장 필요' in page.get_attribute('#album','aria-label')
                page.tap('#album')
                assert page.locator('.star-row .lit').count()==1
                assert '별과 스티커' in page.inner_text('.award-note')
        finally:
            holder.evaluate('releaseAwards()')
        page.wait_for_load_state('load',timeout=90000)
        if timeout:
            page.tap('.retry-awards')
        settled(page)
        assert saved(page)==[['bubbles-1'],[0]],saved(page)
        page.reload(timeout=90000)
        settled(page)
        assert saved(page)==[['bubbles-1'],[0]],saved(page)
        assert page.evaluate('sessionStorage.length')==0
        page.tap('#album')
        assert page.locator('.star-row .lit').count()==1
        page.tap('[data-view=stickers]')
        assert page.locator('.book .sticker').count()==1
        assert not errors,errors
    print(url,'waiting reload, second reload, star and sticker passed, timeout:',timeout,'IndexedDB' if fallback else 'Web Locks',flush=True)


def collision(browser,url):
    # The holder saved the same picture after the reload started. Replaying
    # the queued draw must fill just one additional slot, not the entire album.
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        holder=context.new_page()
        holder.goto(url)
        page=context.new_page()
        page.add_init_script("""window.handoff=JSON.parse(sessionStorage.getItem('soyoul.pending-awards.v1'))""")
        prepare(page,url,0)
        hold(holder)
        try:
            page.evaluate('finishWith(.99)')
            page.reload()
            assert page.evaluate('handoff')=={'levels':['bubbles-0'],'pictures':[0]}
            assert page.evaluate('sessionStorage.length')==0
            assert '저장 중' in page.get_attribute('#album','aria-label')
            page.tap('#album')
            assert '저장하고 있어요' in page.inner_text('.award-note')
            assert not page.is_visible('.retry-awards')
            holder.evaluate("""()=>{
                localStorage.setItem('soyoul.stars.v1','["bubbles-2"]');
                localStorage.setItem('soyoul.stickers.v1','[0]');
            }""")
        finally:
            holder.evaluate('releaseAwards()')
        settled(page)
        assert page.is_visible('#collection')
        assert page.locator('.star-row .lit').count()==2
        assert not page.inner_text('.award-note')
        page.tap('[data-view=stickers]')
        assert page.locator('.book .sticker').count()==2
        page.reload()
        settled(page)
        stars,stickers=saved(page)
        assert sorted(stars)==['bubbles-0','bubbles-2'] and sorted(stickers)==[0,1]
        assert page.evaluate('handoff') is None
    print('same picture from another tab during reload, album refresh and no replay passed',flush=True)


def partial_failure(browser,url):
    # After the reload the star can be written but the sticker fails.
    # Only the failed key should be retried, even after repeated attempts.
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        holder=context.new_page()
        holder.goto(url)
        page=context.new_page()
        prepare(page,url,2)
        page.add_init_script("""{
            window.blocked=true;
            window.writes=[];
            const store=Storage.prototype.setItem;
            Storage.prototype.setItem=function(key,value){
                if(this===localStorage){
                    writes.push(key);
                    if(blocked && key==='soyoul.stickers.v1')
                        throw new DOMException('quota','QuotaExceededError');
                }
                store.call(this,key,value);
            };
        }""")
        hold(holder)
        try:
            page.evaluate('finishWith(.99)')
            page.reload()
        finally:
            holder.evaluate('releaseAwards()')
        settled(page)
        assert saved(page)==[['bubbles-2'],None]
        # Reload again after a completed failure, not just during lock wait.
        # The successful star must not be requested again.
        page.reload()
        settled(page)
        assert page.evaluate('writes')==['soyoul.stickers.v1']
        assert saved(page)==[['bubbles-2'],None]
        assert '저장 필요' in page.get_attribute('#album','aria-label')
        page.tap('#album')
        note=page.locator('.award-note')
        assert '스티커' in note.inner_text() and '별' not in note.inner_text()
        page.evaluate('writes.length=0')
        page.tap('.retry-awards')
        settled(page)
        assert '아직' in note.inner_text()
        page.evaluate('blocked=false')
        page.tap('.retry-awards')
        settled(page)
        assert page.evaluate('writes')==['soyoul.stickers.v1']*2
        assert '저장했어요' in note.inner_text()
        page.reload()
        settled(page)
        assert saved(page)==[['bubbles-2'],[0]] and page.evaluate('writes')==[]
    print('partial failure after reload, repeated retry and no second star write passed',flush=True)


def stale_reload(browser,url):
    # Use real storage notifications without BroadcastChannel. Delay only the
    # second document's reads, so the holder can detect any stale overwrite.
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        context.add_init_script("Object.defineProperty(window,'BroadcastChannel',{value:undefined})")
        holder=context.new_page()
        holder.goto(url)
        page=context.new_page()
        prepare(page,url,0)
        page.add_init_script("""{
            const get=Storage.prototype.getItem;
            window.lag=true;
            Storage.prototype.getItem=function(key){
                if(lag && this===localStorage && ['soyoul.stars.v1','soyoul.stickers.v1'].includes(key))return null;
                return get.call(this,key);
            };
        }""")
        hold(holder)
        try:
            page.evaluate('finishWith(.99)')
            holder.evaluate("""()=>{
                localStorage.setItem('soyoul.stars.v1','["bubbles-1"]');
                localStorage.setItem('soyoul.stickers.v1','[0]');
            }""")
            page.wait_for_function("awardMinimum.get(levelKey)===1 && awardMinimum.get(storageKey)===1")
            page.reload()
        finally:
            holder.evaluate('releaseAwards()')
        settled(page)
        assert saved(holder)==[['bubbles-1'],[0]]
        assert '저장 필요' in page.get_attribute('#album','aria-label')
        page.evaluate('lag=false')
        page.tap('#album')
        page.tap('.retry-awards')
        settled(page)
        stars,stickers=saved(page)
        assert sorted(stars)==['bubbles-0','bubbles-1'] and stickers==[0,1]
        assert page.evaluate('sessionStorage.length')==0
    print('reload retained peer counts until both records became visible',flush=True)


def isolation(browser,url):
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        page=context.new_page()
        page.goto(url)
        for payload in ['{','{"levels":["unknown-1"],"pictures":[0]}',
                        '{"levels":["bubbles-1"],"pictures":[12]}']:
            page.evaluate("v=>sessionStorage.setItem('soyoul.pending-awards.v1',v)",payload)
            page.reload()
            settled(page)
            assert saved(page)==[None,None] and page.evaluate('sessionStorage.length')==0
        page.evaluate("""sessionStorage.setItem('soyoul.pending-awards.v1',
            JSON.stringify({levels:['bubbles-0'],pictures:[0]}))""")
        page.goto(url+'?new')
        settled(page)
        assert saved(page)==[None,None] and page.evaluate('sessionStorage.length')==0
        page.add_init_script("""Object.defineProperty(window,'sessionStorage',{get(){
            throw new DOMException('blocked','SecurityError')
        }})""")
        prepare(page,url,2)
        page.evaluate('finishWith(.99)')
        settled(page)
        assert saved(page)==[['bubbles-2'],[0]]
    print('invalid records discarded, navigation isolation and blocked session storage passed',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            url=base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/'
            reload_waiting(browser,url)
            if arg=='source' or arg.endswith('.html'):
                reload_waiting(browser,url,timeout=True)
            if arg=='source':
                reload_waiting(browser,url,fallback=True)
                reload_waiting(browser,url,timeout=True,fallback=True)
                collision(browser,url)
                partial_failure(browser,url)
                stale_reload(browser,url)
                isolation(browser,url)
        browser.close()
