"""Check the self-contained TTS review sheet offline in Chromium."""
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright


def check(path,shots=None):
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        p=browser.new_page(has_touch=True,offline=True,reduced_motion='reduce')
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.set_content(path.read_text(encoding='utf-8'))
        assert p.locator('#pick option').count()==70
        p.evaluate("""async()=>{
          const ctx=new AudioContext();
          try{
            for(const row of pairs){
              for(const clip of row.clips){
                const bytes=Uint8Array.from(atob(clip.audio.split(',')[1]),x=>x.charCodeAt(0));
                const decoded=await ctx.decodeAudioData(bytes.buffer);
                if(Math.abs(decoded.duration-row.duration)>.002||!clip.hz.includes(null)||
                  !clip.hz.some(x=>x>85)||clip.hz.some(x=>x!==null&&(x<85||x>560)))
                  throw Error(row.key+' length or pitch');
              }
            }
          }finally{await ctx.close()}
        }""")
        sizes=[(320,568),(390,844),(844,390),(768,1024)]
        for w,h in sizes:
            p.set_viewport_size({'width':w,'height':h})
            p.evaluate("""()=>{
              pairs.forEach((row,i)=>{
                show(i);
                if(el('#text').textContent!==row.text || document.documentElement.scrollWidth>innerWidth ||
                   [...document.querySelectorAll('button,select')].some(b=>b.offsetHeight<44) ||
                   [...document.querySelectorAll('path')].some(b=>b.getTotalLength()<1||b.getAttribute('d').includes('NaN')))
                  throw Error(row.key+' layout');
              });
              show(4);
            }""")
            if shots and w in (390,768):p.screenshot(path=shots/f'listen{w}.png',full_page=True)
        p.evaluate("""()=>{
          window.log=[];
          audio.addEventListener('playing',()=>{
            log.push([step,audio.src===pairs[pick.selectedIndex].clips[step].audio]);
          });
        }""")
        p.tap('#both')
        p.wait_for_function("log.length===2 && step===-1")
        assert p.evaluate('log')==[[0,True],[1,True]]
        p.tap('#before')
        p.wait_for_function('log.length===3')
        assert p.is_hidden('#playhead')
        p.tap('#after')
        p.wait_for_function('log.length===4')
        p.tap('#next')
        assert p.evaluate("step===-1 && audio.paused && pick.selectedIndex===5")
        p.tap('#prev')
        p.emulate_media(reduced_motion='no-preference')
        p.tap('#both')
        p.wait_for_function('!head.hidden && audio.currentTime>.1')
        p.tap('#both')
        assert p.evaluate("step===-1 && head.hidden && audio.paused")
        p.select_option('#pick',index=41)
        assert p.inner_text('#key')=='say-retry-c.mp3'
        for name in ('lift','place','walk','home'):
            p.tap('#next')
            assert p.inner_text('#key')==f'garden-{name}.mp3'
        p.tap('#next')
        assert p.inner_text('#key')=='write-touch.mp3'
        p.get_by_role('button',name='쓰기',exact=True).tap()
        assert p.inner_text('#key')=='paper-resume.mp3'
        p.tap('#tail')
        assert p.is_visible('#tail-band')
        p.evaluate("""()=>{
          window.starts=[];
          audio.addEventListener('playing',()=>starts.push([step,audio.currentTime]));
        }""")
        start=p.evaluate('from')
        assert start>1
        p.tap('#both')
        p.wait_for_function('starts.length===2 && step===-1')
        for i,(clip,t) in enumerate(p.evaluate('starts')):
            assert clip==i and abs(t-start)<.15,(i,t,start)
        p.tap('#after')
        p.wait_for_function('starts.length===3')
        p.tap('#full')
        assert p.evaluate('step===-1 && audio.paused && from===0')
        p.tap('#before')
        p.wait_for_function('starts.length===4')
        assert p.evaluate('starts[3][1]<.15')
        p.select_option('#pick',index=61)
        assert p.evaluate("audio.paused && step===-1")
        assert p.inner_text('#key')=='paper-done.mp3'
        p.tap('#next')
        assert p.inner_text('#key')=='little-together.mp3'
        p.select_option('#pick',index=69)
        p.tap('#next')
        assert p.inner_text('#key')=='juice.mp3'
        p.tap('#prev')
        assert p.inner_text('#key')=='little-yum-bori.mp3'
        p.get_by_role('button',name='소풍',exact=True).tap()
        assert p.inner_text('#key')=='little-together.mp3'
        assert not errors,errors
        print('70 pairs, 140 MP3s decoded, 4 sizes, whole and matched endings, reduced motion and interruption passed offline')
        browser.close()


if __name__=='__main__':
    check(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
