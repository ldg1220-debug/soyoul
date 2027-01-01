"""Retry only pending rewards after blocked storage or a quota error."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def settled(page):
    page.wait_for_function("!document.querySelector('#album').hasAttribute('aria-busy')")


def check_other_tab(browser,url):
    # The first page stays open while another tab fills every slot except the duck.
    with browser.new_context(has_touch=True,reduced_motion='reduce',offline=url.startswith('file:')) as context:
        page=context.new_page()
        page.set_default_timeout(9000)
        page.goto(url)
        page.tap('#sound')
        page.tap('.card.bubbles')
        page.locator('.bubble').first.tap()
        other=context.new_page()
        other.goto(url)
        other.evaluate("""localStorage.setItem('soyoul.stickers.v1',
            JSON.stringify(Array.from({length:11},(_,i)=>i)))""")
        # Keep the shuffle in original order so a stale draw always repeats apple.
        page.evaluate('Math.random=()=>0.99')
        page.tap('.done')
        settled(page)
        assert '오리 스티커' in page.inner_text('.reward'),page.inner_text('.reward')
        assert sorted(other.evaluate("JSON.parse(localStorage.getItem('soyoul.stickers.v1'))"))==list(range(12))
        page.reload()
        page.tap('#album')
        page.tap('[data-view=stickers]')
        assert page.locator('.book .sticker').count()==12
    print(url,'last missing sticker after another tab saved passed',flush=True)


def check_blocked_twins(browser,url):
    # Two completed games, not two retries of the same game. Both tabs draw apple.
    with browser.new_context(has_touch=True,reduced_motion='reduce',offline=url.startswith('file:')) as context:
        first,second=context.new_page(),context.new_page()
        for p in (first,second):
            p.set_default_timeout(12000)
            p.goto(url,timeout=90000)
            p.tap('#sound')
            p.tap('.card.bubbles')
            p.locator('.bubble').first.tap()
            p.evaluate("""()=>{
                const store=Storage.prototype.setItem;
                const key='soyoul.stickers.v1';
                window.saved=()=>JSON.parse(localStorage.getItem(key));
                window.blocked=true;
                Storage.prototype.setItem=function(k,v){
                    if(blocked && k===key)throw new DOMException('quota','QuotaExceededError');
                    return store.call(this,k,v);
                };
                Math.random=()=>0.99;
            }""")
            p.tap('.done')
            settled(p)
            assert '사과 스티커' in p.inner_text('.reward')
            assert p.is_visible('.award-recovery button') and p.evaluate('saved()') is None
        first.evaluate('blocked=false')
        first.tap('.award-recovery button')
        settled(first)
        assert second.evaluate('saved()')==[0]
        for _ in range(2):
            second.tap('.award-recovery button')
            settled(second)
            assert second.evaluate('saved()')==[0]
        second.evaluate('blocked=false')
        second.tap('.award-recovery button')
        settled(second)
        assert '저장했어요' in second.inner_text('.award-recovery')
        saved=first.evaluate('saved()')
        assert len(saved)==len(set(saved))==2 and 0 in saved,saved
        assert '스티커 2개' in second.get_attribute('#album','aria-label')
        second.tap('.more')
        second.tap('.card.bubbles')
        second.locator('.bubble').first.wait_for()
        second.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())")
        second.tap('.done')
        settled(second)
        again=first.evaluate('saved()')
        assert len(again)==len(set(again))==3 and set(saved)<set(again),again
        # The original tab should show the recovered awards before reloading too.
        first.tap('.more')
        first.tap('#album')
        assert first.locator('.star-row .lit').count()==1
        assert '별 1개, 스티커 3개' in first.get_attribute('#album','aria-label')
        first.tap('[data-view=stickers]')
        assert first.locator('.book .sticker').count()==3,first.inner_text('.stickers-panel p')
        first.reload(timeout=90000)
        first.tap('#album')
        assert first.locator('.star-row .lit').count()==1
        assert '별 1개, 스티커 3개' in first.get_attribute('#album','aria-label')
        first.tap('[data-view=stickers]')
        assert first.locator('.book .sticker').count()==3
    print(url,'two blocked tabs, repeated collision retry, next game and reload passed',flush=True)


def check(browser,url):
    check_blocked_twins(browser,url)
    check_other_tab(browser,url)
    page=browser.new_page(has_touch=True,viewport=dict(width=320,height=568),reduced_motion='reduce')
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(url)
    page.evaluate("""()=>{
        window.keys=['soyoul.stars.v1','soyoul.stickers.v1'];
        window.raw=()=>keys.map(k=>JSON.parse(localStorage.getItem(k)));
        const store=Storage.prototype.setItem;
        window.put=(i,data)=>store.call(localStorage,keys[i],JSON.stringify(data));
        window.failed=new Set(keys);
        window.writes=[];
        Storage.prototype.setItem=function(k,v){
            if(keys.includes(k))writes.push(k);
            if(failed.has(k))throw new DOMException('quota','QuotaExceededError');
            store.call(this,k,v);
        };
    }""")
    page.tap('#sound')
    page.tap('.card.bubbles')
    page.locator('.bubble').first.wait_for()
    page.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())")
    page.tap('.done')
    settled(page)
    warning=page.locator('.award-recovery')
    assert warning.is_visible() and warning.bounding_box()['y']+warning.bounding_box()['height']<=568
    warning.locator('button').tap()
    settled(page)
    assert '새로고침' in warning.inner_text()
    page.tap('.more')
    assert page.evaluate('raw()')==[None,None]
    assert '저장 필요' in page.get_attribute('#album','aria-label')
    page.tap('#album')
    assert page.locator('.star-row .lit').count()==1
    page.tap('[data-view=stickers]')
    assert page.locator('.book .sticker').count()==1
    earned_id=page.locator('.book .sticker').evaluate("b=>[...b.parentNode.children].indexOf(b)")
    retry=page.locator('.retry-awards')
    note=page.locator('.award-note')
    assert '별과 스티커' in note.inner_text() and retry.is_visible()
    assert page.evaluate("document.querySelector('#collection').scrollWidth<=document.querySelector('#collection').clientWidth+1")
    retry.tap()
    settled(page)
    assert '아직' in note.inner_text() and page.evaluate('raw()')==[None,None]
    # Another tab has stored valid awards while this one had no space.
    page.evaluate("""()=>{
        put(0,['bubbles-2']);
        put(1,[0,1]);
        failed.delete(keys[0]);
    }""")
    retry.press('Enter')
    settled(page)
    assert '스티커' in note.inner_text() and '별' not in note.inner_text()
    stars,stickers=page.evaluate('raw()')
    assert len(stars)==2 and 'bubbles-2' in stars and stickers==[0,1],stars
    page.evaluate('writes.length=0; failed.clear()')
    retry.tap()
    settled(page)
    assert page.evaluate('writes')==['soyoul.stickers.v1']
    assert not retry.is_visible() and '저장했어요' in note.inner_text()
    assert page.is_visible('.stickers-panel') and page.locator('[data-view=stickers]:focus').count()==1
    assert '저장 필요' not in page.get_attribute('#album','aria-label')
    saved=page.evaluate('raw()')
    assert saved[0]==stars and {0,1,earned_id}<=set(saved[1])
    assert len(saved[1])==len(set(saved[1]))==3
    page.reload()
    page.tap('#album')
    assert not retry.is_visible() and not note.inner_text()
    assert page.locator('.star-row .lit').count()==2
    page.tap('[data-view=stickers]')
    assert page.locator('.book .sticker').count()==len(saved[1])
    page.evaluate('localStorage.clear()')
    page.reload()
    page.evaluate('''()=>{
        const store=Storage.prototype.setItem;
        window.noSpace=true;
        Storage.prototype.setItem=function(k,v){
            if(noSpace && k==='soyoul.stickers.v1')throw new DOMException('quota','QuotaExceededError');
            store.call(this,k,v);
        };
    }''')
    page.tap('.card.bubbles')
    page.locator('.bubble').first.tap()
    page.tap('.done')
    settled(page)
    page.evaluate('noSpace=false')
    warning.locator('button').tap()
    settled(page)
    assert '저장했어요' in warning.inner_text() and warning.locator('button').count()==0
    page.reload()
    assert len(page.evaluate("JSON.parse(localStorage.getItem('soyoul.stickers.v1'))"))==1
    # Private mode may throw while obtaining storage, before setItem is reached.
    page.add_init_script('''Object.defineProperty(window,'localStorage',{get(){
        throw new DOMException('blocked','SecurityError')
    }})''')
    page.reload()
    page.tap('.card.bubbles')
    page.locator('.bubble').first.tap()
    page.tap('.done')
    settled(page)
    page.tap('.more')
    page.tap('#album')
    assert '스티커' in note.inner_text() and '별' not in note.inner_text()
    retry.tap()
    settled(page)
    page.tap('[data-view=stickers]')
    assert '아직' in note.inner_text() and page.locator('.book .sticker').count()==1
    page.set_viewport_size(dict(width=568,height=320))
    close=page.locator('#collection form .primary')
    assert close.bounding_box()['y']+close.bounding_box()['height']<=320
    close.tap()
    assert not errors,errors
    page.close()
    print(url,'quota, repeated failure, partial retry, merge, focus and reload passed',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for arg in sys.argv[1:] or ['source']:
            if arg.endswith('.html'):
                check_blocked_twins(browser,Path(arg).resolve().as_uri())
            else:
                check(browser,'http://127.0.0.1:%s/'%server.server_port+('' if arg=='source' else arg+'/'))
        browser.close()
