"""Test a child's route through the illustrated theatre, without a server."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def check(browser,file):
    errors=[]
    p=browser.new_page(offline=True,has_touch=True,viewport={'width':390,'height':844})
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.set_default_timeout(12000)
    p.set_content(file.read_text(),timeout=60000)
    p.evaluate("document.fonts.ready")
    assert not errors,errors
    tap=p.tap
    p.evaluate("""()=>{
      window.one=q=>document.querySelector(q);
      window.all=q=>[...document.querySelectorAll(q)];
      window.fit=q=>all(q).every(e=>{
        const b=e.getBoundingClientRect();
        return b.left>=-1 && b.right<=innerWidth+1 && b.top>=-1 && b.bottom<=innerHeight+1 &&
          b.width>=44 && b.height>=44 && e.scrollWidth<=e.clientWidth+2;
      });
    }""")
    tap('[data-friend="0"]')
    assert '칙칙폭폭' in p.inner_text('.forest-switch')
    p.wait_for_function("!player.paused && player.src===clips['forest-train-start-bear']")
    tap('.forest-switch')
    assert p.locator('.forest-story').count()==6
    tap('.forest-cover .listen >> nth=4')
    p.wait_for_function("!player.paused && player.src===clips['forest-lamp']")
    p.keyboard.press('Escape')
    assert p.evaluate("player.paused && document.activeElement===one('.forest-switch')")
    tap('.choice >> nth=0')
    p.wait_for_function("!player.paused && player.src===clips['forest-train-start-0']")
    assert p.evaluate("one('.chug').getAnimations().length===1")
    p.wait_for_function("!player.paused && player.src===clips['forest-train-start-0-bear']")
    answer=p.inner_text('.forest-lines')
    tap('.forest-replay')
    p.wait_for_function("!player.paused && player.src===clips['forest-train-start-0']")
    tap('#rest')
    assert p.evaluate("player.paused")
    tap('.calm-play')
    tap('#rest-panel .primary')
    tap('.forest-replay')
    assert not p.evaluate("one('.stage-set').getAnimations({subtree:true}).length")
    tap('.forest-switch')
    tap('.forest-story[aria-pressed=true]')
    tap('.try-how')
    tap('[data-pick="1"]')
    assert '멈췄어' in p.inner_text('.demo-board')
    tap('.use-demo')
    assert answer==p.inner_text('.forest-lines')
    tap('.retry-forest')
    tap('.choice >> nth=1')
    assert '멈췄어' in p.inner_text('.buddy')
    tap('.forest-end')
    assert '별빛 등' in p.inner_text('[data-friend="0"]')
    print('Title-only listening, closing, train motion, replay, calm mode, changing a reply and practice passed.')
    # Inspect all six choices on the shelf including touch sizes, all
    # dialogue prompts and every turn, with visible speakers and without.
    for width,height in [(320,568),(375,667),(390,844),(545,320),(568,320),
                         (640,360),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(55)
        measurements=p.evaluate("""()=>{
          const realSpeak=speak;
          speak=()=>{};stopAudio();
          const bad=[];
          let screens=0;
          const inspect=(selector,id)=>{
            if(!fit(selector))bad.push([id,all(selector).filter(b=>b.getBoundingClientRect().bottom>innerHeight+1 ||
               b.offsetWidth<44 || b.offsetHeight<44 || b.scrollWidth>b.clientWidth+2 || b.getBoundingClientRect().y< -1)
               .map(b=>[b.className,b.innerText,b.offsetWidth,b.offsetHeight,Math.round(b.getBoundingClientRect().bottom)])]);
            const replay=one('.forest-replay');
            if(replay && (replay.offsetHeight>50 || replay.offsetWidth<44 ||
                replay.getAttribute('aria-label')!=='그림과 대답 다시 보기'))
              bad.push([id,'replay',replay.offsetWidth,replay.offsetHeight]);
            screens++;
          };
          for(const audio of [true,false]){
            soundOn=audio;updateSound();showHome();
            inspect('[data-friend],#rest,#sound','home');
            classrooms.forEach(({id},i)=>{
              one('[data-friend="'+i+'"]').click();
              one('.forest-switch').click();
              inspect('.forest-story,.close-shelf'+(audio?',.forest-cover .listen':''),id+' shelf');
              one('.close-shelf').click();
              const seen=new Set();
              for(let n=0;n<6;n++){
                const title=one('.forest-switch span').textContent;
                seen.add(title);
                const check=()=>inspect('.forest-menu button,.forest-replay,.forest-lines .choice,.forest-actions .pill'+
                  (audio?',.forest-lines .listen':''),title);
                check();
                for(let j=0;j<all('.choice').length;j++){
                  all('.choice')[j].click();check();
                  one('.retry-forest').click();
                }
                one('.forest-end').click();
                one('[data-friend="'+i+'"]').click();
              }
              if(seen.size!==6)bad.push([id,seen.size]);
              one('.forest-end').click();
            });
          }
          speak=realSpeak;
          return {bad:bad.slice(0,4),screens};
        }""")
        assert not measurements['bad'],(width,measurements)
        print(width,height,measurements['screens'],'views passed')
    assert p.evaluate("player.paused && !soundOn")
    count=p.evaluate("""async()=>{
        const sound=new AudioContext(),files=new Set(Object.values(clips));
        for(const key of Object.keys(forestLines))if(!clips[key])throw Error(key);
        for(const src of files){
          const audio=await sound.decodeAudioData(await (await fetch(src)).arrayBuffer());
          if(audio.duration<.35)throw Error('empty');
        }
        await sound.close();
        return Object.keys(clips).length;
    }""")
    assert not errors,errors
    print(count,'embedded sounds, 6 distinct visits per group, no linked requests or script errors.')
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,Path(sys.argv[1]))
        browser.close()
