"""Non-repeating picture, phrase and sentence games with optional story pages."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width":390,"height":844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(8000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.evaluate("""()=>{
      window.check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
      window.all=s=>[...document.querySelectorAll(s)];
      window.one=s=>document.querySelector(s);
      window.click=s=>one(s).click();
      window.game=id=>games.find(item=>item.id===id);
      window.first=(id,age,n,level)=>{
        filters.age=age;
        filters.mode='learn';
        showHome(false);
        const row=lessons[age][n];
        const rest=lessons[age].filter(r=>r!==row && (id!=='build' || r.pieces));
        courseDecks.set('cards-'+id+'-'+age,{remaining:[row,...rest],last:[]});
        startActivity(game(id),age,level);
      };
      window.orderKey='soyoul.deck-order.v1';
      const titles=new Set(),pictures=new Set();
      lessons.forEach((rows,age)=>{
        check(rows.length===16,'bank');
        check(new Set(rows.map(r=>r.goal)).size===16,'goals');
        check(new Set(rows.map(r=>r.clue)).size===16,'clues');
        check(new Set(rows.map(r=>utterance(r.sample).text)).size===16,'answers');
        for(const row of rows){
          if(row.pieces)check(row.pieces.length===age+2 &&
            row.pieces.join(' ')===utterance(row.buildSample||row.sample).text,row.goal);
          if(!row.storyId)continue;
          const story=lessonStory(row);
          const {pages}=storyContent(story,age,true);
          check(pages[row.page]?.length && row.description.length,row.scene);
          titles.add(story.title);
          const cell=artCell(story,row.page,true);
          pictures.add(cell.className.split(' page-')[0]+cell.style);
        }
      });
      check(titles.size===25 && pictures.size===36,'illustrations');
      first('build',2,7,2);
    }""")
    page.tap('.tiles button:text-is("항아리가")')
    page.tap('.see-panel')
    page.wait_for_function("!player.paused && player.src.endsWith('panel-2-7.mp3')")
    assert '항아리가 깨져서 물이 새요.' in page.inner_text('.excerpt')
    page.keyboard.press('Escape')
    assert page.evaluate("player.paused && document.activeElement===one('.see-panel')")
    assert page.locator('.filled').count() == 1
    for part in ['깨져서','물이','새요.']:
        page.tap(f'.tiles button:text-is("{part}")')
    page.tap('.see-panel')
    page.wait_for_function("!player.paused && player.src.endsWith('kong-book-3.mp3')")
    assert '독 아래쪽' in page.inner_text('.excerpt')
    page.tap('.lesson-page .listen')
    assert page.evaluate('player.paused')
    page.tap('.lesson-page .listen')
    page.wait_for_function('!player.paused')
    page.tap('.lesson-page .primary')
    assert page.inner_text('.goal-count') == '1 / 5'
    assert page.locator('.filled').count()==4
    assert page.evaluate('player.paused && !localStorage.getItem(orderKey)')
    page.evaluate("first('phrase',0,13,0)")
    page.tap('[data-line="panel-0-13"] .listen')
    page.wait_for_function("!player.paused && player.src.endsWith('panel-0-13.mp3')")
    assert not page.is_visible('.advance')
    page.tap('#sound')
    page.tap('.see-panel')
    assert page.evaluate("player.paused && !one('.lesson-page .listen').offsetWidth")
    page.tap('.lesson-page .pill')
    print('25 titles and 36 pictures. Model, hint, read-aloud, replay, focus and exact return passed.')

    # Empty the per-tab cache each time so only the optional, numeric order can help.
    measured = page.evaluate("""()=>{
      click('#remember-order');
      let total=0,seen=0;
      for(const age of [0,1,2]) for(const id of ['scene','phrase','build']) {
        const rows=lessons[age];
        const size=rows.filter(r=>id!=='build'||r.pieces).length;
        let last=[],cycle=new Set();
        for(const step of [0,1,2,'mixed']){
          for(let n=0;n<50;n++){
            const level=step==='mixed' ? n%3 : step;
            courseDecks.clear();
            const quiz=questionOrder.draw(()=>lessonBatch({age,item:game(id),target:level+3}));
            check(quiz.length===level+3 && !quiz.some(r=>last.includes(r)),id+' replay');
            last=quiz;
            for(const row of quiz){
              if(cycle.size===size)cycle.clear();
              check(!cycle.has(row),id+' early repeat');
              cycle.add(row);
              seen++;
            }
            if(id!=='build'){
              const opts=lessonChoices(rows,quiz,level);
              const shown=new Map();
              opts.forEach((list,i)=>{
                check(new Set(list).size===level+2 && list.includes(quiz[i]),'match');
                for(const row of list)if(row!==quiz[i]){
                  check(!quiz.includes(row),'distractor gives away upcoming answer');
                  if(shown.has(row))check(i-shown.get(row)>=3,'nearby distractor repeat');
                  shown.set(row,i);
                }
              });
              // The screen shows an entire question at once, with button order shuffled.
              check(shown.size===Math.min(quiz.length*(level+1),rows.length-quiz.length),'unused options');
            }
            total++;
          }
        }
      }
      for(const count of [2,3,4]){
        let last=[];
        for(let i=0;i<60;i++){
          courseDecks.clear();
          const faces=questionOrder.draw(()=>takeQuestions('pair-faces-'+count,stickerIds,count));
          check(!faces.some(n=>last.includes(n)),'face repeat');
          last=faces;
        }
      }
      const saved=JSON.parse(localStorage[orderKey]);
      check(saved.decks.length===12 && !/[가-힣]/.test(localStorage[orderKey]),'content saved');
      for(const [key,size,pending,last] of saved.decks)
        check([...pending,...last].every(n=>Number.isInteger(n)&&n>=0&&n<size),'saved index');
      return [total,seen];
    }""")
    print('New batches, prompts and repeated face tests', measured, 180)
    assert measured[0]==1800

    page.evaluate("""()=>{
      for(const id of ['scene','phrase','build']){
        startActivity(game(id),2,2);
        const key='cards-'+id+'-2';
        const read=()=>JSON.parse(localStorage[orderKey]).decks.find(d=>d[0]===key)[3];
        const batch=read();
        const pool=lessons[2].filter(r=>id!=='build'||r.pieces);
        const saved=localStorage[orderKey];
        function answer(row){
          if(id==='build'){
            for(const part of row.pieces)all('.tiles button').find(b=>b.textContent===part).click();
          } else if(id==='phrase') click('.option[data-line="'+row.sample.join('-')+'"] .pick');
          else click('.pick .'+row.scene);
          check(!one('.advance').hidden,id+' advance');
          if(id==='build')click('.reveal'); // looking after solving must not add a review
          click('.advance');
        }
        for(const [i,n] of batch.entries()){
          if(!i){
            if(id==='build'){click('.reveal');click('.reveal');}
            else {click('.see-panel');click('.lesson-page .pill');}
          }
          if(i===1){
            const row=pool[n];
            const wrong=id==='build'?all('.tiles button').find(b=>b.textContent!==row.pieces[0]):
              id==='phrase'?all('.option').find(o=>o.dataset.line!==row.sample.join('-')).querySelector('.pick'):
              all('.pick').find(b=>!b.querySelector('.'+row.scene));
            wrong.click(); wrong.click();
            check(one('.suggest-help') && one('.advance').hidden,id+' retry');
          }
          answer(pool[n]);
        }
        const starsBefore=stars.size,stickersBefore=earned.size;
        click('.revisit');
        check(one('progress').max===2,id+' review size');
        for(const n of batch.slice(0,2))answer(pool[n]);
        check(!one('.revisit'),id+' no extra review');
        check(saved===localStorage[orderKey] && stars.size===starsBefore,id+' review writes');
        // A sticker for each completed activity, a star once per difficulty.
        check(earned.size===stickersBefore+1,id+' practice sticker');
        click('.again');
        check(!read().some(i=>batch.includes(i)),id+' review changed the next game');
        click('#home');
      }
      click('#remember-order');
      check(!localStorage.getItem(orderKey) && stars.size===3,'remove order');
    }""")
    print('Selective practice, voluntary repeats, scoring and order erasure passed')

    page.tap('#sound')
    for w,h in [(320,568),(390,844),(768,1024),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          function layout(where){
            const panel=one('dialog.lesson-page');
            check(document.documentElement.scrollWidth<=innerWidth,where+' width');
            if(panel)check(panel.scrollWidth<=panel.clientWidth,where+' dialog width');
            for(const b of all(panel?'.lesson-page button':'.game button')){
              if(!b.offsetWidth)continue;
              check(b.offsetWidth>=44 && b.offsetHeight>=44,where+' '+b.className+' small');
              check(b.scrollWidth<=b.clientWidth+1,where+' '+b.className+' text');
            }
          }
          for(const age of [0,1,2]) for(const [n,row] of lessons[age].entries()){
            const id=row.pieces?'build':'phrase';
            first(id,age,n,2);
            layout(row.scene);
            click('.see-panel');
            layout(row.scene);
            click('.lesson-page .pill');
            if(id==='build'){
              for(const part of row.pieces)all('.tiles button').find(b=>b.textContent===part).click();
            } else click('.option[data-line="'+row.sample.join('-')+'"] .pick');
            layout(row.scene);
            click('.see-panel');
            const story=lessonStory(row);
            const text=row.storyId?storyContent(story,age,true).pages[row.page]:story.setting;
            check(one('.excerpt span').textContent===text,'wrong page');
            layout(row.scene);
            click('.lesson-page .primary');
            check(one('.goal-count').textContent==='1 / 5','changed position');
          }
          stopAudio();
        }""")
        print(w, '48 hints and excerpts')
    assert not errors, errors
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
