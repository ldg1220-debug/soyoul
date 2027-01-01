"""Verify the independent dialogue listening sheet without a network or stored data."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(path):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium"))
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
        page.set_default_timeout(15000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url[:50]) if r.url.startswith('http') else None)
        page.context.set_offline(True)
        data=path.read_text()
        assert not any(token in data for token in ['@@','assets/','localStorage','sessionStorage','indexedDB'])
        page.set_content(data)
        page.evaluate('document.fonts.ready')
        assert page.evaluate('version===0 && player.paused && rows.length===6')
        details=page.evaluate("""async()=>{
          const sounds=rows.flatMap(r=>r.audio.flat());
          const ctx=new AudioContext();
          const durations=[];
          for(const src of sounds) {
            const response=await fetch(src);
            const d=await ctx.decodeAudioData(await response.arrayBuffer());
            if(d.duration<.35 || !d.getChannelData(0).some(v=>Math.abs(v)>.05))throw Error('silent');
            durations.push(d.duration);
          }
          await ctx.close();
          for(let i=0;i<sounds.length;i+=4)for(const j of [i,i+1]){
            if(Math.abs(durations[j]-durations[j+2])>.08 || sounds[j]===sounds[j+2])throw Error('mismatched takes');
          }
          const sheets=new Set(),positions=new Set();
          for(let i=0;i<rows.length;i++){
            show(i);
            for(const frame of board.querySelectorAll('.reply-frame')){
              const bg=getComputedStyle(frame,'::before');
              const src=bg.backgroundImage.slice(5,-2);
              if(!src.startsWith('data:image/webp'))throw Error('missing picture');
              sheets.add(src);
              positions.add(src+' '+bg.backgroundPosition);
            }
          }
          for(const src of sheets){const pic=new Image();pic.src=src;await pic.decode()}
          show(0);
          return [sounds.length,positions.size,sheets.size];
        }""")
        assert details==[24,8,2],details
        print('24 non-silent decoded takes, distinct source and adjusted pairs, 8 frames')
        for width,height in [(320,568),(360,640),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
            page.set_viewport_size(dict(width=width,height=height))
            metric=page.evaluate("""()=>{
              const bottom=[];
              for(let i=0;i<rows.length;i++){
                show(i);
                if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+innerWidth);
                for(const b of document.querySelectorAll('button')){
                  if(b.offsetWidth<44 || b.offsetHeight<44 || b.scrollWidth>b.clientWidth+1)throw Error('button '+b.textContent);
                  bottom.push(Math.round(b.getBoundingClientRect().bottom));
                }
              }
              show(0);return Math.max(...bottom);
            }""")
            print(width,height,metric)
            if len(sys.argv)>2:
                page.screenshot(path=str(Path(sys.argv[2])/('sample'+str(width)+'.png')),full_page=True)
            assert metric<=height,(width,height,metric)
        page.set_viewport_size(dict(width=390,height=844))
        page.tap('.play')
        page.wait_for_function('!player.paused && player.src===rows[0].audio[0][0]')
        page.wait_for_function('!player.paused && player.src===rows[0].audio[0][1]')
        page.wait_for_function('player.paused && !el(".active")')
        page.locator('.chooser button').last.tap()
        page.tap('.play')
        page.wait_for_function('!player.paused && player.src===rows[0].audio[1][0]')
        page.tap('.play')
        assert page.evaluate('player.paused && !player.onended')
        page.locator('.card').last.tap()
        page.wait_for_function('!player.paused && player.src===rows[0].audio[1][1]')
        page.tap('#next')
        assert page.evaluate('player.paused && !player.onended && step===1')
        page.tap('.play')
        page.locator('.chooser button').first.tap()
        assert page.evaluate('player.paused && version===0 && !player.onended')
        page.tap('#back')
        page.locator('.card').first.focus()
        page.keyboard.press('Enter')
        page.wait_for_function('!player.paused && player.src===rows[0].audio[0][0]')
        page.keyboard.press('Escape')
        assert page.evaluate("player.paused && !el('.active')")
        assert not errors,errors
        print('Two voices, manual selection, autoplay sequence, stop, navigation and Esc passed. No web request or storage')
        browser.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
