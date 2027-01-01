"""Exercise the real toy and its sounds on a local static server."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser,url):
    page=browser.new_page(has_touch=True,viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.set_default_timeout(12000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('#age-little')
    page.tap('#mode-fun')
    page.tap('.juice-entry')
    def voice(k):
        page.wait_for_function('k=>player.src.endsWith("/"+k+".mp3")&&!player.paused&&player.currentTime>.04',arg=k)
    voice('juice-pick')
    assert page.locator('.juice-fruit').count()==2 and not page.is_visible('.juice-tabs')
    page.tap('.try-how')
    for i in range(3):page.tap('#tutorial [data-pick]')
    page.tap('.use-demo')
    assert page.inner_text('.juice-description')==''
    page.tap('.juice-weather')
    assert page.is_visible('.juice-shop.night')
    page.tap('.juice-weather')
    assert not page.is_visible('.juice-shop.night')
    page.tap('[data-fruit="0"]')
    voice('bakery-0')
    page.tap('.juice-blend')
    voice('juice-share')
    page.tap('.pal-1')
    voice('juice-0-bori')
    page.tap('.juice-end')
    voice('juice-sleep')
    assert page.is_visible('.juice-bed') and not page.is_visible('.juice-stage')
    page.tap('.juice-wake')
    assert page.is_visible('.pal-1.sipping')
    page.tap('.juice-book')
    page.tap('.juice-list button')
    assert page.inner_text('.juice-description')=='딸기'
    page.tap('.juice-undo')
    assert page.inner_text('.juice-description')==''
    print('Shared play, audio, isolated tutorial, light, bedtime, return and recipe passed')
    # Muted responses do not advance. Resume retains the same voice take.
    for key in ['say-correct','say-matched','say-retry']:
        for suffix in ['','-b','-c','']:
            page.evaluate("k=>speak([k])",key)
            voice(key+suffix)
            if suffix=='-b':
                page.tap('#rest')
                page.tap('.rest-continue')
                voice(key+suffix)
            page.tap('#sound')
            page.evaluate("k=>speak([k])",key)
            assert page.evaluate('player.paused')
            page.tap('#sound')
    print('All nine feedback readings, mute and resume passed')
    page.tap('#sound')
    page.evaluate('openJuice(0)')
    def center(sel):
        r=page.locator(sel).first.bounding_box()
        return (r['x']+r['width']/2,r['y']+r['height']/2)
    mouse=page.mouse
    source=center('.juice-fruit')
    for _ in range(2):
        mouse.move(*source)
        mouse.down()
        mouse.move(5,5,steps=4)
        mouse.up()
        assert not page.inner_text('.juice-description')
    assert page.is_visible('.juice-blend.juice-show')
    mouse.move(*source)
    mouse.down()
    mouse.move(*center('.juice-blend'),steps=5)
    page.evaluate("window.dispatchEvent(new Event('resize'))")
    mouse.up()
    assert not page.inner_text('.juice-description')
    for who in ['.juice-blend','.pal-1']:
        b=page.locator(who).bounding_box()
        mouse.move(*center('.juice-fruit' if who=='.juice-blend' else '.juice-blend'))
        mouse.down()
        mouse.move(b['x']-10,b['y']+b['height']/2,steps=6)
        mouse.up()
        if who=='.juice-blend':
            assert page.inner_text('.juice-description')=='딸기'
            page.tap('.juice-blend')
    assert page.is_visible('.pal-1.sipping')
    page.locator('.juice-blend').press('Enter')
    page.locator('.juice-fruit').last.press('Space')
    page.locator('.juice-blend').press('Enter')
    page.locator('.pal-0').press('Space')
    assert page.is_visible('.pal-0.sipping')
    print('Miss twice, hint, resize, forgiving drag to jug and friend, keyboard passed')
    for w,h in [(320,568),(390,844),(568,320),(768,1024),(1024,768)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("""()=>{
          const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
          const click=s=>one(s).click();
          function check(ok,label){if(!ok)throw Error(innerWidth+' '+label)}
          const layout=()=>{
            check(document.documentElement.scrollWidth<=innerWidth,'width');
            for(const b of all('.juice-shop button'))if(b.offsetWidth)
              check(b.offsetWidth>=44&&b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+2,b.className+' '+b.offsetWidth+' '+b.scrollWidth+' '+b.offsetHeight);
          };
          for(const age of ['little',0,1,2]){
            openJuice(age);
            layout();
            const n=age==='little'?2:4;
            check(all('.juice-fruit').length===n,'fruits');
            if(age===2){
              const order=one('.juice-recipe').ariaLabel.split(', ');
              for(const name of order.reverse()){
                all('.juice-fruit').find(b=>b.getAttribute('aria-label')===name+' 넣기').click();
                check(!!one('.juice-recipe b'),'hide');
              }
              click('.peek-juice');
              check(!one('.juice-recipe b'),'show');
              click('.juice-blend');
              click('.pal-0');
              check(one('.juice-speech span').textContent===juiceLines['juice-match-tori'],'order');
              click('.juice-blend');
            }
            for(let mask=1;mask<1<<n;mask++){
              const fruit=[];
              all('.juice-fruit').forEach((b,i)=>{if(mask&(1<<i)){b.click();fruit.push(+b.dataset.fruit);}});
              check(one('.juice-description').textContent===fruit.map(juiceName).join(', '),'recipe');
              click('.juice-blend');layout();
              click('.juice-undo');
              check(one('.juice-description').textContent===fruit.map(juiceName).join(', '),'unmix');
              click('.juice-blend');click('.pal-'+mask%2);layout();
              check(one('.juice-spark') && one('.sipping') && !one('.juice-description').textContent.includes('undefined'),'serve');
              click('.juice-blend');
            }
            click('.juice-book');layout();
            check(all('.juice-list button').length===(1<<n)-1,'discovery');
            click('.juice-end');layout();
            check(!stars.size && !earned.size && !localStorage.length && player.paused,'no scores/storage/audio');
          }
        }""")
        print(w,h,'4 groups, all 48 ingredient sets, 44 px controls, no overflow')
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:%d/'%server.server_port)
        browser.close()
        server.shutdown()
