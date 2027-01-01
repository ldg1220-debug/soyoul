"""Check tracing, interruption recovery, Korean composition and bilingual word cards."""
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
    page.tap('#mode-learn')
    page.tap('.notebook-entry')
    assert page.input_value('.sketch-select')=='신발'
    page.select_option('.sketch-select','돼지')
    page.wait_for_function("!player.paused && player.src.endsWith('picture-ko-P.mp3')")
    page.tap('.tap-stroke')
    page.tap('.try-how')
    assert page.get_attribute('.demo-stroke','data-step')=='1'
    page.tap('.demo-board [data-pick]')
    assert page.get_attribute('.demo-stroke .show-trail','d')==page.get_attribute('.guide-stroke','d')
    page.tap('.use-demo')
    assert page.locator('.ink path').count()==1 and page.evaluate('player.paused')
    page.tap('.wipe')
    assert page.locator('.ink path').count()==0
    page.tap('.redo-mark')
    assert page.locator('.ink path').count()==1
    page.tap('#home')
    page.tap('[data-learn=abcBoard]')
    page.tap('.letter-grid button:nth-child(2)')
    before=page.inner_text('.letter-view')
    page.tap('.trace-word')
    assert page.input_value('.sketch-select')=='banana'
    page.tap('.spelling-title .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('english-1.mp3')")
    page.tap('.finish-sketch')
    assert page.inner_text('.letter-view')==before
    page.tap('#home')
    page.tap('#sound')
    page.evaluate("""()=>{
      window.get=q=>document.querySelector(q);
      window.all=q=>[...document.querySelectorAll(q)];
      window.click=q=>get(q).click();
      window.check=(ok,msg)=>{if(!ok)throw Error(msg+' '+innerWidth+'x'+innerHeight);};
      window.finishSymbol=()=>{
        for(let i=0;i<15 && !get('.tap-stroke').disabled;i++) click('.tap-stroke');
        check(!!get('.sketch-caption.complete'),'not finished');
      };
      window.layout=q=>{
        const root=get(q);
        check(document.documentElement.scrollWidth<=innerWidth+1 && root.scrollWidth<=root.clientWidth+1,'overflow '+q);
        for(const b of root.querySelectorAll('button,select')){
          if(!b.offsetWidth) continue;
          const rect=b.getBoundingClientRect();
          check(rect.width>=43.9 && rect.height>=43.9 && b.scrollWidth<=b.clientWidth+1,
            b.className+' '+[rect.width,rect.height,b.clientWidth,b.scrollWidth]);
        }
      };
    }""")
    # Sparse release events and an incidental pen tap must not complete a bent
    # stroke. The explicit assisted action stays available by keyboard.
    page.evaluate("openSketch(1,'letters',null,'ㄱ')")
    pad=page.locator('.sketch-pad')
    dev=page.context.new_cdp_session(page)
    def point(x,y):
        box=pad.bounding_box()
        return dict(x=box['x']+box['width']*x/240,y=box['y']+box['height']*y/240)
    def pen(event,x,y):
        dev.send('Input.dispatchMouseEvent',dict(type='mouse'+event,button='left',
            buttons=0 if event=='Released' else 1,pointerType='pen',force=0 if event=='Released' else .55,**point(x,y)))
    def touch(event,x=0,y=0):
        dev.send('Input.dispatchTouchEvent',dict(type='touch'+event,
            touchPoints=[] if event in ['Cancel','End'] else [point(x,y)]))
    def progress():
        return page.eval_on_selector('.partial',"""e=>e.style.visibility==='visible'?
            parseFloat(e.getAttribute('stroke-dasharray')):0""")
    pen('Pressed',58,62)
    pen('Released',56,183)
    assert not page.is_visible('.sketch-caption.complete')
    page.tap('.pen-only')
    pen('Pressed',58,62)
    pen('Moved',122,62)
    touch('Start',58,62)
    touch('Move',181,62)
    touch('End')
    pen('Released',122,62)
    at=progress()
    assert 51<at<73,at
    pen('Pressed',122,62)
    pen('Released',122,62)
    assert progress()==at
    # A resting finger must not consume the next tap, even if it moved quickly.
    page.tap('.undo-mark')
    assert progress()==0
    page.tap('.redo-mark')
    assert progress()==at
    page.click('.try-how')
    page.click('.demo-board [data-pick]')
    page.click('.use-demo')
    assert progress()==at
    page.click('.zoom-paper')
    page.set_viewport_size(dict(width=844,height=390))
    assert progress()==at
    page.click('#rest')
    page.click('#rest-panel .primary')
    assert progress()==at
    pad.scroll_into_view_if_needed()
    pen('Pressed',122,62)
    pen('Moved',181,62)
    pen('Moved',181,133)
    pen('Released',181,182)
    assert page.is_visible('.sketch-caption.complete')
    page.click('.undo-mark')
    assert '완성 0 / 40' in page.inner_text('.sketch-caption')
    page.focus('.sketch-pad')
    page.keyboard.press('Enter')
    assert '완성 1 / 40' in page.inner_text('.sketch-caption')
    page.click('.wipe')
    assert '완성 0 / 40' in page.inner_text('.sketch-caption')
    page.set_viewport_size(dict(width=390,height=844))
    # No extra delay between a quick lift and the next tap.
    pad.scroll_into_view_if_needed()
    pen('Pressed',58,62)
    pen('Moved',122,62)
    touch('Start',58,62)
    touch('Move',181,62)
    touch('End')
    pen('Released',122,62)
    assert 51<progress()<73
    page.tap('.undo-mark')
    assert progress()==0
    page.tap('.redo-mark')
    assert 51<progress()<73
    page.tap('.wipe')
    assert progress()==0
    page.tap('.pen-only')
    assert page.get_attribute('.pen-only','aria-pressed')=='false'
    pad.scroll_into_view_if_needed()
    touch('Start',58,62)
    touch('Move',122,62)
    page.wait_for_timeout(140)
    touch('Cancel')
    at=progress()
    assert 51<at<73,at
    touch('Start',122,62)
    touch('End')
    assert progress()==at
    touch('Start',122,62)
    touch('Move',181,62)
    touch('Move',181,182)
    touch('End')
    assert page.is_visible('.sketch-caption.complete')
    page.tap('.undo-mark')
    assert progress()==0
    dev.detach()
    print('Pointer release, concurrent touch, lift and resume, zoom, rotation, cancel, rest, keyboard and undo passed')

    counts=page.evaluate("""()=>{
      const state=JSON.stringify([localStorage,stars.size,earned.size]);
      check(sketchGroups.letters[1].length===40 && [...consonants,...vowels].every(
        (c,i)=>sketchGroups.letters[1].includes(c) && sketchKey(c)==='letter-'+i),'40 jamo');
      check(Object.keys(sketchPaths).length===122,'all models');
      let total=0,letters=0,strokes=0;
      for(const [age,lang] of [[0,'ko'],[1,'ko'],[2,'ko'],[1,'en']]){
        filters.age=age;
        for(const {word,sound} of writingBank(age,lang)){
          total++;
          openNotebook(age,lang,word);
          check(get('.sketch-select').value===word && get('.spelling-title .listen').dataset.play===sound,'wrong word '+word);
          const colors=[];
          [...word].forEach((c,k)=>{
            check(get('.spelling-steps [aria-pressed=true]').textContent===c,'position '+k);
            check(!get('.ink path'),'duplicate character already filled '+word);
            const plan=letterPlan(c);
            if(lang==='ko'){
              check(plan.map(p=>p.key).join('')===decompose(c).join(''),'parts '+word);
              for(const {key} of plan)check(!!sketchPaths[key],'missing '+key);
            }
            const pad=get('.sketch-pad'),box=pad.getBoundingClientRect();
            // DOM pointer events do not have a native pointer capture.
            pad.setPointerCapture=()=>{};
            function point(type,p){
              check(Number.isFinite(p.x) && Number.isFinite(p.y) && Math.min(p.x,p.y)>5 && Math.max(p.x,p.y)<235,'bounds '+c);
              pad.dispatchEvent(new PointerEvent('pointer'+type,{clientX:box.x+box.width*p.x/240,
                clientY:box.y+box.height*p.y/240,pointerId:84,pointerType:'pen',button:0,isPrimary:true}));
            }
            for(const [n,d] of plan.flatMap(s=>s.paths).entries()){
              const guide=get('.guide-stroke'),size=guide.getTotalLength();
              check(guide.getAttribute('d')===d && size>0,'guide '+c);
              const steps=Math.ceil(size/11);
              point('down',guide.getPointAtLength(0));
              for(let j=1;j<steps;j++)point('move',guide.getPointAtLength(j/steps*size));
              point('up',guide.getPointAtLength(size));
              strokes++;
              check(all('.ink path').length===n+1,'miss '+word+' '+c+' stroke '+n);
            }
            letters++;
            colors.push(...all('.ink path').map(p=>p.outerHTML));
            check(all('.spelling-steps .written').length===k+1,'finished count');
            if(k<word.length-1)click('.next-symbol');
          });
          check(!get('.show-word').hidden,'missing results');
          click('.show-word');
          check(get('.word-card').open && get('.finished-ink').ariaLabel===word,'wrong summary');
          const paths=all('.finished-ink path');
          check(paths.length===colors.length && paths.every((p,i)=>colors[i].includes('d="'+p.getAttribute('d')+'"') &&
            colors[i].includes('stroke="'+p.getAttribute('stroke')+'"')),'lost strokes');
          click('.close-word');
          click('.undo-mark');
          check(get('.show-word').hidden && !get('.sketch-select').selectedOptions[0].textContent.includes('✓'),'stale tally');
          click('.redo-mark');
          check(!get('.show-word').hidden,'redo');
          click('.next-symbol');
          check(get('.sketch-select').value!==word,'same word');
        }
      }
      check(state===JSON.stringify([localStorage,stars.size,earned.size]) && player.paused,'private');
      return {total,letters,strokes};
    }""")
    assert counts==dict(total=98,letters=288,strokes=1072),counts
    print('Word tracing and replay',counts)
    page.evaluate('''()=>{
      const choose=courseQuestions;
      courseQuestions=run=>window.rows=choose(run);
      for(const age of [0,1,2])for(const level of [0,1,2]){
        filters.age=age;
        for(const id of ['names','letters','train','abc']){
          startActivity(courses.find(row=>row.id===id),age,level);
          const row=rows[0];
          for(const c of row.train?[...row.model]:[row.answer])
            all('.answer').find(b=>b.textContent===c && !b.disabled).click();
          const before=app.innerHTML;
          check(get('.trace-letter') && get('.trace-word') && !get('.advance').hidden,'study links');
          click('.trace-word');
          check(get('.sketch-select').value===(id==='abc'?alphabet[Number(row.sample[1].slice(8))][2]:row.label),'quiz word');
          click('.tap-stroke');
          click('.finish-sketch');
          check(before===app.innerHTML && document.activeElement===get('.trace-word'),'study return');
        }
      }
      courseQuestions=choose;
    }''')
    print('36 course, classroom and level combinations return to the original solved question')
    page.set_viewport_size(dict(width=390,height=844))
    page.evaluate("filters.age=0;openNotebook(0,'ko','나비')")
    page.tap('.tap-stroke')
    page.tap('.undo-mark')
    assert page.locator('.ink path').count()==0
    page.tap('.redo-mark')
    assert page.locator('.ink path').count()==1
    page.tap('.crayons button:nth-child(2)')
    page.evaluate("finishSymbol();click('.next-symbol');finishSymbol()")
    page.tap('.show-word')
    assert page.evaluate("new Set(all('.finished-ink path').map(p=>p.getAttribute('stroke'))).size===2")
    page.tap('.play-word')
    assert page.evaluate("get('.finished-ink').getAnimations({subtree:true}).length>0")
    assert not page.is_visible('.word-card .read')
    page.keyboard.press('Escape')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function('!effectsOn')
    page.tap('.show-word')
    assert not page.is_visible('.word-card .play-word')
    page.tap('.close-word')
    page.tap('.undo-mark')
    page.tap('.hint-stroke')
    assert page.evaluate("get('.show-stroke').getAnimations().length===0 && player.paused")
    print('Touch-only editing, retained colors, mute, keyboard close and reduced motion passed')
    for width,height in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.evaluate("""()=>{
          for(const [age,lang,word] of [[0,'ko','바나나'],[1,'ko','돼지'],[2,'ko','바이올린'],[2,'en','xylophone']]){
            filters.age=age;
            openNotebook(age,lang,word);
            layout('.notebook'); click('.zoom-paper'); layout('.notebook');
            const box=get('.sketch-pad').getBoundingClientRect();
            check(box.top>=0 && box.bottom<=innerHeight+1,'large pad clipped '+[box.top,box.bottom]);
            click('.try-how');layout('#tutorial');click('.demo-board [data-pick]');click('.use-demo');
            for(let i=0;i<word.length;i++){
              finishSymbol();
              if(i<word.length-1)click('.next-symbol');
            }
            layout('.notebook');
            click('.show-word');layout('.word-card');click('.close-word');
          }
        }""")
        print(width,height,'layouts and targets passed')
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
