"""Ocean discovery, nonrepeating rounds, picture and clue consistency."""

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
    page.tap('#age-0')
    page.tap('.card.bubbles')
    page.tap('.sea-seek')
    page.wait_for_function("!player.paused && player.src.endsWith('sea-help.mp3')")
    chosen,other=page.evaluate("courseDecks.get('ocean').last.slice(0,2)")
    clue=page.inner_text('.sea-hint span')
    assert page.evaluate("i=>oceanFriends[i][1]",chosen)==clue
    page.tap(f'.bubble[data-friend="{other}"]')
    page.wait_for_function("i=>!player.paused && player.src.endsWith('sea-name-'+i+'.mp3')",arg=other)
    assert page.inner_text('.goal-count')=='1 / 4'
    assert page.inner_text('.sea-hint span')==clue
    page.tap('.sea-hint .listen')
    page.wait_for_function("i=>!player.paused && player.src.endsWith('sea-clue-'+i+'.mp3')",arg=chosen)
    page.tap('.sea-log')
    page.wait_for_function("i=>!player.paused && player.src.endsWith('sea-fact-'+i+'.mp3')",arg=other)
    assert page.inner_text('.sea-words h3')==page.evaluate("i=>oceanFriends[i][0]",other)
    page.tap('.sea-words .listen')
    assert page.evaluate('player.paused')
    page.tap('.next-friend')
    assert page.inner_text('.sea-count')==f'{(other+1)%20+1} / 20'
    page.tap('.last-friend')
    page.keyboard.press('Escape')
    assert page.evaluate("player.paused && document.activeElement.matches('.sea-log')")
    page.tap('#rest')
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    page.tap('#sound')
    assert not page.is_visible('.sea-floor')
    page.tap('.sea-log')
    assert not page.is_visible('.sea-words .listen')
    assert page.evaluate("""()=>{
      const buttons=[...document.querySelectorAll('.sea-index button')],seen=new Set();
      for(const [i,b] of buttons.entries()){
        b.click();
        const [name,,fact]=oceanFriends[i];
        const el=s=>document.querySelector(s);
        if(el('.sea-words h3').textContent!==name || el('.sea-words p').textContent!==fact ||
          el('.sea-index [aria-pressed=true]')!==b ||
          el('.sea-portrait svg').outerHTML!==b.firstElementChild.outerHTML ||
          el('.sea-portrait').getAnimations({subtree:true}).length || !player.paused)return false;
        seen.add(b.innerHTML);
      }
      return seen.size===20;
    }""")
    page.tap('.close-sea')
    page.focus(f'.bubble[data-friend="{chosen}"]')
    page.keyboard.press('Space')
    assert page.inner_text('.sea-hint span')!=clue
    for _ in range(2):
        assert page.evaluate("document.activeElement.matches('.bubble:enabled')")
        page.keyboard.press('Enter')
    assert page.evaluate("document.activeElement.matches('.sea-log') && stars.size===1")
    assert page.inner_text('.goal-count')=='4 / 4'
    assert not page.is_visible('.sea-hint .listen')
    assert not page.evaluate("document.querySelector('.playfield').getAnimations({subtree:true}).length")
    page.evaluate("courseDecks.delete('ocean')")
    seen=[]
    last=set()
    for w,h in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        rounds=page.evaluate("""()=>{
          const game=activities.find(g=>g.id==='bubbles');
          const el=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
          const records=[],themes=new Set();
          function check(part) {
            if(document.body.scrollWidth>innerWidth)throw Error('overflow '+innerWidth+' '+part);
            for(const b of all(part+' button')){
              const r=b.getBoundingClientRect();
              if(!r.width)continue;
              if(r.width<43.95 || r.height<43.95 || r.left<-.5 || r.right>innerWidth+.5)
                throw Error([innerWidth,b.outerHTML.slice(0,100),JSON.stringify(r)].join(' '));
            }
          }
          for(let age=0;age<3;age++)for(let level=0;level<3;level++)for(let turn=0;turn<2;turn++){
            startActivity(game,age,level);
            el('.sea-seek').click();
            const cards=all('.bubble'),ids=courseDecks.get('ocean').last.slice();
            records.push(ids);
            if(cards.length!==[4,6,9][level]||cards.length!==ids.length)throw Error('difficulty');
            themes.add(el('.sea-floor').outerHTML);
            check('.bubbles-room');
            if(!turn){
              el('.sea-log').click();
              check('.ocean-book');
              el('.close-sea').click();
            }
            const top=el('.bubble').getBoundingClientRect().top;
            for(const i of ids){
              const b=cards.find(b=>+b.dataset.friend===i),[name,clue]=oceanFriends[i];
              if(!b || b.disabled || el('.sea-hint span').textContent!==clue ||
                el('.sea-hint svg').outerHTML!==b.querySelector('svg').outerHTML)throw Error('wrong clue '+i);
              const diff=el('.bubble').getBoundingClientRect().top-top;
              if(Math.abs(diff)>1)throw Error('shift '+[innerWidth,diff,clue]);
              b.click();
              const label=b.querySelector('b');
              if(label.hidden || label.textContent!==name || label.offsetWidth>b.offsetWidth+1)
                throw Error('name '+[innerWidth,name,label.offsetWidth,b.offsetWidth]);
            }
            if(el('.bubble:enabled') || !el('.mission.achieved') || !player.paused)throw Error('completion');
          }
          if(themes.size!==3)throw Error('themes');
          return records;
        }""")
        for ids in rounds:
            assert len(set(ids))==len(ids) and not last.intersection(ids),(last,ids)
            last=set(ids)
            seen.extend(ids)
    for i in range(0,len(seen),20):
        group=seen[i:i+20]
        assert len(set(group))==len(group),group
    assert page.evaluate("stars.size===3 && !localStorage.getItem('ocean')")
    assert not errors,errors
    print('20 illustrated entries, 108 rounds,',len(seen),'selections, 54 layouts, focus, non-repeating order and audio passed')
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
