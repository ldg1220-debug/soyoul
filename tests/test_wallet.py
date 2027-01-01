"""Check shop prices, make change, return to questions and opt out."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


def run(browser,url):
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(9000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.tap('#mode-learn')
    p.tap('#support-math')
    p.tap('.shop-entry')
    p.wait_for_function("!player.paused && activeSpeech.lines.includes('wallet-shop')")
    assert p.get_attribute('.wallet-panel','data-shop')=='1'
    p.tap('.cash[data-value="100"]')
    p.wait_for_function("player.src.endsWith('wallet-100.mp3') && !player.paused")
    p.tap('.wallet-level button:last-child')
    p.wait_for_function("activeSpeech.lines.includes('wallet-change')")
    p.tap('.wallet-level button:nth-child(2)')
    assert '100원' in p.inner_text('.wallet-sum')
    p.tap('.take-back')
    assert p.is_disabled('.reset-wallet')
    p.tap('.cash[data-value="1000"]')
    p.tap('.cash[data-value="1000"]')
    p.tap('.suggest')
    assert p.evaluate("document.activeElement.matches('.take-back') && !document.querySelector('.shop-next:not(:disabled)')")
    p.tap('.reset-wallet')
    p.tap('.suggest')
    assert p.evaluate("document.activeElement.matches('.cash.suggested-money')")
    p.keyboard.press('Space')
    assert not p.is_disabled('.take-back')
    p.keyboard.press('Escape')
    assert p.evaluate("player.paused && document.activeElement.matches('.shop-entry')")
    assert not p.locator('.wallet-panel').count()
    clips=[f.stem for f in (root/'prototype/assets/voice').glob('*.mp3')]
    p.evaluate("""clips=>{
      const exists=key=>{if(!clips.includes(key))throw Error('missing '+key);};
      Object.keys(walletLines).forEach(exists);
      for (const amount of [...walletAmounts,2000])exists(priceClip(amount));
      const products=new Set();
      for(const [level,{prices,goods}] of stalls.entries()){
        for(const amount of prices)exists(priceClip(amount));
        for(const id of goods){
          if(products.has(id))throw Error('reused illustration '+id);
          products.add(id);
          exists(pictureWords.flat().find(x=>x.image===id).sound);
        }
        courseDecks.delete('shop-price-'+level);
        let previous=[],seen=new Set();
        for(let n=0;n<50;n++){
          const rows=shopRound(level);
          const next=rows.map(r=>r.product.image);
          if(next.some(x=>previous.includes(x)) || new Set(next).size!==3)throw Error('goods');
          previous=next;
          for (const row of rows){
            if(seen.size===prices.length)seen.clear();
            if(seen.has(row.price) || !prices.includes(row.price))throw Error('repeated price');
            if(level===2 && row.paid<=row.price)throw Error('invalid change');
            seen.add(row.price);
          }
        }
      }
    }""",clips)
    print('150 rounds, 18 goods, voice controls, switching, hint, undo, keyboard and exit passed')
    p.tap('#sound')
    p.evaluate('setEffects(false)')
    for w,h in [(320,568),(390,844),(545,320),(568,320),(640,360),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          const el=s=>document.querySelector(s),hit=s=>el(s).click();
          const check=(ok,what)=>{if(!ok)throw Error(innerWidth+' '+what);};
          const layout=()=>{
            const d=el('.wallet-panel');
            check(d.clientWidth===d.scrollWidth && d.scrollHeight<=d.clientHeight+1,
              ['overflow',d.scrollHeight,d.clientHeight,d.dataset.shop,el('.wallet-sum')?.innerText]);
            for(const b of d.querySelectorAll('button')){
               if(!b.offsetWidth)continue;
               const r=b.getBoundingClientRect();
               check(r.width>=43.95 && r.height>=43.95 && r.right<=innerWidth+1 &&
                  b.scrollWidth<=b.clientWidth+1, [b.className,r.width,r.height,b.innerText]);
            }
            check(!d.getAnimations({subtree:true}).length && player.paused && messagePlayer.paused,'muted calm');
          };
          for(let age=0;age<3;age++){
            hit('#age-'+age);
            check(document.documentElement.scrollWidth<=innerWidth && el('.shop-entry').offsetHeight>=44,'menu');
            hit('.shop-entry');
            check(el('.wallet-level button').parentNode.children[age].ariaPressed==='true','default');
            for(let i=0;i<3;i++){
              layout();
              const values=[...document.querySelectorAll('.wallet-product b')].map(n=>+n.innerText.replace(/[^0-9]/g,''));
              const goal=age===2?values[1]-values[0]:values[0];
              check(goal>0 && el('.shop-next').disabled,'target');
              let amount=0;
              while(amount<goal){
                 hit('.wallet-tools .suggest');
                 const coin=el('.suggested-money');
                 amount+=Number(coin.dataset.value);
                 check(amount<=goal,'hint amount');
                 coin.click();
                 const total=+el('.wallet-sum b').innerText.replace(/[^0-9]/g,'');
                 check(amount===total && el('.shop-next').disabled===(amount!==goal),'sum');
                 if(age===2)check(el('.wallet-sum small').innerText.endsWith(won(values[0]+amount)),'change');
              }
              layout();
              hit('.shop-next');
            }
            check(el('.bag-picks').children.length===3 && !el('.cash'),'finish');
            layout();
            hit('.shop-again');
            check(el('.take-back').disabled && el('.shop-next').disabled,'new round');
            hit('.wallet-exit');
          }
          check(!stars.size && !earned.size && !localStorage.length,'no stored basket');
        }""")
        print(w,h,'three stalls, nine purchases, correct change, no scroll, targets and finish passed')
    p.set_viewport_size(dict(width=320,height=568))
    n=p.evaluate("""()=>{
      const el=s=>document.querySelector(s),hit=s=>el(s).click();
      let n=0,changes=0;
      for (const [id,sets] of Object.entries(reviewBank))for(const [level,pool] of sets.entries()){
        for(const [i,q] of pool.entries()){
          if(!q.wallet)continue;
          n++;
          courseDecks.set(id+level,{remaining:rangeOf(pool.length).map(j=>(i+j)%pool.length),last:[]});
          startActivity(courses.find(x=>x.id===id),level,level);
          hit('.money-help');hit('.cash[data-value="50"]');
          if(!el('.wallet-sum b').textContent.includes('50원'))throw Error(q.question);
          hit('.wallet-exit');hit('.money-help');
          if(el('.take-back').disabled)throw Error('lost state');
          hit('.reset-wallet');
          if(q.wallet.paid){
             changes++;
             const expected=q.wallet.paid-q.wallet.price;
             for(let k=0;k<expected;k+=50)hit('.cash[data-value="50"]');
             if(!el('.balanced') || expected+'원'!==q.answer)throw Error(q.question);
          }
          hit('.wallet-exit');
          if(!el('.advance').hidden || !el('.goal-count').innerText.startsWith('0'))throw Error('auto submit');
          const answer=[...document.querySelectorAll('.answer')].find(b=>b.textContent===q.answer);
          answer.click();
          if(el('.advance').hidden)throw Error('cannot submit');
        }
      }
      return [n,changes];
    }""")
    assert n==[11,4],n
    assert not errors,errors
    print('11 money tools, 4 change amounts, explicit answer only, same problem on return passed')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
