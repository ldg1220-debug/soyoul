"""Test pen lifts, secondary touches and the spoken cue through the real controls."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet

ROOT=Path(__file__).resolve().parents[1]


def check(browser,root,url):
    offline=root.is_file()
    p=browser.new_page(offline=offline,has_touch=True,reduced_motion='reduce',
                       viewport=dict(width=390,height=844))
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:100]) if r.status>=400 else None)
    if offline:
        p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with root.open() as f:
            while chunk:=f.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("""()=>{const html=parts.join('');delete window.parts;
          document.open();document.write(html);document.close()}""")
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    mini=p.is_visible('[data-write="2"]')
    if mini:
        p.tap('[data-group="1"]')
        p.tap('[data-write="2"]')
    else:
        p.tap('#age-1')
        p.tap('#mode-learn')
        p.tap('[data-learn="abcBoard"]')
        p.tap('.trace-letter')
    p.tap('[data-tab="letters"]')
    pad=p.locator('.sketch-pad')
    dev=p.context.new_cdp_session(p)

    def point(x,y):
        r=pad.bounding_box()
        return dict(x=r['x']+r['width']*x/240,y=r['y']+r['height']*y/240)

    def pen(when,x,y):
        dev.send('Input.dispatchMouseEvent',dict(type='mouse'+when,button='left',pointerType='pen',
                 buttons=int(when!='Released'),force=.5 if when!='Released' else 0,**point(x,y)))

    def touch(when,*points):
        dev.send('Input.dispatchTouchEvent',dict(type='touch'+when,
                 touchPoints=[dict(id=i+1,**pt) for i,pt in enumerate(points)]))

    def button(selector):
        r=p.locator(selector).bounding_box()
        y=r['y']+r['height']/2
        assert 0<y<844,(selector,r)
        return dict(x=r['x']+r['width']/2,y=y)

    def progress():
        return p.eval_on_selector('.partial',"""e=>e.style.visibility==='visible'?
          parseFloat(e.getAttribute('stroke-dasharray')):0""")

    def done():
        return p.is_visible('.sketch-caption.complete')

    def cue(key):
        assert p.get_attribute('.draw-line .listen','data-play').split()[-1]==key,key
        assert p.get_attribute('.draw-line .listen','data-listen')==p.inner_text('.draw-line span')+' 듣기'

    def bend(gap):
        pen('Pressed',58,62)
        pen('Moved',181,62)
        pen('Released',181,182-gap)

    assert p.input_value('.sketch-select')=='ㄱ'
    assert p.is_visible('.stroke-end')
    # A near lift, deliberately short lift and a diagonal are different.
    bend(8)
    assert done() and not p.is_visible('.stroke-end')
    cue('draw-done')
    p.tap('.undo-mark')
    pen('Pressed',58,62)
    pen('Released',181,175)
    assert not done()
    p.tap('.wipe')
    pad.scroll_into_view_if_needed()
    bend(24)
    assert not done() and 210<progress()<225
    cue('paper-resume')
    p.evaluate("""()=>{
      window.heard=[];
      const src=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');
      Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,get:src.get,
        set(value){heard.push(value);src.set.call(this,value)}});
    }""")
    p.tap('.draw-line .listen')
    p.wait_for_function('heard.length>=2')
    # Check playback, including a data URI in the network-free versions.
    if offline:
        assert p.evaluate("heard[1].startsWith('data:audio/')")
    else:
        assert p.evaluate("heard[1].includes('paper-resume.')"),p.evaluate('heard')
    p.tap('#sound')
    p.tap('.undo-mark')
    cue('write-touch')
    p.tap('.redo-mark')
    cue('paper-resume')
    p.tap('.star-mode')
    cue('paper-stars')
    assert not p.is_visible('.stroke-end')
    p.tap('.star-mode')
    cue('paper-resume')
    p.tap('.undo-mark')
    pad.scroll_into_view_if_needed()
    # No completion on a cancelled lift, even when already near the end.
    touch('Start',point(58,62))
    touch('Move',point(181,62))
    touch('Move',point(181,174))
    touch('Cancel')
    assert progress()>230 and not done()
    cue('paper-resume')
    p.tap('.undo-mark')
    pad.scroll_into_view_if_needed()
    edge=dict(x=3,y=330)
    touch('Start',edge)
    touch('Start',edge,point(58,62))
    touch('Move',edge,point(181,62))
    touch('Move',edge,point(181,172))
    touch('End')
    assert done()
    p.tap('.undo-mark')
    p.tap('.pen-only')
    cue('paper-pen')
    pad.scroll_into_view_if_needed()
    pen('Pressed',58,62)
    pen('Moved',124,62)
    assert 60<progress()<71
    frozen=progress()
    touch('Start',button('.undo-mark'))
    touch('End')
    assert progress()==frozen
    # The palm remains down after the pen lifts. The NEXT tap must work.
    touch('Start',button('#home'))
    pen('Released',124,62)
    touch('End')
    assert pad.is_visible() and progress()==frozen
    p.tap('.undo-mark')
    assert not progress()
    # Even after the path has filled, the pen may still be down.
    pen('Pressed',58,62)
    pen('Moved',181,62)
    pen('Moved',181,182)
    assert done()
    touch('Start',button('#home'))
    touch('End')
    pen('Released',181,182)
    assert done()
    p.tap('.undo-mark')
    pen('Pressed',58,62)
    pen('Moved',124,62)
    touch('Start',button('#rest'))
    touch('End')
    p.wait_for_selector('#rest-panel[open]')
    pen('Released',124,62)
    p.tap('#rest-panel .primary')
    assert progress()==frozen
    p.tap('.undo-mark')
    p.tap('[data-tab="roman"]')
    p.select_option('.sketch-select','L')
    pad.scroll_into_view_if_needed()
    pen('Pressed',76,46)
    pen('Moved',76,190)
    pen('Released',167,190)
    assert done()
    p.tap('.undo-mark')
    p.select_option('.sketch-select','O')
    assert not p.is_visible('.stroke-end')
    pen('Pressed',120,45)
    pen('Released',120,45)
    assert not done()
    assert p.evaluate('heard.length===2'),p.evaluate('heard.length')
    p.tap('.finish-sketch')
    assert not pad.is_visible()
    if not mini:
        assert p.is_visible('.letter-view')
        p.tap('#home')
        assert p.is_visible('#mode-learn')
    assert not errors,errors
    print(root.name,'near/far, corner, cancellation, edge, palm, rest, direct return, replay, mute, L and O passed')
    p.close()


if __name__=='__main__':
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        for root in map(Path,sys.argv[1:] or [ROOT]):
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as srv:
                Thread(target=srv.serve_forever,daemon=True).start()
                check(browser,root,f'http://127.0.0.1:{srv.server_port}/')
                srv.shutdown()
        browser.close()
