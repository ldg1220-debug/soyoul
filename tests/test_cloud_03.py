"""Review cases for SOYOUL-CLOUD-03: pausing, drags, hidden names and damaged saves.

Uses Board from test_reef_contacts.py. Every case runs even after a failure.
Pass case names to run only those.
"""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_reef_contacts import Board
from test_web_build import Quiet, root


def drag(b,start,end,release=True):
    b.touch('Start',f1=start)
    for k in range(1,6):
        b.touch('Move',f1=tuple(a+(z-a)*k/5 for a,z in zip(start,end)))
        b.page.wait_for_timeout(20)
    if release:
        b.touch('End')
        b.page.wait_for_timeout(60)


def rest_note(make,age):
    """The pause panel must say when leaving loses the unfinished board."""
    b=make(age)
    p=b.page
    b.tap(b.center(['.reef-shells button','.reef-card','.reef-port'][age]))
    moved=p.locator('.set,.reef-card.revealed,.reef-port.visited').count()
    p.tap('#rest')
    says='처음부터' in p.inner_text('#rest-panel p')
    p.tap('#rest-panel [value=end]')
    p.wait_for_selector('.card.bubbles')
    p.tap('.card.bubbles')
    p.tap('.reef-enter')
    if age!=0:
        p.locator('.reef-levels button').nth(0).tap()
    left=p.locator('.set,.reef-card.revealed,.reef-port.visited').count()
    lost=left<moved
    return b,(moved,lost,says),(1,True,True)


def rest_note_crown(make):
    return rest_note(make,0)


def rest_note_pairs(make):
    return rest_note(make,1)


def rest_note_route(make):
    return rest_note(make,2)


def damaged_save(make):
    """An unreadable record must not block every later reward."""
    b=make(0)
    p=b.page
    p.evaluate("localStorage.setItem('soyoul.stickers.v1','{broken')")
    p.reload()
    p.tap('.card.bubbles')
    p.locator('.bubble').first.wait_for()
    p.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())")
    settled="typeof awardTask==='undefined' || !awardTask"
    p.tap('.done')
    # Saving may wait for another tab, so let each attempt finish.
    p.wait_for_function(settled)
    retry=p.locator('.award-recovery button')
    if retry.count():
        retry.tap()
        p.wait_for_function(settled)
    saved=p.evaluate("""()=>{try{return JSON.parse(localStorage.getItem('soyoul.stickers.v1')).length}
      catch{return 'unreadable'}}""")
    return b,saved,1


def resume_slide_off(make):
    """A second finger sliding off or cancelled on 돌아가기 keeps the pause."""
    b=make(0)
    p=b.page
    shell=b.center('.reef-shells button')
    p.tap('#rest')
    back=b.center('#rest-panel [value=resume]')
    away=(back[0],back[1]-160)
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=back)
    b.touch('Move',f1=shell,f2=away)
    b.touch('End',f2=away)
    b.touch('End')
    p.wait_for_timeout(50)
    slid=p.is_visible('#rest-panel')
    if not slid:
        return b,(slid,None),(True,True)
    b.touch('Start',f1=shell)
    b.touch('Start',f1=shell,f2=back)
    b.touch('Cancel')
    p.wait_for_timeout(50)
    return b,(slid,p.is_visible('#rest-panel')),(True,True)


def other_port(make):
    """Quick taps on one stop, then at once on the next, count as two moves."""
    b=make(2)
    a,z=b.center('.reef-port'),b.center('.reef-port',1)
    for at in (a,a,a,z):
        b.tap(at)
    return b,b.chart(),(2,'false')


def drag_then_pilot(make):
    """Right after a drag a tap is ignored; after a pause it asks for help."""
    b=make(2)
    drag(b,b.center('.reef-pilot'),b.center('.reef-port'))
    moved=b.chart()
    b.tap(b.center('.reef-pilot'))
    quick=b.chart()
    b.page.wait_for_timeout(900)
    b.tap(b.center('.reef-pilot'))
    return b,(moved,quick,b.chart()),((1,'false'),(1,'false'),(1,'true'))


def crown_edges(make):
    """Left edge counts once; far away, cancel, pause and a set pearl do not."""
    b=make(0)
    p=b.page
    shells=p.locator('.reef-shells button')
    first=b.center('.reef-shells button')
    r=p.locator('.reef-gold').bounding_box()
    edge=(r['x']+3,r['y']+r['height']/2)
    drag(b,first,(first[0],first[1]+70))
    far=b.pearls()
    drag(b,first,edge,False)
    b.touch('Cancel')
    p.wait_for_timeout(50)
    cancelled=b.pearls()
    drag(b,first,edge,False)
    p.evaluate("document.querySelector('#rest').click()")
    b.touch('End')
    p.keyboard.press('Escape')
    p.wait_for_selector('#rest-panel',state='hidden')
    paused=b.pearls()
    drag(b,first,edge)
    landed=b.pearls()
    drag(b,first,edge)
    again=b.pearls()
    held=p.locator('.piece-held').count()
    none,one=[0]*shells.count(),[1]+[0]*(shells.count()-1)
    return b,(far,cancelled,paused,landed,again,held),(none,none,none,one,one,0)


def peek_names(make):
    """Covered shells never name their animal; only the chosen one is pressed."""
    b=make(1,layout=[0,1,2,3,0,1,2,3])
    p=b.page
    def state():
        return p.locator('.reef-card').evaluate_all("""a=>[
          a.filter(x=>!x.matches('.revealed') && x.ariaLabel.includes(',')).length,
          a.filter(x=>x.ariaPressed==='true').length,a.filter(x=>x.matches('.revealed')).length]""")
    p.locator('.reef-card').nth(0).tap()
    chosen=state()
    p.tap('.reef-help')
    peek=state()
    p.tap('.reef-help')
    covered=state()
    total=p.locator('.reef-card').count()
    return b,(chosen,peek,covered),([0,1,1],[0,1,total],[0,1,1])


def route_demo(make):
    """Rehearsal: a drop outside the stop and a turned screen do not advance."""
    b=make(2)
    p=b.page
    p.tap('#home')
    p.tap('.change-shelf')
    def start():
        p.tap('.find-grid')
        p.get_by_role('button',name='보물 항로',exact=True).tap()
        p.locator('.cover-pick:has(.located) .rehearse').tap()
        p.wait_for_selector('.reef-mini-pilot')
    def seen():
        return p.text_content('#tutorial .reef-announcement').strip()
    start()
    first=seen()
    r=p.locator('.reef-demo').bounding_box()
    heart=(r['x']+r['width']-4,r['y']+r['height']-4)
    drag(b,b.center('.reef-mini-pilot'),heart)
    wrong=seen()==first
    drag(b,b.center('.reef-mini-pilot'),b.center('.reef-demo [data-pick]'),False)
    p.set_viewport_size(dict(width=844,height=390))
    p.wait_for_timeout(100)
    b.touch('End')
    p.wait_for_timeout(50)
    turned=seen()==first
    fits=p.evaluate("""[...document.querySelectorAll('#tutorial button')].every(b=>{
      const r=b.getBoundingClientRect();return !r.width || r.left>=0&&r.right<=innerWidth})""")
    drag(b,b.center('.reef-mini-pilot'),b.center('.reef-demo [data-pick]'))
    moved=seen()!=first
    return b,(wrong,turned,fits,moved),(True,True,True,True)


def cloud_reset(make):
    """Sleep and wake keep the flowers; leaving and coming back starts again."""
    b=make(0)
    p=b.page
    p.tap('#home')
    p.tap('#age-little')
    p.tap('.cloud-entry')
    pad=p.locator('.cloud-pad').first
    flowers=lambda:p.locator('.cloud-plant g ellipse').count()
    for _ in range(4):
        pad.tap()
    cycled=flowers()
    p.tap('.cloud-night')
    asleep=(flowers(),p.inner_text('.cloud-report'))
    p.tap('.cloud-night')
    awake=(flowers(),p.get_attribute('.prompt .listen','data-play'))
    p.tap('.cloud-tools .more')
    p.tap('.cloud-entry')
    return b,(cycled,asleep,awake,flowers(),p.locator('.asleep').count()),(
        6,(6,'구름이 잠들었어요.'),(6,'clouds-ask'),0,0)


cases=[rest_note_crown,rest_note_pairs,rest_note_route,damaged_save,resume_slide_off,
       other_port,drag_then_pilot,crown_edges,peek_names,route_demo,cloud_reset]


if __name__=='__main__':
    failed=0
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for case in cases:
            if sys.argv[1:] and case.__name__ not in sys.argv[1:]:
                continue
            try:
                board,got,want=case(partial(Board,browser,'http://127.0.0.1:%s/'%server.server_port))
            except Exception as error:
                failed+=1
                print('ERROR',case.__name__,str(error)[:400].replace('\n',' | '),flush=True)
                continue
            ok=got==want and not board.errors
            failed+=not ok
            print('ok  ' if ok else 'FAIL',case.__name__,'got',got,'want',want,*board.errors,flush=True)
            board.page.close()
        browser.close()
    sys.exit(bool(failed))
