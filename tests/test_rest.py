"""Test intentional speech resume, interruption-safe gestures and the pause screen."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(8000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.set_default_timeout(16000)
    page.evaluate("""()=>{
      window.started=[];
      player.addEventListener('play',()=>started.push([player.src.split('/').pop(),player.currentTime]));
    }""")
    def voice(key,at=.05):
        page.wait_for_function("""([key,at])=>!player.paused && player.src.endsWith('/'+key+'.mp3')
            && player.currentTime>at""",arg=[key,at])
    def preview(speed=1):
        page.tap('.rest-sample')
        page.wait_for_function("""speed=>!messagePlayer.paused && player.paused &&
          messagePlayer.src.endsWith('gentle-sample.mp3') && messagePlayer.playbackRate===speed""",arg=speed)

    page.tap('#help')
    page.tap('.guide-settings')
    assert not page.is_visible('.rest-continue') and not page.is_visible('#rest-panel .secondary')
    page.select_option('#rest-rate','0.8')
    preview(.8)
    page.select_option('#rest-rate','1.15')
    assert page.evaluate('messagePlayer.playbackRate===1.15 && voiceRate===1.15')
    page.keyboard.press('Escape')
    page.wait_for_function('messagePlayer.paused && !interruptedSpeech && player.paused')
    page.tap('.card.bloom')
    assert page.evaluate('player.playbackRate===1.15')
    page.tap('.prompt .listen')
    voice('level-1',.13)
    page.evaluate('player.currentTime=player.duration-.05')
    voice('garden-start',.65)
    page.tap('#rest')
    saved=page.evaluate('player.currentTime')
    assert page.evaluate('interruptedSpeech.lines')==['garden-start','goal-bloom-1']
    page.select_option('#rest-rate','0.8')
    preview(.8)
    page.tap('.rest-express')
    page.tap('[data-message="2"]')
    page.tap('.express-controls .read')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('express-2.mp3')")
    assert page.evaluate('messagePlayer.playbackRate===.8 && player.paused')
    page.tap('.close-express')
    page.evaluate('started.length=0')
    page.tap('.rest-continue')
    voice('garden-start',saved)
    assert page.evaluate('player.playbackRate===.8 && messagePlayer.paused')
    assert page.get_attribute('.prompt .listen','aria-label')=='멈추기'
    assert page.evaluate("started[0][1]")>=saved-.05
    page.evaluate('player.currentTime=player.duration-.05')
    voice('goal-bloom-1')
    assert page.evaluate("started.map(x=>x[0])")==['garden-start.mp3','goal-bloom-1.mp3'],page.evaluate('started')
    page.tap('.prompt .listen')
    assert page.evaluate('player.paused && !activeSpeech')
    page.tap('#rest')
    assert not page.is_visible('.rest-continue')
    page.tap('#rest-panel .primary')
    assert page.inner_text('.goal-count')=='0 / 6'
    print('Multi-clip instruction, speaking card, speed, preview, stop and original position passed')

    page.tap('#home')
    page.tap('#mode-tale')
    page.tap('.card.axe')
    voice('axe-book-0',.6)
    assert page.evaluate('player.playbackRate===1')
    page.tap('#rest')
    saved=page.evaluate('player.currentTime')
    page.select_option('#rest-rate','1.15')
    preview(1.15)
    page.tap('.rest-sound')
    assert not page.is_visible('.rest-sample') and not page.is_visible('.rest-continue')
    assert page.evaluate('messagePlayer.paused && player.paused && !soundOn')
    page.tap('.rest-sound')
    page.tap('.rest-continue')
    voice('axe-book-0',saved)
    assert page.input_value('.pace')=='1.15' and '연속 재생' in page.inner_text('.continuous')
    assert page.evaluate('voiceRate===.8 && player.playbackRate===1.15')
    page.tap('.continuous')
    page.tap('.try-how')
    saved=page.evaluate('player.currentTime')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('how-next.mp3')")
    page.tap('.demo-board [data-pick]')
    page.tap('.use-demo')
    assert page.evaluate('player.paused && messagePlayer.paused')
    assert abs(page.evaluate('player.currentTime')-saved)<.05
    page.tap('.continuous')
    voice('axe-book-0',saved)
    page.tap('#rest')
    saved=page.evaluate('player.currentTime')
    preview(1.15)
    page.tap('.rest-continue')
    voice('axe-book-0',saved)
    assert '일시정지' in page.inner_text('.continuous')
    page.evaluate('player.currentTime=player.duration-.05')
    voice('axe-book-1',.4)
    page.tap('#rest')
    preview(1.15)
    page.tap('#rest-panel .primary')
    page.wait_for_function('player.paused && messagePlayer.paused && !interruptedSpeech')
    assert '이어 보기' in page.inner_text('.continuous')
    page.tap('.continuous')
    voice('axe-book-1',.45)
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide'))")
    assert page.evaluate('player.paused && messagePlayer.paused && !pendingVoice')
    assert '이어 보기' in page.inner_text('.continuous')
    page.tap('.continuous')
    voice('axe-book-1',.45)
    page.tap('#rest')
    page.tap('#rest-panel .secondary')
    page.wait_for_selector('#mode-tale')
    assert page.evaluate('player.paused && !interruptedSpeech && localStorage.length===0')
    page.tap('#help')
    page.tap('.guide-settings')
    assert page.input_value('#rest-rate')=='0.8' and not page.is_visible('.rest-continue')
    page.tap('#rest-panel .primary')
    page.reload()
    page.evaluate('document.fonts.ready')
    assert page.evaluate('readingRate===1 && voiceRate===1 && !activeSpeech && !interruptedSpeech')
    print('Single page, continuous playback, silent exit, toggle, tutorial, pagehide and fresh launch passed')

    page.tap('#sound')
    cdp=page.context.new_cdp_session(page)
    def center(locator):
        r=locator.bounding_box()
        return dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2)
    def contact(kind,point,pen):
        if pen:
            cdp.send('Input.dispatchMouseEvent',dict(type='mouse'+kind,pointerType='pen',
                     button='left',buttons=int(kind!='Released'),**point))
        else:
            event={'Pressed':'Start','Moved':'Move','Released':'End'}[kind]
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+event,
                     touchPoints=[] if event=='End' else [point]))
        page.wait_for_timeout(70)
    for name in ['bloom','cake','pixels','rocket']:
        page.tap('.card.'+name)
        page.locator('.playfield').scroll_into_view_if_needed()
        slots=page.locator('.playfield button')
        origin=slots if name in ['pixels','rocket'] else page.locator('.palette button')
        for cause,pen in [('rest',True),('resize',False),('pagehide',True),('blur',False)]:
            if name=='rocket':
                page.tap('.reset')
                page.wait_for_selector('.sky-star')
            a,b,c=[center(x) for x in [origin.nth(0),slots.nth(1),slots.nth(2)]]
            start=page.inner_text('.goal-count')
            contact('Pressed',a,pen)
            contact('Moved',b,pen)
            if name=='rocket':
                assert page.is_visible('.sky-drawing.drawing')
                assert page.inner_text('.goal-count')=='2 / 6'
                start='2 / 6'
            elif name=='pixels':
                assert slots.nth(0).get_attribute('data-value')
            else:
                assert page.is_visible('.drag-bloom')
            if cause=='rest':
                page.evaluate("openRest()")
                assert not page.is_visible('.rest-continue') and not page.is_visible('.rest-sample')
                page.evaluate("restPanel.close('resume')")
                page.wait_for_function("!document.body.classList.contains('resting')")
            elif cause=='resize':
                page.set_viewport_size(dict(width=405,height=844))
                page.wait_for_timeout(150)
            else:
                page.evaluate("cause=>window.dispatchEvent(new Event(cause))",cause)
            assert not page.locator('.over-soil,.lifting,.sky-drawing.drawing').count()
            assert not page.is_visible('.drag-bloom')
            contact('Moved',c,pen)
            contact('Released',c,pen)
            assert page.inner_text('.goal-count')==start,(name,cause)
            if name!='rocket':
                assert all(v=='' for v in slots.evaluate_all('els=>els.map(e=>e.dataset.value)'))
            if cause=='resize':
                page.set_viewport_size(dict(width=390,height=844))
                page.wait_for_timeout(150)
        page.wait_for_timeout(400)
        slots.nth(3).tap()
        assert page.inner_text('.goal-count')!=start,name
        page.tap('#home')
    assert page.evaluate('player.paused && messagePlayer.paused && !stars.size && !earned.size')
    print('16 interruption paths for flowers, cake, pixel art and stars, including pen and touch passed')
    page.tap('#sound')
    page.tap('#mode-tale')
    page.tap('.card.axe')
    for width,height in [(320,568),(375,667),(390,844),(545,320),(568,320),(640,360),
                         (740,360),(844,390),(768,1024),(1024,768),(1280,720)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.evaluate("""()=>{
          const one=sel=>document.querySelector(sel);
          function layout(label) {
            const sheet=restPanel.getBoundingClientRect();
            const check=(ok,desc)=>{if(!ok)throw Error(innerWidth+' '+label+' '+desc);};
            check(sheet.top>=0 && sheet.bottom<=innerHeight+1,'sheet height');
            check(restPanel.scrollHeight<=restPanel.clientHeight+1,'scrolls');
            check(restPanel.scrollWidth<=restPanel.clientWidth+1,'overflows');
            for(const el of restPanel.querySelectorAll('button,select')){
              if(!el.offsetWidth)continue;
              const pos=el.getBoundingClientRect();
              check(Math.min(pos.width,pos.height)>=43.99 && el.scrollWidth<=el.clientWidth+1,el.outerHTML.slice(0,90));
              check(pos.left>=sheet.left && pos.right<=sheet.right && pos.bottom<=sheet.bottom,'clipping');
            }
          }
          one('.narration .listen').click();
          openRest();
          if(one('.rest-continue').hidden)throw Error('missing resume');
          for(const opt of restRate.options) {
            restRate.value=opt.value;restRate.onchange();
            layout(opt.text);
          }
          one('.rest-sound').click();
          layout('muted');
          one('.rest-sound').click();
          one('.rest-continue').click();
        }""")
        page.wait_for_function("!document.body.classList.contains('resting')")
        print(width,height,'voice, silent and speed controls passed')
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    handler=partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
