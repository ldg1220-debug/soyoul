"""Repeated taps must not answer a new question or voice a private card."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def check(browser,url):
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,
                          reduced_motion='reduce',offline=url.startswith('file:'))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,timeout=90000)
    page.set_default_timeout(10000)
    page.evaluate('document.fonts.ready')
    # Keep Chromium's real hit testing. Set only the click clock to make the
    # 349/350 ms boundary reproducible under load.
    page.evaluate("""()=>{
        window.clock=0;
        window.plays=0;
        window.hits=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
            plays++;
            return play.call(this);
        };
        document.addEventListener('click',e=>{
            if(!e.detail)return;
            Object.defineProperty(e,'timeStamp',{value:clock});
            hits.push(e.target.closest('button')?.className);
        },true);
        window.records=()=>JSON.stringify([localStorage,sessionStorage]);
    }""")

    def tap(point,ms):
        page.evaluate('t=>window.clock=t',ms)
        page.touchscreen.tap(*point)

    def held_enter():
        page.keyboard.down('Enter')
        page.keyboard.down('Enter')
        page.keyboard.up('Enter')

    def check_sheet(trigger,close):
        page.focus(trigger)
        held_enter()
        assert page.is_visible(close) and page.locator(close).evaluate('b=>b===document.activeElement')
        held_enter()
        assert not page.is_visible(close)
        assert page.locator(trigger).evaluate('b=>b===document.activeElement')

    page.tap('#mode-chat')
    check_sheet('.express-entry','.close-express')
    page.locator('.forest-entry').press('Enter')
    options=page.locator('.choice').all_inner_texts()
    check_sheet('.forest-switch','.close-shelf')
    check_sheet('#quick-message','.close-express')
    assert options and page.locator('.choice').all_inner_texts()==options
    page.locator('.forest-end').press('Enter')
    for w,h in [(320,568),(568,320)]:
        page.set_viewport_size(dict(width=w,height=h))
        for age in ['little',0,1,2]:
            page.tap('#age-'+str(age))
            page.tap('.express-entry')
            before=page.evaluate('records()')
            # Locate a real overlap, then reopen the grid with a fresh guard.
            point=page.evaluate("""()=>{
                const el=s=>document.querySelector(s);
                const boxes=[...document.querySelectorAll('[data-message]')].map(b=>b.getBoundingClientRect());
                el('[data-message]').click();
                const r=el('.express-controls .read').getBoundingClientRect();
                el('.close-express').click();
                el('.express-entry').click();
                plays=0;
                hits.length=0;
                for(const b of boxes){
                    const x=Math.max(b.left,r.left),y=Math.max(b.top,r.top);
                    const right=Math.min(b.right,r.right),bottom=Math.min(b.bottom,r.bottom);
                    if(right-x>20 && bottom-y>16)return [Math.round((x+right)/2),Math.round((y+bottom)/2)];
                }
            }""")
            assert point,(age,w)
            tap(point,1000)
            assert page.is_visible('.big-message')
            assert page.evaluate("([x,y])=>!!document.elementFromPoint(x,y).closest('.express-controls .read')",point)
            for ms in [1180,1360,1540,1889]:
                tap(point,ms)
                assert page.evaluate('plays===0'),(age,w,ms,page.evaluate('hits'))
            assert page.evaluate('hits.length===5 && hits.slice(1).every(c=>c.includes("read"))')
            tap(point,2239)
            assert page.evaluate('plays===1')
            # A tap on the same live control must still stop speech immediately.
            tap(point,2260)
            assert page.inner_text('.express-controls .read')=='말하기'
            for ms in [2420,2600,2949]:
                tap(point,ms)
                assert page.evaluate('plays===1')
            tap(point,3299)
            assert page.evaluate('plays===2')
            page.focus('.express-controls .read')
            held_enter()
            assert page.inner_text('.express-controls .read')=='말하기'
            assert page.evaluate('plays===2')
            page.keyboard.press('Enter')
            assert page.evaluate('plays===3')
            page.keyboard.press('Escape')
            assert page.evaluate('records()')==before
        print(url,w,h,'four classes, private speech, intentional play/stop passed',flush=True)

    page.set_viewport_size(dict(width=390,height=844))
    page.tap('#age-1')
    page.tap('#sound')
    page.tap('.card.no')
    before=page.evaluate('plays=0;records()')
    point=page.locator('.choice').last.evaluate('b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}')
    tap(point,3000)
    assert page.evaluate("([x,y])=>!!document.elementFromPoint(x,y).closest('.choice')",point)
    for ms in [3200,3400,3600]:
        tap(point,ms)
        assert '지금 놀고 싶나요' in page.inner_text('.question') and not page.is_visible('.reward')
    assert page.evaluate('plays===0')
    assert page.evaluate('records()')==before
    page.locator('.choice').first.press('Enter')
    assert page.is_visible('.reward') and page.evaluate('plays===0')
    assert not errors,errors
    page.close()
    print(url,'overlapping replies, mute and immediate keyboard choice passed',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
