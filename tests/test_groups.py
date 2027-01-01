"""Practice one times table and use groups for multiplication and division."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(8000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.on('console',lambda msg: print(msg.text[:150]) if msg.type=='error' else None)
    page.tap('#mode-learn')
    page.tap('[data-learn=table]')
    page.locator('.factor-tabs button').nth(5).tap()
    page.tap('.hide-answers')
    page.locator('.fact-grid button').nth(6).tap()
    covered=page.inner_text('.large-fact')
    assert covered=='7 × 7 = ?'
    page.tap('.practice-table')
    page.wait_for_function("!player.paused && player.src.endsWith('bundle-start.mp3')")
    page.tap('.table-example .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('fact-7-3.mp3')")
    page.evaluate("""()=>{
      const old=tableRound;
      tableRound=(a,mode)=>window.drill=old(a,mode);
      const course=courseQuestions;
      courseQuestions=run=>window.rows=course(run);
      courseDecks.set('table-7',{remaining:[4,8,2,3,5,6,1,9,7],last:[]});
    }""")
    page.tap('[data-method=blank]')
    assert page.inner_text('.equation')=='7 × □ = 28'
    page.locator('.answer-wrap .listen').first.tap()
    page.wait_for_function("!player.paused && player.src.includes('num-')")
    page.locator('.answer',has_not_text='4').first.tap()
    assert page.is_visible('.show-bundles.suggest-help')
    assert page.is_hidden('.drill-next')
    page.tap('.show-bundles')
    page.wait_for_function("!player.paused && player.src.endsWith('bundle-take.mp3')")
    for count in range(1,5):
        page.tap('.group-next')
        assert page.locator('.packed .group-unit').count()==count*7
        assert page.inner_text('.group-count')==f'묶은 줄 {count}줄 · '+('남은 수 ' if count<4 else '나머지 ')+f'{28-count*7}개'
    assert page.is_disabled('.group-next')
    page.keyboard.press('Escape')
    assert page.evaluate("player.paused && document.activeElement.matches('.show-bundles')")
    page.locator('.answer:text-is("4")').focus()
    page.keyboard.press('Enter')
    assert page.inner_text('.equation')=='7 × 4 = 28'
    page.wait_for_function("!player.paused && player.src.endsWith('fact-7-4.mp3')")
    page.tap('.drill-next')
    page.tap('#rest')
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    page.tap('#sound')
    assert page.inner_text('.equation')=='7 × □ = 56'
    page.tap('.back-table')
    assert page.inner_text('.large-fact')==covered
    assert page.evaluate("document.activeElement.matches('.practice-table')")
    assert page.evaluate("!stars.size && !earned.size && !localStorage.getItem('soyoul.deck-order.v1')")
    print('Selected table, keyboard, hint, sound, pause, masking, no rewards passed')
    result=page.evaluate("""()=>{
      const get=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],hit=s=>get(s).click();
      function check(ok,msg){if(!ok)throw Error(msg)}
      let solved=0;
      const art=new Set();
      for(const age of [0,1,2]){
        for(let a=2;a<=9;a++){
          courseDecks.delete('table-'+a);
          openLearningBoard('table',age);
          all('.factor-tabs button')[a-2].click();
          hit('.practice-table');
          check(all('.table-example .group-unit').length===3*a,'example');
          art.add(get('.table-example .group-unit').outerHTML);
          const seen=new Set();
          for(const mode of ['product','blank','divide']){
            hit('[data-method='+mode+']');
            for(let k=0;k<3;k++){
              const q=drill[k];
              check(q.a===a && q.b>0 && q.b<=9 && !seen.has(q.b),'table rotation');
              seen.add(q.b);
              const answer=mode==='product'?a*q.b:q.b;
              check(q.answer===answer && q.choices.filter(n=>n===answer).length===1,'answer');
              check(get('.equation').textContent===(mode==='product'?a+' × '+q.b+' = ?':
                mode==='blank'?a+' × □ = '+a*q.b:a*q.b+' ÷ '+a+' = ?'),'expression');
              check(get('.drill-meter').textContent===(k+1)+' / 3','progress');
              all('.answer').find(b=>+b.textContent!==answer).click();
              check(get('.drill-next').hidden,'wrong answer');
              all('.answer').find(b=>+b.textContent===answer).click();
              check(!get('.drill-next').hidden && get('.equation').textContent===q.solution,'right');
              check(!get('.study-ride').getAnimations({subtree:true}).length,'motion');
              if(k<2)hit('.drill-next');
              solved++;
            }
            hit('.drill-method');
          }
          check(seen.size===9 && !stars.size && !earned.size && player.paused,'silent');
          check(!get('.table-example').getAnimations({subtree:true}).length,'animation');
        }
      }
      return [solved,art.size]
    }""")
    assert result==[216,3],result
    print('216 solutions over three themes, 8 tables and 3 modes passed')
    for w,h in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          const el=s=>document.querySelector(s),hit=s=>el(s).click();
          function check(section){
            const node=el(section);
            if(node.scrollWidth>node.clientWidth+1 || document.body.scrollWidth>innerWidth)
              throw Error('width '+innerWidth+' '+section);
            for(const b of node.querySelectorAll('button')){
              const box=b.getBoundingClientRect();
              if(box.width && (box.width<43.98||box.height<43.98||box.left<-.1||box.right>innerWidth+.1))
                throw Error(innerWidth+' '+b.outerHTML.slice(0,95)+' '+JSON.stringify(box));
            }
          }
          document.body.classList.remove('muted'); // include all visible audio buttons while silent
          for(let age=0;age<=2;age++){
            openLearningBoard('table',age);
            hit('.factor-tabs button:last-child');
            check('.table-board');hit('.practice-table');check('.table-practice');
            hit('[data-method=product]');check('.table-practice');
            for(const [width,lines,divide,remainder] of [[9,9,true,8],[19,5,false,0],[49,2,false,0]]){
              const expression=(divide?'89 ÷ 9 = □ … ?':width+' × '+lines+' = ?');
              openGroups(el('.show-bundles'),{age,width,lines,divide,remainder,expression});
              check('.group-panel');
              for(let i=0;i<lines;i++)hit('.group-next');
              check('.group-panel');
              if(el('.group-art').getAnimations({subtree:true}).length)throw Error('group motion');
              for(const b of document.querySelectorAll('.ten-box')){
                if(b.scrollWidth>b.clientWidth+1 || b.scrollHeight>b.clientHeight+1)throw Error('crate cut off '+innerWidth);
              }
              hit('.group-close');
            }
          }
          document.body.classList.add('muted');
        }""")
    print('54 group layouts and control sizes passed')
    page.set_viewport_size(dict(width=390,height=844))
    count=page.evaluate("""()=>{
      const el=s=>document.querySelector(s),hit=s=>el(s).click(),all=s=>[...document.querySelectorAll(s)];
      let checked=0;
      for(const id of ['times','shareMath'])for(const level of [1,2]){
        const item=courses.find(g=>g.id===id);
        const pool=factPool(id==='shareMath',level);
        const questions=factQuestions({item,level,age:level,target:pool.length});
        for(const q of questions){
          const run={item,level,age:level,mission:missions[id],target:1,count:0};
          playCourse(run,[q]);
          hit('.show-bundles');
          const size=q.divide?q.b:q.a, lines=q.divide?q.a:q.b;
          for(let n=0;n<=lines;n++){
            if(n)hit('.group-next');
            const units=all('.packed .group-unit').length+10*all('.packed .ten-box').length;
            if(units!==size*n || el('.group-next').disabled!==(n===lines))throw Error('count '+q.equation);
          }
          if(q.divide){
            if(all('.left-over .group-unit').length!==q.r || !el('.group-count').textContent.includes('나머지 '+q.r+'개'))
              throw Error('remainder '+q.equation);
          }else if(!el('.group-count').textContent.endsWith('= '+q.answer))throw Error('product '+q.equation);
          hit('.group-back');
          if(all('.packed').length!==lines-1)throw Error('undo');
          hit('.group-close');
          if(!el('.advance').hidden || run.count || run.review.size!==1 || !player.paused)throw Error('credit');
          checked++;
        }
      }
      return checked;
    }""")
    print(count,'generated products, quotients and remainders matched the artwork at every step')
    page.tap('#home')
    page.tap('main .edit-classes')
    page.locator('.name-list input').nth(2).fill('햇살반')
    page.tap('.save')
    page.tap('#help')
    page.tap('#order-settings summary')
    page.tap('#remember-order')
    page.keyboard.press('Escape')
    seen=set()
    for mode in ['product','blank','divide']:
        page.reload()
        draw=page.evaluate("mode=>tableRound(9,mode).map(q=>q.b)",mode)
        assert not seen.intersection(draw)
        seen.update(draw)
    assert len(seen)==9
    assert page.evaluate("""()=>{
        const data=JSON.parse(localStorage['soyoul.deck-order.v1']);
        return data.decks.length===1 && data.decks[0][0]==='table-9' && data.decks[0][1]===9
          && data.decks[0][2].length===0 && data.decks[0][3].length===3;
    }""")
    page.tap('#help')
    page.tap('#order-settings summary')
    page.tap('#remember-order')
    page.keyboard.press('Escape')
    page.reload()
    assert page.inner_text('#age-1')=='햇살반'
    assert page.evaluate("localStorage.getItem('soyoul.deck-order.v1')===null")
    assert not errors,errors
    print('Opt-in, 9 multipliers across reloads, independent erasure and class name retention passed')
    page.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
