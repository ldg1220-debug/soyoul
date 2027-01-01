"""Check reversible writing one star at a time, including offline practice."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright


def exercise(browser, url, mini):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=bool(mini))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(6500)
    if mini:
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_content(mini.read_text(),timeout=60000)
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.click=s=>one(s).click();
      window.snapshot=()=>[one('.ink').innerHTML,one('.partial').style.visibility,
        one('.partial').style.visibility==='visible'?one('.partial').getAttribute('stroke-dasharray'):'',
        one('.sketch-pad .star-point')?.getAttribute('transform'),one('.sketch-select').value,
        one('.spelling-steps')?.innerHTML];
      window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
      window.saved=()=>typeof stars==='undefined'?'':JSON.stringify([localStorage,stars.size,earned.size]);
      filters.age=1;
      openSketch(1,'letters',null,'ㄱ');
    }""")
    pad='.sketch-pad'
    star=pad+' .star-point'
    session=p.context.new_cdp_session(p)

    def centre(selector):
        box=p.locator(selector).bounding_box()
        return dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2)

    def pen(kind,pt):
        session.send('Input.dispatchMouseEvent',dict(type='mouse'+kind,pointerType='pen',
                     button='left',buttons=int(kind!='Released'),**pt))

    def snap():
        return p.evaluate('snapshot()')

    def hear(line):
        p.wait_for_function("""key=>!player.paused && (typeof clips==='undefined'
                ?player.src.endsWith('/'+key+'.mp3'):player.src===clips[key])""",arg=line)

    p.tap('.star-mode')
    hear('paper-stars')
    original=snap()
    assert p.inner_text('.star-count')=='별 1 / 3'
    p.touchscreen.tap(**centre(pad))
    hear('paper-more')
    assert snap()==original
    start=centre(star)
    pen('Pressed',start)
    pen('Released',centre(pad))
    assert snap()==original
    session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[start]))
    session.send('Input.dispatchTouchEvent',dict(type='touchCancel',touchPoints=[]))
    assert snap()==original
    pen('Pressed',start)
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    pen('Released',start)
    assert snap()==original
    p.touchscreen.tap(**start)
    second=snap()
    assert p.inner_text('.star-count')=='별 2 / 3'
    p.tap('.try-how')
    assert '노란 별' in p.inner_text('.demo-line')
    for _ in range(2):
        p.tap('.demo-board [data-pick]')
    hear('paper-joined')
    p.tap('.repeat-demo')
    assert '별 2 / 3' in p.inner_text('.demo-board')
    p.tap('.close-how')
    assert snap()==second
    p.tap('.pen-only')
    p.touchscreen.tap(**centre(star))
    assert snap()==second
    stop=centre(star)
    pen('Pressed',stop)
    pen('Released',stop)
    third=snap()
    assert p.inner_text('.star-count')=='별 3 / 3'
    p.tap('.pen-only')
    hear('paper-stars')
    p.tap('.tap-stroke')
    assert p.is_visible('.sketch-caption.complete')
    assert not p.is_visible(star)
    complete=snap()
    p.tap('.undo-mark')
    hear('paper-point')
    assert snap()==third
    p.tap('.redo-mark')
    hear('paper-again')
    assert snap()==complete
    p.tap('#sound')
    for step in (third,second,original):
        p.tap('.undo-mark')
        assert snap()==step
    assert p.is_disabled('.undo-mark')
    for step in (second,third,complete):
        p.tap('.redo-mark')
        assert snap()==step
    p.tap('.wipe')
    assert snap()==original
    p.tap('.redo-mark')
    assert snap()==complete
    p.tap('.undo-mark')
    p.tap('.undo-mark')
    p.focus(pad)
    p.keyboard.press('Space')
    assert snap()==third and p.is_disabled('.redo-mark')
    p.keyboard.press('Enter')
    assert snap()==complete
    p.tap('.undo-mark')
    p.tap('.zoom-paper')
    p.set_viewport_size(dict(width=568,height=320))
    p.wait_for_timeout(120)
    p.tap('#rest')
    p.tap('#rest-panel .primary')
    assert snap()==third
    p.tap('.star-mode')
    assert '한 획 그리기' in p.inner_text('.tap-stroke') and not p.is_visible(star)
    p.tap('.star-mode')
    assert snap()==third
    p.tap('.hint-stroke')
    assert snap()==third
    p.emulate_media(reduced_motion='reduce')
    p.tap('.tap-stroke')
    p.tap('.undo-mark')
    assert snap()==third and p.evaluate("player.paused && !one('.star-point').getAnimations({subtree:true}).length")
    p.set_viewport_size(dict(width=390,height=844))
    assert not errors,errors
    print('Off target, cancel, blur, pen only, touch, practice, five voices, undo, redo, wipe, keyboard, rotation and calm passed.')

    p.evaluate("""()=>{
      openSketch(1,'letters',null,'ㄱ');
      const pad=one('.sketch-pad'),r=pad.getBoundingClientRect();
      pad.setPointerCapture=()=>{};
      for(const [event,x] of [['down',58],['move',122],['up',122]]){
        pad.dispatchEvent(new PointerEvent('pointer'+event,{pointerId:7,pointerType:'pen',isPrimary:true,button:0,
          clientX:r.x+r.width*x/240,clientY:r.y+r.width*62/240}));
      }
      const before=JSON.stringify(snapshot());
      click('.star-mode');
      check(one('.star-count').innerText==='별 2 / 3','resume at corner');
      click('.tap-stroke');click('.undo-mark');click('.star-mode');
      check(JSON.stringify(snapshot())===before,'restore exact pen position');
      click('[data-tab=free]');
      check(!one('.star-mode'),'blank paper');
      openSketch('little','lines',null,'ring');
      click('.star-mode');
      for(let i=0;i<4;i++)click('.tap-stroke');
      check(!one('.ink path'),'loop ended early');
      click('.tap-stroke');
      check(one('.sketch-caption.complete'),'loop never closed');
    }""")
    data=p.evaluate("""()=>{
      const before=saved(), path=document.createElementNS('http://www.w3.org/2000/svg','path');
      let letters=0,steps=0,starsTouched=0,corners=0,words=0;
      function finish(paths){
        check(!one('.ink path') && one('.undo-mark').disabled,'new sheet');
        for(const d of paths){
          path.setAttribute('d',d);
          const track=measureStroke(path),stops=writingStops(track);
          const last=track.points.length-1;
          check(stops.at(-1)===last && stops[0]>0 && stops.length<=12,d);
          check(track.turns.every(t=>stops.includes(t.i)),d+' lost corner');
          corners+=track.turns.length;
          let n=0;
          for(const next of stops){
            check(next>n,d+' reversed');
            const point=writingStar(track,n);
            const expected='translate('+point.x+' '+point.y+')';
            check(one('.sketch-pad .star-point')?.getAttribute('transform')===expected,d+' star');
            check(one('.star-count').textContent===point.label && !one('.tap-stroke').disabled,d+' label');
            click('.tap-stroke');
            n=next;
            starsTouched++;
          }
          check(one('.ink').lastElementChild.getAttribute('d')===d,'ink '+d);
          steps++;
        }
        check(one('.sketch-caption.complete') && !one('.sketch-pad .star-point') && one('.tap-stroke').disabled,'done');
        const complete=JSON.stringify(snapshot());
        click('.undo-mark');
        check(!one('.sketch-caption.complete') && one('.sketch-pad .star-point'),'undo final star');
        click('.redo-mark');
        check(JSON.stringify(snapshot())===complete,'redo final star');
        letters++;
      }
      for(const [tab,[title,ids]] of Object.entries(sketchGroups))for(const id of ids){
        openSketch(1,tab,null,id);
        click('.star-mode');
        finish(sketchPaths[id]);
      }
      for(const lang of ['ko','en'])for(const age of lang==='ko'?[0,1,2]:[0]){
        for(const {word} of writingBank(age,lang)){
          openNotebook(age,lang,word);
          click('.star-mode');
          for(const [i,id] of [...word].entries()){
            if(i)click('.next-symbol');
            check(one('.focus-symbol').textContent===id && one('.show-word').hidden,word+' '+i);
            finish(letterPlan(id).flatMap(part=>part.paths));
          }
          check(!one('.show-word').hidden,'missing '+word);
          click('.undo-mark');
          check(one('.show-word').hidden,'incomplete '+word);
          click('.redo-mark');click('.show-word');
          check(one('.finished-ink').getAttribute('aria-label')===word,word);
          click('.close-word');
          words++;
        }
      }
      check(saved()===before && player.paused && messagePlayer.paused,'stored data or sound');
      return {letters,steps,starsTouched,corners,words};
    }""")
    assert data['letters']==410 and data['steps']==1367 and data['words']==98,data
    assert not errors,errors
    print(data,'Completed every model and word. No awards or written strokes saved.')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        exercise(browser,'http://127.0.0.1:%d/'%server.server_port,Path(sys.argv[1]) if len(sys.argv)>1 else None)
        browser.close()
        server.shutdown()
