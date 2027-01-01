"""Verify that the art handoff is independent of the app and works offline."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
import sys
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.art_requests import build


def test_briefs():
    with TemporaryDirectory() as tmp, sync_playwright() as sw:
        out=Path(tmp)
        build(out)
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url[:70]) if r.url.startswith('http') else None)
        page.set_content((out/'soyoul-art.html').read_text())
        assert page.evaluate("[...document.images].every(i=>i.naturalWidth>0)")
        assert page.evaluate("""[...document.links].every(a=>a.download?
            a.href.startsWith('data:image/') : document.querySelector(a.hash))""")
        with ZipFile(out/'soyoul-art.zip') as pack:
            for tool in ['NanoBanana','Flow']:
                for name in pack.namelist():
                    if name.startswith(tool+'/'):
                        content=pack.read(name).decode().strip()
                        assert content in page.locator('#'+Path(name).stem+' textarea').all_text_contents()
        for w,h in [(320,568),(768,1024),(1440,1024)]:
            page.set_viewport_size({'width':w,'height':h})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('button').first.click()
        assert '복사' in page.locator('button').first.inner_text()
        assert not errors,errors
        browser.close()
        print('All reference downloads and text bundles matched, 3 widths, no external requests')


if __name__=='__main__':
    test_briefs()
