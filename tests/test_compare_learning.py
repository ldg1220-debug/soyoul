"""Exercise two-sided number models, guided practice, review and a saved order."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet

ROOT=Path(__file__).resolve().parents[1]
SIZES=[(320,568),(390,844),(568,320),(667,375),(844,390),(768,1024),(1024,768)]


def models(p):
    # Use a detached board so the child-facing controls, storage and scores
    # are never changed by the exhaustive rendering checks.
    data=p.evaluate("""()=>{
      const area=document.createElement('div');
      const check=(a,k)=>{if(!a)throw Error(k)};
      const all=q=>[...area.querySelectorAll(q)];
      const button=()=>area.querySelector('.pair-step');
      const saved=JSON.stringify(localStorage);
      let total=0;
      for(const level of [0,1,2]){
        const rows=numberBank('compare',level);
        for(const [a,b] of rows)for(const choices of [[a,b],[b,a]]){
          const age=total%3;
          const row={choices},run={review:new Set(),level};
          area.innerHTML=comparisonTrays(choices,age,level)+
            '<button class="pair-step"></button><div class="pair-note"></div>';
          const lock=bindComparison(area,run,row);
          all('.match-tray').forEach((side,i)=>{
            const n=choices[i];
            check(side.querySelectorAll('.tens b').length===Math.floor(n/10),n+' tens');
            check(side.querySelectorAll('.ones .sticker').length===n%10,n+' singles');
            check(side.ariaLabel.includes(['사과','연필','별'][age]),'class image');
          });
          const field=area.querySelector('.match-trays');
          check(!run.review.size,'automatic review');
          if(!level){
            for(let step=1;step<=a;step++){
              button().click();
              check(all('.paired').length===step*2,'one pair at a time '+step);
            }
          }else{
            button().click();
            check(all('.tens .paired').length===2*Math.floor(a/10),'tens first');
            if(Math.floor(a/10)===Math.floor(b/10)){
              check(button().innerText.includes('낱개'),'same tens');
              button().click();
              check(all('.ones .paired').length===2*(a%10),'singles next');
            }else check(!all('.ones .paired').length,'ones compared early');
          }
          const diff=Math.floor(b/10)-Math.floor(a/10)||b-a;
          check(all('.left-over').length===diff && !all('.match-tray')[choices.indexOf(a)]
            .querySelector('.left-over'),'remaining '+choices);
          check(run.review.has(row) && run.review.size===1,'help kept for review');
          button().click();
          check(!all('.paired,.left-over').length && !field.className.includes('compared'),'reset');
          lock();
          check(button().hidden,'lock');
          total++;
        }
      }
      check(JSON.stringify(localStorage)===saved,'saved order changed');
      return total;
    }""")
    assert data==3474,data
    print(data,'paired models, both directions, order, place values, reset and lock passed',flush=True)
    p.tap('#sound')
    for w,h in SIZES:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          const q=s=>document.querySelector(s);
          const get=s=>[...document.querySelectorAll(s)];
          const check=(ok,why)=>{if(!ok)throw Error(innerWidth+'x'+innerHeight+' '+why)};
          for(const age of [0,1,2])for(const level of [0,1,2]){
            filters.age=age;
            const orig=courseQuestions;
            courseQuestions=run=>{
              const rows=orig(run);
              const choices=[[8,9],[19,18],[98,99]][level];
              Object.assign(rows[0],{choices,answer:Math.max(...choices),ask:'more'});
              return rows;
            };
            try{startActivity(courses.find(c=>c.id==='compare'),age,level)}
            finally{courseQuestions=orig}
            for(const step of [0,1,2]){
              if(step)q('.pair-step').click();
              check(document.documentElement.scrollWidth<=innerWidth+1,'page');
              for(const b of get('.pair-step,.answer,.study-tools .clue,.level,.match-tray,.game .prompt,.game .listen')){
                if(!b.offsetHeight)continue;
                const r=b.getBoundingClientRect();
                check(r.left>=-.1 && r.right<=innerWidth+1 && r.top>=-.1 && r.bottom<=innerHeight+.5 &&
                  b.scrollWidth<=b.clientWidth+1 && (!b.matches('button') || (r.width>=43.9 && r.height>=43.9)),
                  level+' '+[b.className,r.left,r.top,r.width,r.height,r.bottom,b.clientWidth,b.scrollWidth]);
              }
              for(const tray of get('.match-tray')){
                const t=tray.getBoundingClientRect();
                for(const el of tray.querySelectorAll('b,.sticker')){
                  const r=el.getBoundingClientRect();
                  check(r.width>=14 && r.height>=14 && r.bottom<t.bottom && r.left>=t.left && r.right<=t.right,
                    'clipped '+el.className);
                }
              }
              check(!q('.match-trays').getAnimations({subtree:true}).length,'motion');
            }
            q('.try-how').click();
            const demo=q('.demo-board');
            for(let i=0;i<3;i++){
              check(demo.scrollWidth<=demo.clientWidth+1 && q('#tutorial').scrollWidth<=q('#tutorial').clientWidth+1,'demo width');
              check(!!demo.querySelector('.match-trays'),'missing demo');
              demo.querySelector('[data-pick]').click();
            }
            q('.use-demo').click();
          }
        }""")
        print(w,h,'three classes, three levels and guided practice fit',flush=True)


def check(browser,root,url,details=False):
    offline=root.is_file()
    p=browser.new_page(has_touch=True,reduced_motion='reduce',offline=offline,
                       viewport=dict(width=390,height=844))
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:120]) if r.status>=400 else None)
    if offline:
        p.on('request',lambda r:errors.append(r.url[:120]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with root.open() as f:
            while chunk:=f.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("""()=>{const html=parts.join('');delete window.parts;
          document.open();document.write(html);document.close()}""")
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    if not offline:
        p.tap('#help')
        p.tap('#order-settings summary')
        p.tap('#remember-order')
        p.keyboard.press('Escape')
    p.tap('#age-0')
    p.tap('#mode-learn')
    p.tap('.card.compare')
    assert p.is_visible('.match-trays')
    saved=lambda:p.evaluate("localStorage.getItem('soyoul.deck-order.v1')") if not offline else None
    deck=saved()
    if not offline:assert deck
    numbers=lambda:list(map(int,p.locator('.answer').all_inner_texts()))
    first=numbers()
    p.evaluate("""()=>{
      window.plays=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        this.addEventListener('playing',()=>plays.push(this.src.slice(0,200)),{once:true});
        return play.call(this);
      };
    }""")
    p.focus('.pair-step')
    p.keyboard.press('Space')
    assert p.locator('.paired').count()==2
    p.wait_for_function("plays.some(s=>s.startsWith('data:audio/') || s.includes('count-1.'))")
    p.tap('#sound')
    p.evaluate('plays.length=0')
    p.tap('.try-how')
    for _ in range(3):
        p.tap('#tutorial [data-pick]')
    p.tap('.use-demo')
    p.tap('#rest')
    p.tap('#rest-panel .primary')
    assert p.locator('.paired').count()==2 and numbers()==first
    assert p.inner_text('.goal-count')=='0 / 3' and saved()==deck
    for _ in range(min(first)-1):
        p.tap('.pair-step')
    assert p.locator('.left-over').count()==abs(first[0]-first[1])
    assert p.is_hidden('.advance')
    def solve():
        answers=numbers()
        assert len(answers)==2
        correct=(max if '큰' in p.inner_text('.prompt') else min)(answers)
        p.locator('.answer').nth(answers.index(correct)).tap()
        assert p.is_visible('.advance') and p.is_hidden('.pair-step')
        p.tap('.advance')
    for _ in range(3):solve()
    assert '1개' in p.inner_text('.revisit') and saved()==deck
    stars=p.inner_text('#album')
    p.tap('.revisit')
    assert sorted(numbers())==sorted(first) and not p.locator('.paired').count()
    solve()
    assert p.inner_text('#album')==stars and saved()==deck and not p.is_visible('.revisit')
    p.tap('.again')
    assert p.is_visible('.pair-step')
    assert not p.evaluate('plays.length')
    if not offline:assert saved()!=deck
    if details:models(p)
    assert not errors,errors
    print(root.name,'guided practice, rest, choice, review, saved order and reward passed',flush=True)
    p.close()


if __name__=='__main__':
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        for root in map(Path,sys.argv[1:] or [ROOT]):
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as srv:
                Thread(target=srv.serve_forever,daemon=True).start()
                check(browser,root,f'http://127.0.0.1:{srv.server_port}/',root.resolve()==ROOT)
                srv.shutdown()
        browser.close()
