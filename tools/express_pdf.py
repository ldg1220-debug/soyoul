"""Produce two A4 card sheets and a matching board and check the printable icons, spacing and Korean text."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from shutil import which
import sys

import fitz
from playwright.sync_api import sync_playwright


def export_cards(destination):
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = sw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('requestfailed', lambda r: errors.append(r.url))
        page.emulate_media(media='print')
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/tools/express_cards.html')
        page.evaluate('document.fonts.ready')
        assert not errors, errors
        assert page.locator('.cue svg').count() == 12
        rows = page.locator('.sheet').evaluate_all("""ss=>ss.map(s=>({
          text:s.innerText, margin:s.getBoundingClientRect().bottom-s.querySelector('footer').getBoundingClientRect().bottom,
          fits:s.scrollWidth===s.clientWidth && [...s.querySelectorAll('.cue')].every(c=>
            c.scrollWidth===c.clientWidth && c.scrollHeight===c.clientHeight)
        }))""")
        assert len(rows) == 3 and all(row['margin'] > 34 and row['fits'] for row in rows)
        assert page.evaluate("""()=>{
          const card=document.querySelector('.outline').getBoundingClientRect();
          const slots=[...document.querySelectorAll('.places div')];
          return slots.length===2 && slots.every(s=>s.offsetWidth+.5>=card.width &&
            s.offsetHeight>=card.height) && document.querySelectorAll('.example .forest-cue').length===2
        }""")
        pdf = page.pdf(print_background=True, prefer_css_page_size=True, tagged=True)
        browser.close()
        server.shutdown()

    with fitz.open(stream=pdf, filetype='pdf') as doc:
        assert len(doc) == 3
        for page, row in zip(doc, rows):
            assert abs(page.rect.width - 595) < 2 and abs(page.rect.height - 842) < 2
            actual = ''.join(page.get_text().split())
            for line in row['text'].splitlines():
                assert ''.join(line.split()) in actual, line
    destination.write_bytes(pdf)
    print('Three A4 sheets, twelve cards, two matching places and all Korean text passed')


if __name__ == '__main__':
    export_cards(Path(sys.argv[1]))
