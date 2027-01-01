"""Print the app's conversation sheets, validating links and content before saving."""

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
        base = f'http://127.0.0.1:{server.server_port}/'
        browser = sw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: errors.append(r.url) if not r.url.startswith(base) else None)
        page.emulate_media(media="print")
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(base+'tools/forest_cards.html')
        page.evaluate('document.fonts.ready')
        assert not errors, errors
        assert page.locator('.cover').count() == 24
        assert page.locator('.option-card').count() == 78
        rows = page.locator('.sheet').evaluate_all("""all=>all.map(s=>({
            title:s.querySelector('h1').innerText,
            text:s.innerText,
            gap:s.getBoundingClientRect().bottom-s.querySelector('footer').getBoundingClientRect().bottom,
            overflow:s.scrollWidth-s.clientWidth,
            links:[...s.querySelectorAll('a')].map(a=>all.indexOf(document.querySelector(a.hash)))
        }))""")
        assert len(rows) == 38 and sum(len(r["links"]) for r in rows) == 86
        for i,r in enumerate(rows,1):
            if r["gap"]<=34 or r["overflow"] or -1 in r["links"]:
                print(i,r["title"],r["gap"],r["overflow"],r["links"])
        assert all(r["gap"] > 34 and not r["overflow"] and -1 not in r["links"] for r in rows)
        pdf = page.pdf(print_background=True, prefer_css_page_size=True, tagged=True)
        browser.close()
        server.shutdown()
    with fitz.open(stream=pdf, filetype='pdf') as doc:
        assert len(doc) == len(rows)
        toc = [[1, '그림으로 고르기 1', 1], [1, '그림으로 고르기 2', 2]]
        for i, row in enumerate(rows[2:], 3):
            title = row['title'].replace('이어지는 이야기', ' · 이어지는 이야기')
            toc.append([2 if '이어지는' in title else 1, title, i])
        doc.set_toc(toc)
        doc.set_metadata(dict(title="소율이랑 · 숲속 친구 극장", subject="친구와 마음 나누기"))
        data = doc.tobytes(garbage=3, deflate=True)
    with fitz.open(stream=data, filetype='pdf') as doc:
        for sheet, row in zip(doc, rows):
            assert abs(sheet.rect.width - 595) < 2 and abs(sheet.rect.height - 842) < 3
            assert sorted(link["page"] for link in sheet.get_links()) == sorted(row["links"])
            actual = ''.join(sheet.get_text().split())
            for line in row["text"].splitlines():
                assert ''.join(line.split()) in actual, (sheet.number + 1, line)
    destination.write_bytes(data)
    print(f"Verified {len(rows)} A4 pages, 78 choices, printed Korean text and 86 internal links.")


if __name__ == '__main__':
    export_cards(Path(sys.argv[1]))
