"""Test the separate listening sheet on phones and tablets."""
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright


def test_sheet(file, shots=None, expected=12):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        p = browser.new_page(has_touch=True, offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_content(file.read_text())
        p.evaluate('document.fonts.ready')
        assert p.locator('article').count()==expected
        for w,h in [(320,568),(390,844),(568,320),(768,1024),(1024,768)]:
            p.set_viewport_size(dict(width=w,height=h))
            assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth &&
                [...document.querySelectorAll('button,.rates label')].every(b=>b.offsetWidth>=44 &&
                b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1)"""),w
            if shots and w in (320,390,768):
                p.screenshot(path=str(shots/f'compare-{w}.png'))
        assert p.evaluate("""async()=>{
          const ac=new AudioContext();
          for(const [who,line,old,fresh] of samples){
            if(old===fresh)return false;
            for(const url of [old,fresh]){
              const audio=await ac.decodeAudioData(await (await fetch(url)).arrayBuffer());
              if(audio.duration<.35)return false;
            }
          }
          await ac.close();
          return true;
        }""")
        p.set_viewport_size(dict(width=390,height=844))
        p.tap('.rates input[value="0.8"]')
        p.tap('article:first-child .old')
        p.wait_for_function("player.currentTime>0 && player.src===samples[0][2]")
        assert p.evaluate('player.playbackRate===.8')
        p.tap('article:first-child .new')
        p.wait_for_function("player.currentTime>0 && player.src===samples[0][3]")
        assert p.evaluate('player.playbackRate===.8')
        p.tap('.rates input[value="1.15"]')
        assert p.evaluate('player.playbackRate===1.15 && !player.paused')
        p.keyboard.press('ArrowLeft')
        assert p.evaluate('player.playbackRate===1')
        p.tap('article:first-child .new')
        assert p.evaluate('player.paused && !current')
        p.tap('#all')
        p.wait_for_function("current?.i===1 && current.series && player.currentTime>0")
        p.tap('#all')
        assert p.evaluate('player.paused && !current')
        # Buffering can dispatch 'playing' several times for a single clip.
        p.evaluate('''()=>{
            window.seen=[];window.finished=[];
            const active=()=>samples.findIndex(s=>s[3]===player.src);
            player.onplay=()=>seen.push(active());
            player.addEventListener('ended',()=>finished.push(active()),{capture:true});
            player.defaultPlaybackRate=3;
        }''')
        p.tap('#all')
        p.wait_for_function("statusBox.textContent==='다 들었어요'",timeout=50000)
        for log in ('seen','finished'):
            assert p.evaluate(log)==list(range(expected)),p.evaluate(log)
        p.tap('article:last-child .new')
        p.wait_for_function("player.currentTime>0 && !player.paused")
        p.keyboard.press('Escape')
        assert p.evaluate('player.paused && !current')
        assert not errors,errors
        print(expected,'pairs, 5 views, 3 speeds, offline, switching, stop, playback order and Escape passed')
        browser.close()


if __name__=='__main__':
    args=[a for a in sys.argv[1:] if a!='--english']
    test_sheet(Path(args[0]),Path(args[1]) if len(args)>1 else None,30 if '--english' in sys.argv else 12)
