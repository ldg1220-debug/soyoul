"""Offline free listening and visual exploration of all 72 picture cards."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(path):
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url[:120]) if r.url.startswith('http') else None)
        page.context.set_offline(True)
        page.set_default_timeout(12000)
        page.set_content(path.read_text())
        page.evaluate('document.fonts.ready')
        assert page.inner_text('.syllable-tap mark')=='바'
        page.tap('#slow')
        page.tap('.sound-word')
        for i,c in enumerate('바나나',1):
            page.wait_for_function("""([n,c])=>!!document.querySelector(`.syllable-tap:nth-child(${n}).speaking`)
                && player.src===clips['syllable-'+c.charCodeAt(0)] && !player.paused && player.playbackRate===.8""",arg=[i,c])
        page.wait_for_function("!player.paused && player.src===clips['picture-ko-B'] && $('.objects.speaking')")
        page.locator('.syllable-tap').last.press('Enter')
        assert page.locator('.letter-parts button').first.inner_text().endswith('ㄴ')
        page.tap('.letter-parts button:last-child')
        page.wait_for_function("!player.paused && player.src===clips['letter-19']")
        page.tap('#sound')
        assert page.evaluate("player.paused && !$('.sound-word').offsetWidth && !$('.speaking')")
        page.tap('nav button:last-child')
        page.tap('.syllable-tap:nth-child(2)')
        page.tap('.letter-parts button:last-child')
        assert page.evaluate("player.paused && $('.letter-parts button[aria-pressed=true]').textContent.endsWith('ㅅ')")
        page.tap('#move')
        page.tap('#open')
        page.tap('#index [aria-label=헬리콥터]')
        assert page.evaluate("!drawer.open && !cover.getAnimations({subtree:true}).length")
        page.tap('#next')
        assert page.inner_text('#counter')=='1 / 24'
        page.tap('#previous')
        page.tap('#sound')
        page.tap('.objects')
        page.wait_for_function("!player.paused && player.src===clips['picture-theme-2-5']")
        page.tap('#open')
        assert page.evaluate('player.paused && !activeSpeech')
        page.keyboard.press('Escape')
        print('Banana, replay, slower speed, visible jamo in silence, reduced motion, navigation passed')
        count=page.evaluate("""async ()=>{
          const context=new AudioContext();
          for(const [key,clip] of Object.entries(clips)){
            const raw=Uint8Array.from(atob(clip.split(',')[1]),x=>x.charCodeAt(0));
            const audio=await context.decodeAudioData(raw.buffer);
            if(audio.duration<.1)throw Error(key);
          }
          await context.close();
          return Object.keys(clips).length;
        }""")
        print(count,'offline recordings decoded')
        started=page.evaluate('''async ()=>{
          let started=0;
          for(const [i,group] of pictureWords.entries()){
            room=i;
            for(const [n,{sound}] of group.entries()){
              show(n,false);
              $('.objects').click();
              await player.play();
              if(player.paused || player.src!==clips[sound] || !$('.objects.speaking'))throw Error(sound);
              started++;
            }
          }
          stopAudio();
          return started;
        }''')
        assert started==72
        print(started,'whole words started from their own picture button')
        page.emulate_media(reduced_motion='reduce')
        page.tap('#sound')
        for w,h in [(320,568),(360,640),(390,844),(412,915),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
            page.set_viewport_size(dict(width=w,height=h))
            result=page.evaluate("""()=>{
              const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
              function bounds(){
                for(const b of document.querySelectorAll('button')){
                  const r=b.getBoundingClientRect();
                  if(!r.width)continue;
                  check(r.left>=0 && r.right<=innerWidth && r.width>=44 && r.height>=44,b.outerHTML.slice(0,100));
                }
                check(document.documentElement.scrollWidth<=innerWidth,'width');
              }
              let words=0,syllables=0;
              for(const [age,group] of pictureWords.entries()){
                groups[age].click();
                $('#open').click();
                check($('#index').children.length===24,'index');
                bounds(); drawer.close();
                for(const [n,{word,sound}] of group.entries()){
                  show(n);
                  const taps=cover.querySelectorAll('.syllable-tap');
                  check(taps.length===word.length && clips[sound] && $('.objects [role=img]').getAttribute('aria-label')===word,word);
                  for(const [i,b] of taps.entries()){
                    b.click();
                    const pieces=decompose(word[i]).filter(Boolean);
                    const parts=cover.querySelectorAll('.letter-parts button');
                    check(b.querySelector('mark').textContent===word[i] && parts.length===pieces.length,word+' position');
                    for(const [j,part] of parts.entries()){
                      part.click();
                      check(part.textContent.endsWith(pieces[j]) && clips[letters[pieces[j]]] &&
                        cover.querySelectorAll('.jamo-strokes')[j].classList.contains('lit'),word+' split');
                    }
                    check(player.paused && !cover.getAnimations({subtree:true}).length,word+' quiet');
                    syllables++;
                  }
                  words++;
                }
              }
              $('#sound').click();
              show(23,false);
              bounds();
              check($('#next').getBoundingClientRect().bottom<=innerHeight,'next');
              $('#sound').click();
              return [words,syllables];
            }""")
            assert result[0]==72
            print(w,h,*result,'words and positions passed')
        assert not errors,errors
        browser.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
