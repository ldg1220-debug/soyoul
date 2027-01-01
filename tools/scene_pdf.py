"""Print 25 scene decks with the very same illustrations as the book reader."""
from base64 import b64decode
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from shutil import which
import sys
import subprocess

import fitz
from playwright.sync_api import sync_playwright


def print_sheets(page):
    # Stream the uncompressed artwork in small blocks. A single large
    # message copies the whole book repeatedly through the Python pipe.
    session = page.context.new_cdp_session(page)
    stream = session.send('Page.printToPDF', {
        'printBackground': True, 'preferCSSPageSize': True,
        'transferMode': 'ReturnAsStream', 'generateTaggedPDF': True,
    })['stream']
    pdf = bytearray()
    try:
        while True:
            block = session.send('IO.read', {'handle': stream, 'size': 512 * 1024})
            pdf.extend(b64decode(block['data']) if block.get('base64Encoded') else block['data'].encode())
            if block['eof']:
                return pdf
    finally:
        session.send('IO.close', {'handle': stream})
        session.detach()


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
        page.add_style_tag(path=str(base / 'scene_print.css'))
        titles = page.evaluate((base / 'scene_print.js').read_text())
        page.wait_for_load_state('networkidle')
        assert not errors, errors
        assert len(set(titles)) == 25
        assert page.locator('.scene-cards .picture').count() == 300
        layout = page.locator('.story-paper').evaluate_all("""sheets=>sheets.map(sheet=>{
          const pics=[...sheet.querySelectorAll('.picture')];
          const scenes=pics.map(el=>{
            const css=getComputedStyle(el,'::before');
            if(css.backgroundImage==='none'||el.offsetWidth<110)throw Error([el.outerHTML,el.offsetWidth,css.backgroundImage].join(' '));
            return [css.backgroundImage,css.backgroundSize,css.backgroundPosition].join('/');
          });
          for(const el of sheet.querySelectorAll('.piece,.covers a,.question,.covers a span,footer')){
            if(el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
              throw Error(el.outerHTML.slice(0,150));
          }
          return [new Set(scenes).size,sheet.getBoundingClientRect().bottom-
                  sheet.querySelector('footer').getBoundingClientRect().bottom];
        })""")
        for n,(count,space) in enumerate(layout):
            assert count==(12 if n else 25) and space>30, (n,count,space)
        pdf=print_sheets(page)
        browser.close()
        server.shutdown()
    finish_pdf(pdf,titles,destination)


def rgb_profiles(doc):
    for ref in range(1,doc.xref_length()):
        if doc.xref_is_stream(ref) and doc.xref_get_key(ref,'N')==('int','3'):
            yield ref,doc.xref_stream(ref)


def finish_pdf(pdf,titles,destination):
    # Large shared image sheets recur in many clipped cells. Compress them
    # with pdfwrite once, keeping text, internal links and the page geometry.
    packed=subprocess.run([
        'gs','-q','-dSAFER','-dBATCH','-dNOPAUSE','-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.7','-dPDFSETTINGS=/printer',
        '-dDetectDuplicateImages=true','-dDownsampleColorImages=true',
        '-dColorImageResolution=220','-dAutoFilterColorImages=false',
        '-dColorImageFilter=/DCTEncode','-dJPEGQ=92','-sOutputFile=-','-'
    ],input=pdf,stdout=subprocess.PIPE,check=True)
    with fitz.open(stream=packed.stdout,filetype='pdf') as doc:
        # pdfwrite can leave an empty ICC stream for a shared RGB atlas.
        # Only restore it when the browser provided one unambiguous profile.
        for ref,profile in list(rgb_profiles(doc)):
            if profile:
                continue
            with fitz.open(stream=pdf,filetype='pdf') as original:
                sources={data for _,data in rgb_profiles(original) if data[16:20]==b'RGB '}
            assert len(sources)==1
            doc.update_stream(ref,sources.pop())
        doc.set_toc([[1,title,n] for n,title in enumerate(['동화 그림 놀이',*titles],1)])
        result=doc.tobytes(garbage=3,deflate=True)
    with fitz.open(stream=result,filetype='pdf') as doc:
        assert len(doc)==26
        assert all(profile[16:20]==b'RGB ' for _,profile in rgb_profiles(doc))
        for n,sheet in enumerate(doc):
            links={link['page'] for link in sheet.get_links()}
            assert links==({0} if n else set(range(1,26))), (n,links)
            assert abs(sheet.rect.width-595)<2 and abs(sheet.rect.height-842)<2
            actual=''.join(sheet.get_text().split())
            for title in [titles[n-1]] if n else titles:
                assert ''.join(title.split()) in actual, (n,title)
    destination.write_bytes(result)
    print('A4 index plus 25 sheets, 300 pictures, links, titles and print margins passed')


if __name__=='__main__':
    export_cards(Path(sys.argv[1]))
