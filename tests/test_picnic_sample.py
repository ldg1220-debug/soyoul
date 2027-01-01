"""Verify the small single-file preview without any network or app storage."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(file):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        page.context.set_offline(True)
        page.set_content(Path(file).read_text(),timeout=40000)
        page.evaluate('document.fonts.ready')
        assert not errors,errors
        total=page.evaluate("""async()=>{
          const ctx=new AudioContext();
          for(const value of Object.values(clips)){
            const audio=await (await fetch(value)).arrayBuffer();
            if((await ctx.decodeAudioData(audio)).duration<.35)throw Error('voice');
          }
          await ctx.close();
          return Object.keys(clips).length;
        }""")
        assert page.evaluate('''pictureWords.flat().every(r=>clips[r.sound] &&
          studyImage(r.image).includes('aria-label="'+r.word+'"')) && pictureWords.flat().length===17''')
        page.tap('.fruit')
        page.wait_for_function("player.src===clips['little-carry'] && !player.paused")
        page.tap('.try-how')
        page.tap('#tutorial .harvest')
        page.wait_for_function("player.src===clips['little-back'] && !player.paused")
        page.tap('#tutorial .unpack')
        page.tap('.use-demo')
        assert page.is_enabled('.harvest')
        page.tap('.little-size button:last-child')
        page.locator('.harvest').first.tap()
        page.tap('#rest')
        assert page.evaluate('player.paused')
        page.tap('.slow')
        page.tap('.calm-play')
        page.tap('#rest-panel .primary')
        page.tap('.unpack')
        assert page.evaluate("!player.paused && player.playbackRate===.8 && document.body.matches('.calm')")
        page.tap('#sound')
        for width,height in [(320,568),(390,844),(545,320),(844,390),(768,1024),(1024,768)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.evaluate("""()=>{
              const one=s=>document.querySelector(s),click=s=>one(s).click();
              const all=s=>[...document.querySelectorAll(s)];
              const check=()=>{
                if(document.documentElement.scrollWidth>innerWidth || player.paused===false ||
                    app.getAnimations({subtree:true}).length)throw Error('layout or motion '+innerWidth);
                for(const b of all('main button,header button')){
                  if(!b.offsetWidth)continue;
                  if(Math.min(b.offsetWidth,b.offsetHeight)<44 || b.getBoundingClientRect().bottom>innerHeight+1){
                    throw Error([innerWidth,b.className,b.offsetWidth,b.offsetHeight,b.getBoundingClientRect().bottom]);
                  }
                }
              };
              showHome();
              check();
              click('.peek');
              click('.little-size button:last-child');
              for(const b of all('.cabin'))b.click();
              check();
              click('.seek');
              check();
              if(!one('.prompt [role=img]'))throw Error('search');
              click('.more');
              click('.fruit');
              click('.little-size button:last-child');
              for(const b of all('.harvest'))b.click();
              check();
              if(all('.unpack').length!==3)throw Error('basket');
              click('.again');
              check();
            }""")
        assert not errors,errors
        print(total,'offline voices decoded, slower playback, practice, search, pause and replay on six viewports passed')
        browser.close()


if __name__=='__main__':
    run(sys.argv[1])
