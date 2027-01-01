"""Cloud garden across touch, pen, keyboard and offline editions."""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def check(browser,url,path,shots=None):
    page=browser.new_page(has_touch=True,viewport=dict(width=320,height=568),reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    if path.endswith('.html'):
        page.context.set_offline(True)
        page.evaluate('window.parts=[]')
        with open(path) as f:
            while chunk:=f.read(512*1024):
                page.evaluate('s=>parts.push(s)',chunk)
        page.evaluate("()=>{const s=parts.join('');delete window.parts;document.open();document.write(s);document.close()}")
    else:
        page.goto(url+('' if path=='source' else path+'/'))
    page.evaluate("""()=>{
        window.drips=[];
        const proto=AudioContext.prototype,create=proto.createOscillator;
        proto.createOscillator=function(){
            const n=create.call(this),disconnect=n.disconnect.bind(n);
            drips.push(n);
            n.disconnect=()=>{n.silenced=true;disconnect()};
            return n;
        };
    }""")
    page.clock.install()
    page.tap('#age-little')
    page.tap('.cloud-entry')
    pads=page.locator('.cloud-pad')
    assert pads.count()==3
    tip=page.locator('.cloud-tip')
    assert tip.is_hidden()
    page.tap('#sound')
    page.clock.fast_forward(4100)
    assert tip.is_visible() and tip.get_attribute('aria-hidden')=='true'
    assert tip.evaluate("t=>!t.getAnimations().length && getComputedStyle(t).pointerEvents==='none'")
    assert not page.locator('.cloud-plant g').count() and page.evaluate('!drips.length')
    rect=tip.bounding_box()
    page.touchscreen.tap(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    assert pads.nth(1).locator('.cloud-plant g ellipse').count()==6
    page.clock.fast_forward(5000)
    assert tip.is_hidden()
    for control in ['.cloud-night','#rest','#home']:
        page.tap('.cloud-tools .more')
        page.tap('.cloud-entry')
        page.evaluate("window.oldTip=document.querySelector('.cloud-tip')")
        page.tap(control)
        page.clock.fast_forward(4100)
        assert page.evaluate('oldTip.hidden')
        if control=='#rest':page.keyboard.press('Escape')
        if control=='.cloud-night':
            page.tap(control)
            page.clock.fast_forward(4100)
            assert tip.is_hidden()
    assert page.evaluate('!oldTip.isConnected')
    page.tap('.cloud-entry')
    page.tap('#sound')
    for w,h in [(320,568),(568,320),(768,1024)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth &&
            [...document.querySelectorAll('.cloud-room button')].every(b=>{
                const r=b.getBoundingClientRect();
                return r.bottom<=innerHeight && r.height>=44 && r.width>=44
            })"""),(w,h)
    for i in range(3):
        pads.nth(i).tap()
        assert pads.nth(i).locator('.cloud-plant g ellipse').count()==6
    assert page.evaluate('drips.length===3 && !document.querySelector(".cloud-field").getAnimations({subtree:true}).length')
    page.tap('.cloud-night')
    assert page.locator('.cloud-field.asleep').count()
    assert page.locator('.cloud-night svg circle').count()==1
    assert page.get_attribute('.prompt .listen','data-play')=='clouds-night'
    pads.first.press('Space')
    assert page.get_attribute('.prompt .listen','data-play')=='clouds-ask'
    assert pads.first.locator('.cloud-plant g ellipse').count()==7
    pen=page.context.new_cdp_session(page)
    rect=pads.first.bounding_box()
    for event in ['mousePressed','mouseReleased']:
        pen.send('Input.dispatchMouseEvent',dict(type=event,pointerType='pen',button='left',
            x=rect['x']+rect['width']/2,y=rect['y']+30,clickCount=1))
    assert pads.first.locator('.cloud-plant g ellipse').count()==8
    page.emulate_media(reduced_motion='no-preference')
    # Turning off OS motion reduction does not override the app's quiet mode.
    assert page.evaluate("""()=>{
        const field=document.querySelector('.cloud-field');
        field.querySelectorAll('button')[1].click();
        return !field.getAnimations({subtree:true}).length
    }""")
    page.tap('#rest')
    page.tap('.rest-motion')
    page.keyboard.press('Escape')
    page.wait_for_selector('body:not(.calm)')
    assert page.evaluate("""()=>{
        const field=document.querySelector('.cloud-field');
        field.querySelector('button').click();
        const before=field.getAnimations({subtree:true}).length;
        document.querySelector('#rest').click();
        return before===3 && drips.at(-1).silenced && !field.getAnimations({subtree:true}).length
    }""")
    page.keyboard.press('Escape')
    page.tap('#sound')
    before=page.evaluate('drips.length')
    pads.first.tap()
    assert page.evaluate('drips.length')==before
    assert pads.first.locator('.cloud-plant g ellipse').count()==7
    page.tap('#sound')
    assert page.evaluate("""()=>{
        document.querySelector('.cloud-pad').click();
        document.querySelector('.cloud-tools .more').click();
        return drips.at(-1).silenced
    }""")
    page.wait_for_selector('.cloud-entry:focus')
    page.tap('.change-shelf')
    page.tap('.find-grid')
    page.get_by_role('button',name='구름 톡톡',exact=True).tap()
    if path=='source':
        page.evaluate('window.snapshot=()=>JSON.stringify([recent,suggestion,[...courseDecks],[...stars],[...earned],localStorage]);window.initial=snapshot()')
    page.locator('.cover-pick:has(.located) .rehearse').tap()
    page.tap('.cloud-demo [data-pick]')
    page.wait_for_selector('.use-demo')
    if path=='source':assert page.evaluate('initial===snapshot()')
    page.tap('.use-demo')
    page.wait_for_selector('.cloud-field')
    assert not page.locator('.cloud-plant g').count()
    page.clock.fast_forward(4100)
    assert tip.is_visible()
    assert tip.evaluate("t=>getComputedStyle(t).animationName==='cloud-tap' && getComputedStyle(t).animationIterationCount==='2'")
    page.tap('#rest')
    assert tip.is_hidden()
    page.keyboard.press('Escape')
    page.tap('#home')
    page.wait_for_selector('.start-pick:focus')
    assert not errors,errors
    page.close()
    print(path,'cloud play passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for arg in sys.argv[1:] or ['source']:
            check(browser,'http://127.0.0.1:%s/'%server.server_port,arg)
        browser.close()
