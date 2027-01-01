"""Exercise the writing example, interrupted pen strokes and short screens."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright

SIZES=[(320,568),(375,667),(390,844),(545,320),(568,320),(640,360),(844,390),(768,1024),(1024,768)]


def check_turns(page):
    # Include short turns inside final consonants. A small chamfer is OK.
    # Going straight from start to end must never count as a corner.
    count=page.evaluate("""()=>{
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      const letters=[0,1,2].flatMap(age=>writingBank(age,'ko').flatMap(({word})=>[...word]));
      const paths=new Set([...Object.values(sketchPaths).flat(),
        ...letters.flatMap(c=>letterPlan(c).flatMap(x=>x.paths))]);
      let cases=0;
      for(const d of paths){
        if(!/^M[0-9. ]+(H[0-9.]+V|V[0-9.]+H)[0-9.]+$/.test(d))continue;
        path.setAttribute('d',d);
        const track=measureStroke(path),start=track.points[0],end=track.points.at(-1);
        const corner=d.indexOf('H')<d.indexOf('V')?{x:end.x,y:start.y}:{x:start.x,y:end.y};
        const cut=Math.min(12,Math.min(Math.abs(start.x-end.x),Math.abs(start.y-end.y))*.3);
        const near=p=>({x:corner.x+Math.sign(p.x-corner.x)*cut,y:corner.y+Math.sign(p.y-corner.y)*cut});
        for(const tolerance of [39,34,30]){
          for(const via of [[],[corner],[near(start),near(end)]]){
            let a=start,position=0;
            for(const b of [...via,end]){
              const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3);
              for(let j=1;j<=n;j++){
                const x=Math.round(a.x+(b.x-a.x)*j/n),y=Math.round(a.y+(b.y-a.y)*j/n);
                position=track.advance(position,{x,y},tolerance);
              }
              a=b;
            }
            const done=position>=track.points.length-2 || track.nearEnd(position,end,18);
            check(done===(via.length>0),[d,tolerance,via.length,position].join(' '));
          }
          cases++;
        }
      }
      return cases;
    }""")
    assert count>=171,count
    print(count,'path and level combinations. Exact and rounded turns accepted, diagonals rejected.')
    result=page.evaluate("""()=>{
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      const words=[0,1,2].flatMap(age=>writingBank(age,'ko').flatMap(({word})=>[...word]));
      const paths=new Set([...Object.values(sketchPaths).flat(),
        ...words.flatMap(c=>letterPlan(c).flatMap(x=>x.paths))]);
      let short=0, close=0;
      for(const d of paths){
        path.setAttribute('d',d);
        const track=measureStroke(path), n=track.points.length-1, end=track.points[n];
        // Supplying the endpoint alone cannot shortcut a loop or a corner.
        for(const i of [0,Math.floor(n*.6),...track.turns.map(t=>t.i)]){
          check(!track.nearEnd(i,end,18),d+' skip '+i);
        }
        if(n<3)continue;
        const near=track.points[n-2];
        if(track.nearEnd(n-2,near,18))close++;
        else short++;
        check(!track.nearEnd(n-2,{x:end.x+24,y:end.y},18),d+' far lift');
      }
      return {paths:paths.size,close,short};
    }""")
    assert result['close'] and result['short'],result
    print(result,'release limits, including closed strokes and short endings')


def check_practice_home(page):
    page.tap('#rest')
    page.tap('.calm-play')
    page.tap('#rest-panel .primary')
    page.tap('#sound')
    for i,words in enumerate([('나비','cat'),('공책','moon'),('로켓','xylophone')]):
        page.tap(f'[data-group="{i}"]')
        for n,word in enumerate(words):
            button=page.locator(f'[data-write="{n}"]')
            assert word in button.inner_text()
            button.tap()
            assert page.input_value('.sketch-select')==word
            page.tap('.study-stroke')
            assert not page.is_visible('.model-pencil') and not page.is_visible('.run-model')
            assert page.evaluate("player.paused")
            page.tap('.leave-model')
            page.tap('#home')
            assert page.get_attribute(f'[data-group="{i}"]','aria-pressed')=='true'
    page.tap('[data-write="2"]')
    for tab in ['syllables','roman','digits','letters','lines']:
        page.tap(f'[data-tab="{tab}"]')
        page.tap('.study-stroke')
        page.tap('.close-stroke')
        page.tap('.tap-stroke')
        assert page.locator('.ink path').count()==1
    page.tap('[data-tab="free"]')
    page.tap('.stamps button:first-child')
    page.tap('.sketch-pad')
    assert page.locator('.print-mark').count()==1
    page.tap('.undo-mark')
    assert not page.locator('.print-mark').count()
    page.tap('#home')
    page.tap('#sound')
    page.tap('#rest')
    page.tap('.calm-play')
    page.tap('#rest-panel .primary')
    print('Class and word choices, calm mode, mute, five practice tabs and free drawing passed.')


def check(browser,url=None,mini=None):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=bool(mini))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(12000)
    if mini:
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_content(mini.read_text(),timeout=60000)
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    assert not errors,errors
    p.evaluate('''()=>{
      window.one=s=>document.querySelector(s);
      window.click=s=>one(s).click();
      window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
      window.startWord=(age,lang,word)=>{filters.age=age;openNotebook(age,lang,word)};
      window.startPaper=(tab,id)=>{filters.age=1;openSketch(1,tab,null,id)};
      window.work=()=>[one('.ink').innerHTML,one('.partial').getAttribute('stroke-dasharray'),
        one('.pen-head').getAttribute('transform'),one('.sketch-select').value,one('.undo-mark').disabled,
        one('.redo-mark').disabled,one('.spelling-steps')?.innerHTML];
    }''')
    if mini:
        check_practice_home(p)
    check_turns(p)
    p.evaluate("startWord(1,'ko','공책')")
    pad=p.locator('.sketch-pad')
    dev=p.context.new_cdp_session(p)
    def pen(event,x,y):
        box=pad.bounding_box()
        dev.send('Input.dispatchMouseEvent',dict(type='mouse'+event,button='left',
            pointerType='pen',buttons=int(event!='Released'),x=box['x']+box['width']*x/240,
            y=box['y']+box['height']*y/240,force=0 if event=='Released' else .5))
    pen('Pressed',61,30)
    pen('Released',179,76)
    assert not p.locator('.ink path').count()
    p.tap('.wipe')
    pen('Pressed',61,30)
    pen('Moved',119,30)
    pen('Released',119,30)
    saved=p.evaluate('work()')
    assert p.is_visible('.partial')
    p.tap('.study-stroke')
    p.wait_for_function("one('.model-active').getAttribute('stroke-dasharray').split(' ')[0]>8")
    p.tap('.run-model')
    assert p.inner_text('.run-model')=='이어 보기'
    position=p.get_attribute('.model-active','stroke-dasharray')
    p.wait_for_timeout(220)
    assert p.get_attribute('.model-active','stroke-dasharray')==position
    p.tap('.model-name .listen')
    p.wait_for_function("!player.paused && player.src===(typeof clips==='undefined'?new URL('prototype/assets/voice/syllable-44277.mp3',location).href:clips['syllable-44277'])")
    p.keyboard.press('ArrowRight')
    assert '2 /' in p.inner_text('.model-progress')
    p.tap('.restart-model')
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    fixed=p.get_attribute('.model-active','stroke-dasharray')
    p.wait_for_timeout(180)
    assert p.get_attribute('.model-active','stroke-dasharray')==fixed
    p.set_viewport_size(dict(width=568,height=320))
    p.keyboard.press('Escape')
    assert p.evaluate('work()')==saved
    assert p.evaluate("player.paused && document.activeElement.matches('.study-stroke')")
    p.wait_for_timeout(120)
    pen('Pressed',119,30)
    pen('Moved',179,30)
    pen('Released',179,76)
    assert p.locator('.ink path').count()==1
    p.tap('.study-stroke')
    assert '2 /' in p.inner_text('.model-progress')
    p.tap('.leave-model')
    assert p.locator('.ink path').count()==1
    p.tap('.undo-mark')
    p.tap('.study-stroke')
    p.tap('.leave-model')
    p.tap('.redo-mark')
    assert p.locator('.ink path').count()==1
    p.set_viewport_size(dict(width=390,height=844))
    p.evaluate("startPaper('roman','i')")
    p.tap('.study-stroke')
    p.wait_for_function("one('.run-model').innerText==='다시 보기'")
    assert p.inner_text('.model-progress')=='2 / 2 획'
    p.tap('.restart-model')
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_selector('.run-model',state='hidden')
    assert not p.is_visible('.model-pencil')
    p.tap('.later-stroke')
    assert p.inner_text('.model-progress')=='2 / 2 획'
    p.tap('.leave-model')
    assert not p.locator('.ink path').count()
    p.tap('#sound')
    assert not errors,errors
    print('Diagonal rejected, partial pen stroke, voice, pause, rotation, focus, undo/redo and reduced motion passed.')
    sizes=SIZES
    for w,h in sizes:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(60)
        p.evaluate("""()=>{
          function fits(q,label){
            const b=one(q),r=b.getBoundingClientRect();
            if(!b.offsetWidth && b.tagName==='BUTTON')return;
            check(r.top>=-.1 && r.bottom<=innerHeight+.5 && r.left>=0 && r.right<=innerWidth+.5 &&
              r.width>=43.95 && r.height>=43.95 && b.scrollWidth<=b.clientWidth+1,
              [label,innerWidth,q,Math.round(r.top),Math.round(r.bottom),r.width,r.height,b.scrollWidth,b.clientWidth].join(' '));
          }
          const paper=['.sketch-pad','.zoom-paper','.pen-only','.study-stroke','.tap-stroke','.hint-stroke','.star-mode','.undo-mark','.redo-mark'];
          for(const [label,open] of [['ko',()=>startWord(1,'ko','돼지')],['long',()=>startWord(2,'en','xylophone')],
          ['abc',()=>startPaper('roman','A')],['jamo',()=>startPaper('letters','ㄱ')]]){
            open();
            for(const size of ['normal','large']){
              if(size==='large')click('.zoom-paper');
              click('.hint-stroke');
              paper.forEach(q=>fits(q,label+' '+size));
              check(!!one('.stroke-arrows path'),'direction '+label);
              click('.study-stroke');
              check(!one('.model-pencil').getAnimations().length && one('.run-model').hidden,'calm');
              fits('.stroke-example',label);
              for(const selector of ['.prior-stroke','.later-stroke','.leave-model','.close-stroke','.restart-model'])
                fits(selector,label);
              click('.leave-model');
              check(!one('.ink path'),'credit for watching');
            }
          }
        }""")
    print('Paper, example, undo and touch alternatives visible at 9 sizes, normal and large.')
    # Inspect every example in both languages. The model is allowed to
    # navigate independently but must not change the paper or give rewards.
    data=p.evaluate("""()=>{
      const State=()=>typeof stars==='undefined'?'':JSON.stringify([localStorage,stars.size,earned.size]);
      const state=State(),keys=new Set();
      let letters=0,steps=0,angled=0;
      function guide(model,sound,id){
        const before=JSON.stringify(work());
        click('.study-stroke');
        keys.add(one('.model-name .listen').dataset.play);
        check(one('.model-name .listen').dataset.play===sound,'voice '+id);
        model.forEach((d,i)=>{
          const current=one('.model-active');
          check(current.getAttribute('d')===d && one('.model-meter .now')===one('.model-meter').children[i],id+' '+i);
          check(one('.prior-stroke').disabled===(i===0) && one('.later-stroke').disabled===(i===model.length-1),id);
          if(i<model.length-1)click('.later-stroke');
          steps++;
        });
        click('.close-stroke');
        check(JSON.stringify(work())===before,id+' changed the paper');
        letters++;
      }
      for(const [tab,[title,ids]] of Object.entries(sketchGroups))for(const id of ids){
        startPaper(tab,id);
        guide(sketchPaths[id],sketchKey(id),id);
      }
      const examples=letters;
      for(const lang of ['ko','en'])for(const age of lang==='ko'?[0,1,2]:[0]){
        for(const row of writingBank(age,lang)){
          startWord(age,lang,row.word);
          [...row.word].forEach((id,i)=>{
            if(i)one('.spelling-steps').children[i].click();
            const strokeList=letterPlan(id).flatMap(part=>part.paths);
            guide(strokeList,lang==='en'?sketchKey(id):row.word.length===1?row.sound:syllableClips([id])[id],id);
            if(!/^M[0-9. ]+(H[0-9.]+V|V[0-9.]+H)/.test(strokeList[0]))return;
            const pad=one('.sketch-pad'),box=pad.getBoundingClientRect(),path=one('.guide-stroke');
            pad.setPointerCapture=()=>{};
            const pt=(e,{x,y})=>pad.dispatchEvent(new PointerEvent('pointer'+e,{pointerId:8,pointerType:'pen',
              isPrimary:true,button:0,clientX:box.x+box.width*x/240,clientY:box.y+box.width*y/240}));
            for(const b of app.querySelectorAll('.sketch-levels button')){
              b.click();
              pt('down',path.getPointAtLength(0));pt('up',path.getPointAtLength(path.getTotalLength()));
              check(!one('.ink path'),row.word+' '+id+' diagonal '+b.innerText);
              if(!one('.wipe').disabled)click('.wipe');
              angled++;
            }
          });
        }
      }
      check(State()===state && player.paused,'activity records or speech');
      if(typeof clips!=='undefined')for(const key of keys)check(clips[key],'missing '+key);
      return {keys:[...keys],letters,examples,steps,angled};
    }""")
    keys=data.pop('keys')
    assert data['examples']==122 and data['letters']==410
    assert all((ROOT/'prototype'/'assets'/'voice'/(k+'.mp3')).exists() for k in keys)
    assert not errors,errors
    print(data,len(keys),'sound files. Matched every illustrated stroke without saving work or changing awards.')
    p.close()


ROOT=Path(__file__).resolve().parents[1]
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        if len(sys.argv)>1:
            check(browser,mini=Path(sys.argv[1]))
        else:
            handler=partial(SimpleHTTPRequestHandler,directory=str(ROOT))
            with ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
                Thread(target=server.serve_forever,daemon=True).start()
                check(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
                server.shutdown()
        browser.close()
