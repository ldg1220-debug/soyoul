"""Practice carriage gestures, independent audio and the smallest usable viewport."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(12000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    client=page.context.new_cdp_session(page)
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>[...document.querySelectorAll(s)];
      window.play=(word,level)=>{
        const item=courses.find(c=>c.id==='train');
        const age=pictureWords.findIndex(rows=>rows.some(r=>r.word===word));
        const original=courseQuestions;
        courseQuestions=run=>{
          window.unit=run;
          for(let i=0;i<40;i++){
            const rows=original(run);
            const at=rows.findIndex(row=>row.model===word);
            if(at>=0){
              [rows[0],rows[at]]=[rows[at],rows[0]];
              return window.batch=rows;
            }
          }
          throw Error(word)
        };
        startActivity(item,age,level);
        courseQuestions=original;
        stopAudio();
      };
      window.state=()=>[unit.started,unit.review.size,all('.board .filled').length,
        one('.advance').hidden, JSON.stringify([...stars])];
    }""")
    def center(selector):
        box=page.locator(selector).bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']/2

    def drag(selector,kind='touch',target='.board .ready',interrupt=None):
        x,y=center(selector)
        dx,dy=center(target)
        def send(event,x,y):
            if kind=='touch':
                points=[] if event in ('End','Cancel') else [dict(x=x,y=y)]
                client.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=points))
            else:
                t={'Start':'mousePressed','Move':'mouseMoved','End':'mouseReleased'}[event]
                client.send('Input.dispatchMouseEvent',dict(type=t,pointerType=kind,x=x,y=y,
                    button='left',buttons=int(event!='End'),clickCount=int(event!='Move')))
        send('Start',x,y)
        for step in range(1,6):
            send('Move',x+(dx-x)*step/5,y+(dy-y)*step/5)
        page.wait_for_selector('.lifted-letter:not([hidden])',timeout=1500)
        if interrupt=='pause':
            page.evaluate("one('#rest').click()")
        send('Cancel' if interrupt=='cancel' else 'End',dx,dy)
        if interrupt=='pause':
            page.wait_for_timeout(380)
            page.tap('#rest-panel .primary')
        assert not page.is_visible('.lifted-letter:not([hidden])')

    page.evaluate("play('바나나',2)")
    before=page.evaluate('state()')
    # Quick flicks must not consume the next tap on the return control.
    for _ in range(3):
        page.tap('.try-how')
        for expected in '나비':
            button='#tutorial [data-pick]'
            assert page.inner_text(button)==expected
            drag(button,target='#tutorial .ready')
        page.wait_for_timeout(400)
        page.tap('#tutorial .use-demo')
        page.wait_for_selector('#tutorial',state='hidden',timeout=1600)
        assert page.evaluate('state()')==before
    print('Unscored two-step carriage tutorial and first-tap return passed three times')
    page.locator('.answer-wrap:has-text("나") .listen').nth(1).tap()
    page.wait_for_function('!player.paused && player.currentTime>0')
    assert page.evaluate("""()=>{
      const names=all('.answer-wrap').filter(b=>b.innerText.trim()==='나');
      return names[1].matches('.speaking') && !names[0].matches('.speaking') &&
        player.src.endsWith('syllable-'+ '나'.charCodeAt(0)+'.mp3')
    }""")
    start='.answer:has-text("바")'
    drag(start,target='.board .carriages span:last-child')
    drag(start,interrupt='cancel')
    drag(start,'pen',interrupt='pause')
    assert page.evaluate('state()')==before
    print('Duplicate playback, miss, cancel and pause left progress unchanged')
    page.locator('.answer:has-text("나")').first.tap()
    assert page.evaluate('state().slice(0,4)')==[True,1,0,True]
    drag(start)
    assert page.evaluate('state().slice(2,4)')==[1,True]
    drag('button.answer:has-text("나") >> nth=0','pen')
    assert page.evaluate('state().slice(2,4)')==[2,True]
    page.locator('.answer:enabled:has-text("나")').press('Enter')
    assert page.evaluate('state().slice(2,4)')==[3,False]
    assert page.inner_text('.carriages').replace('\n','')=='바나나'
    print('Retry, touch, pen and Enter complete 바나나 exactly once')
    page.tap('.advance')
    for i in range(1,5):
        word=page.evaluate('batch['+str(i)+'].model')
        for letter in word:
            page.locator('.answer:enabled:has-text("'+letter+'")').first.tap()
        page.tap('.advance')
    assert page.evaluate('stars.has("train-2") && unit.review.size===1')
    print('Five questions, one review and one challenge star passed')
    page.emulate_media(reduced_motion='reduce')
    for muted in (False,True):
        if muted:page.tap('#sound')
        for w,h in [(320,568),(360,640),(390,844),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.evaluate("play('바이올린',2)")
            buttons=page.evaluate("""()=>{
              const list=all('.board .answer,.board .answer-wrap .listen,.carriages span').filter(b=>b.offsetWidth);
              for(const b of list){
                const r=b.getBoundingClientRect();
                if(r.width<43.99 || r.height<43.99 || r.right>innerWidth || r.left<0 || r.bottom>innerHeight || r.top<0)
                  throw Error(innerWidth+' '+b.outerHTML.slice(0,60)+' '+JSON.stringify(r));
              }
              if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+innerWidth);
              return list.length
            }""")
            assert buttons==(9 if muted else 14), (w,h,buttons,muted)
        drag('.answer:has-text("바")','mouse')
        assert page.evaluate("one('.filled').textContent==='바' && !one('.filled').getAnimations().length")
    assert page.evaluate('player.paused')
    print('8 viewports × sound/muted, visible 44px targets, mouse and reduced motion passed')
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/'%server.server_port)
        browser.close()
        server.shutdown()
