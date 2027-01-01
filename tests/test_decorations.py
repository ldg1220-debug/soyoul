"""Compare actual touch input on two boards, then check two-tap moves and butterfly visits."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def exercise(p,kind,baseline=False):
    c=p.context.new_cdp_session(p)
    tools=p.locator('.palette button')
    cells=p.locator('.playfield button')
    def send(kind,*pts):
        c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[
            dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(pts)]))
    def center(button):
        box=button.bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']/2
    def values():
        return cells.evaluate_all('buttons=>buttons.map(b=>b.dataset.value)')
    def drag(a,b):
        send('Start',a)
        send('Move',b)
        send('End')
    errors=[]
    # A successful drop and the next tap deliberately have no pause between them.
    for mode in ['tap','jitter','restfirst','dragrest','snap','miss','cancel','drag','thenTap','dual']:
        p.evaluate('k=>startActivity(activities.find(a=>a.id===k),1,1)',kind)
        x,y=center(tools.nth(3))
        tx,ty=center(cells.first)
        edge=(3,300)
        if mode in ('restfirst','dragrest'):
            send('Start',edge)
            send('Start',edge,(x,y))
        else:
            send('Start',(x,y))
        if mode=='dual':send('Start',(x,y),center(tools.nth(4)))
        if mode=='jitter':send('Move',(x+15,y))
        if mode in ('drag','thenTap','cancel'):send('Move',(tx,ty))
        if mode in ('snap','miss'):send('Move',(cells.first.bounding_box()['x']-(6 if mode=='snap' else 32),ty))
        if mode=='dragrest':send('Move',edge,(tx,ty))
        send('Cancel' if mode=='cancel' else 'End')
        if mode=='thenTap':cells.nth(1).tap()
        selected=tools.evaluate_all("bs=>bs.findIndex(b=>b.ariaPressed==='true')")
        content=values()
        expected='3' if mode in ('dragrest','snap','drag','thenTap') else ''
        if selected!=(0 if mode in ('miss','cancel') else 3) or content!=[expected,'3' if mode=='thenTap' else '']+['']*10:
            errors.append((mode,selected,content))
        assert not p.locator('.piece-held,.over-soil,.carrying,.lifting').count()
    print(kind,10-len(errors),'of 10 contact patterns passed',errors,flush=True)
    if baseline:return
    assert not errors,errors
    assert p.is_disabled('.move-piece')
    for _ in range(2):drag(center(tools.nth(1)),(5,200))
    assert p.locator('.place-here').count()==1
    # On an empty space Chromium can start scrolling before pointerup.
    # A movement below our tap tolerance still commits exactly one action.
    x,y=center(cells.first)
    drag((x,y),(x,y-18))
    assert values()[0]=='3',values()
    assert not p.locator('.place-here').count()
    tools.nth(2).tap()
    cells.nth(1).tap()
    assert values()[:3]==['3','2','']
    p.tap('.move-piece')
    cells.first.tap()
    assert p.locator('.picked-up').count()==1
    cells.nth(1).tap()
    assert values()[:3]==['2','3','']
    assert p.inner_text('.goal-count')=='2 / 6'
    p.tap('.undo')
    assert values()[:3]==['3','2','']
    p.locator('.move-piece').press('Enter')
    cells.first.press('Space')
    cells.nth(2).press('Enter')
    assert values()[:3]==['','2','3']
    p.tap('.move-piece')
    cells.nth(1).tap()
    p.tap('.move-piece')
    assert not p.locator('.picked-up').count()
    assert values()[:3]==['','2','3']
    p.tap('.try-how')
    pick=p.locator('.demo-decorations [data-pick="1"]')
    drag(center(pick),center(p.locator('.demo-place')))
    p.wait_for_selector('.use-demo')
    p.tap('.repeat-demo')
    pick.tap()
    p.tap('.demo-place button')
    p.tap('.use-demo')
    assert values()[:3]==['','2','3']
    assert p.inner_text('.goal-count')=='2 / 6'
    assert p.evaluate('player.paused && !app.getAnimations({subtree:true}).length')
    print(kind,'tap, keyboard, exchange, undo, cancellation, hint and two practice paths passed',flush=True)


def walk(p):
    p.evaluate("startActivity(activities.find(a=>a.id==='bloom'),1,1)")
    p.tap('#sound')
    slots=p.locator('.playfield button')
    slots.nth(2).tap()
    p.tap('.move-piece')
    p.wait_for_function("player.src.endsWith('garden-lift.mp3') && !player.paused")
    slots.nth(2).tap()
    p.wait_for_function("player.src.endsWith('garden-place.mp3') && !player.paused")
    slots.nth(6).tap()
    assert slots.nth(6).get_attribute('data-value')=='0'
    p.tap('.garden-visit')
    p.wait_for_function("player.src.endsWith('garden-walk.mp3') && !player.paused")
    p.tap('.next-flower')
    p.wait_for_function("player.src.endsWith('garden-home.mp3') && !player.paused")
    p.tap('#sound')
    p.tap('.back-garden')
    p.tap('.undo')
    assert slots.nth(2).get_attribute('data-value')=='0'
    print('Four new guide clips, one-flower walk and undo on return passed',flush=True)
    for w,h in [(320,568),(390,844),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate("""()=>{
          const one=s=>app.querySelector(s), all=s=>[...app.querySelectorAll(s)];
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          function fit(){
            check(document.documentElement.scrollWidth<=innerWidth,'overflow');
            for(const b of all('button')){
              const r=b.getBoundingClientRect();
              if(r.width)check(r.width>=43.9&&r.height>=43.9&&r.left>=0&&r.right<=innerWidth,b.outerHTML.slice(0,100));
            }
          }
          const scenes=new Set();
          for(const age of [0,1,2])for(const level of [0,1,2])for(const id of ['bloom','cake']){
            startActivity(activities.find(a=>a.id===id),age,level);
            const cells=all('.playfield button'),tools=all('.palette button');
            one(id==='bloom'?'.ask-garden':'.request-cake').click();
            fit();
            const boxes=[...cells,...tools].map(b=>b.getBoundingClientRect());
            const height=Math.max(...boxes.map(r=>r.bottom))-Math.min(...boxes.map(r=>r.top));
            check(height<=innerHeight,'cannot reach all '+id+' destinations '+height);
            if(id==='cake')continue;
            check(one('.garden-visit').disabled,'walk before planting');
            const sky=one('.garden-sky').innerHTML;
            if(!level)scenes.add(sky);
            else check(scenes.has(sky),'theme changed with level');
            for(let i=0;i<cells.length;i++){
              tools[i%6].click();cells[i].click();
            }
            const state=()=>JSON.stringify([cells.map(b=>[b.dataset.value,b.ariaLabel]),stars.size,
              one('.goal-count').textContent,one('.garden-wish').textContent,localStorage]);
            const before=state();
            one('.garden-visit').click();
            fit();
            for(const i of [1,1,0]){
              cells[i].click();
              check(cells[i].classList.contains('perched'),'perch');
              check(all('.visited').length===(i===1?1:2),'double count');
            }
            for(let i=2;i<cells.length;i++)one('.next-flower').click();
            check(all('.visited').length===cells.length&&one('.walk-note').textContent.includes('모두'),'end');
            one('.next-flower').click();
            check(!one('.visited,.walking-friend'),'replay');
            one('.back-garden').click();
            check(state()===before && player.paused,'garden changed');
          }
          check(scenes.size===3,'class scenes');
        }""")
        print(w,h,'boards, tray, classroom scenes, walks and exact return passed',flush=True)


if __name__=='__main__':
    before=len(sys.argv)>1
    directory=sys.argv[1] if before else root
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(directory))) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(has_touch=True,viewport={'width':390,'height':844},reduced_motion='reduce')
        page.set_default_timeout(7500)
        issues=[]
        page.on('pageerror',lambda e:issues.append(str(e)))
        page.goto('http://127.0.0.1:%d/'%server.server_port)
        page.evaluate('document.fonts.ready')
        page.tap('#sound')
        for game in ['bloom','cake']:
            exercise(page,game,before)
        if not before:walk(page)
        assert not issues,issues
        browser.close()
        server.shutdown()
