"""Built PWA. Test boot recovery, download choice and cached dynamic imports."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import json
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def run(browser,url,compact=False):
    folder=root/('dist-compact' if compact else 'dist')
    ctx=browser.new_context(has_touch=True,viewport={'width':390,'height':844})
    ctx.add_init_script("""window.sounds=[];
      window.Audio=class extends Audio {constructor(...args){super(...args); sounds.push(this)}}""")
    p=ctx.new_page()
    p.set_default_timeout(15000)
    p.route('**/start.js',lambda route:route.abort())
    p.goto(url)
    p.wait_for_selector('#play-recovery[open] button')
    assert p.inner_text('#play-recovery button')=='다시 열기'
    p.unroute('**/start.js')
    p.tap('#play-recovery button')
    p.wait_for_selector('#mode-fun')
    p.evaluate("window.dispatchEvent(new ErrorEvent('error',{message:'secret text'}))")
    assert 'secret text' not in p.inner_text('#play-recovery')
    p.tap('#play-recovery button')
    p.wait_for_selector('#mode-fun')
    print('Missing module, reload and local-only runtime recovery passed')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    assert 'viewport-fit=cover' in p.get_attribute('[name=viewport]','content')
    assert p.evaluate("""async()=>{
       const manifest=await (await fetch('manifest.webmanifest')).json();
       const icon=new Image();
       icon.src=manifest.icons.find(i=>i.purpose==='maskable').src;
       await icon.decode();
       return icon.naturalWidth===512 && icon.naturalHeight===512;
    }""")
    for w,h,side in [(390,844,0),(844,390,38)]:
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate("""pad=>{
          const css=document.documentElement.style;
          css.setProperty('--side-safe',pad+'px');
          css.setProperty('--top-safe','15px');
          css.setProperty('--bottom-safe','21px');
        }""",side)
        p.tap('#mode-fun')
        p.tap('.juice-entry')
        p.wait_for_selector('.juice-field')
        assert p.evaluate("""pad=>[...document.querySelectorAll('header button,.juice-shop button')]
            .filter(b=>b.offsetWidth).every(b=>{let r=b.getBoundingClientRect();
               return r.left>=pad-1 && r.right<=innerWidth-pad+1})""",side),(w,h)
        p.tap('#home')
    print('Maskable icon decoded, simulated safe edges in both orientations')
    p.set_viewport_size({'width':390,'height':844})
    p.reload()
    p.tap('#help')
    p.tap('#offline summary')
    p.wait_for_selector('.save-pack')
    if compact:
        assert '경량판' in p.title() and '경량판' in p.inner_text('#offline')
        assert not p.locator('.trip-download,#format-note').count()
    else:
        with p.expect_download() as event:
            p.tap('.trip-download')
        assert event.value.path().read_bytes()==(folder/'trip.html').read_bytes()
        print('Separate play bag downloaded byte-for-byte before any full cache')
    assert not p.evaluate('caches.keys()')
    p.tap('.save-pack')
    p.wait_for_selector('.remove-pack',timeout=240000)
    assert '준비를 마쳤어요' in p.inner_text('.offline-message')
    files=json.loads((folder/'offline-list.json').read_text())
    assert not any(row[0]=='trip.html' for row in files)
    ctx.set_offline(True)
    p.close()
    p=ctx.new_page()
    p.set_default_timeout(15000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    ext='ogg' if compact else 'mp3'
    assert p.evaluate("""async ext=>{
      const url='prototype/assets/voice/pond-open.'+ext;
      const get=range=>fetch(url,{headers:{Range:'bytes='+range}});
      const piece=await get('0-7'),tail=await get('-3'),past=await get('99999999-');
      const type=ext==='ogg'?'audio/ogg':'audio/mpeg';
      return piece.status===206 && piece.headers.get('Content-Type')===type &&
        (await piece.arrayBuffer()).byteLength===8 && tail.status===206 &&
        (await tail.arrayBuffer()).byteLength===3 && past.status===416;
    }""",ext)
    p.tap('#mode-tale')
    p.tap('#shelf-full')
    p.tap('.card.kong')
    for chapter in [5,11]:
        p.evaluate("n=>{for(let i=0;i<n;i++)document.querySelector('.forward').click()}",5 if chapter==5 else 6)
        p.wait_for_function("part=>sounds.some(a=>a.src.endsWith(part)&&!a.paused&&a.currentTime>.2)",
                            arg=f'kong-book-{chapter}.'+ext)
    p.tap('#sound')
    assert p.evaluate("sounds.every(a=>a.paused)")
    print(ext,'offline byte ranges, narration on pages 6 and 12, and mute passed')
    p.tap('#home')
    p.tap('#mode-fun')
    p.tap('.juice-entry')
    p.locator('.juice-fruit').first.tap()
    p.tap('.juice-blend')
    p.tap('.pal-1')
    p.wait_for_selector('.pal-1.sipping')
    p.tap('#home')
    p.tap('.voyage-entry')
    p.tap('.launch')
    p.wait_for_selector('.launch.running')
    p.tap('#home')
    assert not p.is_visible('#play-recovery') and not errors,errors
    print(len(files),'verified web assets. New tab offline, lazy juice and arcade passed')
    ctx.close()


if __name__=='__main__':
    compact='--compact' in sys.argv
    handler=partial(Quiet,directory=str(root/('dist-compact' if compact else 'dist')))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/'%server.server_port,compact)
        browser.close()
        server.shutdown()
