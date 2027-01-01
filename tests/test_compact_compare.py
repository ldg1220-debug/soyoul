"""Offline listening, change of selection, labels, visual samples and reply."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(browser,path,shots=None):
    ctx=browser.new_context(has_touch=True,viewport={'width':390,'height':844},
                            reduced_motion='reduce',offline=True,accept_downloads=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    page.evaluate("""()=>{window.players=[];
      window.Audio=class extends Audio {constructor(...args){super(...args); players.push(this)}}}""")
    page.set_content(path.read_text())
    page.evaluate('document.fonts.ready')
    assert page.locator('option').count()==15
    for w,h in [(320,568),(844,390),(768,1024),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        for i in (0,11,12,13,14):
            page.select_option('select',value=str(i))
            if i>=12:page.wait_for_selector('#frame img')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if shots and w==390:
                page.screenshot(path=shots/f'screen-{i}.png',full_page=True)
    for i in range(15):
        page.select_option('select',value=str(i))
        for key,kind in [('a','기본판'),('b','경량판')]:
            page.tap('#'+key)
            if i<12:
                page.wait_for_function("""()=>players.length && !players.at(-1).paused &&
                    players.at(-1).currentTime>0 && players.filter(a=>!a.paused).length===1""")
                assert kind in page.inner_text('#status')
            else:
                page.wait_for_function("title=>document.querySelector('#frame img')?.alt.endsWith(title)",arg=kind)
                assert kind in page.inner_text('#status')
        if i==0:
            page.tap('#stop')
            assert page.evaluate("players.every(a=>a.paused)")
            page.tap('#options button:first-child')
        if i==1:
            page.tap('#next')
            assert page.evaluate("players.every(a=>a.paused)")
        if i==14:page.tap('#options button:nth-child(2)')
    page.select_option('select',value='0')
    assert page.get_attribute('#options button:first-child','aria-pressed')=='true'
    with page.expect_download() as event:
        page.tap('#save')
    reply=event.value.path().read_text(encoding='utf-8-sig')
    assert len(reply.splitlines())==4 and '차이 거의 없음' in reply and 'folio-i' in reply
    page.reload()
    page.set_content(path.read_text())
    assert page.is_disabled('#save') and not errors,errors
    print('Offline at four sizes, all 24 voices and 6 pictures, stop, next and local reply passed')
    ctx.close()


if __name__=='__main__':
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
        browser.close()
