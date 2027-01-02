"""Check recall across reload, review, shutdown, invalid data and storage denial."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


KEY = 'soyoul.deck-order.v1'


def saved(page):
    return page.evaluate('key=>localStorage.getItem(key)', KEY)


def settings(page, expected):
    page.tap('#help')
    page.tap('#order-settings summary')
    # The last status survives closing the guide. Wait for this toggle's state.
    page.wait_for_function('''expected => document.querySelector("#order-settings").open &&
        document.querySelector("#order-status").textContent.includes(expected)''', arg=expected)
    assert page.evaluate('guide.scrollWidth===guide.clientWidth')
    box = page.locator('#remember-order').bounding_box()
    assert box['width'] >= 44 and box['height'] >= 44


def consent(browser, url):
    with browser.new_context(viewport={'width':320,'height':568},has_touch=True) as context:
        page, other = context.new_page(), context.new_page()
        for tab in (page,other):
            tab.goto(url)
        settings(page, '꺼짐')
        button = page.locator('#remember-order')
        button.tap()
        button.tap()
        assert saved(page) is not None
        button.focus()
        page.keyboard.down('Enter')
        page.keyboard.down('Enter')
        page.keyboard.up('Enter')
        assert saved(page) is None
        page.keyboard.down('Space')
        other.evaluate('key=>localStorage.setItem(key,JSON.stringify({enabled:true,decks:[]}))',KEY)
        page.wait_for_function("document.querySelector('#remember-order').textContent.includes('끄고')")
        page.keyboard.up('Space')
        assert saved(page) is not None and '바뀌' in page.inner_text('#order-status')
        button.press('Enter')
        assert saved(page) is None
        print('Touch burst, held Enter and another tab changing consent during Space passed')


def run(browser, url):
    context = browser.new_context(viewport={'width':320, 'height':568},has_touch=True)
    errors = []
    def visit():
        p = context.new_page()
        p.on('pageerror', lambda error:errors.append(str(error)))
        p.set_default_timeout(7000)
        p.goto(url)
        p.evaluate('document.fonts.ready')
        return p

    page = visit()
    page.tap('#mode-learn')
    page.tap('.card.reading')
    page.evaluate('postBatch(1)')
    assert saved(page) is None
    settings(page, '꺼짐')
    assert '꺼짐' in page.inner_text('#order-status')
    page.tap('#remember-order')
    assert '켜짐' in page.inner_text('#order-status')
    assert page.evaluate('key=>JSON.parse(localStorage[key]).decks.length===0', KEY)
    page.keyboard.press('Escape')

    # Reopen in a fresh tab every time. The set is assigned on entry.
    older, previous, cycle = set(), set(), set()
    for _ in range(9):
        page.close()
        page = visit()
        current = page.evaluate("""() => {
          const gen=courseQuestions;
          courseQuestions=run=>window.rows=gen(run);
          document.querySelector('#sound').click();
          startActivity(courses.find(item=>item.id==='reading'),2,2);
          return rows.map(q=>q.line);
        }""")
        assert len(set(current)) == 5 and not previous.intersection(current)
        assert not older.intersection(current)
        older, previous = previous, set(current)
        for key in current:
            if len(cycle)==20:
                cycle.clear()
            assert key not in cycle
            cycle.add(key)
    before = saved(page)
    page.evaluate("""() => {
      document.querySelector('.clue').click();
      for (const q of rows){
        [...document.querySelectorAll('.answer')].find(b=>b.textContent===q.answer).click();
        document.querySelector('.advance').click();
      }
      document.querySelector('.revisit').click();
    }""")
    assert page.locator('progress').first.evaluate('p=>p.max') == 1
    assert saved(page)==before
    assert page.evaluate('stars.size===1 && earned.size===1')
    print('Nine fresh tabs crossed two bank boundaries. Review left the order intact')

    # Exercise every course and level with empty page memory for each set.
    # Include refills, small pools with unavoidable repeats and decorative variants.
    results = page.evaluate("""key => {
      localStorage[key]=JSON.stringify({enabled:true,decks:[]});
      let batches=0;
      for(const item of [...courses,...pondGames.slice(1)]) for(const level of [0,1,2]){
        let last=[],older=[],seen=new Set(),art=new Map();
        const id=item.id;
        for (let turn=0;turn<10;turn++) {
          courseDecks.clear();
          const rows=questionOrder.next({item,age:level,level,target:3+level});
          const labels=rows.map(q=>{
            if(id==='count'){
              const prev=art.get(q.counters);
              if(prev && (prev.icon===q.icon || prev.columns===q.columns))throw Error('count art');
              art.set(q.counters,q);
              return q.counters+'-'+q.icon;
            }
            if(id==='compare')return q.choices.slice().sort().join('/');
            if(id==='abc')return q.sample[0];
            if(id==='pondWords')return q.answer;
            if(id==='picnic')return q.counters;
            return q.line || q.label || q.equation;
          });
          if(['picnic','pondWords'].includes(id))labels.length=1;
          if(labels.some(i=>last.includes(i)))
            throw Error('repeated '+id+' '+level+' '+labels+' '+last);
          if(reviewBank[id] || readingSets[id])for(const n of labels){
            if(older.includes(n))throw Error('repeated in three rounds '+id);
            if(seen.size===4*(3+level))seen.clear();
            if(seen.has(n))throw Error('early refill '+id);
            seen.add(n);
          }
          older=last; last=labels;
          batches++;
        }
      }
      const obj=JSON.parse(localStorage[key]);
      if(Object.keys(obj).sort().join()!=='decks,enabled') throw Error('extra fields');
      for(const [name,size,pending,last,...extra] of obj.decks){
        if(extra.length || !Number.isInteger(size) || !/^[a-zA-Z0-9-]+$/.test(name) ||
           ![...pending,...last].every(i=>Number.isInteger(i) && i>=0 && i<size))
          throw Error('unexpected stored value');
      }
      return [batches,localStorage[key].length];
    }""",KEY)
    print(*results, 'rounds and stored characters across 16 activities')
    assert results[0]==480 and results[1]<32000
    migrated = page.evaluate("""key=>{
      const decks=[['names01',18,[5,4,3,2,1],[0,6,7,8]],['names00',18,[7,6,5,4,3],[0,1,2]],
                   ['abc2',26,[20,19,18,17,16],[0,1,2,3,4]],['letters02',10,[],[2,3,4,5,6]]];
      localStorage[key]=JSON.stringify({enabled:true,decks});
      courseDecks.clear();
      const item=id=>courses.find(x=>x.id===id);
      const first=questionOrder.next({item:item('names'),level:1,age:0,target:4});
      const abc=questionOrder.next({item:item('abc'),level:0,age:0,target:3});
      const updated=JSON.parse(localStorage[key]).decks;
      if(first.some((q,i)=>q.label!==pictureWords[0][5-i].word) ||
          abc.some((q,i)=>q.english!==alphabet[20-i][0]) ||
          updated.length!==3 || !updated.some(d=>d[0]==='letters02')) throw Error('upgrade');
      let rounds=0;
      for(const id of ['names','train','letters','abc']){
        let last=[];
        for(let n=0;n<40;n++){
          const level=n%(id==='letters'?2:3);
          courseDecks.clear();
          const rows=questionOrder.next({item:item(id),level,age:0,target:3+level});
          const words=rows.map(q=>id==='abc'?q.sample[0]:q.label);
          if(words.some(w=>last.includes(w)))throw Error('level switch '+id);
          last=words;
          rounds++;
        }
      }
      return rounds;
    }""",KEY)
    assert migrated==160
    print('Legacy order upgrade, retention of final consonant deck and 160 mixed rounds passed')
    upgraded=page.evaluate('''key=>{
      let tested=0;
      for(const id of ['usage','reading','talkEn','problem','quiz'])for(const level of [1,2]){
        const item=courses.find(x=>x.id===id),target=level+3;
        for(let left=0;left<=12-target;left++){
          // 12 stable IDs, with a partial queue followed by newly added rows.
          const old=rangeOf(left),last=rangeOf(target,left);
          localStorage[key]=JSON.stringify({enabled:true,decks:[[id+level,12,old,last]]});
          courseDecks.clear();
          const rows=questionOrder.next({item,age:level,level,target});
          const [name,size,remaining,history]=JSON.parse(localStorage[key]).decks[0];
          const picked=rows.map(q=>Number(q.line.split('-').pop()));
          const queue=[...picked,...remaining];
          if(name!==id+level || size!==4*target || queue.length!==size-12+left ||
             new Set(queue).size!==queue.length || queue.some(n=>last.includes(n)) ||
             queue.filter(n=>n<12).join()!==old.join() ||
             history.join()!==[...last,...picked].join())throw Error('migration '+id+level+' '+left);
          tested++;
        }
      }
      return tested;
    }''',KEY)
    assert upgraded==85
    print('85 previous 12-item queues preserved through expansion')
    def draw_mail():
        return page.evaluate("""key=>{
          const result=[];
          for(let level=0;level<3;level++){
            const ids=postBatch(level).map(row=>row.index);
            const entry=JSON.parse(localStorage[key]).decks.find(row=>row[0]==='post-'+level);
            const pool=postPool(level);
            if(!entry || entry.length!==4 || entry[1]!==pool.length ||
               entry[3].map(i=>pool[i]).join()!==ids.join())throw Error('bad post cursor');
            result.push(ids);
          }
          return result;
        }""",KEY)
    mail=draw_mail()
    page.reload()
    for previous,current in zip(mail,draw_mail(),strict=True):
        assert len(set(previous+current))==6
    print('Mail routes stored only deck positions and continued across a real reload')
    other = visit()
    settings(page, '켜짐')
    page.tap('#remember-order')
    assert saved(page) is None and '꺼짐' in page.inner_text('#order-status')
    other.evaluate("startActivity(courses[0],1,1)")
    assert saved(other) is None
    other.close()
    assert page.evaluate('stars.size===1 && earned.size===1')
    page.keyboard.press('Escape')
    page.reload()
    assert page.evaluate('stars.size===1 && earned.size===1')
    print('Independent erasure, second tab and rewards passed')

    page.evaluate('key=>localStorage.setItem(key,"{")',KEY)
    settings(page, '읽지 못')
    assert '읽지 못' in page.inner_text('#order-status')
    page.tap('#remember-order')
    assert saved(page) is None
    page.keyboard.press('Escape')
    page.evaluate("""key=>{
      localStorage[key]=JSON.stringify({enabled:true,decks:[
        ['reading2',12,[11,11],[]],['quiz1',12,[99],[]],['not-a-lesson',3,[1],[2]]
      ]});
      startActivity(courses.find(item=>item.id==='reading'),2,2);
      if(JSON.parse(localStorage[key]).decks.length!==1)throw Error('invalid order persisted');
      Storage.prototype.setItem=()=>{throw Error('quota')};
      for(let n=0;n<2;n++)startActivity(courses[1],1,1);
    }""",KEY)
    settings(page, '저장하지 못')
    assert '저장하지 못' in page.inner_text('#order-status')
    page.tap('#remember-order')
    assert saved(page) is None
    # A separate affirmative action, not a second tap in the erase burst.
    page.locator('#remember-order').press('Enter')
    assert '켜지 못' in page.inner_text('#order-status')
    page.keyboard.press('Escape')
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('denied')}})")
    page.reload()
    settings(page, '저장을 막고')
    assert page.is_disabled('#remember-order') and '이 창' in page.inner_text('#order-status')
    page.keyboard.press('Escape')
    page.tap('#mode-learn')
    page.tap('.card.reading')
    assert page.is_visible('.study')
    assert not errors,errors
    context.close()
    print('Invalid data, quota failure, denied access and 320px help passed')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        consent(browser, f'http://127.0.0.1:{server.server_port}/')
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
