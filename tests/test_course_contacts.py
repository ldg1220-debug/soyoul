"""Real button overlaps after grading, scrolling and moving to the next question."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def check(browser,url):
    p=browser.new_page(has_touch=True,viewport=dict(width=320,height=568),
                       reduced_motion='reduce',offline=url.startswith('file:'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url,timeout=90000)
    p.set_default_timeout(9000)
    p.evaluate('document.fonts.ready')
    p.tap('#sound')
    p.evaluate("""()=>{
        window.el=s=>document.querySelector(s);
        window.startCase=([id,age,seed])=>{
            el('#age-'+age).click();
            el('#mode-learn').click();
            // Seed just the deck draw. Use the same menu and grading path
            // in the original, bundled and standalone editions.
            const random=Math.random;
            Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
            try { el('.card.'+id).click(); }
            finally { Math.random=random; }
        };
        window.count=()=>el('.mission progress').value;
        window.center=b=>{
            b.scrollIntoView({block:'nearest'});
            const r=b.getBoundingClientRect();
            return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
        };
        window.answer=text=>[...document.querySelectorAll('.answer')].find(
            b=>b.textContent===String(text));
        window.hit=([x,y])=>document.elementFromPoint(x,y)?.closest('button');
        window.clock=0;
        document.addEventListener('click',e=>{
            if(e.detail)Object.defineProperty(e,'timeStamp',{value:clock});
        },true);
        window.store=()=>JSON.stringify([localStorage,sessionStorage]);
    }""")

    def tap(point,ms):
        p.evaluate('ms=>window.clock=ms',ms)
        p.touchscreen.tap(*point)

    # The next button lands over both correct and incorrect answers. Use
    # production questions and assert the overlap itself before every burst.
    # The last sums round also exercises a second draw from the same deck.
    cases=[
        ('sums',0,1,True,[1,5,2]),
        ('talkEn',1,8,False,['A green pencil','A break','To tie my shoes','A rabbit']),
        ('reading',2,3,True,['배에 물이 덜 스며들길 바란다','바로 다음 날','수요일',
                             '대답을 기다려 준 친구','햇빛으로 밤길을 밝히는 방법']),
        ('sums',0,2,False,[3,0,2]),
    ]
    for topic,age,seed,right,keys in cases:
        case=[topic,age,seed]
        p.evaluate('startCase',case)
        assert p.evaluate("document.activeElement===el('.game h1')"),case
        before=p.evaluate('store()')
        pos=p.evaluate('key=>center(answer(key))',keys[0])
        tap(pos,1000)
        assert p.evaluate("pt=>count()===1 && hit(pt)===el('.advance')",pos),case
        for t in [1150,1300,1649]:
            tap(pos,t)
            assert p.evaluate("!el('.advance').hidden && el('.explain:not([hidden])')!==null"),(case,t,'solution skipped')
        point=p.evaluate("center(el('.advance'))")
        # The center is on the top border of the next math answer.
        if topic=='sums':point[1]+=12
        assert p.evaluate("pt=>hit(pt)===el('.advance')",point)
        tap(point,1999)
        assert p.evaluate("([pt,key,right])=>hit(pt)?.matches('.answer') && (hit(pt)===answer(key))===right",[point,keys[1],right]),case
        for t in [2150,2300,2649]:
            tap(point,t)
            assert p.evaluate("""count()===1 && el('.advance').hidden &&
                !el('.try,.found,.suggest-help') && document.activeElement===el('.game h1')"""),(case,t,'unrequested grade')
        assert p.evaluate('store()')==before
        tap(point,2999)
        if not right:
            assert p.evaluate("count()===1 && !!el('.try')")
            tap(point,3050)
            assert p.is_visible('.suggest-help')
            p.evaluate('key=>answer(key).focus()',keys[1])
            p.keyboard.press('Enter')
        assert p.evaluate("count()===2 && !el('.advance').hidden")
        p.keyboard.press('Enter')
        assert p.evaluate("el('.advance').hidden && count()===2")
        assert p.evaluate('store()')==before
        for key in keys[2:]:
            assert p.evaluate("document.activeElement===el('.game h1')")
            p.evaluate('key=>answer(key).focus()',key)
            p.keyboard.down('Enter')
            try:
                assert p.evaluate("document.activeElement===el('.advance')")
                p.keyboard.down('Enter')
                assert p.is_visible('.advance'),'held Enter skipped the solution'
            finally:
                p.keyboard.up('Enter')
            p.keyboard.press('Enter')
        assert p.is_visible('.reward')
        assert p.locator('.revisit').count()==int(not right)
        if not right:assert '1개' in p.inner_text('.revisit')
        p.wait_for_function("!el('#album').hasAttribute('aria-busy')")
        if not right:
            # Hold coordinates constant across layouts, using the actual
            # buttons, capture listeners, grading, focus and storage.
            p.evaluate("""()=>{
                window.contact=(button,ms)=>{
                    window.clock=ms;
                    button.focus();
                    button.dispatchEvent(new MouseEvent('click',{
                        bubbles:true,cancelable:true,detail:1,clientX:90,clientY:160
                    }));
                };
                window.stickers=()=>JSON.parse(localStorage.getItem('soyoul.stickers.v1')).length;
            }""")
            saved=p.evaluate('store()')
            previous=p.evaluate('stickers()')
            p.evaluate("contact(el('.revisit'),4000)")
            for ms in (4090,4350,4699):
                assert p.evaluate("""([key,ms])=>{
                    contact(answer(key),ms);
                    return count()===0 && el('.mission progress').max===1 &&
                        el('.advance').hidden && document.activeElement===el('.game h1');
                }""",[keys[1],ms]),case
            assert p.evaluate('store()')==saved
            p.evaluate('key=>contact(answer(key),5049)',keys[1])
            assert p.is_visible('.advance')
            p.evaluate("contact(el('.advance'),5399)")
            p.wait_for_function("!el('#album').hasAttribute('aria-busy')")
            assert p.evaluate('stickers()')==previous+1
            assert '이번 복습' in p.text_content('.family-note')
            assert not p.locator('.revisit').count()
            for ms in (5500,5750,6099):
                p.evaluate("ms=>contact(el('.again'),ms)",ms)
                assert p.evaluate("document.activeElement===el('.activity-result h1')")
                assert p.evaluate('stickers()')==previous+1
        p.evaluate("el('.more').click()")
        print(url,case,'solution, next question, held Enter and review count passed',flush=True)

    p.tap('#age-little')
    p.tap('#mode-learn')
    before=p.evaluate('store()')
    p.tap('.card.few')
    assert p.evaluate("document.activeElement===el('.little-room h1')")
    p.locator('.little-token').first.tap()
    p.tap('#rest')
    p.tap('#rest-panel [value=resume]')
    assert p.locator('.little-token:disabled').count()==1
    for _ in range(2):
        p.locator('.little-token:enabled').first.tap()
    assert p.is_visible('.again') and not p.is_visible('.reward')
    assert p.evaluate('store()')==before
    print(url,'held Enter, initial focus, unscored counting and pause passed',flush=True)
    assert not errors,errors
    p.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
