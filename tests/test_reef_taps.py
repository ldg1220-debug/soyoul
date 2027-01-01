"""Repeated taps, pause with a second finger and held pens on the reef boards.

Uses Board from test_reef_contacts.py. Every case runs even after a failure.
Run with "realtime realtime_moving realtime_pen" to diagnose timing under load.
"""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_reef_contacts import Board
from test_web_build import Quiet, root


def release_clock(b):
    b.page.evaluate("""()=>{
        window.tapTime=0;
        performance.now=()=>window.tapTime;
        document.addEventListener('pointerup',e=>{
            Object.defineProperty(e,'timeStamp',{value:window.tapTime});
        },true);
    }""")


def mash(make,motion='reduce'):
    """A run of quick taps on one stop is one answer, however long it lasts."""
    b=make(2,motion=motion)
    at=b.center('.reef-port')
    # Keep real touch events and CSS travel. Advance the tap clock explicitly
    # so a busy runner cannot turn a burst into a deliberate help request.
    release_clock(b)
    b.tap(at)
    seen=set()
    for _ in range(8):
        b.page.evaluate('window.tapTime+=170')
        b.tap(at)
        seen.add(b.chart())
    b.page.evaluate('window.tapTime+=699')
    b.tap(at)
    seen.add(b.chart())
    b.page.evaluate('window.tapTime+=700')
    b.tap(at)
    return b,(seen,b.chart()),({(1,'false')},(1,'true'))


def mash_moving(make):
    return mash(make,'no-preference')


def realtime(make,motion='reduce'):
    """Measure the original burst without faking the clock or ignoring late taps."""
    b=make(2,motion=motion)
    at=b.center('.reef-port')
    b.page.evaluate("""()=>{
        window.tapLog=[];
        document.addEventListener('pointerup',e=>{
            window.tapLog.push([e.timeStamp,e.target.closest('button')?.className]);
        },true);
    }""")
    b.tap(at)
    seen=set()
    for _ in range(8):
        b.page.wait_for_timeout(120)
        b.tap(at)
        seen.add(b.chart())
    log=b.page.evaluate('window.tapLog')
    print(motion,'release intervals (ms), target',
          [(round(t-prev,1),target) for (prev,_),(t,target) in zip(log,log[1:])],flush=True)
    return b,(len(log),seen),(9,{(1,'false')})


def realtime_moving(make):
    return realtime(make,'no-preference')


def asked(make,motion='reduce'):
    """A separate tap on the submarine after a pause still asks for help."""
    b=make(2,motion=motion)
    b.tap(b.center('.reef-port'))
    b.page.wait_for_timeout(900)
    b.tap(b.center('.reef-pilot'))
    return b,b.chart(),(1,'true')


def asked_moving(make):
    return asked(make,'no-preference')


def pen(make,realtime=False):
    """Send Chromium pen events with controlled release times or measure real intervals."""
    b=make(2)
    at=b.center('.reef-port')
    if realtime:
        b.page.evaluate('''()=>{
            window.penTimes=[];
            document.addEventListener('pointerup',e=>penTimes.push(e.timeStamp),true);
        }''')
    else:
        release_clock(b)
    def tap(ms):
        if not realtime:b.page.evaluate('t=>window.tapTime=t',ms)
        for kind in ('Pressed','Released'):
            b.cdp.send('Input.dispatchMouseEvent',dict(type='mouse'+kind,x=at[0],y=at[1],button='left',
                buttons=int(kind=='Pressed'),pointerType='pen',clickCount=1))
        if realtime:b.page.wait_for_timeout(50)
    tap(0)
    tap(50)
    seen=[b.chart()]
    if realtime:
        b.page.wait_for_timeout(900)
    else:
        tap(749)  # 699 ms after the suppressed tap
        seen.append(b.chart())
    tap(1449)  # 700 ms after the last contact
    if realtime:
        t=b.page.evaluate('window.penTimes')
        print('Pen release intervals (ms)',[round(y-x,1) for x,y in zip(t,t[1:])],flush=True)
    expected=[(1,'false')] * (1 if realtime else 2)
    return b,seen+[b.chart()],expected+[(1,'true')]


def realtime_pen(make):
    return pen(make,realtime=True)


def pause_cancelled(make):
    """A cancelled second contact does not pause; the next one pauses once."""
    b=make(0)
    shell,pause=b.center('.reef-shells button'),b.center('#rest')
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=pause)
    b.touch('Cancel')
    b.page.wait_for_timeout(50)
    first=b.page.is_visible('#rest-panel')
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=pause)
    b.touch('End',f2=pause)
    b.touch('End')
    b.page.wait_for_timeout(50)
    return b,(first,b.page.is_visible('#rest-panel'),b.pearls()),(False,True,[0,0,0])


def resume(make):
    """Nothing held before the pause is left selected, and play goes on."""
    b=make(0)
    shell,pause=b.center('.reef-shells button'),b.center('#rest')
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=pause)
    b.touch('End',f2=pause)
    b.touch('End')
    b.page.keyboard.press('Escape')
    b.page.wait_for_selector('#rest-panel',state='hidden')
    held=b.page.locator('.piece-held').count()
    b.tap(shell)
    return b,(held,b.pearls(),b.page.is_visible('#rest-panel')),(0,[1,0,0],False)


def held_resume(make):
    """Keep the first contact down through pause and resume."""
    b=make(0)
    shell,pause=b.center('.reef-shells button'),b.center('#rest')
    b.touch('Start',f1=shell)
    for target in [pause,None]:
        if target is None:
            b.page.wait_for_selector('#rest-panel')
            target=b.center('#rest-panel [value=resume]')
        b.touch('Start',f1=shell,f2=target)
        b.touch('End',f2=target)
        b.page.wait_for_timeout(100)
    b.touch('End')
    return b,(b.page.is_visible('#rest-panel'),b.pearls()),(False,[0,0,0])


def in_transit(make):
    """Second tap hits the port before the pilot arrives. Third hits the pilot."""
    b=make(2,motion='no-preference')
    release_clock(b)
    clock=lambda t:b.page.evaluate('t=>window.tapTime=t',t)
    at=b.center('.reef-port')
    pilot=b.page.locator('.reef-pilot')
    pilot.evaluate("b=>b.style.transitionDelay='10s'")
    clock(0)
    b.tap(at)
    clock(360)
    b.tap(at)
    pilot.evaluate("b=>b.style.transition='none'")
    clock(720)
    b.tap(at)
    quick=b.chart()
    clock(1420)
    b.tap(at)
    return b,(quick,b.chart()),((1,'false'),(1,'true'))


def delayed_dispatch(make):
    """A release at 691 ms is still a repeat even when processed at 741 ms."""
    b=make(2)
    release_clock(b)
    at=b.center('.reef-port')
    b.tap(at)
    b.page.evaluate('window.tapTime=691; performance.now=()=>741')
    b.tap(at)
    quick=b.chart()
    b.page.evaluate('window.tapTime=1391; performance.now=()=>1391')
    b.tap(at)
    return b,(quick,b.chart()),((1,'false'),(1,'true'))


cases=[delayed_dispatch,in_transit,held_resume,mash,mash_moving,asked,asked_moving,pen,pause_cancelled,resume]


if __name__=='__main__':
    failed=0
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        diagnostics=[realtime,realtime_moving,realtime_pen] if sys.argv[1:] else []
        for case in cases+diagnostics:
            if sys.argv[1:] and case.__name__ not in sys.argv[1:]:
                continue
            board,got,want=case(partial(Board,browser,'http://127.0.0.1:%s/'%server.server_port))
            ok=got==want and not board.errors
            failed+=not ok
            print('ok  ' if ok else 'FAIL',case.__name__,'got',got,'want',want,*board.errors,flush=True)
            board.page.close()
        browser.close()
    sys.exit(bool(failed))
