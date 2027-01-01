"""An explicit download can be cancelled, used offline and removed independently of stars."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
import subprocess
import sys
from threading import Thread
from playwright.sync_api import sync_playwright


class Release(SimpleHTTPRequestHandler):
    corrupt = False

    def do_GET(self):
        if self.corrupt and self.path=='/prototype/app.js':
            data=(root/'prototype/app.js').read_bytes()
            self.send_response(200)
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(bytes([data[0]^1])+data[1:])
            return
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            pass  # The cancel test aborts in-flight downloads.

    def log_message(self, fmt, *args):
        pass


def run(browser,url):
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(11000)
    page.goto(url)
    assert page.evaluate("caches.keys()")==[]
    assert not page.evaluate("navigator.serviceWorker.getRegistration().then(Boolean)")
    page.tap('#help')
    page.tap('#order-settings summary')
    page.tap('#remember-order')
    page.tap('#order-settings summary')
    draw = '''() => questionOrder.next({
      item:courses.find(c=>c.id==='letters'),age:0,level:2,target:5
    }).map(row=>row.label)'''
    first = page.evaluate(draw)
    page.tap('#offline summary')
    page.wait_for_selector('.save-pack')
    assert 'MB' in page.inner_text('.offline-note')
    page.tap('.save-pack')
    page.wait_for_function("document.querySelector('#offline progress').value>3")
    page.tap('.cancel-pack')
    page.wait_for_selector('.save-pack')
    assert '취소' in page.inner_text('.offline-message')
    assert page.evaluate("caches.keys()")==[]
    print('Opt-in only and cancellation passed')
    # Return the same number of bytes with one altered byte to exercise verification.
    Release.corrupt=True
    page.tap('.save-pack')
    page.wait_for_function("document.querySelector('.offline-message').textContent.includes('마치지 못')")
    page.wait_for_selector('.save-pack')
    assert '마치지 못' in page.inner_text('.offline-message'), page.inner_text('#offline')
    assert page.evaluate("caches.keys()")==[]
    Release.corrupt=False
    print('Mismatched release rejected and partial files removed')
    page.tap('.save-pack')
    page.wait_for_selector('.remove-pack',timeout=150000)
    assert '준비를 마쳤어요' in page.inner_text('.offline-message'),page.inner_text('#offline')
    count=page.evaluate("caches.keys().then(k=>caches.open(k[0])).then(c=>c.keys()).then(k=>k.length)")
    assert count==1+len(json.loads((root/'offline-list.json').read_text()))  # one local catalog
    print('Downloaded and verified',count-1,'files plus local catalog')
    ctx.set_offline(True)
    page.close()
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(10000)
    page.goto(url+'index.html')
    assert page.evaluate("!!navigator.serviceWorker.controller")
    second = page.evaluate(draw)
    assert len(set(first+second))==10
    assert page.evaluate("""async () => {
      const url='prototype/assets/voice/pond-open.mp3';
      const request=range=>fetch(url,{headers:{Range:'bytes='+range}});
      const piece=await request('0-7'), tail=await request('-3'), past=await request('99999999-');
      return piece.status===206 && (await piece.arrayBuffer()).byteLength===8 &&
        tail.status===206 && (await tail.arrayBuffer()).byteLength===3 && past.status===416;
    }""")
    page.tap('main .edit-classes')
    page.locator('.name-list input').nth(2).fill('햇살반')
    page.tap('.save')
    page.goto(url)
    assert page.inner_text('#age-1')=='햇살반'
    page.tap('.try-how')
    page.tap('[data-pick=chat]')
    page.tap('[data-pick]')
    page.wait_for_function("player.src.endsWith('how-say.mp3') && !player.paused")
    page.tap('[data-pick="1"]')
    assert '쉬어도 돼' in page.inner_text('.demo-friend')
    page.tap('.close-how')
    assert page.evaluate('!recent.length && !stars.size && !earned.size')
    page.tap('#mode-tale')
    page.tap('#shelf-full')
    page.tap('.card.kong')
    page.evaluate("for(let i=0;i<11;i++) document.querySelector('.forward').click()")
    page.wait_for_function("player.src.endsWith('kong-book-11.mp3') && !player.paused && player.currentTime>.2")
    page.tap('#home')
    page.tap('#mode-fun')
    page.tap('.pond-entry')
    page.tap('[data-route=talk]')
    page.locator('.choice').last.tap()
    page.wait_for_timeout(370)  # Several actions share coordinates in successive scenes.
    page.tap('.swap')
    assert '오리' in page.inner_text('.pond-dialogue h1')
    page.wait_for_timeout(370)
    page.tap('.leave-pond')
    page.tap('[data-route=boats]')
    for slot in page.locator('.mooring').all():
        slot.tap()
    page.tap('.done')
    page.tap('.back-pond')
    page.tap('[data-route=picnic]')
    page.locator('.counter').first.tap()
    page.wait_for_function("player.src.endsWith('count-1.mp3') && !player.paused")
    assert page.evaluate('stars.size===1 && earned.size===1')
    page.tap('#help')
    page.tap('#offline summary')
    page.tap('.remove-pack')
    page.tap('.keep-pack')
    page.wait_for_selector('.remove-pack')
    print('Cold tab offline, both home paths, range requests, story, talk, boat and counting passed')
    ctx.set_offline(False)
    page.tap('.remove-pack')
    page.tap('.confirm-remove')
    page.wait_for_selector('.save-pack')
    assert page.evaluate('caches.keys()')==[]
    page.reload()
    assert len(set(second+page.evaluate(draw)))==10
    print('Final consonant rotation across offline launch and cache deletion passed')
    assert page.evaluate('stars.size===1 && earned.size===1')
    assert not errors, errors
    assert page.inner_text('#age-1')=='햇살반'
    print('Offline guided practice passed. Deletion leaves local rewards and custom labels untouched')
    ctx.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    subprocess.run([sys.executable,root/'tools/offline.py','--check'],check=True)
    handler=partial(Release,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
