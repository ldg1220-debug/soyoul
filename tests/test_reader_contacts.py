"""Keep reading until a separate choice to finish, restart or leave the book."""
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
      window.el=s=>document.querySelector(s);
      window.press=s=>el(s).click();
      window.plays=0;
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        plays++;
        window.lastAudio=this;
        window.lastStart=this.currentTime;
        return play.call(this);
      };
      window.hits=[];
      document.addEventListener('click',e=>{
        if(!e.detail)return;
        Object.defineProperty(e,'timeStamp',{value:window.ms});
        hits.push(e.target.closest('button'));
      },true);
      window.overlap=(a,b)=>{
        const r=el(a).getBoundingClientRect(),s=el(b).getBoundingClientRect();
        const x=Math.max(0,r.left,s.left),y=Math.max(0,r.top,s.top);
        const w=Math.min(innerWidth,r.right,s.right)-x,h=Math.min(innerHeight,r.bottom,s.bottom)-y;
        if(w<5||h<5)return null;
        const pt=[Math.round(x+w/2),Math.round(y+h/2)];
        return el(a).contains(document.elementFromPoint(...pt))?pt:null;
      };
    }""")
    p.eval_on_selector('#mode-tale','b=>b.click()')
    p.evaluate("press('#shelf-full');press('.card.pigs')")
    saved=p.evaluate('JSON.stringify([localStorage,sessionStorage])')

    def contact(pt,ms):
        p.evaluate('t=>window.ms=t',ms)
        p.touchscreen.tap(*pt)

    def burst(source,target,expected,start):
        pt=p.evaluate('([a,b])=>overlap(a,b)',[source,target])
        assert pt,(url,source,target)
        contact(pt,start)
        assert p.evaluate("([pt,s])=>el(s)?.contains(document.elementFromPoint(...pt))",[pt,target]),(pt,target)
        opener={'.close-along':'.reading-zoom','.forward':'.forward'}.get(source,'.chapter-button')
        for delta in [100,300,649]:
            contact(pt,start+delta)
            assert p.is_visible('.reader') and p.inner_text('.count')==expected,(source,delta)
            assert not p.is_visible('.reward')
            assert p.evaluate('s=>hits.at(-1)===el(s)',target)
            assert p.evaluate('s=>document.activeElement===el(s)',opener),(source,opener)
        assert p.evaluate('JSON.stringify([localStorage,sessionStorage])')==saved
        return pt

    def resize(size):
        p.set_viewport_size(size)
        p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')

    def open_at(i):
        p.evaluate("""i=>{
          press('.chapter-button');
          press('[data-sheet="'+i+'"]');
        }""",i)

    resize(wide)
    open_at(10)
    p.evaluate("press('.chapter-button')")
    burst('.close-chapters','#home','11 / 12',1000)
    p.evaluate("press('.reading-zoom')")
    burst('.close-along','.short','11 / 12',2000)
    p.evaluate("press('.chapter-button')")
    burst('[data-sheet="9"]','.forward','10 / 12',3000)
    p.evaluate("press('#home')")
    assert '10 / 12' in p.inner_text('.resume-book')
    p.evaluate("press('.resume-book')")
    assert p.inner_text('.count')=='10 / 12'

    # Held Enter must not keep advancing or complete the last page.
    p.focus('.forward')
    for _ in range(4):
        p.keyboard.down('Enter')
    p.keyboard.up('Enter')
    assert p.inner_text('.count')=='11 / 12'
    resize(dict(width=375,height=667))
    burst('.forward','.forward','12 / 12',4000)
    open_at(10)
    p.evaluate("press('.chapter-button')")
    pt=burst('[data-sheet="11"]','.forward','12 / 12',5000)
    # A full 350ms after the final repeated contact, finish exactly once.
    contact(pt,5999)
    assert p.is_visible('.reward')
    p.wait_for_function("JSON.parse(localStorage.getItem('soyoul.stickers.v1'))?.length===1")
    p.evaluate("press('.more')")
    assert not p.is_visible('.resume-book')
    print(url,'close, select, final turn, Enter, reading position and one sticker passed')

    resize(tall)
    p.evaluate("press('#age-little');press('.card.puddle')")
    before=p.evaluate('JSON.stringify([localStorage,sessionStorage])')
    for ms in [7000,7100,7200,7500,7849]:
        contact(p.evaluate("overlap('.forward','.forward')"),ms)
        assert p.inner_text('.little-room nav span')==('2 / 3' if ms==7000 else '3 / 3')
    assert p.is_visible('.pond-talk')
    contact(p.evaluate("overlap('.forward','.forward')"),8199)
    assert p.inner_text('.little-room nav span')=='1 / 3'
    assert p.evaluate('JSON.stringify([localStorage,sessionStorage])')==before
    assert p.evaluate('plays')==0
    print(url,'little replay, mute and no additional award passed')

    # Closing the sheet must leave real narration paused. Reaching Home or
    # changing editions here would lose the interrupted playback position.
    resize(wide)
    p.evaluate("press('#home');press('#sound')")
    for age in [0,1,2]:
        p.evaluate("""age=>{
          press('#age-'+age);
          press('#shelf-full');
          press('.card.pigs');
        }""",age)
        open_at(10)
        p.wait_for_function("!lastAudio.paused && lastAudio.currentTime>.15")
        p.evaluate("window.voice=lastAudio;press('.chapter-button')")
        clock=p.evaluate('voice.currentTime')
        saved=p.evaluate('JSON.stringify([localStorage,sessionStorage])')
        count=p.evaluate('plays')
        burst('.close-chapters','#home','11 / 12',9000+age*2000)
        assert p.evaluate('t=>voice.paused && Math.abs(voice.currentTime-t)<.05',clock)
        assert p.evaluate('plays')==count
        p.press('.narration .listen','Enter')
        p.wait_for_function('t=>!voice.paused && voice.currentTime>t+.1',arg=clock)
        assert p.evaluate('t=>lastAudio===voice && Math.abs(lastStart-t)<.05',clock)
        p.evaluate("press('#home')")
    assert not errors,errors
    print(url,'three classes, no speech on close, explicit resume passed')
    p.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        base='http://127.0.0.1:%s/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            check(browser,base if arg=='source' else Path(arg).resolve().as_uri() if arg.endswith('.html') else base+arg+'/')
        browser.close()
