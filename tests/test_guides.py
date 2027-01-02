"""Check public labels, private local editing and practice on the real activity screens."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

DEFAULTS = ['앵두반','자두반','사과반','포도반']
CUSTOM = ['무지개꽃잎반','초록하늘별반','햇살반','WWWWWW']

def concurrent_names(browser, url):
    with browser.new_context(viewport={'width':320,'height':568},has_touch=True) as context:
        first,second=context.new_page(),context.new_page()
        key='soyoul.class-names.v1'
        first.goto(url)
        first.evaluate('([key,names])=>localStorage.setItem(key,JSON.stringify(names))',[key,CUSTOM])
        first.reload()
        second.goto(url)
        for page in (first,second):
            page.tap('main .edit-classes')
        second.tap('.defaults')
        second.tap('.save')
        first.wait_for_function('key=>localStorage.getItem(key)===null',arg=key)
        first.tap('.save')
        inputs=first.locator('.name-list input')
        assert '다른 창' in first.inner_text('.name-status')
        assert inputs.evaluate_all('els=>els.map(el=>el.value)')==DEFAULTS
        assert inputs.first.evaluate('el=>el===document.activeElement')
        assert first.evaluate('key=>localStorage.getItem(key)',key) is None
        inputs.first.fill('꽃반')
        second.tap('main .edit-classes')
        second.locator('.name-list input').last.fill('나무반')
        second.tap('.save')
        first.wait_for_function("key=>JSON.parse(localStorage.getItem(key))?.[3]==='나무반'",arg=key)
        first.tap('.save')
        expected=['꽃반',*DEFAULTS[1:3],'나무반']
        assert inputs.evaluate_all('els=>els.map(el=>el.value)')==expected
        first.tap('.save')
        first.reload()
        assert first.locator('.age-tabs [role=tab]').all_inner_texts()==expected
        print('Reset, concurrent name edits, focus and reload passed')

def run(browser, url):
    p = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, reduced_motion='reduce')
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(6000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    tabs = p.get_by_role('tablist',name='함께 놀 반 고르기').get_by_role('tab')
    assert tabs.all_inner_texts()==DEFAULTS
    assert p.locator('.age-tabs .fruit-icon[aria-hidden=true]').count()==4
    for key,fruit in zip(['little',0,1,2],['cherry','plum','apple','grape']):
        p.tap(f'#age-{key}')
        p.wait_for_function(f"!player.paused && player.src.endsWith('class-{fruit}.mp3')")
    p.keyboard.press('ArrowLeft')
    assert p.is_visible('#age-1[aria-selected=true]')
    p.tap('.try-how')
    p.wait_for_function("!player.paused && player.src.endsWith('how-menu.mp3')")
    p.tap('.demo-line .listen')
    p.tap('.demo-line .listen')
    assert p.evaluate('player.paused')
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.matches('.try-how')")
    p.tap('#sound')
    p.tap('main .edit-classes')
    inputs = p.locator('.name-list input')
    for bad in ['', '사과반','10세','<abc>','  ']:
        inputs.first.fill(bad)
        p.tap('.save')
        assert p.is_visible('.name-status') and p.evaluate('!localStorage.length')
    for i,label in enumerate(CUSTOM):
        inputs.nth(i).fill(label)
    p.tap('.save')
    assert tabs.all_inner_texts()==CUSTOM
    assert p.inner_text('.group h2').startswith('햇살반')
    p.reload()
    p.evaluate('document.fonts.ready')
    assert tabs.all_inner_texts()==CUSTOM
    p.tap('#age-1')
    p.wait_for_function("!player.paused && player.src.endsWith('how-ready.mp3')")
    p.tap('#sound')
    p.tap('#help')
    assert not p.locator('#class-guide').evaluate('el=>el.open')
    p.tap('#class-guide summary')
    assert p.locator('.class-example strong').all_text_contents()==CUSTOM
    assert '앵두반' not in p.inner_text('dialog[open]')
    p.tap('.settings-links .edit-classes')
    p.tap('.defaults')
    p.tap('.cancel')
    assert p.locator('.class-example strong').all_text_contents()==CUSTOM
    p.keyboard.press('Escape')
    for width,height in [(320,568),(390,844),(521,730),(768,1024),(844,390),(1024,768)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.evaluate(r"""() => {
          const check=(ok,desc)=>{if(!ok)throw Error(desc+' '+innerWidth+' '+JSON.stringify(filters))};
          const click=q=>document.querySelector(q).click();
          function labels() {
            const names=[document.body.innerText,...[...document.querySelectorAll('[aria-label],[alt],[data-listen]')]
              .flatMap(el=>[el.ariaLabel,el.alt,el.dataset.listen])];
            check(!names.some(name=>/(나이|연령|\d+\s*(세|살)|학년)/.test(name)),'public age');
            check(document.documentElement.scrollWidth<=innerWidth,'page width');
          }
          for (const room of classrooms) {
            click('#age-'+room.id);
            for (const mode of Object.keys(modes)) {
              click('#mode-'+mode);
              labels();
              check([...app.querySelectorAll('.age-tabs button')].every(b=>b.scrollWidth<=b.clientWidth+1
                && b.clientHeight>=44 && b.clientWidth>=44),'tab width');
              check(app.querySelectorAll('.age-tabs button[aria-selected=true]').length===1,'selected');
            }
          }
          click('#support-picture'); click('.card.sequence'); labels();
          check(app.textContent.includes(classroom(2).name),'sequence name');
          click('#home'); click('#support-both'); click('#mode-fun'); click('#help');
          labels();
          check(!classGuide.open,'guide reset');
          classGuide.open=true;
          check(guide.clientWidth>=guide.scrollWidth,'guide width');
          const close=guide.querySelector('.guide-head button');
          const top=close.getBoundingClientRect().top;
          for(const panel of guideBody.querySelectorAll('details')){
            panel.open=true;
            guideBody.scrollTop=guideBody.scrollHeight;
            const summary=panel.querySelector('summary');
            check(summary.clientHeight>=44 && summary.clientWidth>=44,'help target');
            check(guideBody.clientWidth>=guideBody.scrollWidth && guideBody.clientHeight>0,'scroll body');
            check(close.getBoundingClientRect().top===top,'help close');
            panel.open=false;
          }
          guide.close();
        }""")
    print('Labels, sound, keyboard, local editing and six viewports passed')
    p.tap('.pond-entry')
    p.tap('[data-route=boats]')
    assert p.locator('.mooring').count()==6
    p.tap('[data-level="0"]')
    p.locator('.mooring').first.tap()
    p.tap('.try-how')
    p.tap('[data-pick="1"]')
    p.tap('.demo-place button')
    assert p.is_visible('.demo-place .paper-boat')
    p.tap('.repeat-demo')
    p.tap('.close-how')
    assert p.inner_text('.goal-count')=='1 / 2' and p.locator('.mooring .paper-boat').count()==1
    p.locator('.mooring').last.tap()
    p.tap('.done')
    p.tap('#home')
    assert p.is_visible('#age-2[aria-selected=true]')
    p.tap('main .edit-classes')
    p.tap('.defaults')
    p.tap('.save')
    assert tabs.all_inner_texts()==DEFAULTS
    assert p.evaluate('localStorage.length===2 && !localStorage.getItem(namesKey) && stars.size===1 && earned.size===1')
    p.evaluate("localStorage.setItem(namesKey,JSON.stringify(['<b>','A','B','C']))")
    p.reload()
    assert tabs.all_inner_texts()==DEFAULTS
    p.tap('#sound')
    print('Level independence, saved progress and rejection of invalid storage passed')
    for width,height in [(320,568),(844,390),(768,1024)]:
        p.set_viewport_size(dict(width=width,height=height))
        count = p.evaluate("""() => {
          const one=q=>document.querySelector(q);
          const click=q=>one(q).click();
          let n=0;
          function check(ok,detail) {
            if (!ok) throw Error(detail+' '+innerWidth+' '+one('h1').textContent+' '+tutorial.innerText);
          }
          function state() {
            return JSON.stringify([recent,filters,localStorage,stars.size,earned.size,app.innerHTML]);
          }
          function rehearse(option) {
            const prior=state();
            click('.try-how');
            for(let step=0;step<8;step++) {
              check(tutorial.open && tutorial.clientWidth>=tutorial.scrollWidth,'dialog width');
              check(!one('.demo-line .listen').offsetWidth && player.paused && !effectsOn,'muted');
              for(const b of tutorial.querySelectorAll('button')) if(b.offsetWidth) {
                check(b.offsetWidth>=44 && b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1,'target '+b.outerHTML.slice(0,70));
              }
              if(one('.use-demo'))break;
              const choices=tutorial.querySelectorAll('[data-pick]');
              check(choices.length>0,'no targets');
              (step===0 && option ? one('[data-pick="'+option+'"]') : choices[choices.length-1]).click();
            }
            check(!!one('.use-demo'),'finish');
            click('.close-how');
            check(prior===state(),'changed activity');
            n++;
          }
          for(const room of classrooms) {
            click('#age-'+room.id);
            for(const mode of Object.keys(modes))rehearse(mode);
            if(room.id==='little') {
              for(const item of Object.values(littleMenu).flat()) { playLittle(item); rehearse(); }
            } else {
              for(const item of activities) {
                const game=item.id==='sequence'?{...item,story:book,expanded:true}:item;
                startActivity(game,room.id,room.id); rehearse();
              }
              for(const item of conversations[room.id]) { practice(item); rehearse(); }
              chooseSequenceBook(room.id); rehearse();
              openPond(room.id); rehearse();
              pondConversation(room.id,0); rehearse();
              pondConversation(room.id,1); rehearse();
              for(const story of [...classics.filter(s=>s.age===room.id),book]){
                readBook(room.id,story,true); rehearse();
              }
            }
            click('#home');
          }
          return n;
        }""")
        print(width, count, 'guided examples completed without changing scores or progress')
    p.tap('.try-how')
    p.tap('[data-pick=chat]')
    p.tap('[data-pick]')
    p.tap('[data-pick="1"]')
    me, reply = p.evaluate('pondTalk[filters.age][0][4].slice(0,2)')
    assert me in p.inner_text('.demo-me') and reply in p.inner_text('.demo-friend')
    p.tap('[data-pick]')
    p.tap('.use-demo')
    assert p.is_visible('.pond-dialogue')
    p.tap('#home')
    assert p.is_visible('#mode-chat[aria-selected=true]')
    p.tap('#mode-tale')
    p.tap('.card.pond')
    p.tap('.forward')
    p.tap('.continuous')
    p.tap('.try-how')
    p.tap('[data-pick]')
    p.tap('.use-demo')
    assert p.inner_text('.count').startswith('2 /') and '이어 보기' in p.inner_text('.continuous')
    p.tap('#home')
    p.tap('#mode-fun')
    p.tap('.card.bounce')
    p.tap('.launch')
    p.tap('.try-how')
    p.tap('.close-how')
    assert p.inner_text('.launch')=='계속'
    assert not errors, errors
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
    p.reload()
    p.tap('main .edit-classes')
    inputs.last.fill('구름반')
    p.tap('.save')
    assert tabs.last.inner_text()=='구름반' and '저장이 안' in p.inner_text('#save-notice')
    assert not errors,errors
    print("Menu launch, reading and brick pause, blocked storage passed")

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        concurrent_names(browser,f'http://127.0.0.1:{server.server_port}/')
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
