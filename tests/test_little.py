"""Check all eight shared activities and transitions to and from the older age tabs."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    p=browser.new_page(viewport=dict(width=390, height=844), has_touch=True, reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    p.set_default_timeout(8000)
    p.tap('#age-little')
    p.wait_for_function("!player.paused && player.src.endsWith('little-welcome.mp3')")
    assert not p.is_visible('#album')
    p.tap('#mode-chat')
    p.tap('.card.join')
    p.locator('.little-choice').last.tap()
    assert '편하게 쉬어' in p.inner_text('.little-line')
    p.wait_for_function("!player.paused && player.src.endsWith('join-pick-1.mp3')")
    p.tap('#sound')
    p.tap('.skip')
    assert '나중에' in p.inner_text('.little-line')
    p.tap('.more')
    assert p.evaluate('player.paused')
    p.tap('#sound')
    for w,h in [(320,568),(390,844),(768,1024),(844,390)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""() => {
          const one=s=>document.querySelector(s);
          const all=s=>[...document.querySelectorAll(s)];
          const click=s=>one(s).click();
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          const layout=id=>{
            check(document.documentElement.scrollWidth<=innerWidth,id+' width');
            for(const b of all('button,select')){
              if (b.offsetWidth) check(Math.min(b.offsetWidth,b.offsetHeight)>=44,id+' '+b.className);
            }
            check(!one('.mission,.level,.continuous'), id+' school control');
          };
          for(const [mode,items] of Object.entries(littleMenu)){
            click('#mode-'+mode);
            check(all('.card').length===2,mode);
            layout(mode);
            for(const item of items){
              click('.card.'+item.id);
              layout(item.id);
              if(mode==='fun'){
                for(const n of [1,2,3]){
                  all('.little-size button')[n-1].click();
                  const tokens = all('.little-token');
                  check(tokens.length===n,item.id);
                  for(const button of tokens){button.click();button.click()}
                  check(!one('.again').hidden,item.id+' replay');
                  if(item.id==='fruit') check(all('.basket .unpack [role=img]').length===n,'basket');
                  else check(all('.little-token [role=img]').length===n,'peek');
                  layout(item.id);
                  click('.again');
                  check(all('.little-token:enabled').length===n,'replay');
                }
              } else if(mode==='tale'){
                const frames=new Set();
                for(let i=0;i<3;i++){
                  check(one('.prompt').dataset.line===item.id+'-page-'+i,item.id);
                  const layer=getComputedStyle(one('.little-room .picture'),'::before');
                  frames.add(layer.backgroundImage+layer.backgroundPosition);
                  click('.forward');
                }
                check(frames.size===3 && one('.previous').disabled,item.id);
                click('.forward');click('.previous');
              } else if(mode==='chat'){
                all('.little-choice').forEach((b,i)=>{
                  b.click();check(one('.prompt').dataset.line===item.id+'-reply-'+i,item.id);
                  layout(item.id);
                });
                click('.skip');click('.again');
              } else {
                all('.little-token').reverse().forEach(b=>b.click());
                if(item.id==='few')check(all('.numbered').length===3,'stars');
                click('.again');
              }
              click('.more');
              check(one('#age-little').getAttribute('aria-selected')==='true','age');
            }
          }
          check(Object.keys(localStorage).length===0,'no new records');
        }""")
    p.tap('#age-2')
    assert p.is_visible('#album') and p.locator('.card').count()==19
    p.focus('#age-0')
    p.keyboard.press('ArrowLeft')
    assert p.is_visible('#age-little[aria-selected=true]')
    assert not errors, errors
    print("8 shared activities, four widths, manual story turns, sound, pause and no storage passed")
    p.close()


if __name__ == '__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
