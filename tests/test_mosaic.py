"""Drawing with interrupted input, step hints, artwork walks and small screens."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(8000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('#age-2')
    page.tap('.card.pixels')
    tray=page.locator('.palette button')
    cells=page.locator('.playfield button')
    cdp=page.context.new_cdp_session(page)

    def voice(name):
        page.wait_for_function("name=>!player.paused && player.src.endsWith(name+'.mp3')",arg=name)

    def center(loc):
        box=loc.bounding_box()
        return {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}

    def drag(a,b,pen=False,cancel=False):
        start,end=center(a),center(b)
        if pen:
            for action,pos in [('Pressed',start),('Moved',end),('Released',end)]:
                cdp.send('Input.dispatchMouseEvent',dict(type='mouse'+action,button='left',
                         buttons=int(action!='Released'),pointerType='pen',**pos))
                page.wait_for_timeout(65)
        else:
            for action,pts in [('Start',[start]),('Move',[end]),('Cancel' if cancel else 'End',[])]:
                cdp.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=pts))
                page.wait_for_timeout(65)

    def state():
        return cells.evaluate_all('bs=>bs.map(b=>b.dataset.value)')

    assert page.is_disabled('.art-trip')
    page.locator('.playfield').scroll_into_view_if_needed()
    tray.nth(4).tap()
    voice('mosaic-ink-4')
    blue=page.evaluate('drawingInks[4]')
    drag(cells.first,cells.nth(5))
    assert state()==[blue]*6+['']*30,state()
    page.tap('.undo')
    assert not any(state()) and page.is_disabled('.art-trip')
    page.tap('.redo')
    rect=page.locator('.playfield')
    rect.evaluate("b=>b.scrollIntoView({block:'center'})")
    drag(cells.first,cells.last,pen=True)
    expected=[blue if i<6 or i%7==0 else '' for i in range(36)]
    assert state()==expected,state()
    drag(cells.nth(30),cells.nth(35),cancel=True)
    assert state()==expected
    # Start a line and interrupt it with the rest dialog.
    cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[center(cells.nth(30))]))
    page.wait_for_function("!!document.querySelector('.playfield button:nth-child(31)').dataset.value")
    page.evaluate("openRest()")
    cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    assert state()==expected
    page.tap('.reflect')
    cells.nth(30).focus()
    page.keyboard.press('ArrowRight')
    page.keyboard.press('Space')
    assert state()[30:]==['',blue,'','',blue,blue]
    page.tap('.reset')
    page.tap('.keep-art')
    assert sum(map(bool,state()))==13
    page.tap('.reset')
    page.tap('.clear-art')
    assert not any(state()) and page.is_disabled('.done')
    page.tap('.undo')
    assert sum(map(bool,state()))==13
    page.tap('.art-model')
    assert page.get_attribute('.reflect','aria-pressed')=='false'
    page.tap('.art-preview')
    assert page.locator('.art-sample .pixel-picture rect').count()==page.locator('.art-preview rect').count()
    page.keyboard.press('Escape')
    assert page.evaluate("document.activeElement.matches('.art-preview') && player.paused")
    # Use a model with an empty top left cell. Its first hint must erase the blue cell.
    page.evaluate('''()=>{
        const el=s=>document.querySelector(s);
        for(let n=0;n<6;n++){
            const name=el('.art-preview').textContent;
            if(mosaics[2].find(row=>row[0]===name)[1][0]==='.')return;
            el('.art-next').click();
        }
        throw Error('no model with an empty first cell');
    }''')
    page.tap('.art-step')
    assert tray.nth(7).get_attribute('aria-pressed')=='true'
    page.wait_for_function("!player.paused && player.src.includes('mosaic-ink-')")
    assert page.evaluate("document.activeElement.matches('.art-here')")
    page.tap('#sound')
    page.tap('.art-next')
    assert tray.nth(4).get_attribute('aria-pressed')=='true'
    page.tap('.art-step')
    assert sum(map(bool,state()))==13
    page.tap('.art-trip')
    assert page.locator('.art-sprite rect').count()==13
    assert not page.is_visible('.art-walk .listen')
    assert page.evaluate("""!document.querySelector('.art-walk').getAnimations({subtree:true}).length
        && !document.querySelector('.pixel-landscape').checkVisibility({visibilityProperty:true})
        && player.paused""")
    scenes=set()
    for n in range(3):
        scenes.add(page.inner_html('.pixel-landscape'))
        assert page.locator('.spark').count()==3
        page.keyboard.press('ArrowLeft')
        assert page.locator('.walk-stop').nth(1).get_attribute('aria-current')=='true'
        for _ in range(3):
            if page.locator('.spark').count():
                page.locator('.spark').first.tap()
        assert '다 모았어요' in page.inner_text('.walk-progress')
        page.tap('.walk-new')
    assert len(scenes)==3
    page.tap('.walk-end')
    assert page.evaluate("document.activeElement.matches('.art-trip') && player.paused && !stars.size")
    page.tap('.undo')
    assert state()==expected
    # Release just short of the goal. A canceled gesture must not earn a star.
    page.evaluate("""()=>{
      const hit=s=>document.querySelector(s).click();
      hit('.art-model');
      if(document.querySelector('.palette').children[4].getAttribute('aria-pressed')!=='true')
        throw Error('hint replaced child’s choice');
      const bs=Array.from(document.querySelectorAll('.playfield button'));
      bs.filter(b=>!b.dataset.value).slice(0,4).forEach(b=>b.click());
    }""")
    assert sum(map(bool,state()))==15
    rect.evaluate("b=>b.scrollIntoView({block:'center'})")
    drag(cells.nth(30),cells.nth(35),cancel=True)
    assert sum(map(bool,state()))==15 and page.evaluate('!stars.size')
    cells.nth(30).tap()
    assert page.evaluate("stars.has('pixels-2')")
    for w,h in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          const game=activities.find(g=>g.id==='pixels');
          const hit=s=>document.querySelector(s).click();
          function verify(part) {
            if(document.body.scrollWidth>innerWidth)throw Error('overflow '+innerWidth+' '+part);
            for(const b of document.querySelectorAll(part+' button')) {
              const r=b.getBoundingClientRect();
              if(!r.width)continue;
              if(r.width<43.95||r.height<43.95||r.left<-.5||r.right>innerWidth+.5)
                throw Error([innerWidth,part,b.outerHTML.slice(0,100),JSON.stringify(r)].join(' '));
            }
          }
          for(let age=0; age<3; age++)for(let level=0; level<3; level++) {
            startActivity(game,age,level);
            hit('.art-model');
            verify('.pixels-room');
            hit('.art-preview');verify('.art-sample');hit('.close-sample');
            hit('.art-step');hit('.art-here');
            hit('.art-trip');verify('.art-walk');hit('.walk-end');
          }
        }""")
    results=page.evaluate("""()=>{
      const game=activities.find(g=>g.id==='pixels');
      const el=s=>document.querySelector(s),hit=s=>el(s).click();
      const names=new Set();
      let steps=0;
      for(let l=0;l<3;l++){
        courseDecks.delete('pattern-'+l);
        startActivity(game,l,l);
        hit('.art-model');
        let prior;
        for(let i=0;i<12;i++){
          const title=el('.art-preview').textContent;
          if(title===prior || (i<6&&names.has(title)))throw Error('repeat '+title);
          prior=title;
          names.add(title);
          if(i<6){
            const values=mosaics[l].find(([name])=>name===title).slice(1).join('');
            if(values.length!==(4+l)**2 || !/^[.0-6]+$/.test(values))throw Error('bad pattern');
            for(let j=0;j<36&&!el('.art-step').disabled;j++){
              hit('.art-step');hit('.art-here');steps++;
            }
            const actual=[...document.querySelectorAll('.playfield button')]
              .map(b=>b.dataset.value?drawingInks.indexOf(b.dataset.value):'.').join('');
            if(!el('.art-step').disabled || actual!==values)throw Error('pattern '+title+' '+actual);
          }
          hit('.art-next');
        }
      }
      return [names.size,steps,stars.size,player.paused];
    }""")
    assert results[0]==18 and results[2:]==[3,True],results
    assert not errors,errors
    print('18 pictures,',results[1],'assisted steps, 54 layouts, touch/pen/cancel, keyboard, audio and 3 walks passed')
    page.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
