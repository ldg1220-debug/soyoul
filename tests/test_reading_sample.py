"""Check the independent three-book shelf with the network disabled."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(file,folder=None):
    with sync_playwright() as sw:
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:170]))
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_default_timeout(8500)
        p.context.set_offline(True)
        p.set_content(file.read_text(),timeout=30000)
        p.evaluate('document.fonts.ready')

        def photo(name):
            if folder:
                p.screenshot(path=folder/(name+'.png'))

        try:
            assert not errors,errors
            assert p.locator('[data-story]').count()==3
            photo('shelf')
            p.tap('[data-story=axe]')
            p.wait_for_function("player.currentTime>.3 && app.querySelector('.reading-now')")
            photo('shelf-page')
            p.tap('#pause')
            clock=p.evaluate('player.currentTime')
            assert p.evaluate('player.paused')
            p.tap('.continuous')
            p.wait_for_function('!player.paused && !player.seeking')
            assert p.evaluate('player.currentTime')>=clock-.05
            p.tap('.reading-zoom')
            p.locator('.along-lines button').last.tap()
            p.wait_for_function("player.paused && !messagePlayer.paused && messagePlayer.currentTime>5.25")
            photo('shelf-zoom')
            p.keyboard.press('Escape')
            p.tap('.continuous')
            p.wait_for_function('player.currentTime>.4 && !player.paused && messagePlayer.paused')
            p.tap('.chapter-button')
            p.tap('.chapter-hint .listen')
            p.wait_for_function("!messagePlayer.paused && messagePlayer.src===clips['leaf-pick']")
            p.tap('[data-sheet="11"]')
            p.tap('.forward')
            p.tap('.again')
            assert p.inner_text('.count')=='1 / 12'
            p.tap('#home')
            p.tap('#sound')
            p.tap('[data-story=race]')
            p.tap('.reading-zoom')
            p.locator('.along-lines button').nth(1).tap()
            assert p.evaluate('player.paused && messagePlayer.paused')
            assert p.locator('.along-lines [aria-pressed=true]').count()==1
            p.tap('.close-along')
            p.tap('#home')
            print('Offline, manual pause, auto turns, zoom, excerpt, escape, contents, repeat and mute passed')
            count=p.evaluate("""async()=>{
                const ctx=new AudioContext();
                for(const src of Object.values(clips)){
                  const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
                  const data=await ctx.decodeAudioData(bytes.buffer);
                  if(data.duration<.4)throw Error('short');
                }
                await ctx.close();
                return Object.keys(clips).length;
            }""")
            assert count==49
            print(count,'MP3 clips decoded')
            for w,h in [(320,568),(390,844),(545,320),(568,320),(844,390),(768,1024),(1024,768)]:
                p.set_viewport_size(dict(width=w,height=h))
                if w in (320,568,768):
                    photo('shelf'+str(w))
                visit=p.evaluate("""()=>{
                  const one=q=>document.querySelector(q);
                  const check=cond=>{if(!cond)throw Error('width or asset '+innerWidth+' '+app.innerText.slice(0,30));};
                  const layout=()=>{
                    check(document.documentElement.scrollWidth<=innerWidth+1);
                    for(const el of document.querySelectorAll('button,select')){
                      if(!el.offsetWidth)continue;
                      check(el.offsetHeight>=44 && el.offsetWidth>=44 && el.scrollWidth<=el.clientWidth+1);
                    }
                  };
                  let pagesSeen=0;
                  check(one(".shelf-list").offsetWidth>=one(".sample-shelf").clientWidth*.95);
                  layout();

                  soundOn=true;update();const say=speak;speak=stopAudio;
                  for(const story of classics){
                    for(const full of [true,false]){
                      one('[data-story='+story.id+']').click();
                      if(!full)one('.short').click();
                      const {pages,audioKey}=storyContent(story,story.age,full);
                      for(const [i,text] of pages.entries()){
                        check(one('.narration span').textContent===text);
                        check(clips[audioKey+'-'+i]);
                        check(getComputedStyle(one('.page .picture'),'::before').backgroundImage.includes('data:image/webp'));
                        layout();

                        one('.reading-zoom').click();
                        check(getComputedStyle(one('.along-scene .picture'),'::before').backgroundImage.includes('data:image/webp'));
                        layout();

                        one('.close-along').click();
                        one('.forward').click();
                        pagesSeen++;
                      }
                      one('.more').click();
                    }
                  }
                  speak=say;
                  return pagesSeen;
                }""")
                assert visit==48
                print(w,h,visit,'pages in two lengths with picture and excerpt controls')
            assert not errors,errors
        finally:
            if errors:
                print(errors[:6])
            b.close()


if __name__=='__main__':
    run(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
