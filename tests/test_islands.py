"""Exercise the flower garden with real pointer input and check the new activities."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def point(node, fraction=.5):
    box = node.bounding_box()
    return (box['x'] + fraction * box['width'], box['y'] + .5 * box['height'])


def journey_return(browser, url):
    p = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True, reduced_motion='reduce')
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    for full in [True, False]:
        p.evaluate('full=>readBook(1,book,full)', full)
        p.locator('.forward').press('Enter')
        if full:
            p.locator('.continuous').press('Enter')
        p.wait_for_function('!player.paused && player.currentTime > .35')
        at, src = p.evaluate("""()=>{
            const saved=[player.currentTime,player.src];
            document.querySelector('.enter-journey').click();
            return saved;
        }""")
        p.evaluate("""()=>{
            const tap=()=>document.querySelector('.trail-go').dispatchEvent(
                new MouseEvent('click',{bubbles:true,detail:1,clientX:135,clientY:410}));
            tap();
            const scene=document.querySelector('.journey');
            tap();
            if(!scene.isConnected || document.activeElement!==scene.querySelector('h1'))
                throw Error('one contact burst advanced twice');
        }""")
        p.locator('.trail-return').press('Enter')
        assert p.evaluate("player.paused && document.activeElement.matches('.enter-journey')")
        p.evaluate("""()=>{
            window.resumed=null;
            player.addEventListener('playing',()=>window.resumed=[player.currentTime,player.src],{once:true});
        }""")
        p.locator('.continuous' if full else '.narration .listen').press('Enter')
        p.wait_for_function('window.resumed !== null')
        time, actual = p.evaluate('window.resumed')
        assert actual == src and abs(time-at) < .2, (time, at, actual, src)
    assert not errors, errors
    p.close()


def run(browser, url):
    p = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True, reduced_motion='reduce')
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.set_default_timeout(5000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.tap('#sound')
    p.tap('.card.bloom')
    p.evaluate('window.scrollTo(0,0)')
    cells = p.locator('.playfield button')
    flowers = p.locator('.palette button')
    cdp = p.context.new_cdp_session(p)
    def values():
        return cells.evaluate_all('buttons=>buttons.map(b=>b.dataset.value)')
    def touch(event, pos=None):
        cdp.send('Input.dispatchTouchEvent', dict(type='touch'+event,
            touchPoints=[] if not pos else [dict(x=pos[0], y=pos[1], id=1)]))
    def touch_drag(src, dest, cancel=False):
        a,b = point(src),point(dest)
        touch('Start',a)
        for i in range(1,7):
            touch('Move',[x+(y-x)*i/6 for x,y in zip(a,b)])
        assert p.is_visible('.drag-bloom') and dest.evaluate("b=>b.classList.contains('over-soil')")
        touch('Cancel' if cancel else 'End')
        # Chromium suppresses compatibility clicks immediately after the end of a fling.
        p.wait_for_timeout(360)
        assert not p.is_visible('.drag-bloom') and not p.locator('.over-soil, .lifting').count()
    def mouse_drag(a,b):
        p.mouse.move(*a)
        p.mouse.down()
        p.mouse.move(*b, steps=9)
        p.mouse.up()

    assert cells.count()==12 and flowers.count()==6
    touch_drag(flowers.nth(0),cells.nth(2))
    assert values()[2]=='0' and p.is_visible('.bee')
    mouse_drag(point(flowers.nth(4)),point(cells.nth(1)))
    assert values()[:3]==['','4','0'], values()
    touch_drag(cells.nth(2),cells.nth(1))
    assert values()[:3]==['','0','4'], values()
    assert p.evaluate("document.querySelector('progress').value")==2
    p.tap('.undo')
    assert values()[:3]==['','4','0'], values()
    touch_drag(cells.nth(1),cells.nth(0))
    assert values()[:3]==['4','','0'], values()
    touch_drag(cells.nth(2),cells.nth(0),True)
    mouse_drag(point(cells.nth(0)),(10,50))
    assert values()[:3]==['4','','0'], values()
    p.tap('.undo')
    assert values()[:3]==['','4','0'], values()
    p.tap('.ask-garden')
    request = p.locator('.wish-item')
    assert request.count()==3 and not p.is_visible('.butterfly')
    for i in range(3):
        name = request.nth(i).get_attribute('aria-label').removesuffix(' 심기')
        p.get_by_role('button', name=name, exact=True).tap()
        cells.nth(i+3).tap()
    assert p.is_visible('.butterfly') and not p.locator('.mission.achieved').count()
    cells.nth(6).press('Enter')
    assert p.locator('.mission.achieved').count()==1
    p.tap('.undo')
    cells.nth(6).tap()
    assert p.evaluate('stars.size')==1
    assert p.evaluate("!document.getAnimations().length && player.paused")
    p.tap('.reset')
    assert not any(values()) and p.is_disabled('.undo')
    print('Garden touch, mouse, keyboard, exchange, cancel, undo, wishes and award passed')

    p.evaluate("startShore(2)")
    p.locator('.spot').first.press('Enter')
    assert p.is_visible('.found-word strong')
    p.locator('.trail-go').first.press('Space')
    assert p.is_visible('.step-back')
    p.evaluate("""() => {
      const get=q=>document.querySelector(q), click=q=>get(q).click();
      function check(ok, hint) { if (!ok) throw Error(hint); }
      for (const age of ['little',0,1,2]) {
        startShore(age);
        for(const path of [[1,5,6,11],[1,5,9,10],[1,7,6,11],[1,7,8,10]]) {
          for (const [i,page] of path.entries()) {
            if(i)click('.trail-go[data-dest="'+page+'"]');
            check(+get('.journey').dataset.scene===page, 'page '+page);
            const buttons=document.querySelectorAll('.spot');
            check(buttons.length===(age==='little'||age===0?2:3),'spots');
            for (const button of buttons) {
              button.click();
              check(get('.found-word strong').textContent===button.ariaLabel,'label');
            }
          }
          click('.step-back');
          check(+get('.journey').dataset.scene===path[2], 'back');
          click('.trail-go');click('.new-path');
        }
      }
      for(const edition of [true,false]){
        readBook(1,book,edition);
        click('.forward');click('.continuous');
        const at=get('.count').textContent;
        click('.enter-journey');click('.trail-go');click('.trail-return');
        check(get('.count').textContent===at && get('.continuous').textContent.includes('이어 보기'),'resume');
      }
      openSketch('little','digits');
      check(document.querySelectorAll('.art-tabs button').length===2 && !get('.sketch-levels'),'little');
      openSketch(1,'lines');
      const done=new Set();
      for(const tab of ['lines','letters','syllables','roman','digits']){
        click('[data-tab="'+tab+'"]');
        for(const key of sketchGroups[tab][1]){
          const select=get('.sketch-select');
          select.value=key;
          select.dispatchEvent(new Event('change'));
          check(!get('.sketch-select').value.includes('undefined'),'selection');
          click('.hint-stroke');
          for(const d of sketchPaths[key]){
            check(get('.guide-stroke').getAttribute('d')===d,key);
            click('.tap-stroke');
          }
          check(get('.sketch-caption.complete') && get('.tap-stroke').disabled,key);
          done.add(key);
        }
      }
      check(done.size===122 && stars.size===1,'count');
      openSketch(0,'lines');
    }""")
    pad = p.locator('.sketch-pad')
    mouse_drag(point(pad,.18),point(pad,.82))
    assert p.is_visible('.sketch-caption.complete')
    p.tap('.undo-mark')
    assert not p.is_disabled('.tap-stroke')
    p.tap('[data-tab=free]')
    mouse_drag(point(pad,.25),point(pad,.65))
    assert 'L' in p.get_attribute('.ink path','d')
    p.tap('.stamps button:first-child')
    pad.tap()
    assert p.locator('.print-mark').count()==1
    p.tap('[data-tab=letters]')
    p.tap('[data-tab=free]')
    assert p.locator('.crayons [aria-pressed=true]').count()==1
    p.tap('.undo-mark')
    assert p.locator('.print-mark').count()==0 and p.locator('.ink path').count()==1
    p.tap('.wipe')
    assert p.locator('.ink path').count()==0
    print('Four routes per class, reading return, 122 tracing templates, free pen and stamps passed')

    for width,height in [(320,568),(390,844),(768,1024),(844,390),(1024,768)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.evaluate("""() => {
          const checks=[
            ()=>{startActivity(activities.find(a=>a.id==='bloom'),2,2);document.querySelector('.ask-garden').click()},
            ()=>startActivity(voyage,1,1),
            ()=>startActivity(activities.find(a=>a.id==='bounce'),1,1),
            ()=>startShore(2),
            ()=>openSketch(1,'free'),
            ()=>openSketch(1,'letters'),
            ()=>openSketch(1,'roman'),
            ()=>openLearningBoard('table',2),
            ()=>openLearningBoard('abcBoard',1)
          ];
          for(const show of checks){
            show();
            if(document.documentElement.scrollWidth>innerWidth)
              throw Error(show+' overflow '+innerWidth+' '+document.documentElement.scrollWidth);
            for(const b of app.querySelectorAll('button,select')){
              const r=b.getBoundingClientRect();
              if(r.width && Math.min(r.width,r.height)<43.9)
                throw Error(innerWidth+' '+show+' '+b.outerHTML.slice(0,90)+' '+r.width+' '+r.height);
            }
          }
        }""")
    assert not errors, errors
    print('Mobile through tablet, landscape, control sizes and muted playback passed')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        journey_return(browser,f'http://127.0.0.1:{server.server_port}/')
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
