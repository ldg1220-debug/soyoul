"""Integration checks for the pond, shared pause and family panel."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


def run(browser, url):
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.add_init_script("""
      window.check = (ok, msg)=>{ if (!ok) throw Error(msg); };
      window.one = s=>document.querySelector(s);
      window.all = s=>[...document.querySelectorAll(s)];
      window.tap = s=>one(s).click();
    """)
    p.goto(url)
    p.set_default_timeout(8500)
    p.evaluate("document.fonts.ready")
    clips = [f.stem for f in (root / 'prototype/assets/voice').glob('*.mp3')]
    p.evaluate("""ids => {
      const voices = new Set(ids);
      for(const id in pondLines) check(voices.has(id), id);
      for(const age of [0,1,2]) for(const level of [0,1,2]) {
        for(const item of pondGames.slice(1)) for(let n=0;n<50;n++){
          const qs = courseQuestions({item,age,level,target:3});
          check(qs.length===3, item.title);
          const [a,b,c] = qs;
          if(item.id==='pondWords'){
            check(a.answer===b.model && a.pondPage===b.pondPage, 'same');
            check(!a.choices.includes(c.explain) && a.pondPage!==c.pondPage,'new example');
            check(c.focusWord.replace('<mark>□</mark>',c.answer)===c.explain, 'spelling');
            check([...b.model].every(ch=>b.choices.includes(ch)),'train');
            check(b.choices.length===b.model.length+(level===2?1:0),'extra');
            check(pondWords[age].some(([word,page])=>word===a.answer && page===a.pondPage),'age');
          } else {
            check(a.icon===b.icon && b.icon!==c.icon && a.answer===b.divide,'grouping');
            check(a.answer<b.answer && c.counters!==b.answer && c.counters!==a.answer,'change');
            for (const q of qs) check(q.counters<=[5,10,20][level] &&
              q.counters-q.crossed===q.answer && q.choices.length===2+level,'arithmetic');
          }
          for(const q of qs) {
            check(q.train || (q.choices.includes(q.answer) &&
              new Set(q.choices).size===q.choices.length),'unique answers');
            for(const id of [q.line||'ask-'+q.ask,'hint-'+q.ask,...q.intro,...q.sample,
              ...(q.hintAudio||[]),...Object.values(q.clips||{})]) check(voices.has(id),id);
          }
        }
      }
    }""", clips)
    print('900 lesson sets, different examples, artwork references, voice IDs passed')
    p.tap('#help')
    p.tap('.guide-settings')
    assert not p.is_visible('#rest-panel .secondary')
    p.tap('.rest-background')
    p.tap('.rest-taps')
    p.tap('#rest-panel .primary')
    assert p.evaluate("""soundOn && !tapsOn && getComputedStyle(document.body).backgroundImage==='none'
      && getComputedStyle(document.body,'::before').content==='none'""")
    p.tap('#age-little')
    p.tap('#mode-tale')
    p.tap('.card.puddle')
    for _ in range(2):
        p.tap('.forward')
    p.tap('.pond-talk')
    assert p.locator('.choice').count() == 2 and not p.is_visible('.level')
    p.locator('.choice').last.tap()
    assert '고개' in p.inner_text('.me') and not p.is_visible('.swap')
    p.tap('.home-idea .listen')
    p.wait_for_function("!player.paused && player.src.endsWith('pond-family.mp3')")
    p.tap('.retry-talk')
    p.locator('.choice').first.tap()
    assert '기다려' in p.inner_text('.me')
    p.tap('.leave-pond')
    assert p.evaluate("localStorage.length===0 && !stars.size && !earned.size")
    p.tap('#age-1')
    assert p.evaluate("!recent.length")
    p.tap('.card.pond')
    p.tap('.short')
    p.tap('.continuous')
    p.wait_for_function("!player.paused && player.currentTime>.1")
    p.tap('#rest')
    assert p.evaluate('player.paused')
    position = p.evaluate('player.currentTime')
    p.tap('.rest-motion')
    p.tap('.rest-background')
    p.tap('#rest-panel .primary')
    assert p.evaluate('player.paused && backgroundOn && !effectsOn')
    assert '이어 보기' in p.inner_text('.continuous')
    p.tap('.continuous')
    p.wait_for_function('n=>!player.paused && player.currentTime>n', arg=position)
    for _ in range(3):
        p.tap('.forward')
    p.wait_for_timeout(370)  # Choose Finish separately from the last turn.
    p.tap('.forward')
    p.tap('.pond-talk')
    p.locator('.choice').first.tap()
    p.tap('.swap')
    assert '오리' in p.inner_text('h1')
    p.wait_for_timeout(370)  # Exit is under the previous swap button.
    p.tap('.leave-pond')
    p.tap('[data-route="boats"]')
    p.locator('.mooring').first.tap()
    assert p.evaluate("typeof popContext==='undefined'")
    p.locator('.palette button').nth(3).tap()
    p.locator('.mooring').first.tap()
    assert p.inner_text('.goal-count') == '1 / 4'
    p.tap('#rest')
    p.tap('.rest-sound')
    p.tap('.rest-taps')
    p.tap('.rest-motion')
    p.tap('#rest-panel .primary')
    assert p.evaluate("!soundOn && tapsOn && effectsOn && player.paused")
    assert p.locator('.mooring').first.get_attribute('data-paper') == '3'
    p.tap('.undo')
    assert p.locator('.mooring').first.get_attribute('data-paper') == '0'
    for slot in p.locator('.mooring').all()[1:]:
        slot.tap()
    assert p.evaluate('stars.size===1 && popContext && player.paused')
    p.tap('.undo')
    p.locator('.mooring').last.tap()
    assert p.evaluate('stars.size===1')
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_function('!effectsOn && document.body.classList.contains("calm")')
    assert p.evaluate("one('.mooring svg').getAnimations().length===0")
    p.tap('#sound')
    assert p.evaluate("!soundOn && !tapsOn")
    p.tap('#sound')
    assert p.evaluate("!soundOn && tapsOn")
    p.tap('.done')
    p.tap('.back-pond')
    p.tap('#help')
    p.tap('#family summary')
    assert p.locator('#family li').all_text_contents() == ['종이배 띄우기','오리와 거북이 역할놀이']
    assert '종이배' in p.inner_text('#family .suggestion')
    p.tap('.clear-recent')
    assert not p.locator('#family li').count()
    assert p.evaluate("stars.size===1 && earned.size===2 && localStorage.length===2")
    p.keyboard.press('Escape')
    p.tap('#rest')
    p.tap('#rest-panel .secondary')
    p.tap("#mode-fun")
    p.tap('.card.bounce')
    p.tap('.launch')
    p.tap('#rest')
    p.tap('#rest-panel .primary')
    assert p.inner_text('.launch')=='계속'
    p.tap('#home')
    p.reload()
    p.tap('#help')
    p.tap('#family summary')
    assert p.locator('#family li').count()==0
    p.keyboard.press('Escape')
    p.tap('#sound')
    print('Shared story, book pause, role switch, sound channels, reduced motion, boats, summary passed')
    p.evaluate("""() => {
      for(const age of [0,1,2]) for(const role of [0,1]){
        const [friend,intro,,...choices]=pondTalk[age][role];
        check(new Set(choices.map(row=>row[1])).size===3,'distinct replies');
        for(const [i,[line,reply,,tip]] of choices.entries()) {
          pondConversation(age,role);
          check(one('.prompt span').textContent===intro,'prompt');
          all('.choice')[i].click();
          check(one('.me span').textContent===line && one('.friend span').textContent===reply,'answer');
          check(one('.home-idea').textContent.includes(tip),'tip');
          tap('.swap');
          check(one('h1').textContent.includes(friend),'swap');
          tap('.leave-pond');
        }
      }
      showHome();
      const original=courseQuestions;
      courseQuestions = run => window.batch=original(run);
      const solve = row=>{
        for (const c of row.train?[...row.model]:[String(row.answer)]) {
          all('.answer').find(b=>!b.disabled && b.textContent===c).click();
        }
        tap('.advance');
      };
      tap('#mode-learn');
      for (const info of pondGames.slice(1)) {
        tap('#support-'+info.mode);
        tap('.pond-entry');
        const [a,b,c]=batch;
        const wrong=all('.answer').find(b=>b.textContent!==String(a.answer));
        wrong.click();wrong.click();
        check(one('.clue.suggest-help') && one('.explain').hidden,'offer');
        tap('.clue');
        solve(a);solve(b);solve(c);
        const before=stars.size;
        check(one('.revisit').textContent.includes('1개'),'only one');
        tap('.revisit');solve(a);
        check(!one('.revisit') && stars.size===before,'no duplicates');
        tap('.more');
      }
      tap('#mode-chat');tap('.pond-entry');check(one('.pond-dialogue'),'chat route');
      tap('#home');
    }""")
    print('All 18 reply paths, both lesson reviews and alternate entry points passed')
    p.tap('#sound')
    for w,h in [(320,568),(390,844),(768,1024),(844,390),(1024,768),(1366,850)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""() => {
          const layout = label => {
            check(document.documentElement.scrollWidth<=innerWidth,innerWidth+' '+label+' overflow');
            for (const b of all('button,select,summary')) {
              if (b.offsetWidth) check(Math.min(b.offsetWidth,b.offsetHeight)>=44,
                [innerWidth,label,b.className,b.offsetWidth,b.offsetHeight].join(' '));
            }
            const entry=one('.pond-entry');
            if(entry) check(one('.pond-title').getBoundingClientRect().right <=
               one('.entry-go').getBoundingClientRect().left,'entry '+innerWidth+' '+entry.textContent);
          };
          pondConversation('little');layout('little');
          check(all('.young .choice').every(b=>b.offsetHeight>=64),'large');
          tap('#home');
          for (const age of [0,1,2]) {
            tap('#age-'+age);
            tap('#mode-chat');layout('chat');tap('#mode-fun');layout('home');
            tap('.pond-entry');layout('hub');
            for (const role of [0,1]) {
              pondConversation(age,role);layout('role');
              all('.choice')[2].click();layout('reply');tap('.leave-pond');
            }
            for (const item of pondGames){
              tap('[data-route="'+item.id+'"]');layout(item.title);
              if (item.subject) {tap('.clue');layout('hint');}
              tap('#home');tap('.pond-entry');
            }
            tap('#home');
          }
          tap('.pond-entry');tap('#rest');layout('rest');restPanel.close('resume');tap('#home');
          tap('#help');tap('#family summary');layout('family');guide.close();
        }""")
    assert not errors, errors
    print('Six viewport sizes, large toddler actions, controls and heading clearance passed')
    p.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
