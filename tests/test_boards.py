"""Check animated lessons, every math fact and tracing with touch and pen."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    p = browser.new_page(viewport={'width':390,'height':844}, has_touch=True)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(6000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.tap('#mode-learn')
    p.tap('[data-learn=table]')
    p.locator('.fact-grid button').nth(5).tap()
    p.wait_for_function("player.src.endsWith('fact-5-6.mp3') && player.currentTime>.1")
    p.tap('#sound')
    p.evaluate("""() => {
      const get=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
      function check(ok,msg){if(!ok) throw Error(msg);}
      for(let a=2;a<10;a++) {
        all('.factor-tabs button')[a-2].click();
        for(let b=1;b<=9;b++){
          all('.fact-grid button')[b-1].click();
          check(get('.large-fact').textContent===a+' × '+b+' = '+a*b,'expression');
          check(all('.fact-dots i').length===a*b && all('.fact-dots>div>div').length===b,'array');
          check(boardLines['fact-'+a+'-'+b].endsWith(', '+readNumber(a*b)+'.'),'recording script');
        }
      }
      get('.hide-answers').click();
      check(all('.fact-grid b').every(n=>n.textContent.includes('?')),'hidden');
      get('.reveal-fact').click();
      check(get('.large-fact').textContent.endsWith('81'),'unmask');
      for (const id of ['times','shareMath']) for (const level of [0,1,2]){
        const size=factPool(id==='shareMath',level).length;
        const rows=factQuestions({item:{id},level,age:level,target:size});
        const labels=new Set();
        for(const q of rows) {
          check(q.total===undefined && q.left<100 && q.choices.length===level+2 && q.choices.includes(q.answer),'choices');
          check(q.answer===(id==='times'?q.left*q.b:level===2?q.left%q.b:q.left/q.b),'math');
          check(q.choices.every(n=>n>=0 && n<100) && new Set(q.choices).size===q.choices.length,'number');
          labels.add(q.equation);
        }
        check(labels.size===size,'non-duplicate');
      }
      for(const id of Object.keys(readingSets)) for (const level of [0,1,2]){
        const target=4*(level+3);
        const rows=passageQuestions({item:{id},level,target});
        check(new Set(rows.map(q=>q.passage)).size===target,'passage count');
        for(const q of rows){
          check(q.choices.length===level+2 && q.choices.filter(a=>a===q.answer).length===1,'unique answer');
          check(q.choices.every(a=>advancedLines[q.clips[a]]===a),'choice narration');
        }
      }
      const art=new Set();
      for(const age of [0,1,2]){
        filters.age=age; showHome();
        for(const item of [...playground.flat(),...courses]){
          const cell=artCell(item,0);
          art.add(cell.className+cell.style);
        }
      }
      check(art.size===60,'class covers '+art.size);
      filters.age=1;showHome();get('[data-learn=abcBoard]').click();
      for (const [i,key] of all('.letter-grid button').entries()){
        key.click();
        const [letter,name,word,meaning]=alphabet[i];
        check(get('.letter-view [role=img]').ariaLabel===meaning,'picture '+letter);
        check(get('.letter-pair').textContent.includes(name) && get('.letter-view').textContent.includes(word),'letter');
      }
      check(stars.size===0 && earned.size===0,'no board scoring');
    }""")
    print('72 facts, arithmetic pools, 96 passages, 60 distinct covers and 26 alphabet pairs passed')
    p.locator('.letter-grid button').nth(19).tap()
    p.tap('.trace-letter')
    assert p.input_value('.sketch-select')=='T'
    p.tap('.switch-case')
    assert p.input_value('.sketch-select')=='t'
    p.tap('.switch-case')
    p.tap('.pen-only')
    pad=p.locator('.sketch-pad')
    pad.scroll_into_view_if_needed()
    box=pad.bounding_box()
    dev=p.context.new_cdp_session(p)
    def coord(x,y):
        return dict(x=box['x']+box['width']*x/240,y=box['y']+box['height']*y/240)
    def pen(x,y,event):
        dev.send('Input.dispatchMouseEvent',dict(type='mouse'+event,button='left',buttons=0 if event=='Released' else 1,
                pointerType='pen',force=0 if event=='Released' else .55,**coord(x,y)))
    def finger(x,y,event):
        dev.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=[] if event=='End' else [coord(x,y)]))
    finger(53,46,'Start')
    finger(187,46,'Move')
    finger(187,46,'End')
    assert p.locator('.ink path').count()==0
    pen(53,46,'Pressed')
    pen(120,48,'Moved')
    pen(120,48,'Released')
    assert p.eval_on_selector('.partial',"el=>el.style.visibility==='visible' && parseFloat(el.getAttribute('stroke-dasharray'))>40") and not p.is_disabled('.undo-mark')
    pen(120,48,'Pressed')
    pen(187,46,'Moved')
    pen(187,46,'Released')
    assert p.locator('.ink path').count()==1
    p.locator('.pen-only').click()
    box=pad.bounding_box()
    finger(120,46,'Start')
    for y in (58,110,150,190):
        finger(120,y,'Move')
    # Lift after the last point has been processed, as during a deliberate pen stroke.
    p.wait_for_timeout(160)
    finger(120,190,'End')
    assert p.is_visible('.sketch-caption.complete')
    dev.detach()
    p.wait_for_timeout(350)
    p.tap('.finish-sketch')
    assert 'tiger' in p.inner_text('.letter-view')
    print('Pen-only mode, pause and resume inside a stroke, finger tracing and return passed')
    p.evaluate("""() => {
      window.rowsBefore=courseQuestions;
      courseQuestions=run=>window.rounds=rowsBefore(run);
      window.pickRight=()=>{ const q=rounds[0];
        for (const char of q.train ? [...q.model] : [String(q.answer)])
          [...document.querySelectorAll('.answer')].find(b=>b.textContent===char && !b.disabled).click();
      };
    }""")
    for name in ['train','times','sums','shareMath']:
        p.evaluate("id=>startActivity(courses.find(c=>c.id===id),1,0)",name)
        p.wait_for_timeout(80)
        assert p.evaluate("!document.querySelector('.study-ride').getAnimations({subtree:true}).length")
        if name=='shareMath':
            p.tap('.deal')
            assert p.evaluate("[...app.querySelectorAll('.platters div')].every(d=>d.children.length===1)")
        if name=='times':
            p.tap('.platters button:first-child')
            assert p.inner_text('.running-sum').endswith(str(p.evaluate('rounds[0].a')))
        p.evaluate('pickRight()')
        assert p.evaluate("document.querySelector('.study-ride').getAnimations({subtree:true}).length>0")
        if name=='train':
            p.tap('.trace-letter')
            assert p.is_visible(".sketch-pad"), (errors,p.inner_text("h1"),p.url)
            p.tap('.tap-stroke')
            p.tap('.finish-sketch')
            assert p.is_visible('.advance') and p.inner_text('.goal-count')=='1 / 3'
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_function("!effectsOn")
    p.evaluate("startActivity(courses.find(c=>c.id==='times'),1,0);pickRight()")
    assert not p.evaluate("document.querySelector('.study-ride').getAnimations({subtree:true}).length")
    assert not errors,errors
    print('Train, rocket, movement setting, sharing, group count and quiz return passed')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
