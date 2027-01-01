"""Exercise the mail game with the site and optional single-file edition."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright


def run(browser,url,sample):
    errors=[]
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:130]) if r.status>=400 else None)
    p.set_default_timeout(14000)
    if sample:
        p.context.set_offline(True)
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.set_content(sample.read_text())
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{
      window.one=s=>app.querySelector(s);
      window.all=s=>[...app.querySelectorAll(s)];
      window.fire=s=>one(s).click();
      window.pick=()=>all('.tile-letter').findIndex(b=>b.textContent===one('.here').dataset.char);
      window.check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
      window.finishMail=()=>{
        while(one('.here')){
          const before=all('.waiting').length;
          all('.tile-letter')[pick()].click();
          check(all('.waiting').length===before-1,'next letter');
        }
        check(!one('.post-reward').hidden && one('.post-tiles').hidden,'delivery');
      }
    }""")
    if sample:
        p.tap('.all-letters')
        p.evaluate('''async ()=>{
          for(const [i,b] of all('.letter-grid button').entries()){
            b.click();
            await player.play();
            check(player.src===clips['alphabet-'+i] && !player.paused,'letter sound');
            fire('.hear-word');
            await player.play();
            check(player.src===clips['english-'+i] && one('.english-example').textContent===alphabet[i][2],'word sound');
            const img=one('.letter-view [role=img]');
            const art=getComputedStyle(img).backgroundImage;
            img.classList.add('speaking');
            check(art.startsWith('url("data:image/') && getComputedStyle(img).backgroundImage===art,'image during playback');
            img.classList.remove('speaking');
          }
          check(all('.letter-grid button').length===26,'alphabet');
        }''')
        p.tap('.spell-it')
        p.wait_for_function("one('.english-example strong.speaking') && player.src===clips['alphabet-25']")
        p.tap('#home')
        print('26 letter names and 26 word clips started, followed by Z spelling')
        p.tap('[data-office="1"]')
    else:
        p.tap('#age-1')
        p.tap('#mode-learn')
        p.tap('[data-learn=abcBoard]')
        assert 'banana' in p.inner_text('.letter-view')
        picture=p.evaluate("getComputedStyle(one('.letter-view [role=img]')).backgroundImage")
        assert 'abc.webp' in picture
        p.tap('.spell-it')
        for n,c in enumerate('banana',1):
            p.wait_for_function("""([n,c])=>one('.english-example>:nth-child('+n+').speaking') &&
                !player.paused && player.src.endsWith(abcSound(c)+'.mp3')""",arg=[n,c])
        p.wait_for_function("one('.letter-view [role=img].speaking') && player.src.endsWith('/english-1.mp3')")
        assert p.evaluate("getComputedStyle(one('.letter-view [role=img].speaking')).backgroundImage") == picture
        p.tap('#sound')
        assert not p.is_visible('.hear-word') and not p.is_visible('.hear-letter') and not p.is_visible('.spell-it')
        p.tap('.letter-modes button:last-child')
        assert p.is_visible('.hear-letter') and p.inner_text('.english-example')=='□anana'
        p.tap('.hear-letter')
        assert p.inner_text('.english-example')=='banana' and not p.is_visible('.hear-letter')
        p.tap('#sound')
        p.tap('.open-post')
        print('Six consecutive letter highlights, word replay, mute and visual reveal passed')
    p.wait_for_selector('.post-game')
    p.tap('.try-how')
    p.tap('#tutorial [data-pick]')
    p.tap('#tutorial .use-demo')
    assert not p.is_visible('.send-more') and not p.locator('.post-stamps [role=img]').count()
    p.tap('.spell-it')
    p.wait_for_function("!player.paused && one('.mail-word .speaking')")
    p.tap('.spell-it')
    assert p.evaluate('player.paused && !one(".speaking")')
    p.tap('.mail-help')
    assert p.evaluate("one('.here').textContent===one('.here').dataset.char")
    p.tap('.mail-help')
    assert p.inner_text('.here')==''
    def pt(s):
        b=p.locator(s).bounding_box()
        return [b['x']+b['width']/2,b['y']+b['height']/2]
    def key(right=True):
        i=p.evaluate("pick()")
        return '.tile-letter:nth-child(%d)'%(i+1 if right else 1+(i+1)%3)
    dev=p.context.new_cdp_session(p)
    def touch(event,x=0,y=0):
        dev.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=[] if event=='End' else [dict(x=x,y=y)]))
    def drag(dest,cancel=False):
        x,y=pt(key())
        u,v=pt(dest)
        touch('Start',x,y)
        touch('Move',x,y-20)
        touch('Move',u,v)
        if cancel:
            p.evaluate("window.dispatchEvent(new Event('blur'))")
        touch('End')
    count=p.locator('.waiting').count()
    drag('.post-foot',True)
    assert p.locator('.waiting').count()==count
    p.tap(key(False))
    p.tap(key(False))
    assert p.locator('.waiting').count()==count and p.locator('.outline-letter').count()==count
    drag('.here')
    assert p.locator('.waiting').count()==count-1
    p.tap('.post-levels button:last-child')
    assert p.is_visible('.route-2')
    p.tap('.post-levels button:nth-child(2)')
    assert p.locator('.waiting').count()==count-1
    x,y=pt(key())
    u,v=pt('.post-box')
    for kind,a,b in [('Pressed',x,y),('Moved',x,y-28),('Moved',u,v),('Released',u,v)]:
        dev.send('Input.dispatchMouseEvent',dict(type='mouse'+kind,button='left',
            buttons=0 if kind=='Released' else 1,pointerType='pen',x=a,y=b))
    assert p.locator('.waiting').count()==count-2
    while p.locator('.waiting').count():
        p.locator(key()).press('Enter')
    assert p.locator('.post-stamps [role=img]').count()==1
    word=p.inner_text('.mail-word').replace('\n','')
    p.tap('.stamp-write')
    assert p.input_value('.sketch-select')==word
    p.tap('.study-stroke')
    assert p.inner_text('.model-name strong')==word[0]
    assert p.get_attribute('.model-name .listen','data-play')=='alphabet-'+str(ord(word[0].lower())-97)
    p.tap('.leave-model')
    assert not p.locator('.ink path').count()
    p.tap('.tap-stroke')
    assert p.locator('.ink path').count()==1
    p.tap('.finish-sketch')
    assert p.is_visible('.send-more') and p.locator('.post-stamps [role=img]').count()==1
    print('Rehearsal, wrong attempts, hint, cancelled drag, touch, pen, keyboard, route switch and writing passed')
    p.tap('#sound')
    p.emulate_media(reduced_motion='reduce')
    p.evaluate("""()=>{
      for(const n of [2,3]){
        fire('.send-more');
        finishMail();
        check(all('.post-stamps [role=img]').length===n,'stamp count');
      }
      check(one('.send-more').textContent.includes('또 보내기'),'replay');
      const first=all('.post-stamps [role=img]').map(b=>b.getAttribute('aria-label'));
      fire('.send-more');
      for(let i=0;i<3;i++){
        check(!first.includes(one('.stamp [role=img]').getAttribute('aria-label')),'reused word');
        finishMail();
        if(i<2)fire('.send-more');
      }
      check(player.paused && !one('.post-game').getAnimations({subtree:true}).length,'quiet');
    }""")
    p.tap('.post-back')
    if not sample:
        assert 'banana' in p.inner_text('.letter-view')
        p.tap('#home')
        p.tap('#support-english')
        p.tap('.board-links .open-post')
        p.tap('.post-back')
        assert p.is_visible('.board-links .open-post')
        assert p.evaluate('!stars.size && !earned.size')
    print('Two three-stamp rounds, word rotation, no sound, reduced motion, exit and return passed')
    p.tap('#sound')
    for w,h in [(320,568),(360,640),(390,844),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          const layout=()=>{
            for(const b of all('button')){
              const r=b.getBoundingClientRect();
              if(!r.width)continue;
              check(r.width>=43.99 && r.height>=43.99 && r.left>=0 && r.right<=innerWidth+1,b.className+' size');
              check(b.scrollWidth<=b.clientWidth+1,b.className+' text');
            }
            const voice=one('.mail-hear').getBoundingClientRect();
            for(const cell of all('.mail-word span')){
              const r=cell.getBoundingClientRect();
              check(voice.bottom<=r.top+.5||voice.left>=r.right||voice.right<=r.left,'voice covers letter');
            }
            check(document.documentElement.scrollWidth<=innerWidth+1,'page width');
          };
          for(let level=0;level<3;level++){
            setScreen(false);openPost(level,()=>{});stopAudio();
            for(let n=0;n<3;n++){
              layout();
              check(one('.post-aids').getBoundingClientRect().bottom<=innerHeight+1,'aids');
              all('.tile-letter').find((b,i)=>i!==pick()).click();
              stopAudio(); layout();
              finishMail(); stopAudio(); layout();
              check(one('.send-more').getBoundingClientRect().bottom<=innerHeight+1,'next');
              fire('.send-more');stopAudio();
            }
          }
        }""")
        print(w,h,'three levels passed')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=which('chromium'))
        run(b,'http://127.0.0.1:%d/'%server.server_port,Path(sys.argv[1]) if len(sys.argv)>1 else None)
        b.close()
        server.shutdown()
