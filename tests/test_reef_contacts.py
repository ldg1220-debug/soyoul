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


def rest(make):
    """Pause with a second finger. Releasing the held shell must not add a pearl."""
    b=make(0)
    shell=b.center('.reef-shells button')
    pause=b.center('#rest')
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=pause)
    b.touch('End',f2=pause)
    b.page.wait_for_timeout(50)
    paused=b.page.is_visible('#rest-panel')
    b.touch('End')
    return b,(paused,b.pearls()),(True,[0,0,0])


def completed_pairs(make):
    b=make(1)
    cards=b.page.locator('.reef-card')
    for i in (0,2,1,3):
        cards.nth(i).tap()
    return b,(b.page.locator('.paired').count(),b.page.is_disabled('.reef-help')),(4,True)


def pair_after_switch(make):
    """The pen choice survives a pause but belongs only to the current game."""
    b=make(1,level=2)
    p=b.page
    x,y=b.center('.reef-card',7)
    for action in ['Pressed','Released']:
        b.cdp.send('Input.dispatchMouseEvent',dict(type='mouse'+action,x=x,y=y,button='left',
            buttons=int(action=='Pressed'),pointerType='pen',clickCount=1))
    selected=p.locator('.reef-card[aria-pressed=true]')
    p.tap('.reef-help')
    p.tap('#rest')
    p.keyboard.press('Escape')
    p.wait_for_selector('#rest-panel',state='hidden')
    old=selected.evaluate_all("bs=>bs.map(b=>b.ariaLabel.split(',')[0])")
    p.tap('#home')
    p.tap('#age-0')
    p.tap('.reef-entry')
    away=selected.count()
    p.tap('#home')
    p.tap('#age-1')
    p.tap('.reef-entry')
    p.locator('.reef-levels button').last.tap()
    return b,(old,away,selected.count(),p.locator('.reef-card.revealed').count()),(['8번 조개'],0,0,0)


def pilot_controls(make):
    # A rapid keyboard activation is intentional. The dedicated button,
    # the next port and a later tap on the submarine must still work.
    b=make(2)
    b.tap(b.center('.reef-port'))
    b.page.locator('.reef-pilot').press('Enter')
    keyboard=b.chart()
    b.page.tap('.reef-help')
    b.tap(b.center('.reef-port',1))
    next_stop=b.chart()
    b.page.wait_for_timeout(750)
    b.tap(b.center('.reef-pilot'))
    return b,(keyboard,next_stop,b.chart()),((1,'true'),(2,'false'),(2,'true'))


def rest_at_edge(make):
    b=make(0)
    edge=(2,400)
    pause=b.center('#rest')
    b.touch('Start',f1=edge)
    b.touch('Start',f1=edge,f2=pause)
    b.touch('End',f2=pause)
    b.touch('End')
    return b,b.page.is_visible('#rest-panel'),True


def rest_slide_off(make):
    b=make(0)
    edge=(2,400)
    pause=b.center('#rest')
    outside=(pause[0],pause[1]+90)
    b.touch('Start',f1=edge)
    b.touch('Start',f1=edge,f2=pause)
    b.touch('Move',f1=edge,f2=outside)
    b.touch('End',f2=outside)
    b.touch('End')
    return b,b.page.is_visible('#rest-panel'),False


cases=[travel,double,passed,repeat,second_up_first,first_up_first,rest,completed_pairs,pair_after_switch,
       pilot_controls,rest_at_edge,rest_slide_off]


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
