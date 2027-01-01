"""Cake decoration by tap, assisted drag, optional orders and candle play."""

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
    page.tap('.card.cake')
    tray=page.locator('.palette button')
    cells=page.locator('.playfield button')
    cdp=page.context.new_cdp_session(page)

    def voice(name):
        page.wait_for_function("name=>!player.paused && player.src.endsWith(name+'.mp3')",arg=name)

    def center(loc):
        box=loc.bounding_box()
        return {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}

    def drag(a,b,pen=False,cancel=False):
        start,end=center(a),center(b)
        if pen:
            for action,pos in [('Pressed',start),('Moved',end),('Released',end)]:
                cdp.send('Input.dispatchMouseEvent',dict(type='mouse'+action,button='left',
                         buttons=int(action!='Released'),pointerType='pen',**pos))
                page.wait_for_timeout(65)
        else:
            for action,pts in [('Start',[start]),('Move',[end]),('Cancel' if cancel else 'End',[])]:
                cdp.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=pts))
                page.wait_for_timeout(65)
        assert not page.is_visible('.drag-bloom')
        assert not page.is_visible('.over-soil')

    def state():
        return cells.evaluate_all('bs=>bs.map(b=>b.dataset.value)')

    assert page.is_disabled('.light-cake')
    tray.nth(1).tap()
    voice('bakery-1')
    cells.nth(0).tap()
    drag(tray.nth(2),cells.nth(1))
    assert state()[:3]==['1','2',''],state()
    drag(cells.nth(0),cells.nth(1),pen=True)
    assert state()[:3]==['2','1','']
    page.tap('.undo')
    assert state()[:3]==['1','2','']
    drag(tray.nth(4),cells.nth(2),cancel=True)
    drag(cells.nth(0),page.locator('.prompt'))
    assert state()[:3]==['1','2','']
    tray.nth(5).focus()
    page.keyboard.press('Enter')
    cells.nth(2).focus()
    page.keyboard.press('Space')
    assert state()[:3]==['1','2','5']
    page.tap('.request-cake')
    voice('bakery-open')
    assert page.locator('.ticket-item').count()==3
    before=state()
    page.tap('.light-cake')
    voice('bakery-light')
    assert page.locator('.party-cake .topping').count()==3
    page.tap('.cake-party .listen')
    assert page.evaluate('player.paused')
    page.tap('.puff')
    voice('bakery-party')
    assert not page.is_visible('.party-table .flame')
    page.tap('.puff')
    assert page.is_visible('.party-table .flame')
    page.keyboard.press('Escape')
    assert page.evaluate("player.paused && document.activeElement.matches('.light-cake')")
    assert state()==before and page.is_visible('.ticket')
    assert page.evaluate('!stars.size && !earned.size')
    page.tap('#sound')
    page.tap('#rest')
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    page.tap('.light-cake')
    page.tap('.puff')
    assert not page.is_visible('.cake-party .listen')
    assert page.evaluate("player.paused && !document.querySelector('.cake-party').getAnimations({subtree:true}).length")
    page.tap('.decorate-more')
    print('Tap, drag, swap, stylus, cancel, undo, keyboard, candle and exact return passed')

    for w,h in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          const cake=activities.find(g=>g.id==='cake');
          const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
          const click=s=>one(s).click();
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          const fit=s=>{
            const dialog=one('.cake-party');
            check(document.documentElement.scrollWidth<=innerWidth,'overflow');
            if(dialog)check(dialog.scrollWidth<=dialog.clientWidth+1,'party overflow');
            for(const b of all(s)){
              if(!b.offsetWidth)continue;
              check(b.offsetWidth>=44 && b.offsetHeight>=44,b.className+' '+b.offsetWidth+' x '+b.offsetHeight);
            }
          };
          const themes=new Set();
          for(let age=0;age<3;age++)for(let level=0;level<3;level++){
            courseDecks.delete('bakery-main-'+level);
            startActivity(cake,age,level);
            themes.add(one('.sponge').innerHTML);
            click('.request-cake');
            fit('.cake-room button');
            const goal=missions.cake.targets[level];
            const ingredients=all('.palette button');
            const cells=all('.topping-spaces button');
            const first=new Set();
            const main=()=>one('.ticket-item').getAttribute('aria-label').split(' ')[0];
            for(let i=0;i<6;i++){
              if(i)click('.new-ticket');
              first.add(main());
              check(all('.ticket-item').length===2+level,'kinds');
              check(all('.ticket i').length===goal,'amount');
            }
            check(first.size===6,'order deck');
            let index=0;
            const rows=all('.ticket-item').map(item=>[
              ingredients.find(b=>b.querySelector('svg').innerHTML===item.querySelector('svg').innerHTML),
              item.querySelectorAll('i').length]);
            for(const [b,num] of rows){
              b.click();
              for(let i=0;i<num;i++){
                cells[index++].click();
                check(all('.ticket .filled').length===index,'quantity');
                check(!!one('.ticket.served')===(index===goal),'order');
              }
            }
            fit('.cake-room button');
            check(!!one('.mission.achieved'),'award');
            const n=stars.size;
            click('.undo');
            check(!one('.ticket.served') && stars.size===n,'undo');
            cells[index-1].click();
            check(one('.ticket.served') && stars.size===n,'refill');
            click('.request-cake');
            check(one('.ticket').hidden,'voluntary');
            click('.light-cake');
            fit('.party-actions button,.party-head button');
            check(all('.party-cake .topping').length===goal,'snapshot');
            click('.puff');
            click('.leave-table');
            check(!one('.cake-party') && stars.size===n,'extra star');
          }
          check(themes.size===3 && stars.size===3,'classes');
        }""")
        print(w,h,'3 classes and 3 levels, orders, counts, target sizes and awards passed')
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
