"""Exercise the embedded Blood rule, including a failed first compilation."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_award_retry import settled
from test_web_build import Quiet, root


def run(browser, url):
    with browser.new_context(has_touch=True, reduced_motion='reduce', offline=url.startswith('file:')) as context:
        page = context.new_page()
        page.set_default_timeout(15000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script("""(()=>{
          const wasm=window.WebAssembly;
          window.WebAssembly=undefined;
          window.allowRules=()=>{window.WebAssembly=wasm;};
          window.saved=()=>JSON.parse(localStorage.getItem('soyoul.stickers.v1'));
        })()""")
        page.goto(url, timeout=90000)
        assert page.evaluate('typeof WebAssembly === "undefined" && typeof allowRules === "function"')
        page.tap('#sound')
        page.tap('.card.bubbles')
        page.locator('.bubble').first.wait_for()
        page.evaluate("document.querySelectorAll('.bubble').forEach(b=>b.click())")
        page.tap('.done')
        settled(page)
        retry = page.locator('.award-recovery button')
        retry.wait_for()
        assert page.evaluate("saved()===null && JSON.parse(localStorage.getItem('soyoul.stars.v1')).length===1")
        retry.tap()
        settled(page)
        assert retry.is_visible() and page.evaluate('saved()===null')
        page.evaluate('allowRules()')
        retry.tap()
        settled(page)
        stickers = page.evaluate('saved()')
        assert len(stickers) == 1 and not retry.is_visible(), stickers
        page.reload(timeout=90000)
        page.tap('#album')
        page.tap('[data-view=stickers]')
        assert page.evaluate('saved()') == stickers and page.locator('.book .sticker').count() == 1
        assert not errors, errors
        print(url, 'blocked module, separate star, retry and reload passed', flush=True)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0), partial(Quiet,directory=root)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        base = f'http://127.0.0.1:{server.server_port}/'
        for arg in sys.argv[1:] or ['source']:
            run(browser, base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
