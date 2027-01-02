"""Require usable focus after rotation, without replaying speech or losing a page."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def check(browser,url):
    tall=dict(width=390,height=844)
    wide=dict(width=844,height=390)
    p=browser.new_page(has_touch=True,viewport=tall,reduced_motion='reduce',offline=url.startswith('file:'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    # Observe actual playback across bundled and standalone builds too.
    p.add_init_script("""{
      const play=HTMLMediaElement.prototype.play;
      window.plays=[];
      HTMLMediaElement.prototype.play=function(){
        plays.push({audio:this,at:this.currentTime});
        return play.call(this);
      };
    }""")
    p.goto(url,timeout=90000)
    p.set_default_timeout(9000)
    p.evaluate('document.fonts.ready')

    def rotate(size):
        p.set_viewport_size(size)
        p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')

    def usable(selector):
        # Check before Playwright can scroll the target into view for a tap.
        state=p.locator(selector).evaluate("""b=>{
          const r=b.getBoundingClientRect();
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          const panel=b.closest('#express');
          const top=panel?panel.querySelector('.guide-head').getBoundingClientRect().bottom:0;
          const bottom=panel?panel.getBoundingClientRect().bottom:innerHeight;
          return [document.activeElement===b,b.contains(hit),r.top>=top-1,r.bottom<=bottom+1,
                  r.left>=0,r.right<=innerWidth];
        }""")
        assert all(state),(selector,state)

    p.tap('#mode-tale')
    p.tap('#shelf-full')
    p.tap('.card.pigs')
    p.tap('.chapter-button')
    p.tap('[data-sheet="5"]')
    p.tap('.continuous')
    p.wait_for_function("document.querySelector('.narration.speaking') && plays.at(-1).audio.currentTime>.2")
    p.evaluate("window.voice=plays.at(-1).audio")
    # An opener activated without receiving focus must still be the return target.
    p.focus('.continuous')
    p.eval_on_selector('.chapter-button','b=>b.click()')
    clock=p.evaluate('voice.currentTime')
    p.tap('.chapter-hint .listen')
    p.wait_for_function('plays.at(-1).audio!==voice && !plays.at(-1).audio.paused')
    p.keyboard.press('Tab')
    rotate(wide)
    usable('[data-sheet="0"]')
    assert p.get_attribute('[data-sheet="5"]','aria-current')=='page'
    p.keyboard.press('Escape')
    usable('.chapter-button')
    assert p.inner_text('.chapter-button').endswith('6 / 12')
    assert p.evaluate('t=>plays.every(x=>x.audio.paused) && Math.abs(voice.currentTime-t)<.05',clock)
    p.tap('.continuous')
    p.wait_for_function('t=>!voice.paused && voice.currentTime>t+.1',arg=clock)
    assert p.evaluate('t=>Math.abs(plays.at(-1).at-t)<.05',clock)

    rotate(tall)
    p.tap('#rest')
    clock=p.evaluate('voice.currentTime')
    p.tap('.rest-express')
    count=p.evaluate('plays.length')
    p.tap('[data-message="0"]')
    p.tap('.add-message')
    p.tap('[data-message="1"]')
    rotate(wide)
    usable('.message-strip.paired')
    assert p.evaluate('plays.length')==count
    # After rotation the speech button overlaps the previous touch. Wait for
    # the burst guard before making a deliberate speech request.
    p.wait_for_timeout(400)
    p.tap('.express-controls .read')
    p.wait_for_function('plays.at(-1).audio!==voice && !plays.at(-1).audio.paused')
    p.tap('.close-express')
    usable('.rest-express')
    assert p.evaluate('t=>plays.every(x=>x.audio.paused) && Math.abs(voice.currentTime-t)<.05',clock)
    p.tap('.rest-continue')
    p.wait_for_function('t=>!voice.paused && voice.currentTime>t+.1',arg=clock)
    assert p.evaluate('t=>Math.abs(plays.at(-1).at-t)<.05',clock)
    assert p.get_attribute('.narration','data-line')=='pigs-book-5'
    p.tap('#sound')
    p.tap('#home')
    rotate(tall)
    p.tap('#mode-chat')
    count=p.evaluate('plays.length')
    for age in ['little',0,1,2]:
        p.tap('#age-'+str(age))
        before=p.evaluate('JSON.stringify([localStorage,sessionStorage])')
        p.tap('.express-entry')
        for _ in range(2):
            if p.is_visible('.more-messages'):
                p.focus('.more-messages')
                p.keyboard.press('Enter')
        p.focus('[data-message="8"]')
        rotate(wide)
        usable('[data-message="8"]')
        if age in ('little',1):
            p.keyboard.press('Escape')
        else:
            p.keyboard.press('Enter')
            assert p.is_visible('.big-message[data-line="express-8"]')
            p.tap('.close-express')
        usable('.express-entry')
        assert p.evaluate('JSON.stringify([localStorage,sessionStorage])')==before
        rotate(tall)
    p.tap('.change-shelf')
    cover='.start-pick[data-line="choose-cards"]'
    p.eval_on_selector(cover,'b=>b.click()')
    rotate(wide)
    p.keyboard.press('Escape')
    usable(cover)
    assert p.evaluate('plays.length')==count

    # A mid-conversation shortcut should return to the same unanswered choice.
    rotate(dict(width=320,height=568))
    p.tap('.change-shelf')
    p.tap('.forest-entry')
    p.locator('.choice').first.tap()
    p.press('.forest-more','Enter')
    replies=p.locator('.choice').all_text_contents()
    assert len(replies)>=2,replies
    p.eval_on_selector('#quick-message','b=>b.click()')
    p.focus('[data-message="8"]')
    rotate(dict(width=568,height=320))
    usable('[data-message="8"]')
    p.keyboard.press('Enter')
    p.tap('.close-express')
    usable('#quick-message')
    assert p.locator('.choice').all_text_contents()==replies
    assert p.evaluate('plays.length')==count
    assert not errors,errors
    p.close()
    print(url,'chapter, nested rest, four groups paired chooser and forest passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
