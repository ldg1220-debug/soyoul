"""Exercise the rocket with Chromium touch, pen, keyboard and reduced motion."""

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
    page.tap('.card[data-line=rocket]')
    page.tap('.direction')
    page.wait_for_function("!player.paused && player.src.endsWith('sky-next.mp3')")
    page.tap('#sound')
    assert page.is_visible('.next-star')
    spots = page.locator('.sky-star')
    client = page.context.new_cdp_session(page)

    def center(i):
        box = spots.nth(i).bounding_box()
        return (box['x'] + box['width']/2, box['y'] + box['height']/2)

    def touch(kind, n=None):
        points = []
        if n is not None:
            x, y = center(n)
            points = [dict(id=1, x=x, y=y, radiusX=3, radiusY=3)]
        client.send('Input.dispatchTouchEvent', dict(type='touch'+kind, touchPoints=points))
        page.wait_for_timeout(55)

    def pen(kind, i):
        x, y = center(i)
        client.send('Input.dispatchMouseEvent', dict(type='mouse'+kind, button='left',
                    buttons=0 if kind=='Released' else 1, x=x, y=y, pointerType='pen'))
        page.wait_for_timeout(55)

    def progress(order):
        assert page.inner_text('.goal-count') == f'{len(order)} / 6'
        assert page.locator('.sky-star:disabled').count() == len(order)
        assert page.locator('.sky-lit').get_attribute('points') == page.evaluate("""order=>{
          const map=skyRoutes[6][document.querySelector('.playfield').dataset.sky];
          return order.map(i=>map[i].join(',')).join(' ');
        }""", order)
        assert not page.is_visible('.sky-drawing.drawing')
        assert page.evaluate('player.paused')

    spots.nth(3).tap()
    progress([3])
    page.tap('.step-back')
    progress([])
    assert page.is_disabled('.done')
    touch('Start', 4)
    touch('Cancel')
    progress([])
    touch('Start', 2)
    touch('Move', 0)
    touch('Move', 1)
    touch('End')
    progress([2,0,1])
    touch('Start', 1)
    touch('Move', 4)
    touch('Cancel')
    progress([2,0,1,4])
    pen('Pressed', 4)
    pen('Moved', 3)
    pen('Released', 3)
    progress([2,0,1,4,3])
    assert page.is_visible('.sky-star.next-star')
    spots.nth(5).focus()
    page.keyboard.press('Enter')
    progress([2,0,1,4,3,5])
    assert page.is_visible('.mission.achieved')
    page.tap('.step-back')
    progress([2,0,1,4,3])
    spots.nth(5).tap()
    progress([2,0,1,4,3,5])
    assert page.evaluate("stars.size===1 && hasStar(activities.find(g=>g.id==='rocket'),1)")
    page.tap('.fly-again')
    page.wait_for_selector('.touring')
    page.tap('#rest')
    ship = page.locator('.star-ship')
    paused = ship.get_attribute('style')
    page.wait_for_timeout(450)
    assert ship.get_attribute('style') == paused
    page.tap('#rest-panel .primary')
    page.wait_for_function("style=>document.querySelector('.star-ship').getAttribute('style')!==style",arg=paused)
    page.wait_for_selector('.touring', state='detached')
    assert page.evaluate("""document.querySelector('.star-ship').style.top===
        document.querySelectorAll('.sky-star')[5].style.top""")
    page.tap('.fly-again')
    page.tap('.fly-again')
    assert not page.is_visible('.touring')
    page.tap('#rest')
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    assert not page.is_visible('.space-art')
    page.tap('.fly-again')
    assert page.is_visible('.still-label') and not page.is_visible('.star-ship')
    assert spots.all_inner_texts()==['2','3','1','5','4','6']
    page.tap('.fly-again')
    assert page.is_visible('.star-ship') and not page.is_visible('.flying')
    page.tap('.reset')
    assert page.is_disabled('.fly-again')
    progress([])
    print('Tap, touch drag, pen, cancel, keyboard, undo, award, replay, rest and numbered route passed')

    for width,height in [(320,568),(390,844),(768,1024),(568,320),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.evaluate("""()=>{
          const game=activities.find(item=>item.id==='rocket');
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          const rect=e=>e.getBoundingClientRect();
          for (let level=0;level<3;level++) {
            const deck=[];
            const count=missions.rocket.targets[level];
            courseDecks.delete('sky-'+count);
            for(let i=0;i<12;i++){
              startActivity(game,level,level);
              const area=document.querySelector('.playfield');
              const map=area.dataset.sky;
              check(deck.at(-1)!==map,'repeated map');
              deck.push(map);
              if(i%6===5)check(new Set(deck.slice(-6)).size===6,'map cycle');
              if(i>=6)continue;
              check(document.documentElement.scrollWidth<=innerWidth,'horizontal scrolling');
              const board=rect(area);
              const spots=[...area.querySelectorAll('.sky-star')];
              check(spots.length===count,'missing stars');
              for(const [i,b] of spots.entries()){
                const r=rect(b);
                check(r.width>=44 && r.height>=44,'small stars');
                check(r.left>=board.left && r.top>=board.top &&
                  r.right<=board.right && r.bottom<=board.bottom,'clipped '+count+'/'+map);
                for(const other of spots.slice(i+1)){
                  const s=rect(other);
                  check(r.right<=s.left||s.right<=r.left||r.bottom<=s.top||s.bottom<=r.top,
                    'overlap '+count+'/'+map+' '+i+' '+spots.indexOf(other));
                }
              }
              for(const b of document.querySelectorAll('.palette button')){
                check(rect(b).height>=44 && rect(b).width>=44,'small tools');
              }
              spots.forEach(b=>b.click());
              check(area.classList.contains('all-lit') && !area.classList.contains('flying'),'motion');
              document.querySelector('.fly-again').click();
              check(area.classList.contains('sky-numbers'),'numbers');
            }
          }
        }""")
        print(width,height,'18 maps, two cycles, target sizes, reduced motion passed')
    assert not errors,errors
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
