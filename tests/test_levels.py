"""Play all 87 goals through the user controls, including lower levels at older ages."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.set_default_timeout(5500)
    assert page.evaluate("""() => {
        const random = Math.random;
        try {
          Math.random = () => .1;
          const right = sequenceChoices(4, 2).choices;
          Math.random = () => .9;
          const left = sequenceChoices(4, 2).choices;
          return right.join() === '3,0' && left.join() === '0,3';
        } finally { Math.random = random; }
    }""")
    page.tap("#sound")
    page.tap(".card.cake")
    cells = page.locator(".playfield button")
    cells.first.tap()
    page.locator(".palette button").nth(1).tap()
    cells.first.tap()
    assert page.inner_text(".goal-count") == "1 / 6"
    page.tap(".undo")
    page.tap(".undo")
    assert page.inner_text(".goal-count") == "0 / 6"
    cells.first.tap()
    page.tap('[data-level="2"]')
    page.keyboard.press("Escape")
    assert page.inner_text(".goal-count") == "1 / 6"
    page.tap('[data-level="0"]')
    page.tap('#change-level .primary')
    page.wait_for_selector('[data-level="0"][aria-pressed="true"]')
    assert page.inner_text(".goal-count") == "0 / 3"
    cells.first.tap()
    page.tap(".done")
    assert page.locator(".level-stars .lit").count() == 0
    page.tap(".more")
    page.tap("#mode-learn")
    page.tap(".card.pairs")
    page.tap(".peek")
    page.evaluate("""() => {
      const cards = [...document.querySelectorAll('.tile')];
      const face = b => b.querySelector('.sticker').getAttribute('aria-label');
      cards[0].click();
      cards.find(c => face(c) !== face(cards[0])).click();
    }""")
    assert page.inner_text(".goal-count") == "0 / 3" and page.is_visible(".result .retry")
    page.tap("#home")

    # Simulate time and touch movement in the brick game. Use the ball position
    # from the canvas and move the real paddle, leaving collision detection intact.
    page.evaluate("""() => {
      const original = courseQuestions;
      courseQuestions = run => window.quizTest = original(run);
      window.playBricks = () => {
        const canvas = document.querySelector('.playfield canvas');
        const ctx = canvas.getContext('2d');
        const arc = ctx.arc;
        const raf = window.requestAnimationFrame;
        let step, ball = 160;
        ctx.arc = function(x,...args) { ball=x; return arc.call(this, x, ...args); };
        window.requestAnimationFrame = fn => {step=fn; return 1;};
        try {
          const rect = canvas.getBoundingClientRect();
          const launch = document.querySelector('.launch');
          launch.click();
          for (let frame=1; frame<30000 && !launch.disabled; frame++) {
            if (['출발','다음 섬'].includes(launch.textContent)) launch.click();
            if (frame % 3 === 0) {
              const aim = ball + 19 * Math.sin(frame * .053);
              canvas.dispatchEvent(new PointerEvent('pointermove',
                {buttons:1, clientX:rect.x + aim * rect.width / canvas.width}));
            }
            step(frame * 25);
          }
          if(!launch.disabled) throw Error('Brick game did not finish');
        } finally {
          window.requestAnimationFrame = raf;
          ctx.arc = arc;
        }
      }
    }""")
    page.evaluate("""() => {
      window.playVoyage=()=>{
        const raf=window.requestAnimationFrame;
        let step;
        window.requestAnimationFrame=fn=>{step=fn;return 1;};
        try {
          const launch=document.querySelector('.launch');
          const help=document.querySelector('.assist');
          if(help.ariaPressed!=='true')help.click();
          document.querySelector('.autorun').click();
          launch.click();
          const visits=new Set();
          for(let i=1;i<4000&&!launch.disabled;i++){
            if(launch.textContent==='다음 섬')launch.click();
            visits.add(document.querySelector('.island').textContent);
            step(i*30);
          }
          if(!launch.disabled||visits.size!==3)throw Error('Voyage '+[...visits].join(','));
        } finally { window.requestAnimationFrame=raf; }
      };
    }""")
    for name in page.evaluate("activities.map(a=>a.id)"):
        page.evaluate("""name => {
          const select = s=>document.querySelector(s);
          const all = s=>[...document.querySelectorAll(s)];
          const click = s=>select(s).click();
          const check = ok=>{if(!ok)throw Error(name+' at '+select('h1').textContent);};
          const pond = pondGames.find(item=>item.id===name);
          const fun = name==='voyage' || (pond ? pond.mode==='fun' : playground.flat().some(s=>s.id===name));
          click(pond || fun ? '#mode-fun' : '#mode-learn');
          for(let level=0; level<3; level++){
            const age = (level + 2) % 3;
            click('#age-'+age);
            if(name==="voyage")click(".voyage-entry");
            else if (pond) {
              click('.pond-entry');
              click('.pond-tile[data-route="'+name+'"]');
            } else click('.card[data-line="'+name+'"]');
            if(name==='sequence'){
              check(all('.order-picker .card').length===25);
              click(['.card.snow','.card.pond','.card.band'][level]);
            }
            click('[data-level="'+level+'"]');
            check(filters.age===age && select('[data-level="'+level+'"]').getAttribute('aria-pressed')==='true');
            const target = select('progress').max;
            const before = stars.size;
            check(!select('.mission.achieved'));
            if(pond?.subject || courses.some(item=>item.id===name)) {
              check(target === (pond ? 3 : level + 3));
              for(const q of window.quizTest) {
                const buttons = all('.answer');
                const correct = q.train ? [...q.model] : [String(q.answer)];
                buttons.find(b=>b.textContent !== correct[0]).click();
                check(select('.try') && !select('.mission.achieved'));
                click('.clue');
                check(!select('.explain').hidden);
                for(const c of correct) buttons.find(b=>!b.disabled && b.textContent===c).click();
                if(!select('.mission.achieved')) click('.advance');
              }
            } else if(fun) {
              if(name==='voyage') playVoyage();
              else if(name==='bounce') playBricks();
              else {
                const tiles = all('.playfield button');
                if(name==='bubbles' || name==='rocket') check(tiles.length === target);
                for(let j=0;j<target;j++) {
                  check(!select('.mission.achieved'));
                  tiles[j].click();
                }
                if(select('.undo')) {
                  click('.undo');
                  check(!!select('.mission.achieved'));
                }
              }
            } else if(name==='sequence'){
              const tiles = all('.order-pick');
              check(tiles.length===level+2);
              const sorted = [...tiles].sort((a,b)=>a.dataset.page-b.dataset.page);
              if (target > 2) check(tiles.some((n,i)=>n!==sorted[i]));
              sorted.at(-1).click();
              check(select('progress').value===0);
              click('.hint');
              check(sorted[0].classList.contains('suggested'));
              sorted.forEach(b=>b.click());
              check(all('.order-pick').every((b,i)=>b===sorted[i]));
              check(all('.placed').length===target);
            } else if(name==='pairs'){
              if(!select('.deck .sticker'))click('.peek');
              check(all('.tile').length===2*(level+2));
              const cards = all('.tile');
              const face = b => b.querySelector('.sticker').getAttribute('aria-label');
              for (const item of new Set(cards.map(face))) {
                cards.filter(c=>face(c)===item).forEach(c=>c.click());
              }
            } else {
              for(let j=0; j<target; j++){
                if(name==='build') {
                  check(!!select('.guided')===(level===0));
                  check(select('.model span').hidden===(level===2));
                  if(level===2)click('.reveal');
                  const row = lessons[age].find(r=>r.pieces?.join(' ')===select('.model span').textContent);
                  check(row.pieces.length===age+2);
                  for (const piece of row.pieces) {
                    const tile = all('.tiles button').find(b=>b.textContent===piece);
                    if(level===0)check(tile.classList.contains('guided'));
                    tile.click();
                  }
                } else {
                  const row = lessons[age].find(r=>r[name==='scene'?'clue':'goal']===select('.prompt span:not(.picture)').textContent);
                  check(all('.pick').length===level+2);
                  if(name==='scene')select('.pick .'+row.scene).closest('button').click();
                  else click('.option[data-line="'+row.sample.join('-')+'"] .pick');
                }
                check(select('.goal-count').textContent===(j+1)+' / '+target);
                if(j+1<target)click('.advance');
              }
            }
            check(!!select('.mission.achieved') && stars.size===before+1);
            check(select('.celebrate .icon').getAnimations().length===0 && player.paused);
            click(fun ? '.done':'.advance');
            check(!!select('.level-stars .current .lit') && !!select('.harder')===(level<2));
            if(level<2){
              click('.harder');
              check(select('.level[aria-pressed=true]').dataset.level===String(level+1));
            } else {
              click('.again');
              check(select('progress').value===0 && !!select('.level[aria-pressed=true] .lit'));
            }
            click('#home');
          }
        }""", name)
        print("Completed three levels", name)
    page.reload()
    page.tap("#album")
    assert page.locator(".star-row .lit").count() == 87
    page.keyboard.press("Escape")
    page.tap("#sound")
    page.tap(".card.bubbles")
    for button in page.locator(".bubble").all():
        button.tap()
    assert page.inner_text(".goal-label") == "또 해냈어요!"
    assert page.evaluate("JSON.parse(localStorage.getItem(levelKey)).length") == 87
    assert not errors, errors
    page.close()
    page = browser.new_page(has_touch=True)
    page.add_init_script("""Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });""")
    page.goto(url)
    page.tap(".card.bubbles")
    page.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())")
    page.tap("#home")
    page.tap("#album")
    assert page.locator(".star-row .lit").count() == 1
    assert page.is_visible(".stars-panel small")
    print("No double counting, persistence and unavailable storage passed")
    page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        run(browser, f"http://127.0.0.1:{server.server_port}/")
        browser.close()
        server.shutdown()
