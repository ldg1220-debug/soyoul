"""Test the standalone HTML with a fresh profile and no linked resources.

The default test serves only one file. The optional --file mode is intended
for environments that support opening a saved HTML document directly.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from shutil import copyfileobj
from threading import Thread
from pathlib import Path
from shutil import which
import sys
from time import monotonic

from playwright.sync_api import sync_playwright


def run(url):
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
        errors=[]
        page.on('request',lambda r: errors.append(r.url[:130])
                if r.url.startswith('http') and r.url!=url else None)
        page.on('pageerror',lambda e: errors.append(str(e)[:240]))
        local=url.startswith('file:')
        page.context.set_offline(local)
        page.set_default_timeout(15000)
        started=monotonic()
        page.goto(url,timeout=90000)
        page.context.set_offline(True)
        page.locator('.card[data-line=rocket]').wait_for()
        print('Ready after file navigation in',round(monotonic()-started,2),'s on this runner')
        page.tap('.card[data-line=rocket]')
        page.tap('.direction')
        page.wait_for_function('!player.paused && player.currentTime>.1')
        page.tap('#sound')
        for i in range(6):
            page.tap('.next-star')
        assert page.inner_text('.goal-count')=='6 / 6'
        page.tap('.done')
        page.tap('#home')
        page.tap('#mode-learn')
        page.tap('.notebook-entry')
        page.select_option('.sketch-select','공책')
        page.tap('#sound')
        page.tap('.star-mode')
        page.wait_for_function("player.src===clips['paper-stars'] && !player.paused")
        page.tap('.tap-stroke')
        page.tap('.try-how')
        assert '별 2 / 3' in page.inner_text('.demo-board')
        for _ in range(2):
            page.tap('.demo-board [data-pick]')
        page.wait_for_function("player.src===clips['paper-joined'] && !player.paused")
        page.tap('.use-demo')
        assert page.inner_text('.star-count')=='별 2 / 3'
        page.tap('.tap-stroke')
        page.tap('.tap-stroke')
        page.tap('.undo-mark')
        assert page.inner_text('.star-count')=='별 3 / 3'
        page.tap('.redo-mark')
        assert page.locator('.ink path').count()==1
        page.tap('#sound')
        page.tap('#home')
        page.tap('.notebook-entry')
        page.select_option('.sketch-select','공책')
        assert page.is_disabled('.undo-mark') and not page.locator('.ink path').count()
        page.tap('#home')
        print('Offline star writing, tutorial, voice, undo and leaving without ink passed')
        page.tap('#help')
        page.tap('#order-settings summary')
        assert page.is_enabled('#remember-order')
        page.tap('#remember-order')
        page.keyboard.press('Escape')

        def lesson():
            page.tap('#mode-learn')
            page.tap('.card[data-line=scene]')
            page.tap('.see-panel')
            assert page.is_visible('.lesson-page .picture')
            page.tap('.lesson-page .primary')
            return page.evaluate("""JSON.parse(localStorage['soyoul.deck-order.v1']).decks
                                .find(d=>d[0]==='cards-scene-1')[3]""")

        first=lesson()
        page.context.set_offline(local)
        page.reload(timeout=90000)
        page.context.set_offline(True)
        assert page.evaluate('stars.size===1 && earned.size===1')
        second=lesson()
        assert len(first)==len(second)==4 and set(first).isdisjoint(second)
        assert not errors,errors
        print('Standalone app, voice, award, fresh sets across reload and no linked requests passed')
        browser.close()


if __name__=='__main__':
    path=Path(sys.argv[1]).resolve()
    if '--file' in sys.argv:
        run(path.as_uri())
    else:
        class Standalone(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path!='/app.html':
                    return self.send_error(404)
                self.send_response(200)
                self.send_header('Content-type','text/html; charset=utf-8')
                self.send_header('Content-Length',str(path.stat().st_size))
                self.end_headers()
                with path.open('rb') as src:
                    copyfileobj(src,self.wfile)
        with ThreadingHTTPServer(('127.0.0.1',0),Standalone) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                run(f'http://127.0.0.1:{server.server_port}/app.html')
            finally:
                server.shutdown()
