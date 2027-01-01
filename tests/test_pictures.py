"""Exercise the visible models, accessible option recordings and their answers."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={'width':320,'height':568},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.set_default_timeout(10000)
    page.goto(url)
    page.evaluate("document.fonts.ready")
    page.evaluate("""()=>{
      window.openQuestion=(id,level,index)=>{
        const size=reviewBank[id][level].length;
        courseDecks.set(id+level,{remaining:rangeOf(size,index).map(n=>n%size),last:[]});
        startActivity(courses.find(c=>c.id===id),1,level);
        if(document.querySelector('.prompt').dataset.line!==[id,level,index].join('-'))
          throw Error('unexpected question');
      };
      openQuestion('quiz',2,9);
    }""")
    page.locator('.answer-wrap .listen').first.tap()
    page.wait_for_function("player.src.includes('choice-ko-') && !player.paused")
    page.locator('.quarters button').first.tap()
    page.locator('.quarters button').last.tap()
    assert '2조각' in page.inner_text('.pizza-tool')
    page.wait_for_function("player.src.endsWith(choiceAudio.get('2/4')+'.mp3') && !player.paused")
    assert page.inner_text('.goal-count')=='0 / 5'
    page.locator('.quarters button').last.tap()
    assert '1조각' in page.inner_text('.pizza-tool')
    page.locator('.answer',has_text='2/4').tap()
    assert page.inner_text('.goal-count')=='1 / 5'
    assert page.locator('.pizza-tool button:not(:disabled)').count()==0
    page.locator('.quarters button').first.evaluate('b=>b.click()')
    assert '1조각' in page.inner_text('.pizza-tool')
    page.evaluate("openQuestion('quiz',2,14)")
    page.locator('.quarters button').last.tap()
    assert '남은 3조각' in page.inner_text('.pizza-read')
    page.wait_for_function("player.src.endsWith(choiceAudio.get('3/4')+'.mp3') && !player.paused")
    for count in (2,1,0):
        page.tap('.pizza-step')
        assert '남은 %d조각'%count in page.inner_text('.pizza-read')
    page.wait_for_function("player.src.endsWith('num-0.mp3') && !player.paused")
    for count in (1,2,3,4):
        page.tap('.pizza-back')
        assert '남은 %d조각'%count in page.inner_text('.pizza-read')
    assert page.inner_text('.goal-count')=='0 / 5'
    print('Picked and remaining amounts, 3/4 after eating one, 0 and undo to 4/4, after-answer lock passed')
    page.tap('#sound')
    page.evaluate("setEffects(false)")
    for w,h in [(320,568),(390,844),(844,390),(768,1024)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s);
          for(const id of ['quiz','problem'])for(const [level,bank] of reviewBank[id].entries())
            for(const [i,q] of bank.entries()){
              if(!q.picture && !q.counters)continue;
              const key=id+level+'-'+i;
              const check=(ok,s)=>{if(!ok)throw Error(key+' '+s+' width '+innerWidth);};
              const layout=()=>{
                check(document.documentElement.scrollWidth<=innerWidth,'overflow');
                for(const b of all('button'))if(b.offsetWidth) check(b.offsetWidth>=44 && b.offsetHeight>=44,'small '+b.className);
              };
              openQuestion(id,level,i);
              layout();
              const p=q.picture;
              if(q.counters) {
                check(all('.counter').length===q.counters && all('.counter:not(:disabled)').length===parseInt(q.answer),'counter');
                all('.counter:not(:disabled)').forEach(b=>b.click());
                check(all('.counter[aria-pressed=true]').length===parseInt(q.answer),'tap');
              }else if(p.share){
                const [total,groups]=p.share;
                for(let n=0;n<=total/groups;n++){
                  check(one('.pieces').childElementCount===total-n*groups,'pool');
                  const trays=all('.platters>div');
                  check(trays.length===groups && trays.every(el=>el.childElementCount===n),'fair');
                  if(n<total/groups)one('.deal').click();
                }
                check(one('.deal').disabled && parseInt(q.answer)===total/groups,'quotient');
              }else if(p.groups){
                const sides=all('.side');
                check(sides.length===p.groups.length,'groups');
                sides.forEach((b,j)=>{
                  check(b.querySelectorAll('.sticker').length===p.groups[j],'pictures');
                  b.click();
                  check(parseInt(b.querySelector('b').textContent)===p.groups[j],'number');
                });
                check(p.groups.length===2?q.answer==='오른쪽'&&p.groups[0]<p.groups[1]:
                  p.groups.reduce((a,b)=>a+b)===parseInt(q.answer),'sum');
              }else if(p.triangles){
                const points=all('.corner');
                points.forEach(b=>{b.click();b.click()});
                check(points.length===parseInt(q.answer) && points.every((b,i)=>Number(b.textContent)===i+1),'vertices');
              }else if(p.clock){
                const turn=one('.turn-clock'),reset=one('.reset-clock');
                if(turn){
                  for(let n=0;n<p.elapsed;n+=p.step)turn.click();
                  check(turn.disabled && !reset.disabled,'step limit');
                  check(one('.time-status').textContent.endsWith(q.answer),'elapsed '+q.answer);
                }
                const t=p.clock+(p.elapsed||0);
                const rotation=s=>Number(one(s).getAttribute('transform').split('(')[1].split(' ')[0]);
                check(rotation('.hand-minute')===t%60*6 && rotation('.hand-hour')===t%720/2,'hands');
                if(turn) {
                  reset.click();
                  check(!turn.disabled && reset.disabled && rotation('.hand-hour')===p.clock%720/2,'reset');
                } else check(q.answer===t/60+'시','hour');
              }
              layout();
              check(one('.advance').hidden && player.paused,'no automatic answer or sound');
              all('.answer').find(b=>b.textContent===q.answer).click();
              check(!one('.advance').hidden && !one('.explain').hidden,'answer and solution');
              layout();
            }
        }""")
    print('Time, counted art, vertices, comparison, equal shares and groups passed at four sizes')
    page.tap('#sound')
    for width in [320,768]:
        page.set_viewport_size(dict(width=width,height=680))
        page.evaluate("""()=>{
          const unique=new Set();
          for(const [id,levels] of Object.entries(reviewBank)) for(const [level,bank] of levels.entries()){
            for(const [i,q] of bank.entries()){
              openQuestion(id,level,i);
              stopAudio();
              for(const opt of q.choices) {
                if(!choiceAudio.has(opt))throw Error(opt);
                unique.add(opt);
              }
              const wraps=[...document.querySelectorAll('.answer-wrap')];
              if(wraps.length!==level+2||document.documentElement.scrollWidth>innerWidth)throw Error(q.question);
              for (const w of wraps) {
                const sound=w.querySelector('.listen'),answer=w.querySelector('.answer');
                if(sound.dataset.play!==choiceAudio.get(answer.textContent) || sound.offsetWidth<44 ||
                   sound.offsetHeight<44 || answer.offsetWidth<44 || answer.scrollWidth>answer.clientWidth+1)
                  throw Error(q.question+' '+answer.textContent+' '+answer.scrollWidth+' '+answer.clientWidth);
              }
            }
          }
          if(unique.size!==327)throw Error(unique.size+' options');
        }""")
    assert not errors,errors
    page.close()
    print('144 bank questions with 327 unique choices covered on phone and tablet widths')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
