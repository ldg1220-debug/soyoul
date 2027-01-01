"""Verify the offline listening board, including two versions of every actual take."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(file):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
        p.set_default_timeout(6000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.context.set_offline(True)
        html=file.read_text()
        assert not any(k in html for k in ['@@','assets/','localStorage','indexedDB','sessionStorage'])
        p.set_content(html,timeout=30000)
        p.evaluate('document.fonts.ready')
        assert p.evaluate("rows[list.selectedIndex][0]==='로켓' && audio.paused && list.selectedOptions[0].text.includes('새 그림')")
        p.evaluate("show(rows.findIndex(r=>r[0]==='기차'))")
        p.tap('#whole')
        p.wait_for_function("audio.src===sounds['word-0-10'][0] && !audio.paused && audio.currentTime>0")
        p.tap('#old')
        assert p.evaluate("audio.paused && !find('.active')")
        p.tap('#whole')
        p.wait_for_function("audio.src===sounds['word-0-10'][1] && !audio.paused && audio.currentTime>0")
        p.tap('#slow')
        assert p.evaluate("audio.playbackRate===.8")
        p.tap('#young')
        p.tap('#guide')
        p.wait_for_function("audio.src===sounds['ask-load'][0] && audio.playbackRate===.8 && !audio.paused")
        p.tap('#next')
        assert p.evaluate("audio.paused")
        p.evaluate("show(rows.findIndex(r=>r[0]==='바나나'))")
        p.locator('.carriages button').nth(2).press('Enter')
        p.wait_for_function("!audio.paused && audio.src===sounds['syllable-45208'][0]")
        assert p.evaluate("track.children[2].matches('.active') && !track.children[1].matches('.active')")
        p.tap('#slow')
        p.tap('#parts')
        p.wait_for_function("track.children[1].matches('.active')")
        p.wait_for_function("track.children[2].matches('.active')")
        p.wait_for_function("audio.paused && !find('.active')")
        p.evaluate("show(0)")
        p.tap('#prev')
        assert p.evaluate('list.selectedIndex===rows.length-1')
        p.tap('#next')
        assert p.evaluate('list.selectedIndex===0')
        print('Both takes, duplicate syllables, slow rate, keyboard, touch and cancel passed')
        for w,h in [(320,568),(390,844),(568,320),(768,1024),(1024,768)]:
            p.set_viewport_size(dict(width=w,height=h))
            n=p.evaluate("""()=>{
                for(let i=0;i<rows.length;i++){
                  show(i);
                  const [word,sound]=rows[i];
                  if(!sounds[sound] || ![...word].every(c=>sounds['syllable-'+c.charCodeAt(0)]))throw Error(word);
                  const art=find('#art > span');
                  const illustrated=art.querySelector('svg path') || getComputedStyle(art).backgroundImage.startsWith('url("data:image');
                  if(!illustrated || !art.clientWidth || !art.clientHeight)throw Error(word+' art');
                  for(const el of document.querySelectorAll('button,select')){
                    const box=el.getBoundingClientRect();
                    if(box.width<44 || box.height<44 || box.left<0 || box.right>innerWidth)throw Error(word+' '+el.innerText);
                  }
                  if(document.documentElement.scrollWidth>innerWidth)throw Error(word);
                }
                return rows.length;
            }""")
            assert n==79
        print('79 cards × 5 sizes passed')
        result=p.evaluate("""async()=>{
          const ctx=new AudioContext();
          let count=0;
          try{
            for(const [key,pair] of Object.entries(sounds)){
              if(pair[0]===pair[1])throw Error(key);
              for(const uri of pair){
                const bytes=await (await fetch(uri)).arrayBuffer();
                const data=await ctx.decodeAudioData(bytes);
                if(data.duration<.3 || !data.getChannelData(0).some(n=>Math.abs(n)>.02))throw Error(key);
                count++;
              }
            }
          }finally{await ctx.close()}
          return count;
        }""")
        assert result==416 and not errors,errors
        print(result,'MP3s decoded without any network access')
        b.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
