"""Finding a picture should neither start the activity nor lose a place in a long list."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


SIZES = [(320,568),(390,844),(545,320),(568,320),(640,360),(844,390),(768,1024),(1024,768)]


def check(browser,url):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(10000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.tap('#mode-tale')
    p.tap('#shelf-full')
    p.tap('.group .read')
    p.wait_for_function('!player.paused')
    p.tap('.find-grid')
    assert p.evaluate("player.paused && !document.querySelector('.title-preview')")
    p.tap('.grid-heading .listen')
    p.wait_for_function("!player.paused && player.src.endsWith('/choose-grid.mp3')")
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.matches('.find-grid') && player.paused && !recent.length")
    p.keyboard.press('Enter')
    p.locator('.grid-items button').first.focus()
    for key,i in [('ArrowDown',3),('ArrowRight',4),('ArrowUp',1),('ArrowLeft',0),('End',24),('Home',0),('End',24)]:
        p.keyboard.press(key)
        assert p.evaluate("[...document.querySelectorAll('.grid-items button')].indexOf(document.activeElement)")==i
    p.keyboard.press('Enter')
    assert p.evaluate("document.activeElement.matches('.menu-choice:last-child .card') && !recent.length")
    p.keyboard.press('Enter')
    p.tap('.forward')
    p.tap('#home')
    p.wait_for_selector('.pinned .shelf-top')
    assert p.evaluate("document.activeElement.matches('.menu-choice:last-child .card') && readingPlace.index===1")
    p.tap('.shelf-top')
    assert p.evaluate("!scrollY && document.activeElement.matches('h1')")
    p.tap('.change-shelf')
    p.tap('#mode-learn')
    p.tap('#support-english')
    p.tap('.find-grid')
    p.get_by_role('button',name='알파벳 우체국',exact=True).tap()
    p.tap('.cover-pick:has(.located) .listen')
    p.wait_for_function("!player.paused && player.src.endsWith('/choose-post.mp3')")
    p.tap('.cover-pick:has(.located) .rehearse')
    assert p.evaluate("tutorial.open && !courseDecks.size && recent.length===1")
    p.tap('.close-how')
    p.tap('.located')
    assert p.is_visible('.post-game')
    p.tap('#home')
    assert p.evaluate("document.activeElement.dataset.line==='choose-post' && chooser.page===1")
    p.tap('#age-2')
    assert p.evaluate("!readingPlace && !chooser.page && !document.querySelector('.located') && !recent.length")
    p.tap('#sound')
    print('Title interruption, voice, keyboard, book return, post rehearsal, launch and class reset passed.')
    assert not errors,errors

    # Verify the visible portion, including a long title. A compressed grid can
    # keep each illustration the right size while hiding the words below it.
    p.evaluate("""()=>{
      window.gridTest={
        el:s=>document.querySelector(s), all:s=>[...document.querySelectorAll(s)],
        click:s=>document.querySelector(s).click(),
        check:(ok,msg)=>{if(!ok)throw Error(JSON.stringify([msg,innerWidth,innerHeight,filters,chooser.page]))}
      };
    }""")
    for w,h in SIZES:
        p.set_viewport_size(dict(width=w,height=h))
        result=p.evaluate("""()=>{
          const {el,all,check,click}=gridTest;
          filters.mode='tale';filters.shelf='full';chooser.paired=false;showHome();
          click('.find-grid');
          const buttons=all('.grid-items button');
          const list=el('.grid-items');
          check(buttons.length===25 && !el('.picture-grid .listen').offsetWidth,'muted grid');
          for(const b of all('.picture-grid button')){
            const r=b.getBoundingClientRect();
            if(!r.width)continue;
            check(r.width>=44 && r.height>=44 && b.scrollWidth<=b.clientWidth+1 &&
              b.scrollHeight<=b.clientHeight+1, [b.innerText,r.width,r.height,b.scrollHeight,b.clientHeight]);
            if(!list.contains(b))check(r.top>=0 && r.bottom<=innerHeight,'offscreen control');
          }
          check(list.scrollWidth<=list.clientWidth && document.documentElement.scrollWidth<=innerWidth,'width');
          const seen=new Set();
          function inspect(){
            const {top,bottom}=list.getBoundingClientRect();
            for(const [i,b] of buttons.entries()){
              const r=b.getBoundingClientRect();
              if(r.top<top-1 || r.bottom>bottom+1)continue;
              const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              check(b.contains(target),['obscured',b.innerText]);
              seen.add(i);
            }
          }
          function scan(dir){
            const arrow=el('.grid-'+dir);
            let n=0;
            inspect();
            while(arrow.offsetWidth && arrow.ariaDisabled!=='true' && n++<25){
              arrow.click();inspect();
            }
            check(seen.size===25 && n<25,[dir,seen.size,n,list.clientHeight]);
            seen.clear();
            return n;
          }
          const down=scan('down'),up=scan('up');
          check(!list.scrollTop,'return to first row');
          check(!app.getAnimations({subtree:true}).some(a=>a.playState==='running'),'motion');
          click('.exit-grid');
          check(!recent.length && !localStorage.length && !stars.size && !earned.size && player.paused,'side effects');
          return {down,up};
        }""")
        p.tap('.find-grid')
        p.locator('.grid-items button').last.tap()
        last=p.locator('.card.located')
        before=last.bounding_box()
        # Use a real viewport coordinate. Locator.tap can scroll by the CSS
        # scroll-margin just before tapping an already visible card.
        p.touchscreen.tap(before['x']+before['width']/2,before['y']+before['height']/2)
        p.tap('.forward')
        p.tap('#home')
        p.wait_for_selector('.pinned .shelf-top')
        after=last.bounding_box()
        assert abs(before['y']-after['y'])<2,(w,before,after)
        assert p.evaluate("""()=>{
          const b=document.activeElement, r=b.getBoundingClientRect();
          return b.matches('.menu-choice:last-child .card') && r.top>=document.querySelector('.pinned').getBoundingClientRect().bottom &&
            r.bottom<=innerHeight+1 && b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }"""),(w,h,after)
        p.tap('.shelf-top')
        p.tap('.change-shelf')
        p.tap('.find-grid')
        p.locator('.grid-items button').last.tap()
        assert p.evaluate("chooser.page===12 && document.activeElement.matches('.start-pick.located')")
        p.tap('.start-pick.located')
        p.tap('#home')
        assert p.evaluate("chooser.page===12 && document.activeElement.matches('.start-pick.located')")
        p.evaluate("forgetRecent()")
        print(w,h,'25 titles in both directions',result,'last cover top',round(after['y'],1),'paired return 13/13')
        assert not errors,errors

    p.set_viewport_size(dict(width=390,height=844))
    counts=p.evaluate("""()=>{
      const {el,all,check,click}=gridTest;
      let groups=0,targets=0;
      // Starting the post game above intentionally drew three words. The
      // finder must preserve even an existing, partly used question deck.
      check(courseDecks.has('post-1'),'post deck after real launch');
      const decks=JSON.stringify([...courseDecks]);
      // Use actual filters and cover data. Full shelves and two-at-a-time
      // menus can have different orders and include non-card launchers.
      for(const paired of [true,false]){
        chooser.paired=paired;showHome();
        for(const age of ['little',0,1,2]){
          click('#age-'+age);
          for(const mode of ['fun','learn','chat','tale']){
            click('#mode-'+mode);
            const tabs=all('.support-tabs button,.shelf-tabs button');
            for(const tab of tabs.length?tabs:[null]){
              if(tab)click('#'+tab.id);
              for(const find of all('.find-grid')){
                if(!find.offsetWidth)continue;
                groups++;
                find.click();
                const tiles=all('.grid-items button');
                const titles=tiles.map(b=>b.lastChild.textContent.trim());
                for(const b of tiles){
                  const art=b.firstElementChild;
                  check(art.firstElementChild?.getBoundingClientRect().width>40 && art.offsetHeight>40,'art '+b.innerText);
                  check(b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1,'text '+b.innerText);
                }
                click('.exit-grid');
                for(const [i,title] of titles.entries()){
                  find.click();
                  all('.grid-items button')[i].click();
                  const card=document.activeElement;
                  const text=paired?card.querySelector('.pick-title').lastChild.textContent:card.parentElement.dataset.title;
                  check(card.matches('.located') && text===title,[title,text]);
                  check(!el('.picture-grid') && !chooser.returnTo,'stale menu');
                  targets++;
                }
              }
            }
          }
        }
      }
      check(JSON.stringify([...courseDecks])===decks,'changed question deck');
      check(!recent.length && !readingPlace && !stars.size && !earned.size &&
        !nextForestScene.size && !localStorage.length && player.paused && messagePlayer.paused,'visit or storage');
      return {groups,targets};
    }""")
    assert not errors,errors
    print(counts,'picture indexes and selections. No starts, awards, questions, speech or storage.')
    p.reload()
    p.wait_for_selector('.menu-choice')
    assert p.evaluate('!chooser.paired && !chooser.returnTo && !readingPlace && !document.querySelector(".located")')
    # Rotate with an open dialog. A pen should select a card only, without
    # triggering the button directly underneath it when the dialog closes.
    p.set_viewport_size(dict(width=320,height=568))
    p.tap('#mode-tale')
    p.tap('#shelf-full')
    p.tap('.find-grid')
    p.tap('.grid-down')
    p.set_viewport_size(dict(width=768,height=1024))
    p.wait_for_selector('.grid-scroll',state='hidden')
    p.set_viewport_size(dict(width=568,height=320))
    p.wait_for_selector('.grid-down')
    p.tap('.grid-down')
    device=p.context.new_cdp_session(p)
    p.evaluate("document.addEventListener('pointerdown',e=>window.kind=e.pointerType,{once:true})")
    target=p.evaluate('''()=>{
      const {top,bottom}=document.querySelector('.grid-items').getBoundingClientRect();
      const b=[...document.querySelectorAll('.grid-items button')].find(item=>{
        const r=item.getBoundingClientRect();
        return r.top>top && r.bottom<bottom;
      });
      const r=b.getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2,b.lastChild.textContent.trim()];
    }''')
    for event in ('Pressed','Released'):
        device.send('Input.dispatchMouseEvent',dict(type='mouse'+event,button='left',clickCount=1,
          buttons=int(event=='Pressed'),pointerType='pen',x=target[0],y=target[1]))
    p.wait_for_selector('.card.located')
    assert p.evaluate('''title=>kind==='pen' && !recent.length && !document.querySelector('.reader') &&
        document.activeElement.parentElement.dataset.title===title''',target[2])
    assert not errors,errors
    print('Portrait to tablet to landscape, hidden arrows, pen, no accidental start passed.')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
        browser.close()
        server.shutdown()
