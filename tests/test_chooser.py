"""Exercise paired choices without starting lessons, then use the real launchers."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, url):
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('response',lambda res:errors.append(res.url) if res.status>=400 else None)
    page.set_default_timeout(10000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('.menu-choice:has(.cake) .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('/cake.mp3')")
    assert page.is_visible('.cake.speaking') and page.evaluate('!recent.length')
    page.tap('.menu-choice:has(.cake) .listen')
    assert page.evaluate('player.paused')
    page.tap('#mode-tale')
    page.tap('#shelf-full')
    page.tap('.group .read')
    page.wait_for_function('!player.paused && document.querySelector(".speaking")')
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
    page.wait_for_selector('.title-preview:not([hidden])')
    assert page.evaluate('''document.querySelector('.current-name').textContent===
      document.querySelector('.speaking .caption > span').lastChild.textContent.trim()''')
    page.tap('.show-title')
    assert page.evaluate("""!document.querySelector('.title-preview') && player.paused &&
       document.activeElement.matches('.card') && document.activeElement.getBoundingClientRect().top>=0""")
    page.tap('.group .read')
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
    page.tap('.stop-title')
    assert page.evaluate('!document.querySelector(".title-preview") && player.paused')
    page.tap('#mode-fun')
    page.tap('.change-shelf')
    page.wait_for_function("!player.paused && player.src.endsWith('choose-pair.mp3')")
    page.tap('.cover-pick:first-child .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('/cake.mp3')")
    page.tap('.later')
    assert page.evaluate("player.paused && !recent.length && chooser.page===1")
    page.tap('.earlier')
    page.tap('.cover-pick:first-child .rehearse')
    page.wait_for_function("!player.paused && player.src.endsWith('how-topping.mp3')")
    page.keyboard.press('Escape')
    assert page.evaluate('player.paused && document.activeElement.matches(".rehearse")')
    page.tap('#sound')
    print('Individual titles, offscreen title, locate, stop, practice audio and focus passed',flush=True)

    # Controls that simulate many turns should not use any actual delays.
    page.evaluate("""()=>{
      window.shelfChecks={
        el:s=>document.querySelector(s), all:s=>[...document.querySelectorAll(s)],
        check:(ok,msg)=>{if(!ok)throw Error(JSON.stringify([msg,filters,chooser.page,innerWidth]))},
        click:s=>document.querySelector(s).click(),
      };
    }""")
    keys=[f.stem for f in (ROOT/'prototype/assets/voice').glob('*.mp3')]
    result=page.evaluate("""keys=>{
      const {el,all,check,click}=shelfChecks;
      const available=new Set(keys);
      let rehearsals=0,turns=0;
      const ids=new Set();
      for(const age of ['little',0,1,2]){
        click('#age-'+age);
        for(const mode of ['fun','learn','chat','tale']){
          click('#mode-'+mode);
          const tabs=all('.support-tabs button,.shelf-tabs button');
          for(const t of tabs.length?tabs:[null]){
            if(t)click('#'+t.id);
            const seen=new Set();
            do{
              const options=all('.cover-pick');
              check(options.length>0 && options.length<=2,'at most two choices');
              for(const box of options){
                const id=box.querySelector('.start-pick').dataset.line;
                const sound=box.querySelector('.listen');
                const coverArt=box.querySelector('.cover-badge .sticker,.cover-badge .abc-picture');
                if(coverArt)check(coverArt.clientWidth>=44 && coverArt.clientHeight>=44,'empty writing cover');
                check(!sound.offsetWidth && sound.dataset.play.split(' ').every(k=>available.has(k)),id+' muted/voice');
                check(!seen.has(id),'duplicate '+id);
                seen.add(id); ids.add(id);
                box.querySelector('.rehearse').click();
                check(tutorial.open,'practice '+id);
                let steps=0;
                while(!el('.use-demo') && steps++<6){
                  check(el('.demo-line p').textContent && el('.demo-board [data-pick]'),'no step '+id);
                  if(id==='times')check(all('.apple-set').length===2 && all('.apple-set .sticker').length===4,'two pairs');
                  click('.demo-board [data-pick]');
                }
                check(el('.use-demo')?.innerText.includes('직접 해 보기'),'end '+id);
                click('.repeat-demo');
                check(el('.demo-board [data-pick]'),'replay '+id);
                click('.close-how');
                rehearsals++;
              }
              turns++;
              if(el('.later').ariaDisabled==='true')break;
              click('.later');
            }while(true);
            check(seen.size===all('.cover-pick').length+chooser.page*2,'coverage');
            if(age==='little'){
              for(const item of littleMenu[mode])check(seen.has(item.id),item.id);
              check(![...activities,...classics].some(item=>seen.has(item.id)),'shared play only');
            }else if(mode==='fun'){
              check(seen.has(reefGames[age].intro),'missing sea activity');
              check(playground.flat().every(item=>seen.has(item.id)) && seen.has('voyage') && seen.has('choose-pond'),'all play');
            }else if(mode==='tale' && ['short','full'].includes(filters.shelf)){
              check(seen.size===25 && [...classics,book].every(item=>seen.has(item.id)), 'all tales');
            }else if(mode==='learn' && filters.support==='both'){
              check(games.every(item=>seen.has(item.id)) && seen.has('choose-market') && seen.has('choose-post'),'all learning');
            }else if(mode==='learn' && filters.support==='english'){
              check(['choose-post','choose-abc','choose-write'].every(id=>seen.has(id)),'English activities');
            }
          }
        }
      }
      check(!recent.length && !stars.size && !earned.size && !readingPlace && !courseDecks.size &&
        !nextForestScene.size && !localStorage.length && player.paused && messagePlayer.paused,'rehearsal leaked');
      return {rehearsals,turns,ids:ids.size};
    }""",keys)
    print('No visit, game, turn, reward, speech or storage after muted practice',result,flush=True)
    assert not errors,errors

    for width,height in [(320,568),(390,844),(545,320),(568,320),(640,360),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        result=page.evaluate("""()=>{
          const {el,all,check,click}=shelfChecks;
          // Show the audio controls without actually starting the titles.
          let total=0, maxBottom=0;
          for(const age of ['little',0,1,2]){
            click('#age-'+age);
            for(const mode of ['fun','learn','chat','tale']){
              click('#mode-'+mode);
              if(mode==='learn' && age!=='little') click('#support-both');
              if(mode==='tale' && age!=='little') click('#shelf-full');
              do {
                document.body.classList.remove('muted');
                for(const b of all('.library button')){
                  if(!b.offsetWidth)continue;
                  const r=b.getBoundingClientRect();
                  check(r.width>=43.95 && r.height>=43.95 && b.scrollWidth<=b.clientWidth+1,
                     [b.className,b.innerText,r.width,r.height,b.scrollWidth,b.clientWidth]);
                  maxBottom=Math.max(maxBottom,r.bottom+scrollY);
                }
                check(document.documentElement.scrollWidth<=innerWidth,'overflow');
                check(!app.getAnimations({subtree:true}).some(a=>a.playState==='running'),'motion');
                for(const img of all('.cover-drawing'))check(img.clientWidth>70 && img.firstElementChild.offsetWidth!==0,'missing cover');
                total++;
                if(el('.later').ariaDisabled==='true')break;
                click('.later');
              }while(true);
            }
          }
          document.body.classList.add('muted');
          return [total, Math.ceil(maxBottom),innerHeight];
        }""")
        print(width,result,'pages, last control, viewport',flush=True)
        assert result[1]<=height,(width,height,result)
    assert not errors,errors

    page.set_viewport_size(dict(width=390,height=844))
    # Exercise the final CTA for every distinct entry. A launched game may
    # legitimately draw questions but it should never award on entry.
    launches=page.evaluate("""()=>{
      const {el,all,check,click}=shelfChecks;
      const visited=new Set();
      for(const age of ['little',0,1,2]){
        click('#age-'+age);
        for(const mode of ['learn','fun','tale','chat']){
          click('#mode-'+mode);
          const tabs=all('.support-tabs button,.shelf-tabs button').map(t=>t.id);
          for(const tab of tabs.length?tabs:[null]){
            if(tab)click('#'+tab);
            do{
              const page=chooser.page;
              for(let i=0;i<all('.cover-pick').length;i++){
                const button=all('.start-pick')[i];
                const id=button.dataset.line;
                const name=button.querySelector('.pick-title').lastChild.textContent;
                const key=[age,id,mode==='tale' && filters.shelf==='short',id==='choose-write'&&filters.support==='english'].join(':');
                if(visited.has(key))continue;
                visited.add(key);
                all('.rehearse')[i].click();
                let steps=0;
                while(!el('.use-demo') && steps++<6)click('.demo-board [data-pick]');
                click('.use-demo');
                check(!tutorial.open,'close '+id);
                if(id==='choose-market'){
                  check(el('.wallet-panel')?.dataset.shop===String(age),'open wallet');
                  click('.wallet-exit');
                }else if(id==='choose-cards'){
                  check(el('#express[open]'),'open message');
                  click('.close-express');
                }else{
                  const target={
                    'choose-numbers':'[data-tab=digits][aria-pressed=true]',
                    'choose-korean':'[data-tab=letters][aria-pressed=true]',
                    'choose-write':'[data-tab='+(filters.support==='english'?'en':'ko')+'][aria-pressed=true]',
                    'choose-talk':'.pond-dialogue',
                    sequence:'.order-picker'
                  }[id];
                  const heading=el(id.startsWith('reef-')?'.reef-head h1':'main h1');
                  check(target?el(target):heading?.textContent===name,[key,name,heading?.textContent]);
                  if(mode==='tale' && el('.reader'))check(el((filters.shelf==='short'?'.short':'.long')+'[aria-pressed=true]'),'edition '+id);
                  click('#home');
                }
                check(chooser.page===page && all('.start-pick')[i].dataset.line===id,'return '+key);
              }
              if(el('.later').ariaDisabled==='true')break;
              click('.later');
            }while(true);
          }
        }
      }
      check(!earned.size && !stars.size && !localStorage.length,'rewards on launch');
      return visited.size;
    }""")
    assert not errors,errors
    print(launches,'launches from practice, class, edition, original page and no early rewards passed',flush=True)
    page.tap('#mode-fun')
    page.tap('#age-0')
    page.focus('.cover-pick:nth-child(2) .rehearse')
    page.keyboard.press('Enter')
    page.tap('[data-pick="1"]')
    page.tap('.demo-place button')
    page.tap('.use-demo')
    assert page.is_visible('.bloom-room')
    page.tap('#home')
    page.tap('.later')
    page.tap('#age-2')
    assert page.evaluate("chooser.page===0 && document.querySelector('.start-pick').dataset.line==='bounce'")
    page.tap('.change-shelf')
    assert page.locator('.card').count()==6
    page.tap('.change-shelf')
    page.reload()
    page.wait_for_selector('.menu-choice')
    assert page.evaluate('!chooser.paired && !localStorage.length')
    assert not errors,errors
    print('Keyboard and touch to flower rehearsal and garden, class reset and fresh reload passed')
    page.close()


ROOT=Path(__file__).resolve().parents[1]
if __name__=='__main__':
    handle=partial(SimpleHTTPRequestHandler,directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1',0),handle) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
        browser.close()
        server.shutdown()
