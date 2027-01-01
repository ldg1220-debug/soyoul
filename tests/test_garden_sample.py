"""Play the standalone activity, bundled app or production web version through its UI."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet


def check(browser,src,url,shots=None):
    web=src.is_dir()
    p=browser.new_page(has_touch=True,offline=not web,viewport={'width':390,'height':844},
                       reduced_motion='no-preference')
    p.set_default_timeout(12000)
    issues=[]
    p.on('pageerror',lambda e:issues.append(str(e)))
    if web:
        p.on('response',lambda r:issues.append(r.url) if r.status>=400 else None)
        p.goto(url)
    else:
        p.on('request',lambda r:issues.append(r.url[:80]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with src.open() as file:
            while chunk:=file.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("""()=>{const data=parts.join('');delete window.parts;
            document.open();document.write(data);document.close()}""")
    p.evaluate('document.fonts.ready')
    demo=bool(p.locator('[data-kit]').count())
    if demo:
        for w,h in [(320,568),(568,320),(390,844)]:
            p.set_viewport_size({'width':w,'height':h})
            for i in range(3):
                p.tap(f'[data-group="{i}"]')
                assert p.evaluate("""document.documentElement.scrollWidth<=innerWidth &&
                  [...document.querySelectorAll('main button')].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)""")
    else:
        p.tap('#age-2')
        p.tap('#mode-fun')
    def start(k):
        p.tap('[data-kit="'+k+'"]' if demo else '.card.'+k)
        p.wait_for_selector('.'+k+'-room')
        assert not issues,issues
    start('bloom')
    p.tap('.try-how')
    p.tap('.demo-decorations [data-pick="1"]')
    p.tap('.demo-place button')
    p.tap('.use-demo')
    p.tap('#sound')
    cells=p.locator('.playfield button')
    pieces=p.locator('.palette button')
    assert cells.count()==20
    for i,cell in enumerate([0,2,4,6,8,12,13,15,16,19]):
        pieces.nth((i*5)%6).tap()
        cells.nth(cell).tap()
    assert p.is_visible('.mission.achieved')
    p.tap('.garden-visit')
    cells.nth(0).tap()
    p.wait_for_function("document.querySelector('.walking-friend').getAnimations().length")
    cells.nth(0).tap()
    assert p.locator('.visited').count()==1
    p.tap('.next-flower')
    p.tap('.next-flower')
    p.wait_for_function("!document.querySelector('.walking-friend').getAnimations().length")
    if shots:p.screenshot(path=shots/'walk.png',full_page=True)
    p.tap('#rest')
    p.tap('.calm-play' if demo else '#rest-panel .rest-motion')
    p.tap('#rest-panel .primary')
    assert p.locator('.visited').count()==3
    p.tap('.next-flower')
    assert p.evaluate("!document.querySelector('.playfield').getAnimations({subtree:true}).length")
    for _ in range(6):p.tap('.next-flower')
    assert p.inner_text('.walk-note')=='꽃을 모두 만났어요!'
    p.tap('.back-garden')
    p.tap('.done')
    p.tap('.more')
    if demo:
        p.tap('[data-group="0"]')
    else:p.tap('#age-0')
    start('cake')
    assert cells.count()==6
    p.tap('#sound')
    pieces.nth(4).tap()
    cells.first.tap()
    p.tap('.move-piece')
    cells.first.tap()
    cells.nth(4).tap()
    assert cells.first.get_attribute('data-value')=='' and cells.nth(4).get_attribute('data-value')=='4'
    p.tap('.light-cake')
    p.tap('.puff')
    assert p.is_visible('.cake-party.wished')
    p.tap('.decorate-more')
    p.tap('[data-level="1"]')
    p.tap('#change-level .primary')
    p.wait_for_selector('[data-level="1"][aria-pressed="true"]')
    assert cells.count()==12
    p.tap('.request-cake')
    p.tap('#home')
    if demo:
        assert p.is_visible('.garden-menu')
        assert p.evaluate("!document.querySelector('script').textContent.includes('localStorage')")
    assert not issues,issues
    assert not p.inner_text('#notice')
    print(src.name,'movement, reduced motion, one-tap practice, flower walk, party, difficulty and return passed')
    p.close()


if __name__=='__main__':
    src=Path(sys.argv[1]).resolve()
    handler=partial(Quiet,directory=str(src if src.is_dir() else src.parent))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as srv,sync_playwright() as pw:
        Thread(target=srv.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=which('chromium'))
        check(b,src,'http://127.0.0.1:%d/'%srv.server_port,Path(sys.argv[2]) if len(sys.argv)>2 else None)
        b.close()
        srv.shutdown()
