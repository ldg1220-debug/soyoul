"""Offline tickets share real speech, counts and the application's new-question deck."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def check(browser,doc):
    errors=[]
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=True)
    p.set_default_timeout(7500)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.set_content(doc,timeout=45000)
    p.evaluate('document.fonts.ready')
    assert not errors,errors
    p.tap('#rest')
    p.tap('.slow')
    p.tap('.calm-play')
    p.tap('#rest-panel .primary')
    p.tap('[data-trip="4"]')
    p.wait_for_function("player.src===clips['freight-in'] && player.playbackRate===.8 && !player.paused")
    p.tap('.freight-jump')
    p.wait_for_function("player.src===clips['freight-ten'] && !player.paused")
    assert p.evaluate("!document.querySelector('.freight').getAnimations({subtree:true}).length")
    p.tap('.freight-close')
    p.tap('#home')
    p.tap('#sound')
    print('Offline rest, slow voice, tap to ten and calm mode passed')
    for width,height in [(320,568),(390,844),(568,320),(740,360),(768,1024)]:
        p.set_viewport_size(dict(width=width,height=height))
        m=p.evaluate("""()=>{
          const one=s=>document.querySelector(s);
          const tap=s=>one(s).click();
          const check=(v,msg)=>{if(!v)throw Error(msg)};
          const measure=()=>{
            const d=one('.freight');
            check(d.clientHeight===d.scrollHeight && d.clientWidth===d.scrollWidth,d.scrollHeight+' / '+d.clientHeight);
            for(const b of d.querySelectorAll('button')){
              const r=b.getBoundingClientRect();
              if(!r.width)continue;
              check(r.width>=44 && r.height>=44,b.textContent);
            }
          };
          for(const [i,[a,b]] of tickets.entries()){
            tap('[data-trip="'+i+'"]');
            measure();
            for(let j=1;j<=Math.abs(b);j++){
              tap('button.freight-bin');
              check(document.querySelectorAll('.wagon .sticker').length===a+j*Math.sign(b),'steps');
              measure();
            }
            tap('.freight-step');
            check(one('.advance').hidden,'auto');
            const buttons=[...app.querySelectorAll('.answer')];
            const wrong=buttons.find(k=>Number(k.textContent)!==a+b);
            wrong.click();wrong.click();
            check(one('.open-freight.suggest-help'),'ladder');
            buttons.find(k=>Number(k.textContent)===a+b).click();
            check(!one('.advance').hidden && one('.explain').textContent.trim().endsWith('= '+(a+b)),'solved');
            tap('.advance');
            check(one('[data-trip="'+i+'"]').textContent.includes('해냈어요'),'mark');
          }
          check(document.documentElement.scrollWidth<=innerWidth,'home overflow');
          check(player.paused && !one('dialog[open]'),'pause');
          return stamps.size;
        }""")
        assert m==6
        print(width,height,'six tickets, controls and return passed')
    assert not errors,errors
    print(p.evaluate("""()=>{
      const one=s=>document.querySelector(s);
      const tap=s=>one(s).click();
      let total=0;
      for(let level=0;level<3;level++){
        let previous=[];
        for(let t=0;t<20;t++){
          tap('[data-batch="'+level+'"]');
          const current=[];
          for(let j=0;j<level+3;j++){
            const q=one('.equation').textContent;
            if(previous.includes(q)||current.includes(q))throw Error('duplicate '+q);
            current.push(q);
            const [a,op,b]=q.split(' '),n=+a+(op==='+'?1:-1)*b;
            [...app.querySelectorAll('.answer')].find(b=>+b.textContent===n).click();
            if(one('.advance').hidden)throw Error('solution '+q);
            tap('.advance');
            total++;
          }
          previous=current;
        }
      }
      return total;
    }"""),'questions in 60 generated rounds across three levels')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,Path(sys.argv[1]).read_text())
        browser.close()
