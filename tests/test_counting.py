"""Count objects by touch, from one fixed button, and in mixed order."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def exercise(browser,url):
    p=browser.new_page(has_touch=True,viewport={'width':320,'height':568})
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{
      window.openFruit=()=>{
        const size=reviewBank.problem[0].length;
        courseDecks.set('problem0',{remaining:rangeOf(size,1).map(n=>n%size),last:[]});
        startActivity(courses.find(c=>c.id==='problem'),1,0);
      };
      openFruit();
    }""")
    assert p.get_by_role('button',name='뺀 딸기, 1줄 4칸',exact=True).is_disabled()
    p.get_by_role('button',name='딸기, 1줄 3칸',exact=True).tap()
    p.wait_for_function("!player.paused && player.src.endsWith('count-1.mp3')")
    p.tap('.count-step')
    p.wait_for_function("!player.paused && player.src.endsWith('count-2.mp3')")
    figures=p.locator('.counter b')
    assert figures.all_text_contents()==['2','','1','']
    assert p.inner_text('.count-total b')=='2'
    assert p.get_by_role('button',name='딸기, 1줄 1칸, 2번째로 셌어요',exact=True).count()==1
    p.tap('#rest')
    p.tap('#rest-panel .primary')
    p.set_viewport_size({'width':568,'height':320})
    p.tap('.count-back')
    assert figures.all_text_contents()==['','','1','']
    p.focus('.count-back')
    p.keyboard.press('Enter')
    p.wait_for_function("!player.paused && player.src.endsWith('num-0.mp3')")
    assert p.evaluate("document.activeElement.matches('.count-step')")
    assert p.is_disabled('.count-back') and figures.all_text_contents()==['']*4
    p.tap('#sound')
    p.focus('.count-step')
    for _ in range(4):
        p.keyboard.press('Space')
    assert figures.all_text_contents()==['1','2','3','']
    assert p.is_disabled('.count-step') and p.is_hidden('.advance')
    assert p.inner_text('.goal-count')=='0 / 3'
    p.tap('.count-back')
    p.locator('.answer',has_text='3개').tap()
    assert p.inner_text('.goal-count')=='1 / 3'
    assert p.locator('.count-work button:enabled').count()==0
    assert figures.all_text_contents()==['1','2','','']
    p.tap('.advance')
    assert p.inner_text('.count-total b')=='0' and p.is_disabled('.count-back')
    assert p.get_by_role('button',name='더한 파란 풍선, 1줄 3칸',exact=True).count()==1
    assert p.get_by_role('button',name='빨간 풍선, 1줄 1칸',exact=True).count()==1
    print('Touch by name, step, undo to zero, audio, keyboard, pause, rotation, no automatic answer, locked and fresh states passed.')
    p.tap('#home')
    p.tap('#age-little')
    p.evaluate("playLittle(Object.values(littleMenu).flat().find(x=>x.id==='few'))")
    p.tap('.try-how')
    p.get_by_role('button',name='오른쪽 별',exact=True).tap()
    p.get_by_role('button',name='왼쪽 별',exact=True).tap()
    assert ''.join(p.inner_text('.demo-board').split())=='21'
    p.tap('.repeat-demo')
    p.get_by_role('button',name='왼쪽 별',exact=True).tap()
    p.get_by_role('button',name='오른쪽 별',exact=True).tap()
    assert ''.join(p.inner_text('.demo-board').split())=='12'
    p.tap('.close-how')
    print('Both directions in the star rehearsal passed.')
    p.evaluate("openFruit()")
    for w,h in [(320,568),(390,844),(568,320),(740,360),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        result=p.evaluate("""()=>{
          const area=app.querySelector('.board'),next=app.querySelector('.advance');
          const one=q=>area.querySelector(q);
          const before=JSON.stringify([localStorage,stars.size,earned.size]);
          let n=0;
          function verify(row){
            const amount=row.counters-row.crossed;
            area.innerHTML=counterMarkup(row);
            const run={started:false};
            const lock=bindCounters(area,run,next);
            const all=[...area.querySelectorAll('.counter')];
            const step=one('.count-step'),undo=one('.count-back');
            const total=()=>Number(one('.count-total b').innerText);
            function check(v,m){if(!v)throw Error(JSON.stringify([row,m,innerWidth]));}
            const labels=()=>all.map(k=>k.ariaLabel);
            const original=labels();
            check(!run.started && new Set(original).size===row.counters,'separate labels');
            check(original.every(k=>!k.includes('셌어요')&&!k.includes('undefined')),'labels');
            check(total()===0 && undo.disabled,'initial state');
            check(one('.counter-grid').scrollWidth<=one('.counter-grid').clientWidth+1,'grid width');
            check(document.documentElement.scrollWidth<=innerWidth,'window');
            for(const b of area.querySelectorAll('button')){
              const box=b.getBoundingClientRect();
              check(box.width>=44 && box.height>=44 && b.scrollWidth<=b.clientWidth+1,'size '+b.className);
            }
            for(let i=amount;i<all.length;i++)all[i].click();
            check(total()===0 && !run.started,'crossed');
            if(amount){
              all[amount-1].click();all[amount-1].click();
              check(total()===1 && run.started,'same tile twice');
            }
            for(let k=0;k<=amount;k++)step.click();
            check(total()===amount && step.ariaDisabled==='true','limit');
            check(all.slice(0,amount).every((b,i)=>Number(b.innerText)===(i===amount-1?1:i+2)),'order');
            for(let k=amount;k>0;k--){
              undo.click();
              check(total()===k-1,'undo');
            }
            check(undo.disabled && labels().join()===original.join(),'reset');
            lock();step.click();
            check(total()===0 && !one('button:enabled') && next.hidden,'no auto completion');
            n++;
          }
          for(const columns of [3,4,5])for(let count=1;count<=20;count++){
            verify({icon:0,columns,counters:count,divide:count,crossed:0});
          }
          for(let crossed=1;crossed<=20;crossed++)
            verify({icon:33,columns:5,counters:20,divide:20,crossed});
          for(const bank of [reviewBank.quiz,reviewBank.problem])for(const row of bank.flat())
            if(row.counters)verify({crossed:0,divide:row.counters,...row});
          if(!player.paused || before!==JSON.stringify([localStorage,stars.size,earned.size]))
            throw Error('voice or stored marks');
          return n;
        }""")
        assert result>=95,result
        print(w,h,result,'models including zero and 20 passed')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=sw.chromium.launch(executable_path=which('chromium'))
        exercise(b,'http://127.0.0.1:%d/'%server.server_port)
        b.close()
        server.shutdown()
