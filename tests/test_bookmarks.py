"""Exercise the picture index, interrupted narration and short-lived reading position."""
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
    before=page.evaluate('JSON.stringify(localStorage)')
    page.tap('#mode-tale')
    page.tap('#shelf-full')
    page.tap('.card.pigs')
    page.tap('.forward')
    page.select_option('.pace','0.8')
    page.tap('.continuous')
    page.wait_for_function('player.currentTime>.3 && !player.paused')
    page.tap('.chapter-button')
    assert page.evaluate("document.activeElement.matches('[aria-current=page]') && player.paused")
    clock=page.evaluate('player.currentTime')
    page.tap('.chapter-hint .listen')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('leaf-pick.mp3')")
    page.keyboard.press('Escape')
    assert page.evaluate('player.paused && messagePlayer.paused && document.activeElement.matches(".chapter-button")')
    assert abs(page.evaluate('player.currentTime')-clock)<.05
    assert '이어 보기' in page.inner_text('.continuous')
    page.tap('.continuous')
    page.wait_for_function('clock=>player.currentTime>clock+.15 && !player.paused && player.playbackRate===.8',arg=clock)
    page.tap('.chapter-button')
    for key,number in [('End',11),('ArrowUp',8),('ArrowLeft',7),('Home',0),('ArrowDown',3)]:
        page.keyboard.press(key)
        assert page.evaluate("document.activeElement.dataset.sheet")==str(number)
    page.keyboard.press('Enter')
    page.wait_for_function("!player.paused && player.src.endsWith('pigs-book-3.mp3')")
    assert '연속 재생' in page.inner_text('.continuous')
    page.tap('.try-how')
    page.tap('.demo-board [data-pick]')
    page.tap('.demo-chapters')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('leaf-find.mp3')")
    page.tap('.demo-board [data-pick]')
    page.tap('.practice-pages [data-pick="2"]')
    page.tap('.use-demo')
    assert page.inner_text('.count')=='4 / 12'
    page.tap('#home')
    page.tap('.book-return .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('leaf-resume.mp3')")
    page.tap('.card.pigs')
    assert page.inner_text('.count')=='1 / 12'
    page.tap('#home')
    page.tap('.resume-book')
    assert page.inner_text('.count')=='4 / 12'
    page.wait_for_function("!player.paused && player.src.endsWith('pigs-book-3.mp3')")
    page.tap('.short')
    page.tap('.chapter-button')
    assert page.locator('[data-sheet]').count()==4
    page.tap('[data-sheet="2"]')
    page.tap('#home')
    page.tap('.resume-book')
    assert page.inner_text('.count')=='3 / 4' and page.get_attribute('.narration','data-line')=='pigs-2'
    assert page.evaluate('JSON.stringify(localStorage)')==before
    page.tap('#home')
    page.tap('#help')
    page.tap('#family summary')
    page.tap('#family .clear-recent')
    page.keyboard.press('Escape')
    assert page.evaluate('!readingPlace && !recent.length') and not page.locator('.resume-book').count()
    page.tap('.card.pigs')
    page.tap('.forward')
    page.tap('#home')
    page.tap('#age-little')
    page.tap('#age-1')
    assert page.evaluate('!readingPlace && !recent.length') and not page.locator('.resume-book').count()
    page.tap('#shelf-full')
    page.tap('.card.pigs')
    page.tap('.forward')
    page.tap('#home')
    assert page.is_visible('.resume-book')
    page.reload()
    page.wait_for_function("typeof readingPlace!=='undefined' && !readingPlace")
    page.tap('#mode-tale')
    page.tap('#shelf-full')
    assert not page.locator('.resume-book').count()
    page.tap('.card.pigs')
    page.tap('.forward')
    page.tap('#sound')
    page.tap('.chapter-button')
    assert not page.is_visible('.chapter-hint .listen') and page.evaluate('player.paused && messagePlayer.paused')
    page.tap('[data-sheet="11"]')
    page.tap('.forward')
    page.tap('.more')
    assert not page.locator('.resume-book').count()
    page.evaluate("""()=>{
      const saved=classics[0];
      readBook(1,saved,true);app.querySelector('.forward').click();
      readBook(1,book,true,()=>{});
      app.querySelector('.chapter-button').click();
      app.querySelector('[data-sheet="3"]').click();
      if(readingPlace.story!==saved || readingPlace.index!==1)throw Error('game overwrote reading position');
      opened('새 놀이','');if(!readingPlace)throw Error('cleared early');
      opened('다른 놀이','');if(readingPlace)throw Error('old place retained');
    }""")
    print('Playback, keyboard, tutorial, mute, edition, finish, privacy and game return passed.')
    page.emulate_media(reduced_motion='reduce')
    page.evaluate('setEffects(false)')
    count=page.evaluate("""()=>{
      let count=0;
      const one=s=>app.querySelector(s);
      function signature(pic){
        const css=getComputedStyle(pic,'::before');
        if(css.backgroundImage==='none')throw Error(pic.outerHTML);
        return [css.backgroundImage,css.backgroundSize,css.backgroundPosition].join('/');
      }
      for(const [s,a] of [...classics.map(s=>[s,s.age]),...[0,1,2].map(a=>[book,a])]){
        filters.age=a;
        for(const full of [true,false]){
          readBook(a,s,full);
          const {pages,audioKey}=storyContent(s,a,full);
          let prev=0;
          for(const i of [0,...Array.from({length:pages.length-1},(_,n)=>pages.length-1-n)]){
            one('.chapter-button').click();
            if(one('[aria-current=page]').dataset.sheet!=prev)throw Error('current marker');
            const button=one('[data-sheet="'+i+'"]');
            const pic=signature(button.querySelector('.picture'));
            if(!button.getAttribute('aria-label').includes(pages[i]))throw Error('wrong description');
            button.click();
            if(one('.narration span').textContent!==pages[i] || one('.narration').dataset.line!==audioKey+'-'+i ||
               signature(one('.page .picture'))!==pic || !player.paused || !messagePlayer.paused)
              throw Error('wrong page '+audioKey+' '+i);
            if(i>0 && readingPlace.index!==i)throw Error('position');
            prev=i;
            count++;
          }
          const expected=signature(one('.page .picture'));
          showHome();
          if(signature(one('.return-scene .picture'))!==expected)throw Error('wrong preview');
          one('.resume-book').click();
          if(one('.narration').dataset.line!==audioKey+'-1')throw Error('wrong resume');
        }
      }
      return count;
    }""")
    assert count==432,count
    print(count,'destinations matched art, visible text, audio key and page number')
    # Leave all audio controls visible while walking the full catalogue.
    # Audio playback and resuming are exercised separately above.
    page.evaluate('soundOn=true;updateSound();speak=stopAudio')
    for w,h in [(320,568),(375,667),(390,844),(412,732),(568,320),(640,360),(740,360),
                (844,390),(768,1024),(1024,768),(1280,720),(700,560),(600,960)]:
        page.set_viewport_size(dict(width=w,height=h))
        result=page.evaluate("""()=>{
          const one=s=>app.querySelector(s);
          let maxY=0, count=0;
          function check(root){
            if(document.documentElement.scrollWidth>innerWidth+1)throw Error('sideways overflow');
            for(const el of app.querySelectorAll(root+' button,'+root+' select')){
              const r=el.getBoundingClientRect();
              if(!r.width)continue;
              if(r.width<43.99 || r.height<43.99 || el.scrollWidth>el.clientWidth+1)
                throw Error('target '+innerWidth+' '+el.outerHTML.slice(0,130));
            }
          }
          for(const [s,a] of [...classics.map(s=>[s,s.age]),...[0,1,2].map(a=>[book,a])]){
            filters.age=a;
            document.body.classList.toggle('older',a===2);
            for(const full of [true,false]){
              readBook(a,s,full);
              const {pages}=storyContent(s,a,full);
              for(let i=0;i<pages.length;i++){
                if(i)one('.forward').click();
                check('.reader');
                const y=Math.max(...['.reader nav','.movie-tools'].map(q=>one(q).getBoundingClientRect().bottom));
                if(y>innerHeight+1)throw Error([s.id,i,innerWidth,y]);
                maxY=Math.max(maxY,y);
                count++;
              }
              if(s!==book)continue;
              one('.chapter-button').click();
              check('.chapters');
              const list=one('.chapter-sheets');
              if(list.scrollWidth>list.clientWidth+1)throw Error('index scrolls sideways');
              for(const b of list.children){
                const r=b.getBoundingClientRect(),p=b.querySelector('.picture').getBoundingClientRect();
                if(p.top<r.top || p.bottom>r.bottom+1)throw Error('overlapping scene');
              }
              const select=one('[aria-current=page]').getBoundingClientRect();
              const bounds=list.getBoundingClientRect();
              if(select.top<bounds.top-1 || select.bottom>bounds.bottom+1)throw Error('last scene out of view');
              one('.close-chapters').click();
            }
          }
          return [count,Math.ceil(maxY)];
        }""")
        assert result[0]==432
        print(w,h,'page/control layouts',result)
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
