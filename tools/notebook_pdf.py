"""Build a printable Korean and English workbook from the live exercise data."""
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
        base = Path(__file__).parent
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.evaluate('document.fonts.ready')
        page.add_style_tag(path=str(base / 'notebook_print.css'))
        words = page.evaluate((base / 'notebook_print.js').read_text())
        page.wait_for_load_state('networkidle')
        assert not errors, errors
        assert len(words) == 33 and sum(map(len, words)) == 98
        assert page.locator('.sample [role=img]').count() == 98
        assert page.locator('.paper svg').count() == 576
        checks = page.locator('.sheet').evaluate_all("""ss=>ss.map(s=>({
          gap:s.getBoundingClientRect().bottom-s.querySelector('footer').getBoundingClientRect().bottom,
          clipped:[...s.querySelectorAll('article,.sample,.paper,.practice-line')].filter(
            e=>e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1).length,
          rectangular:[...s.querySelectorAll('.paper svg')].filter(e=>Math.abs(e.getBoundingClientRect().width-e.getBoundingClientRect().height)>1).length
        }))""")
        for n,check in enumerate(checks):
            assert check['gap'] > 28 and not check['clipped'] and not check['rectangular'],(n,check)
        pdf = page.pdf(print_background=True, prefer_css_page_size=True, tagged=True)
        browser.close()
        server.shutdown()

    with fitz.open(stream=pdf, filetype='pdf') as doc:
        assert len(doc) == 34, len(doc)
        for n, sheet in enumerate(doc):
            assert abs(sheet.rect.width - 595) < 2 and abs(sheet.rect.height - 842) < 2
            links = {link['page'] for link in sheet.get_links()}
            assert links == ({0} if n else set(range(1,34))), (n,links)
            actual = ''.join(sheet.get_text().split())
            for word in words[n-1] if n else sum(words,[]):
                assert word in actual, (n,word)
    destination.write_bytes(pdf)
    print('34 A4 sheets, 98 illustrated words, 288 pairs of cells and internal links passed')


if __name__ == '__main__':
    export_cards(Path(sys.argv[1]))
