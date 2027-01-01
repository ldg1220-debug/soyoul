"""Check the optional picture train, every reachable sum, and return to a quiz."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser,url):
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    page.set_default_timeout(6500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>[...document.querySelectorAll(s)];
      const make=courseQuestions;
      window.pick=(start,end,age,level)=>{
        const item=courses.find(c=>c.id==='sums');
        courseQuestions=run=>{
          window.quiz=run;
          for(let i=0;i<120;i++){
            const rows=make(run),j=rows.findIndex(r=>r.divide===start&&r.answer===end);
            if(j>=0){
              [rows[0],rows[j]]=[rows[j],rows[0]];
              return window.batch=rows;
            }
          }
          throw Error('no row');
        };
        startActivity(item,age,level);
        courseQuestions=make;
      };
      window.stat=()=>[all('.wagon .sticker').length,all('.platform .sticker').length,
        quiz.count,quiz.review.size,one('.advance').hidden,stars.size];
    }""")
    client=page.context.new_cdp_session(page)
    def center(selector):
        box=page.locator(selector).bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']/2
    def drag(kind,action=None):
        x,y=center('button.freight-bin')
        dx,dy=center('div.freight-bin' if action!='miss' else '.freight-ticket')
        def send(event,x,y):
            if kind=='touch':
                points=[] if event in ('End','Cancel') else [dict(x=x,y=y)]
                client.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=points))
            else:
                t={'Start':'mousePressed','Move':'mouseMoved','End':'mouseReleased'}[event]
                client.send('Input.dispatchMouseEvent',dict(type=t,pointerType=kind,x=x,y=y,
                    button='left',buttons=int(event!='End'),clickCount=int(event!='Move')))
        send('Start',x,y)
        for n in range(1,6):
            send('Move',x+(dx-x)*n/5,y+(dy-y)*n/5)
        assert page.is_visible('.flying-parcel')
        if action=='blur':page.evaluate("window.dispatchEvent(new Event('blur'))")
        if action=='resize':page.evaluate("window.dispatchEvent(new Event('resize'))")
        send('Cancel' if action=='cancel' else 'End',dx,dy)
        assert not page.is_visible('.flying-parcel')
    page.evaluate("pick(8,13,0,2)")
    page.evaluate("""()=>{const wrong=all('.answer').find(b=>b.textContent!=='13');wrong.click();wrong.click()}""")
    page.wait_for_function("player.src.endsWith('freight-hint.mp3') && !player.paused")
    assert page.is_visible('.open-freight.suggest-help')
    page.tap('.open-freight')
    page.wait_for_function("player.src.endsWith('freight-in.mp3') && !player.paused")
    page.tap('.freight .listen')
    assert page.evaluate('player.paused')
    for kind,action in [('touch','miss'),('touch','cancel'),('pen','blur'),('mouse','resize')]:
        drag(kind,action)
        assert page.evaluate('stat()')==[8,5,0,1,True,0]
    drag('touch')
    assert page.evaluate('stat()')==[9,4,0,1,True,0]
    page.tap('.freight-step')
    assert page.evaluate('stat()')==[10,3,0,1,True,0],page.evaluate('stat()')
    assert page.inner_text('.freight-sum')=='8 + 2 = 10'
    page.keyboard.press('Escape')
    assert page.evaluate("document.activeElement===one('.open-freight') && player.paused")
    page.keyboard.press('Enter')
    assert page.evaluate('stat()')==[10,3,0,1,True,0]
    drag('pen')
    drag('mouse')
    page.tap('.platform')
    assert page.evaluate('stat()')==[13,0,0,1,True,0]
    assert page.inner_text('.freight-sum')=='8 + 5 = 10 + 3 = 13'
    page.tap('.freight-undo')
    page.focus('.freight-step')
    page.keyboard.press('Space')
    assert page.evaluate('stat()')==[13,0,0,1,True,0]
    page.tap('.freight-step')
    assert not page.is_visible('.freight') and not page.is_visible('.advance')
    page.tap('#sound')
    page.evaluate("""()=>{
      for(const row of batch) {
        all('.answer').find(b=>+b.textContent===row.answer).click();
        one('.advance').click();
      }
    }""")
    assert '1개' in page.inner_text('.revisit') and page.evaluate("stars.has('sums-2')")
    page.tap('.revisit')
    page.tap('.open-freight')
    assert page.inner_text('.freight-sum')=='처음에 8개'
    page.tap('.freight-close')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function('!effectsOn')
    page.evaluate('pick(13,8,2,2)')
    page.tap('.open-freight')
    assert not page.is_visible('.freight .listen')
    page.focus('.freight-jump')
    page.keyboard.press('Enter')
    assert page.evaluate("document.activeElement===one('.freight-step')")
    assert page.evaluate('stat()')==[10,3,0,1,True,1]
    drag('touch')
    drag('pen')
    assert page.evaluate('stat()')==[8,5,0,1,True,1]
    assert page.inner_text('.freight-sum')=='13 − 5 = 10 − 2 = 8'
    assert page.evaluate("player.paused && !one('.freight').getAnimations({subtree:true}).length")
    page.tap('.freight-close')
    assert page.evaluate("!localStorage.getItem('soyoul.deck-order.v1')")
    print('Two directions, miss, cancel, blur, rotation, tap, pen, mouse, keyboard, audio, reduced motion, review and star passed')
    counts=page.evaluate("""()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      let count=0,steps=0;
      for(let level=0;level<3;level++){
        const rows=new Map(),expected=[30,110,310][level];
        for(let i=0;i<150&&rows.size<expected;i++)
          for(const q of studyNumbers('sums',level,level,level+3))rows.set(q.equation,q);
        check(rows.size===expected,'pool');
        for(const row of rows.values()){
          count++;
          const session={moved:0};
          openFreight(one('.open-freight'),row,level,session);
          const diff=row.answer-row.divide, goal=Math.abs(diff);
          for(let j=0;j<=goal;j++){
            const n=row.divide+Math.sign(diff)*j;
            const parked=diff>0?goal-j:j;
            const eq=one('.freight-sum').textContent;
            check(all('.wagon .sticker').length===n,row.equation);
            check(all('.platform .sticker').length===parked,row.equation);
            check(all('.wagon .freight-grid')[0].querySelectorAll('.sticker').length===Math.min(10,n),'ten');
            check(one('.freight-undo').disabled===(j===0) && one('button.freight-bin').disabled===(j===goal),'limits');
            check((j?eq.split(' = ').at(-1)===String(n):eq==='처음에 '+n+'개'),eq);
            for(const v of eq.split(' = ').slice(0,-1)){
              const [a,op,b]=v.split(' ');
              check(+a+(op==='+'?1:-1)*b===n,eq);
            }
            if(j<goal){one('.freight-step').click();steps++;}
          }
          check(one('.freight-ticket span').textContent===row.explain,row.equation);
          one('.freight-step').click();
          check(!one('.freight'),'close');
        }
      }
      return [count,steps];
    }""")
    assert not errors,errors
    print(*counts,'equations and steps, two five-cell rows, intermediate expressions, zero and completion passed')
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
