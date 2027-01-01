"""Print the flower rehearsal guide using the live app's buttons and artwork."""
from base64 import b64encode
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]


def create(page,url,dest):
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('#age-0')
    pictures=[]

    def snapshot(selector):
        page.evaluate('stopAudio()')
        data=page.locator(selector).screenshot(animations='disabled')
        pictures.append('data:image/png;base64,'+b64encode(data).decode())

    top=page.locator('.age-tabs').bounding_box()
    bottom=page.locator('.mode-tabs').bounding_box()
    clip={'x':top['x']-4,'y':top['y']-3,'width':top['width']+8,
          'height':bottom['y']+bottom['height']-top['y']+11}
    data=page.screenshot(clip=clip,animations='disabled')
    pictures.append('data:image/png;base64,'+b64encode(data).decode())
    page.tap('.change-shelf')
    snapshot('.two-covers')
    page.tap('.cover-pick:nth-child(2) .rehearse')
    page.tap('[data-pick="1"]')
    snapshot('.demo-board')
    page.tap('.demo-place button')
    snapshot('.demo-actions')
    page.tap('.use-demo')
    for flower,spot in [(2,1),(1,4),(3,3)]:
        page.tap(f'.palette button:nth-child({flower})')
        page.tap(f'.playfield button:nth-child({spot})')
    assert page.is_visible('.mission.achieved')
    snapshot('.playfield')
    page.tap('#home')
    assert page.is_visible('.change-shelf')
    root=ROOT/'prototype/assets'
    def source(name):
        return b64encode((root/name).read_bytes()).decode()
    sheet=(ROOT/'tools/chooser_guide.html').read_text().replace('@@FONT@@',source('Jua.woff2')).replace('@@LOGO@@',source('logo.svg'))
    for i,picture in enumerate(pictures):
        sheet=sheet.replace(f'@@{i}@@',picture)
    assert '@@' not in sheet
    page.set_content(sheet,wait_until='load')
    page.emulate_media(media='print')
    page.evaluate('document.fonts.ready')
    assert page.evaluate('''[...document.images].every(img=>img.naturalWidth) &&
      [...document.querySelectorAll('article,main')].every(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1)''')
    page.pdf(path=str(dest),print_background=True,prefer_css_page_size=True,tagged=True)


if __name__=='__main__':
    handler=partial(SimpleHTTPRequestHandler,directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,reduced_motion='reduce')
        create(page,f'http://127.0.0.1:{server.server_port}/',Path(sys.argv[1]))
        browser.close()
        server.shutdown()
