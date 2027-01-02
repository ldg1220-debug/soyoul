"""Check the story picker, question decks, exact scene playback and return."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def check(browser,url):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(10000)
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.tap('#mode-learn')
    p.tap('#support-picture')
    p.tap('.card.sequence')
    assert p.locator('.find-grid').count()==2
    for i in range(2):
        group=p.locator('.group').nth(i)
        group.locator('.find-grid').tap()
        assert p.locator('.grid-items button').count()==group.locator('.card').count()
        p.locator('.grid-items button').last.tap()
        assert group.locator('.card').last.evaluate('b=>b===document.activeElement')
        assert p.evaluate('!sequenceRounds && !stars.size && !recent.length && !readingPlace')
        p.tap('.pinned .shelf-top')
    p.tap('#home')
    p.tap('.change-shelf')
    p.tap('.find-grid')
    p.get_by_role('button',name='동화 순서 놀이',exact=True).tap()
    p.tap('.located')
    p.tap('.group:has(.card.race) .find-grid')
    p.get_by_role('button',name='토끼와 거북이',exact=True).tap()
    assert p.is_visible('.card.race.located') and p.evaluate('!sequenceRounds')
    p.tap('.card.race')
    print('Both book groups and the paired view find the selected book before starting it.')

    def cards():
        return p.eval_on_selector_all('.order-pick','bs=>bs.map(b=>+b.dataset.page)')
    def pick(n):
        p.tap(f'.order-pick[data-page="{n}"]')
    layout=cards()
    a,b,c=sorted(layout)
    assert a==0 and c==11 and 4<=b<=7
    pick(c)
    assert p.inner_text('.goal-count')=='0 / 3'
    p.tap('.hint')
    assert p.is_visible('.suggested[data-page="0"]')
    pick(a)
    p.tap('.reread')
    p.tap('.forward')
    p.tap('.resume-game')
    assert cards()==layout and p.is_disabled('.order-pick[data-page="0"]')
    pick(b)
    p.focus(f'.order-pick[data-page="{c}"]')
    p.keyboard.down('Enter')
    try:
        assert p.evaluate("document.activeElement.matches('.play-scenes')")
        p.keyboard.down('Enter')
        assert p.is_visible('.play-scenes') and not p.is_visible('.scene-reel')
    finally:
        p.keyboard.up('Enter')
    assert cards()==[a,b,c]
    assert p.evaluate('stars.size===1 && !earned.size && !readingPlace')
    p.keyboard.press('Enter')
    p.wait_for_function("player.src.endsWith('/race-book-0.mp3') && !player.paused")
    assert p.is_visible('.scene-reel.still')
    p.tap('.continuous')
    assert p.evaluate('player.paused') and p.inner_text('.continuous')=='이어 보기'
    p.select_option('.pace','0.8')
    p.tap('.continuous')
    p.wait_for_function('!player.paused && player.playbackRate===.8')
    p.tap('#rest')
    assert p.evaluate('player.paused')
    p.tap('.rest-continue')
    p.tap(f'[data-scene="{b}"]')
    p.wait_for_function("s=>player.src.endsWith(s) && !player.paused",arg=f'/race-book-{b}.mp3')
    p.tap('.reading-zoom')
    assert p.inner_text('#along-title small')==f'{b+1}장'
    p.tap('.close-along')
    p.tap('.forward')
    assert p.inner_text('.forward')=='다시 보기'
    p.wait_for_timeout(370)  # Replay is a new action.
    p.tap('.forward')
    assert p.inner_text('.count')=='1 / 3' and p.inner_text('.continuous')=='일시정지'
    p.tap('.resume-game')
    assert p.evaluate('player.paused && !earned.size && !readingPlace && stars.size===1')
    assert cards()==[a,b,c] and p.locator('.order-pick:disabled').count()==3
    p.tap('.advance')
    p.tap('.same-scenes')
    assert cards()==layout and p.inner_text('.goal-count')=='0 / 3'
    assert p.evaluate('stars.size===1 && earned.size===1')
    for n in sorted(layout):
        pick(n)
    p.tap('.advance')
    p.tap('.again')
    assert not set(layout).intersection(cards())
    assert p.evaluate("stars.size===1 && sequenceRounds.levels.get(3).orders.length===62")
    p.tap('#home')
    p.tap('#age-2')
    assert p.evaluate('!sequenceRounds')
    p.tap('#sound')
    print('Narration, pause, rest, zoom, retry, new scenes, award and class reset passed.')
    assert not errors,errors
    # Use source page IDs, not their positions within the selected scenes.
    counts=p.evaluate("""()=>{
      const el=s=>app.querySelector(s);
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const stats={games:0,scenes:0};
      for(const story of [...classics,book])for(const expanded of [false,true]){
        for(const age of [0,1,2]){
          const {audioKey,pages}=storyContent(story,age,expanded);
          const item={...sequenceGame,story,expanded};
          startActivity(item,age,age);
          const before=[...app.querySelectorAll('.order-pick')];
          const buttons=before.slice().sort((a,b)=>a.dataset.page-b.dataset.page);
          const pictures=buttons.map(b=>b.querySelector('.picture').style.cssText);
          const order=buttons.map(b=>+b.dataset.page);
          check(pages.length===(expanded?12:4) && order.length===age+2,audioKey);
          buttons.forEach(b=>b.click());
          el('.play-scenes').click();
          const strip=[...app.querySelectorAll('[data-scene]')];
          check(strip.length===age+2 && el('.continuous').innerText==='일시정지',audioKey);
          for(const [i,button] of strip.entries()){
            const n=order[i],key=audioKey+'-'+n;
            button.click();
            check(button.ariaCurrent==='step' && +button.dataset.scene===n,key);
            for(const img of [button.querySelector('.picture'),el('.page>.picture')]){
              check(img.style.cssText===pictures[i] && img.classList.contains('page-'+n),key);
            }
            check(el('.narration').dataset.line===key && el('.narration span').textContent===pages[n],key);
            check(el('.count').textContent===(i+1)+' / '+order.length,key);
            stats.scenes++;
          }
          el('.resume-game').click();
          check(el('.mission.achieved') && !el('.advance').hidden && !readingPlace,audioKey);
          if(!expanded && age===2){
            el('.advance').click();
            check(el('.again').textContent==='자리 바꾸기',audioKey);
            el('.again').click();
            check([...app.querySelectorAll('.order-pick')].some((b,i)=>b.dataset.page!==before[i].dataset.page),audioKey);
          }
          stats.games++;
        }
      }
      check(player.paused && !readingPlace && !!sequenceRounds,'silent');
      forgetRecent();
      check(!sequenceRounds && !recent.length,'clear');
      return stats;
    }""")
    assert counts==dict(games=150,scenes=450)
    print('Matched illustrations, text, audio keys and navigation in both editions.',counts)

    p.tap('#sound')
    for w,h in [(320,568),(375,667),(390,844),(545,320),(568,320),(640,360),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('''()=>{
          const story=classics.find(s=>s.id==='ox');
          for(const level of [0,1,2]){
            startActivity({...sequenceGame,story,expanded:true},2,level);
            function check(when){
              for(const b of document.querySelectorAll('button,select')){
                if(!b.offsetWidth)continue;
                const r=b.getBoundingClientRect();
                if(r.width<44 || r.height<44 || r.left<0 || r.right>innerWidth+.5 ||
                  r.top<0 || r.bottom>innerHeight+.5 || scrollY || b.scrollWidth>b.clientWidth+1)
                  throw Error([innerWidth,innerHeight,level,when,b.className,r.bottom,r.width,r.height,scrollY].join(' '));
              }
            }
            check('start');
            [...app.querySelectorAll('.order-pick')].sort((a,b)=>a.dataset.page-b.dataset.page).forEach(b=>b.click());
            check('done');
            app.querySelector('.play-scenes').click();
            check('reel');
            stopAudio();
          }
        }''')
    assert not errors,errors
    print('All controls visible at least 44 x 44 at 9 sizes, all 3 levels, play, win and replay.')
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
        browser.close()
        server.shutdown()
