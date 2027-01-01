"""Exercise paired illustrations with real dialogue audio and accessible manual controls."""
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
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>Array.from(document.querySelectorAll(s));
      window.tap=s=>one(s).click();
      window.check=(ok,msg)=>{if(!ok)throw Error(msg+' '+innerWidth+'×'+innerHeight)};
      window.active=()=>one('.reply-pick[aria-pressed=true]')?.dataset.role;
      window.snapshot=()=>JSON.stringify([localStorage,recent,[...earned]]);
      window.inView=()=>{
        const buttons=all('.practice button').filter(b=>b.offsetWidth);
        const bottom=s=>Math.round(Math.max(0,...buttons.filter(b=>b.matches(s)).map(b=>b.getBoundingClientRect().bottom)));
        const picture=one('.scene .picture');
        check(document.documentElement.scrollWidth<=innerWidth,'sideways scroll');
        check(Math.abs(picture.clientWidth-1.5*picture.clientHeight)<2,'image ratio');
        for(const b of buttons)check(b.offsetWidth>=44 && b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1,b.outerHTML.slice(0,100));
        return [bottom('.choice'),bottom('button')];
      };
    }""")
    page.tap('#mode-chat')
    page.tap('.card.no')
    page.locator('.choice').last.tap()
    page.wait_for_function("!player.paused && player.src.endsWith('no-0-1.mp3') && active()==='me'")
    page.wait_for_function("!player.paused && player.src.endsWith('no-0-1-friend.mp3') && active()==='friend'")
    assert page.is_visible('.reply-pair .frame-invite')
    page.wait_for_function("player.src.endsWith('/no-1.mp3')")
    assert page.evaluate("active()==='friend'")
    page.tap('[data-role=me]')
    assert page.is_visible('.reply-pair .frame-shake') and page.evaluate("player.paused")
    page.tap('.friend .listen')
    page.wait_for_function("active()==='friend' && !player.paused")
    page.focus('[data-role=me]')
    page.keyboard.press('Enter')
    assert page.evaluate("player.paused && active()==='me'")
    page.locator('.choice').last.tap()
    page.wait_for_function("!player.paused && player.src.endsWith('no-1-1.mp3')")
    page.tap('#rest')
    assert page.evaluate("player.paused && active()==='me'")
    page.tap('#rest-panel .primary')
    page.tap('.friend .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('no-1-1-friend.mp3') && active()==='friend'")
    page.tap('.watch-talk')
    assert page.evaluate("player.paused && active()==='me'")
    page.tap('.talk-review .read')
    page.wait_for_function("active()==='friend' && !player.paused")
    page.tap('.next-talk')
    assert page.is_visible('.reply-pair .frame-rest') and page.evaluate("player.paused")
    print('Voice turns, keyboard interruption, rest, review and next scene passed')
    for os in [True,False]:
        page.emulate_media(reduced_motion='reduce' if os else 'no-preference')
        page.evaluate('enabled=>setEffects(enabled)',os)
        page.tap('.friend .listen')
        page.wait_for_function("!player.paused && player.src.endsWith('no-1-1-friend.mp3')")
        assert page.evaluate("active()==='me' && !one('.reply-pair').getAnimations({subtree:true}).length")
        page.tap('[data-role=friend]')
        assert page.is_visible('.reply-pair .frame-bye') and page.evaluate("player.paused")
        page.tap('[data-role=me]')
    print('In-app and OS reduced motion keep the selected illustration')
    page.tap('#sound')
    frames=page.evaluate("""()=>{
      const seen=new Set();
      function verify(names){
        const state=snapshot();
        const picks=all('.reply-pick');
        check(picks.length===2 && active()==='me','two manual views');
        for(const j of [1,0]){
          const id=names[j];
          picks[j].click();
          const frame=one('.reply-pair .frame-'+id);
          const thumb=picks[j].querySelector('.frame-'+id);
          const bg=getComputedStyle(frame,'::before');
          check(frame.offsetWidth && thumb && active()===picks[j].dataset.role,'wrong selection');
          check(bg.backgroundImage===getComputedStyle(thumb,'::before').backgroundImage,'different miniature');
          seen.add(bg.backgroundImage+' '+bg.backgroundPosition);
          check(snapshot()===state && player.paused && messagePlayer.paused,'manual selection has side effects');
        }
      }
      for(let i=0;i<2;i++){
        filters.age=0;
        practice(earlyStories.find(s=>s.id==='pass')); all('.choice')[i].click();
        verify([i?'shake':'decline','nod']);
        for(let j=0;j<2;j++){
          filters.age=1;
          practice(stories[3]); all('.choice')[i].click();
          verify([i?'shake':'decline','invite']);
          all('.choice')[j].click();
          verify(j?['rest','bye']:['join','run']);
          tap('.watch-talk');verify([i?'shake':'decline','invite']);
          tap('.next-talk');verify(j?['rest','bye']:['join','run']);
        }
      }
      return seen.size;
    }""")
    assert frames==8,frames
    print('Two short and four long routes, total of eight distinct silent frames, roles and progress passed')
    for width,height in [(320,568),(360,640),(375,667),(360,701),(360,740),(390,844),(568,320),(640,360),(667,375),(844,390),(768,1024),(1024,768),(1366,1024)]:
        page.set_viewport_size(dict(width=width,height=height))
        metrics=page.evaluate("""()=>[true,false].map(sound=>{
          if(soundOn!==sound)tap('#sound');
          const result=[];
          for(const i of [0,1]){
            practice(stories[3]);result.push(inView());
            all('.choice')[i].click();result.push(inView());
            all('.choice')[i].click();result.push(inView());
            tap('.watch-talk');result.push(inView());tap('.next-talk');result.push(inView());
          }
          return [0,1].map(k=>Math.max(...result.map(row=>row[k])));
        })""")
        print(width,height,metrics)
        assert all(0<choice<=controls<=height for choice,controls in metrics), (width,height,metrics)
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/'%server.server_port)
        browser.close()
        server.shutdown()
