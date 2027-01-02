"""Exercise the question banks, fresh practice and optional family notes."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def review_levels(page):
    # A clue counts for review even when closed without submitting an answer.
    page.evaluate("startActivity(courses.find(item=>item.id==='count'),1,0)")
    page.locator('.clue').press('Enter')
    page.locator('.clue').press('Enter')
    change = page.locator('[data-level="2"]')
    dialog = page.locator('#change-level')
    change.focus()
    page.keyboard.down('Enter')
    page.keyboard.down('Enter')
    page.keyboard.up('Enter')
    assert dialog.is_visible()
    assert page.evaluate("document.activeElement.matches('#change-level .secondary')")
    page.keyboard.press('Escape')
    page.wait_for_function("!changeLevel.open && !changeLevel.onclose")
    assert page.inner_text('.goal-count') == '0 / 3'
    page.evaluate("""()=>{
      for(const row of batch){
        const pick=[...document.querySelectorAll('.answer')].find(b=>b.textContent===String(row.answer));
        pick.click();
        document.querySelector('.advance').click();
      }
    }""")
    assert '1개' in page.inner_text('.revisit')
    page.locator('.revisit').press('Enter')
    answers = page.locator('.answer').all_text_contents()
    change.press('Enter')
    dialog.locator('.secondary').press('Enter')
    page.wait_for_function("!changeLevel.open && !changeLevel.onclose")
    assert page.inner_text('.goal-count') == '0 / 1'
    assert page.locator('.answer').all_text_contents() == answers
    change.press('Enter')
    dialog.locator('.primary').press('Enter')
    page.wait_for_selector('[data-level="2"][aria-pressed="true"]')
    assert page.inner_text('.goal-count') == '0 / 5'
    page.locator('#home').press('Enter')


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    page.set_default_timeout(8000)
    page.evaluate('document.fonts.ready')
    clips = [p.stem for p in (root / 'prototype/assets/voice').glob('*.mp3')]
    page.evaluate(r"""known => {
      const check = (ok, msg)=>{ if (!ok) throw Error(msg) };
      const voices = new Set(known);
      const questions = Object.values(reviewBank).flat(2);
      check(questions.length === 144 && new Set(questions.map(q=>q.question)).size === 144,'bank');
      for (const q of questions) {
        check(q.choices.length === 4 && new Set(q.choices).size === 4 &&
              q.choices.includes(q.answer) && q.explanation.length, q.question);
        if (q.counters) check(q.counters-(q.crossed || 0)===parseInt(q.answer), q.question);
      }
      check(alphabet.length === 26 && alphabet.every(([letter,,word],i) =>
        letter.charCodeAt(0) === i+65 && word.startsWith(letter.toLowerCase())), 'ABC');
      check(new Set(pictureWords.flat().map(r=>r.word)).size===72,'words');
      for(const bank of pictureWords)for(const r of bank){
        check(bank.length===24 && voices.has(r.sound),r.word);
        check(studyImage(r.image).includes('aria-label="'+r.word+'"'),r.word);
      }
      const pictures = [book, ...classics].flatMap(item=>pictureBooks[item.id].map((_,i)=>{
        const cell = artCell(item,i,true);
        return cell.className.split(' page-')[0]+cell.style;
      }));
      check(pictures.length===300 && new Set(pictures).size===300, 'story panels');
      for(const age of [0,1,2]) for(const level of [0,1,2]) for(const item of courses) {
        const id = item.id, target = 3 + level;
        const seen = new Set();
        for(let loop=0;loop<15;loop++){
          const batch = courseQuestions({item,age,level,target});
          check(batch.length===target, id);
          const unique = new Set();
          for(const q of batch) {
            if (q.line || q.english || q.label) {
              const tag = q.line || (q.english ? q.english+q.meaning : q.label);
              unique.add(tag); seen.add(tag);
            }
            if (q.train) {
              const tiles = q.choices.slice();
              for(const c of q.model) {
                check(tiles.includes(c),q.model);
                tiles.splice(tiles.indexOf(c),1);
              }
            } else {
              check(new Set(q.choices).size===q.choices.length && q.choices.includes(q.answer),id);
              check(q.choices.length === (id==='compare'?2:2+level),id);
            }
            const sounds = [q.line || 'ask-'+q.ask, 'hint-'+(q.help || q.ask),
              ...q.sample,...(q.hintAudio||[]),...(q.intro||[]),...Object.values(q.clips||{})];
            for(const name of sounds) check(voices.has(name), id+' '+name);
            if(q.label) check(pictureWords[age].some(r=>r.word===q.label && r.image===q.image), q.label);
            if(id==='letters'){
              const c=q.focusWord.match(/<mark>(.)<\/mark>/)[1];
              check(decompose(c)[level]===q.answer && q.focusLabel.endsWith(c),q.focusLabel);
            }
            if(id==='count'||id==='sums'){
              check(q.counters - q.crossed === q.answer && q.counters<=[5,10,20][level],id);
            }
            if(id==='compare') check((q.ask==='more'?Math.max:Math.min)(...q.choices)===q.answer,id);
            if(id==='abc' && level===1) check(q.meaning,'silent ABC');
          }
          if(unique.size) check(unique.size===target, id+' duplicates');
          if(id==='sums') check(new Set(batch.map(q=>q.ask)).size===2,'operators');
        }
        if (reviewBank[id]) check(seen.size===reviewBank[id][level].length,id);
        if (id==='abc') check(seen.size===26,id);
      }
      const original=courseQuestions;
      courseQuestions = run => window.batch=original(run);
    }""", clips)
    print("300 panels, 144 questions, 72 words, alphabet and 1,890 generated rounds passed")
    page.tap('#mode-learn')
    for topic, n in [('hangul', 5), ('math', 7), ('english', 2)]:
        page.tap('#support-'+topic)
        assert page.locator('.card').count() == n
    page.tap('#support-both')
    page.tap('.card.count')
    page.locator('.counter').first.tap()
    page.locator('.counter').first.tap()
    assert page.locator('.counter[aria-pressed=true]').count() == 1
    page.wait_for_function("player.src.endsWith('count-1.mp3') && !player.paused")
    page.locator('.answer-wrap .listen').first.tap()
    page.wait_for_function("player.src.includes('num-') && !player.paused")
    assert page.inner_text('.goal-count') == '0 / 4'
    page.tap('#sound')
    page.tap('#home')
    review_levels(page)
    page.evaluate("""() => {
      const click = s=>document.querySelector(s).click();
      const check = ok=>{if(!ok)throw Error(document.querySelector('h1').textContent)};
      const solve = row => {
        for(const c of row.train?[...row.model]:[String(row.answer)]){
          [...document.querySelectorAll('.answer')].find(b=>!b.disabled && b.textContent===c).click();
        }
        click('.advance');
      };
      for(const item of courses) {
        click('.card.'+item.id);
        const [first,second,...rest]=batch;
        const wrong=[...document.querySelectorAll('.answer')].find(b=>b.textContent!==
          (first.train?first.model[0]:String(first.answer)));
        wrong.click();wrong.click();
        check(document.querySelector('.advance').hidden);
        check(document.querySelector('.suggest-help') && document.querySelector('.explain').hidden);
        solve(first);
        click('.clue');click('.clue');click('.clue');
        solve(second);
        rest.forEach(solve);
        const starsBefore=stars.size;
        check(document.querySelector('.revisit').textContent.includes('2개'));
        click('summary');
        check(document.querySelector('.family-note p').textContent.includes('2문제'));
        click('.revisit');
        check(document.querySelector('progress').max===2);
        for(const row of [first,second]) {
          check(document.querySelector('.prompt').dataset.line===(row.line||'ask-'+row.ask));
          solve(row);
        }
        check(!document.querySelector('.revisit') && stars.size===starsBefore);
        check(document.querySelector('.family-note p').textContent.includes('이번 복습'));
        click('.more');
      }
    }""")
    page.wait_for_function('!awardTask')
    assert page.evaluate("Object.keys(localStorage).sort().join() === [levelKey,storageKey].sort().join()")
    print("Counter taps, optional review, activity summaries and storage boundaries passed")
    page.tap('#sound')
    for w, h in [(320,568), (390,844), (768,1024), (844,390)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.evaluate("""() => {
          function layout(label){
            const small=[...document.querySelectorAll('button,summary,select')].filter(e=>
              e.offsetWidth && (e.offsetWidth<44 || e.offsetHeight<44));
            if(small.length || document.documentElement.scrollWidth>innerWidth)
              throw Error(innerWidth+' '+label+' '+small.map(e=>[e.className,e.offsetWidth,e.offsetHeight]));
          }
          layout('home');
          for(const item of courses) for(const level of [0,1,2]){
            startActivity(item, 2, level);
            layout(item.id);
            document.querySelector('.clue').click();
            layout(item.id+' hint');
            document.querySelector('#home').click();
          }
        }""")
    page.reload()
    assert not page.is_visible('.revisit') and not page.is_visible('.family-note')
    assert not errors, errors
    page.close()
    print("All 14 courses passed narrow, portrait and landscape control checks")


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
