"""Unscored play, picture decks, optional search and actual pointer gestures."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(12000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    client=page.context.new_cdp_session(page)
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>[...document.querySelectorAll(s)];
      window.count=()=>all('.orchard .unpack').length;
    }""")
    def center(selector):
        box=page.locator(selector).bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']/2

    def drag(selector,kind='touch',target='.orchard .basket',interrupt=None):
        x,y=center(selector)
        dx,dy=center(target)
        def send(event,x,y):
            if kind=='touch':
                points=[] if event in ('End','Cancel') else [dict(x=x,y=y)]
                client.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=points))
            else:
                t={'Start':'mousePressed','Move':'mouseMoved','End':'mouseReleased'}[event]
                client.send('Input.dispatchMouseEvent',dict(type=t,pointerType=kind,x=x,y=y,
                    button='left',buttons=int(event!='End'),clickCount=int(event!='Move')))
        send('Start',x,y)
        for step in range(1,6):
            send('Move',x+(dx-x)*step/5,y+(dy-y)*step/5)
        page.wait_for_selector('.carry-fruit:not(:empty)',timeout=1500)
        if interrupt=='blur':
            page.evaluate("window.dispatchEvent(new Event('blur'))")
        if interrupt=='rotate':
            page.evaluate("window.dispatchEvent(new Event('resize'))")
        if interrupt=='pause':
            page.evaluate("one('#rest').click()")
        send('Cancel' if interrupt=='cancel' else 'End',dx,dy)
        if interrupt=='pause':
            page.wait_for_timeout(380)
            page.locator('#rest-panel .primary').press('Enter')
        page.wait_for_selector('#rest-panel',state='hidden')
        assert not page.is_visible('.carry-fruit:not(:empty)')

    page.tap('#age-little')
    page.tap('.card.fruit')
    page.tap('.little-size button:last-child')
    page.wait_for_function("!player.paused && player.src.endsWith('little-carry.mp3')")
    prior=page.evaluate('stopAudio(); app.innerHTML')
    page.tap('.try-how')
    for kind in ['pen','mouse','touch']:
        if kind!='pen':
            page.tap('.repeat-demo')
        drag('#tutorial [data-pick]',kind,target='#tutorial .basket')
        assert page.is_visible('#tutorial .unpack[data-pick]')
        page.tap('#tutorial .unpack')
    page.tap('.use-demo')
    assert prior==page.evaluate('app.innerHTML')
    start='.harvest:first-child'
    drag(start,target='.harvest:last-child')
    for reason,kind in [('pause','pen'),('cancel','touch'),('blur','mouse'),('rotate','touch')]:
        drag(start,kind,interrupt=reason)
        assert page.evaluate('count()===0 && !one(".picked")')
    print('Tutorial drag and undo, miss, pause, cancel, blur and resize passed')
    drag(start)
    page.wait_for_timeout(400)
    page.tap('.unpack')
    page.wait_for_function('count()===0')
    page.tap(start)
    assert page.evaluate('count()===1 && one(".harvest").disabled')
    drag('.harvest:last-child','pen')
    assert page.evaluate('count()===2')
    page.locator('.harvest:enabled').press('Enter')
    assert page.evaluate('count()===3 && !one(".again").hidden && document.activeElement.matches(".unpack")')
    page.keyboard.press('Space')
    assert page.evaluate('count()===2 && one(".again").hidden && document.activeElement.matches(".harvest:enabled")')
    drag('.harvest:enabled','mouse')
    assert page.evaluate('count()===3 && !one(".again").hidden')
    print('Tap alternative, touch, pen, keyboard focus return and mouse passed')
    page.tap('.more')
    page.tap('.card.peek')
    page.tap('.little-size button:last-child')
    page.wait_for_function("!player.paused && player.src.endsWith('little-door.mp3')")
    page.tap('.cabin:first-child')
    assert page.evaluate('one(".found").getAnimations({subtree:true}).length>=1')
    page.tap('.cabin:first-child')
    page.wait_for_function("!player.paused && player.src.endsWith(one('.prompt').dataset.line+'.mp3')")
    page.evaluate('all(".hiding").forEach(b=>b.click())')
    names=page.evaluate('all(".cabin [role=img]").map(b=>b.ariaLabel)')
    seen=set()
    for turn in range(3):
        page.tap('.seek')
        wanted=page.get_attribute('.prompt [role=img]','aria-label')
        index=names.index(wanted)
        seen.add(wanted)
        assert page.locator('.cabin [role=img]').count()==0
        if not turn:
            page.wait_for_function("!player.paused && player.src.endsWith('little-where.mp3')")
        page.locator('.cabin').nth((index+1)%3).tap()
        assert page.get_attribute('.prompt [role=img]','aria-label')==wanted
        page.tap('#rest')
        page.locator('#rest-panel .primary').press('Enter')
        page.wait_for_selector('#rest-panel',state='hidden')
        assert page.locator('.cabin.hiding').count()==2
        page.locator('.cabin').nth(index).tap()
        assert page.get_attribute('.prompt','data-line')=='little-here'
        page.tap('.hiding')
        assert names==page.evaluate('all(".cabin [role=img]").map(b=>b.ariaLabel)')
    assert len(seen)==3
    print('Find all three by picture and voice after other choices, pause and resume passed')
    page.tap('#sound')
    result=page.evaluate("""()=>{
      let state=71;
      const random=Math.random;
      Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
      let total=0;
      for(const item of [...littleMenu.fun,littleMenu.learn[0]]){
        const seen=new Set();
        let previous=[];
        for(let turn=0;turn<3000;turn++){
          const n=item.id==='meet'?2:1+Math.floor(Math.random()*3);
          const round=takeQuestions('little-'+item.id,item.pool,n,undefined,0,3);
          if(new Set(round).size!==n || round.some(id=>previous.includes(id)))throw Error(item.id+' '+turn);
          for(const id of round) {
            const {word,sound}=picnicWord(id);
            if(!word || !sound || !studyImage(id).includes('aria-label="'+word+'"'))throw Error('picture '+id);
            seen.add(word);
          }
          previous=round;
          total++;
        }
        if(seen.size!==item.pool.length)throw Error('missing pictures');
      }
      Math.random=random;
      return total;
    }""")
    print(result,'mixed-size rounds with no duplicate within or across adjacent rounds')
    for label in ('app','system'):
        page.emulate_media(reduced_motion='no-preference' if label=='app' else 'reduce')
        page.evaluate("x=>document.body.classList.toggle('calm',x)",label=='app')
        if label=='system':
            page.tap('#sound')
        for width,height in [(320,568),(360,640),(390,844),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.evaluate("""()=>{
              const check=(ok,msg)=>{if(!ok)throw Error([innerWidth,msg,one('h1').textContent].join(' '))};
              function layout(scope){
                const r=scope.getBoundingClientRect();
                const bottom=scope===app?innerHeight:r.bottom;
                check(document.documentElement.scrollWidth<=innerWidth,'horizontal overflow');
                check(!scope.getAnimations({subtree:true}).length,'motion');
                for(const b of scope.querySelectorAll('button,.basket,[role=img]')){
                  if(!b.offsetWidth && b.matches('button'))continue;
                  const size=b.matches('button')?44:31;
                  const box=b.getBoundingClientRect();
                  check(Math.min(b.offsetWidth,b.offsetHeight)>=size && box.bottom<=bottom+1 && box.top>=0,
                    [b.outerHTML.slice(0,88),b.offsetWidth,b.offsetHeight,box.top,box.bottom,bottom].join(' '));
                }
              }
              const click=s=>one(s).click();
              for(const item of littleMenu.fun){
                for(let n=1;n<=3;n++){
                  playLittle(item,n);
                  layout(app);
                  if(n===1){
                    click('.try-how');
                    layout(tutorial);
                    click('#tutorial [data-pick]');
                    layout(tutorial);
                    click('.close-how');
                  }
                  all('.little-token').forEach(b=>b.click());
                  layout(app);
                  if(item.id==='peek' && n>1){
                    click('.seek');
                    layout(app);
                    all('.little-token').forEach(b=>b.click());
                    layout(app);
                  }
                  if(item.id==='fruit'){
                    all('.unpack').forEach(b=>b.click());
                    check(!count() && one('.again').hidden,'undo');
                  }
                  if(!soundOn)check(player.paused && messagePlayer.paused,'muted');
                }
              }
              stopAudio();
            }""")
    assert page.evaluate('!localStorage.length && !earned.size && !stars.size')
    assert not errors,errors
    print('9 viewports, both motion settings, mute, 44px controls, visible artwork and no scores or storage passed')
    page.close()
if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/'%server.server_port)
        browser.close()
        server.shutdown()
