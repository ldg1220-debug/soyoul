"""Contacts that test_reef.py does not cover: taps during travel, repeats, release order.

Every case runs even after a failure. Pass case names to run only those.
"""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


class Board:
    """One reef game with a fixed deck, so each contact has a known result."""
    def __init__(self,browser,url,age,level=0,motion='reduce',layout=None):
        self.page=p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion=motion)
        self.errors=[]
        p.on('pageerror',lambda e:self.errors.append(str(e)))
        p.set_default_timeout(6500)
        p.goto(url)
        p.tap('#age-'+str(age))
        p.tap('.card.bubbles')
        p.tap('#sound')
        # Only the reef boards opened below use the fixed order.
        p.evaluate("""order=>{
          takeQuestions=(key,pool,n)=>pool.slice(0,n);
          shuffled=list=>order&&list.length===order.length?[...order]:[...list];
        }""",layout)
        p.tap('.reef-enter')
        if level!=age:
            p.locator('.reef-levels button').nth(level).tap()
        self.cdp=p.context.new_cdp_session(p)

    def center(self,selector,i=0):
        r=self.page.locator(selector).nth(i).bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2

    def touch(self,action,**points):
        # For End, Chromium releases just the listed ids; no ids releases all.
        self.cdp.send('Input.dispatchTouchEvent',dict(type='touch'+action,
            touchPoints=[dict(id=int(k[1:]),x=x,y=y) for k,(x,y) in points.items()]))

    def tap(self,point):
        self.touch('Start',f1=point)
        self.touch('End')
        self.page.wait_for_timeout(50)

    def chart(self):
        p=self.page
        return p.locator('.reef-port.visited').count(),p.get_attribute('.reef-help','aria-pressed')

    def pearls(self):
        return self.page.locator('.reef-shells button').evaluate_all("a=>a.map(b=>+(b.ariaPressed==='true'))")


def travel(make):
    """The submarine crosses the next stop: that tap belongs to the stop."""
    b=make(2,2,'no-preference',[2,0,3,4,1,5])
    first,second=[b.center(f'.reef-port[aria-label="{s}"]') for s in ('별','하트')]
    b.tap(first)
    # Hold the transition halfway instead of racing a 420 ms timer.
    moving=b.page.evaluate("""()=>{
      const moves=document.querySelector('.reef-pilot').getAnimations();
      for(const a of moves){a.pause();a.currentTime=a.effect.getComputedTiming().duration/2}
      return moves.length}""")
    assert moving,"the submarine must still be travelling"
    b.tap(second)
    return b,b.chart(),(2,'false')


def double(make):
    """A second quick tap must not press the submarine that just arrived."""
    b=make(2)
    at=b.center('.reef-port')
    b.tap(at)
    b.tap(at)
    return b,b.chart(),(1,'false')


def passed(make):
    """Pressing places already passed is not two wrong answers."""
    b=make(2,1)
    ports=b.page.locator('.reef-port')
    for i in (0,1,0,0):
        ports.nth(i).tap()
    return b,(b.page.locator('.reef-cue').count(),)+b.chart(),(0,2,'false')


def repeat(make):
    """Holding Enter presses a shell once."""
    b=make(0)
    b.page.locator('.reef-shells button').first.focus()
    for _ in range(4):
        b.page.keyboard.down('Enter')
    b.page.keyboard.up('Enter')
    return b,b.pearls(),[1,0,0]


def second_up_first(make):
    """Two correct stops held together still advance a single stop."""
    b=make(2)
    one,two=b.center('.reef-port',0),b.center('.reef-port',1)
    b.touch('Start',f1=one)
    b.touch('Start',f1=one,f2=two)
    b.touch('End',f2=two)
    b.page.wait_for_timeout(50)
    middle=b.chart()
    b.touch('End')
    b.page.wait_for_timeout(50)
    after=b.chart()
    b.page.locator('.reef-port').nth(1).tap()
    return b,(middle,after,b.chart()),((0,'false'),(1,'false'),(2,'false'))


def first_up_first(make):
    """The remaining finger does not press its stop when it is lifted."""
    b=make(2)
    one,two=b.center('.reef-port',0),b.center('.reef-port',1)
    b.touch('Start',f1=one)
    b.touch('Start',f1=one,f2=two)
    b.touch('End',f1=one)
    b.page.wait_for_timeout(50)
    middle=b.chart()
    b.touch('End')
    b.page.wait_for_timeout(50)
    return b,(middle,b.chart()),((1,'false'),(1,'false'))


cases=[travel,double,passed,repeat,second_up_first,first_up_first]


if __name__=='__main__':
    failed=0
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for case in cases:
            if sys.argv[1:] and case.__name__ not in sys.argv[1:]:
                continue
            board,got,want=case(partial(Board,browser,'http://127.0.0.1:%s/'%server.server_port))
            ok=got==want and not board.errors
            failed+=not ok
            print('ok  ' if ok else 'FAIL',case.__name__,'got',got,'want',want,*board.errors,flush=True)
            board.page.close()
        browser.close()
    sys.exit(bool(failed))
