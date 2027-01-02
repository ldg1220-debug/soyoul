"""Do not let a disappearing scene cover answer a prompt. Check large text reflow."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def check(browser,url):
    tall=dict(width=320,height=568)
    wide=dict(width=568,height=320)
    p=browser.new_page(has_touch=True,viewport=tall,reduced_motion='reduce',offline=url.startswith('file:'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url,timeout=90000)
    p.set_default_timeout(10000)
    p.evaluate('document.fonts.ready')
    p.tap('#sound')
    p.evaluate("""()=>{
      window.plays=0;
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){plays++;return play.call(this)};
      window.hits=[];
      document.addEventListener('click',e=>{
        if(!e.detail || window.tapTime===undefined)return;
        Object.defineProperty(e,'timeStamp',{value:tapTime});
        hits.push(e.target.closest('button')?.className);
      },true);
    }""")

    def rotate(size):
        p.set_viewport_size(size)
        p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')

    def font(px):
        p.evaluate('n=>document.documentElement.style.fontSize=n+"px"',px)

    def usable(button):
        assert button.evaluate("""b=>{
          const r=b.getBoundingClientRect();
          return document.activeElement===b && r.top>=-1 && r.bottom<=innerHeight+1 &&
            b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""),button

    p.tap('#mode-chat')
    for age in ['little',0,1,2]:
        p.tap('#age-'+str(age))
        p.tap('.forest-entry')
        before=p.evaluate('JSON.stringify([localStorage,sessionStorage])')
        p.tap('.forest-switch')
        cover=p.locator('.forest-story').nth(4)
        title=cover.inner_text()
        # Measure an actual intersection, since different fonts can move
        # the answers relative to the center of the same cover.
        point=cover.evaluate("""b=>{
          const one=s=>document.querySelector(s);
          const r=b.getBoundingClientRect();
          b.click();
          const points=[];
          for(const choice of document.querySelectorAll('.choice')){
            const c=choice.getBoundingClientRect();
            const x=Math.max(r.left,c.left),y=Math.max(r.top,c.top);
            const w=Math.min(r.right,c.right)-x,h=Math.min(r.bottom,c.bottom)-y;
            if(w>20 && h>12)points.push([Math.round(x+w/2),Math.round(y+h/2)]);
          }
          one('.forest-switch').click();
          one('.forest-story').click();
          one('.forest-switch').click();
          return points.find(([x,y])=>document.elementFromPoint(x,y)?.closest('.forest-story'));
        }""")
        assert point,(url,age)

        def contact(ms):
            p.evaluate('ms=>window.tapTime=ms',ms)
            p.touchscreen.tap(*point)

        # Real hit testing, controlled event intervals even on a busy runner.
        contact(10000)
        assert p.inner_text('.forest-switch span')==title
        assert p.evaluate("([x,y])=>!!document.elementFromPoint(x,y).closest('.choice')",point)
        replies=p.inner_text('.forest-lines')
        for ms in [10100,10300,10649]:
            contact(ms)
            assert p.inner_text('.forest-lines')==replies,(age,ms)
        assert p.evaluate('hits.slice(-4)')==['forest-story','choice','choice','choice']
        if age in ('little',1):
            contact(10999)
        else:
            p.locator('.choice').first.press('Enter')
        p.evaluate('delete window.tapTime')
        assert p.is_visible('.retry-forest')
        answer=p.inner_text('.forest-lines')
        font(32)
        trigger=p.locator('.forest-switch')
        trigger.evaluate('b=>b.click()')
        last=p.locator('.forest-story').last
        last.focus()
        rotate(wide)
        usable(last)
        p.keyboard.press('Escape')
        usable(trigger)
        assert p.inner_text('.forest-lines')==answer
        trigger.press('Enter')
        p.press('.forest-story[aria-pressed=true]','Enter')
        usable(trigger)
        assert p.inner_text('.forest-lines')==answer
        assert p.evaluate('JSON.stringify([localStorage,sessionStorage])')==before
        font(16)
        rotate(tall)
        p.tap('.forest-end')
    print(url,'four scene overlaps, deliberate replies and current scene passed')

    p.tap('#age-1')
    p.tap('#mode-tale')
    p.tap('.card.axe')
    for size in [24,32]:
        font(size)
        opener=p.locator('.reading-zoom')
        p.focus('.continuous')
        opener.evaluate('b=>b.click()')
        rows=p.locator('.along-lines button')
        assert rows.count()==2
        rows.first.press('Enter')
        rotate(wide)
        # For phrases taller than the viewport the start and end must both
        # be reachable. A hit at the middle alone cannot establish this.
        assert p.evaluate("""()=>{
          const el=s=>document.querySelector(s),copy=el('.along-copy');
          const box=b=>b.getBoundingClientRect(),view=box(el('.along-view'));
          const first=el('.along-lines button'),last=el('.along-lines button:last-child');
          if(document.activeElement!==first || first.getAttribute('aria-pressed')!=='true' ||
             box(first).top<view.top-1 || box(first).top>=view.bottom)return false;
          for(const b of [copy,el('.along-scene')]){
            if(box(b).top<view.top-1 || box(b).bottom>view.bottom+1)return false;
          }
          copy.scrollTop=copy.scrollHeight;
          return box(last).bottom<=view.bottom+1 && box(last).bottom>view.top;
        }"""),size
        rows.last.press('Enter')
        assert rows.last.get_attribute('aria-pressed')=='true'
        if size==24:
            p.tap('.close-along')
        else:
            p.keyboard.press('Escape')
        usable(opener)
        assert p.get_attribute('.narration','data-line')=='axe-book-0'
        rotate(tall)
    assert p.evaluate('plays')==0
    assert not errors,errors
    print(url,'150% and 200% text, both ends, silent selection and return passed')
    p.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
