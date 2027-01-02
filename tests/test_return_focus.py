"""A child should find the original control after turning a phone during a detour."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def drills(p):
    # The table practice uses a separate next button. Its position at 320px
    # overlaps the next question's "show groups" button.
    p.evaluate("""()=>{
        window.ms=0;
        document.addEventListener('click',e=>{
            if(e.detail && e.target.closest('.table-practice'))
                Object.defineProperty(e,'timeStamp',{value:window.ms});
        },true);
    }""")
    for age,method in enumerate(['product','blank','divide']):
        p.set_viewport_size(dict(width=390,height=844))
        p.tap('#age-'+str(age))
        p.tap('[data-learn=table]')
        p.tap('.practice-table')
        p.tap('[data-method='+method+']')
        p.tap('.show-bundles')
        p.tap('.group-next')
        p.set_viewport_size(dict(width=844,height=390))
        p.tap('.group-close')
        state=p.evaluate('inspectFocus','.show-bundles')
        assert all(state[:4]),(method,state)
        p.set_viewport_size(dict(width=320,height=568))
        for step in range(3):
            left,op,right,_,out=p.inner_text('.equation').split()
            if method=='product':key=int(left)*int(right)
            elif method=='blank':key=int(out)//int(left)
            else:key=int(left)//int(right)
            p.locator('.answer').get_by_text(str(key),exact=True).focus()
            p.keyboard.down('Enter')
            try:
                assert p.evaluate("document.activeElement===el('.drill-next')")
                p.keyboard.down('Enter')
                assert p.is_visible('.drill-next'),(method,step,'held Enter skipped the solution')
            finally:
                p.keyboard.up('Enter')
            assert p.inner_text('.drill-meter')==f'{step+1} / 3'
            if step==1:
                p.keyboard.press('Enter')
                continue
            point=p.locator('.drill-next').evaluate("""b=>{
                const r=b.getBoundingClientRect();
                return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
            }""")
            t=1000+step*2000
            p.evaluate('n=>window.ms=n',t)
            p.touchscreen.tap(*point)
            assert p.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('.show-bundles')",point)
            for offset in [140,310,659]:
                p.evaluate('n=>window.ms=n',t+offset)
                p.touchscreen.tap(*point)
                assert not p.is_visible('.group-close'),(method,step,'unrequested help')
            p.evaluate('n=>window.ms=n',t+1009)
            p.touchscreen.tap(*point)
            assert p.is_visible('.group-close')
            p.keyboard.press('Escape')
        assert p.inner_text('.drill-meter')=='1 / 3'
        p.tap('#home')
        print(method,'rotation, held Enter, repeat taps, deliberate help and next set passed',flush=True)


def check(browser,url):
    portrait=dict(width=390,height=844)
    landscape=dict(width=844,height=390)
    p=browser.new_page(viewport=portrait,has_touch=True,reduced_motion='reduce',
                       offline=url.startswith('file:'))
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.goto(url,timeout=90000)
    p.set_default_timeout(9000)
    p.evaluate('document.fonts.ready')
    p.tap('#sound')
    p.tap('#mode-learn')
    p.evaluate("""()=>{
        window.el=s=>document.querySelector(s);
        window.store=()=>JSON.stringify([localStorage,sessionStorage]);
        window.question=()=>JSON.stringify([
            el('.prompt')?.textContent,el('.mission progress')?.value,
            [...document.querySelectorAll('.answer')].map(b=>[b.textContent,b.disabled,b.className]),
            el('.advance')?.hidden,el('.explain')?.textContent,el('.explain')?.hidden
        ]);
        window.inspectFocus=s=>{
            const b=el(s),r=b.getBoundingClientRect();
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return [document.activeElement===b,b.contains(hit),r.top>=-1 && r.bottom<=innerHeight+1,
                    r.left>=-1 && r.right<=innerWidth+1,r.top,r.bottom,scrollY];
        };
    }""")

    def returned(selector,prior):
        # Do not let locator.tap or focus() automatically scroll before this check.
        state=p.evaluate('inspectFocus',selector)
        assert all(state[:4]),(selector,state)
        assert p.evaluate('question()')==prior,selector

    def home():
        p.tap('#home')
        p.set_viewport_size(portrait)

    saved=p.evaluate('store()')
    for age in range(3):
        p.tap('#age-'+str(age))
        for course,selector in [('names','.trace-word'),('abc','.trace-letter')]:
            p.tap('.card.'+course)
            if course=='abc':
                p.tap('.level[data-level="0"]')
                key=p.inner_text('.focus-word').lower()
            else:
                key=p.get_attribute('.objects [aria-label]','aria-label')
            p.locator('.answer').get_by_text(key,exact=True).tap()
            assert p.is_visible('.advance')
            prior=p.evaluate('question()')
            p.tap(selector)
            p.tap('.tap-stroke')
            p.set_viewport_size(landscape)
            p.tap('.finish-sketch')
            returned(selector,prior)
            # A second visit without rotation must not shift a visible control.
            y=p.evaluate('scrollY')
            p.keyboard.press('Enter')
            p.tap('.finish-sketch')
            returned(selector,prior)
            assert abs(p.evaluate('scrollY')-y)<=1
            p.tap('.advance')
            assert p.evaluate("el('.mission progress').value===1 && el('.advance').hidden")
            home()

        p.tap('.card.sums')
        p.tap('.clue')
        prior=p.evaluate('question()')
        p.tap('.open-freight')
        p.tap('.freight-step')
        assert p.is_enabled('.freight-undo')
        p.set_viewport_size(landscape)
        p.keyboard.press('Escape')
        returned('.open-freight',prior)
        p.keyboard.press('Enter')
        assert p.is_enabled('.freight-undo')
        p.tap('.freight-close')
        returned('.open-freight',prior)
        home()
        assert p.evaluate('store()')==saved
        print(url,age,'word, letter, train, rotation and continued play passed',flush=True)

    drills(p)
    p.set_viewport_size(portrait)
    p.tap('#support-math')
    p.tap('.shop-entry')
    p.set_viewport_size(landscape)
    p.tap('.wallet-exit')
    state=p.evaluate('inspectFocus','.shop-entry')
    assert all(state[:4]),state
    p.set_viewport_size(portrait)
    p.tap('#age-little')
    p.tap('.card.few')
    p.locator('.little-token').first.tap()
    # Pointer activation can leave keyboard focus on another element.
    p.evaluate("el('.try-how').click()")
    p.set_viewport_size(landscape)
    p.keyboard.press('Escape')
    state=p.evaluate('inspectFocus','.try-how')
    assert all(state[:4]),state
    assert p.locator('.little-token:disabled').count()==1
    assert p.evaluate('store()')==saved and not errors,errors
    print(url,'shop, unscored counting and tutorial focus passed',flush=True)
    p.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
