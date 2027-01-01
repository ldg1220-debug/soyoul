"""Compare cold web requests and exercise a production build under a subpath."""
from functools import partial
import sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass


def check(b,url,folder='dist/'):
    errors=[]
    def start(path):
        p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
        p.set_default_timeout(9000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        p.goto(url+path)
        p.wait_for_selector('#mode-fun')
        p.evaluate('document.fonts.ready')
        sizes=p.evaluate("""()=>performance.getEntriesByType('resource')
          .filter(r=>/\\.(css|js)$/.test(r.name)).map(r=>[r.name,r.decodedBodySize])""")
        assert not any('/game_' in s for s,_ in sizes)
        assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('offline-list'))")
        count=len(sizes)
        total=sum(size for _,size in sizes)
        print(path or 'source',count,'initial JS and CSS resources,',total,'decoded bytes')
        return p,count,total
    plain,n,size=start('')
    plain.close()
    p,m,total=start(folder)
    assert m<=4 and m<n and total<size
    chunks=[]
    p.on('request',lambda r:chunks.append(r.url.split('/game_')[-1].split('.')[0]) if '/game_' in r.url else None)
    p.tap('#age-1')
    p.tap('#mode-fun')
    p.tap('#sound')
    assert chunks==[]
    for slug in ['juice','bloom','cake','rocket','bubbles','pixels','voyage','bounce']:
        source={'juice':'.juice-entry','voyage':'.voyage-entry'}.get(slug,'.card.'+slug)
        p.tap(source)
        if slug=='juice':
            p.locator('.juice-fruit').first.tap()
            p.tap('.juice-blend')
            p.tap('.pal-0')
            p.wait_for_selector('.pal-0.sipping')
        else:
            p.wait_for_selector('.'+slug+'-room .playfield > *')
            if slug in ('voyage','bounce'):
                p.tap('.launch')
                p.wait_for_selector('.launch.running')
            else:
                p.locator('.playfield button:enabled').first.tap()
            p.tap('[data-level="2"]')
            p.evaluate("document.querySelector('#change-level[open] .primary')?.click()")
            p.wait_for_selector('[data-level="2"][aria-pressed="true"]')
        p.tap('#home')
        print(slug,'entered and returned')
    assert chunks==['juice','bloom','cake','rocket','bubbles','pixels','arcade'],chunks
    p.tap('#mode-tale')
    p.tap('#shelf-full')
    p.tap('.card.kong')
    p.wait_for_selector('.forward')
    p.tap('#home')
    p.tap('#mode-learn')
    p.tap('[data-learn=abcBoard]')
    p.tap('.open-post')
    p.wait_for_selector('.tile-letter')
    p.tap('#home')
    p.tap('#mode-chat')
    p.wait_for_selector('.card')
    assert not errors,errors
    p.close()
    print('Shared arcade fetch, story reader, alphabet post, conversation menu passed')
    p,_,_=start(folder)
    p.tap('#mode-fun')
    waiting=[]
    p.route('**/game_juice.js',lambda route:waiting.append(route))
    p.tap('.juice-entry')
    p.wait_for_selector('.loading-game')
    p.tap('#home')
    assert waiting
    with p.expect_response('**/game_juice.js'):waiting[0].continue_()
    p.wait_for_timeout(320)
    assert p.is_visible('.juice-entry') and not p.is_visible('.juice-shop')
    p.tap('.juice-entry')
    p.wait_for_selector('.juice-shop')
    p.tap('#home')
    p.route('**/game_cake.js',lambda route:route.abort())
    p.tap('.card.cake')
    p.tap('.loading-game button')
    assert p.is_visible('.juice-entry') and not errors,errors
    print('Cancelled late navigation and recovery from a missing game bundle passed')
    p.close()


if __name__=='__main__':
    handler=partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:%d/'%server.server_port,'dist-compact/' if '--compact' in sys.argv else 'dist/')
        browser.close()
        server.shutdown()
