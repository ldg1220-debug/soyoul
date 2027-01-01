"""Check hit testing under an actual moving submarine, including the release build."""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
import sys
from threading import Thread
from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def crossing(page):
    # Exercise the real transition at its midpoint. Position the next two
    # destinations on a vertical line, independent of the random deal.
    page.tap('.reef-help')
    xy=page.evaluate("""async()=>{
      const pilot=document.querySelector('.reef-pilot');
      const target=document.querySelector('.reef-port.reef-cue');
      const next=document.querySelectorAll('.reef-map span')[1].firstElementChild.outerHTML;
      const second=[...document.querySelectorAll('.reef-port')].find(b=>b.firstElementChild.outerHTML===next);
      // Put the second destination in the centre. Only the pilot
      // transition is directed towards the top centre after the first move.
      const other=[...document.querySelectorAll('.reef-port')].find(b=>
        b.style.left==='50%' && b.style.top==='61%');
      const previous=second.style.cssText;
      second.style.cssText=other.style.cssText;
      other.style.cssText=previous;
      pilot.getBoundingClientRect();
      target.click();
      pilot.style.left='50%';
      pilot.style.top='33%';
      const moves=pilot.getAnimations();
      if(!moves.length)throw Error('missing motion');
      for(const anim of moves){anim.pause();anim.currentTime=210;}
      const r=pilot.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      const bounds=second.getBoundingClientRect();
      if(y<bounds.top||y>bounds.bottom||x<bounds.left||x>bounds.right)
        throw Error('midpoint outside second port');
      return [x,y,document.elementFromPoint(x,y)===second];
    }""")
    assert xy[2], 'moving submarine blocked the next destination'
    page.touchscreen.tap(*xy[:2])
    assert page.locator('.reef-port.visited').count()==2
    assert page.get_attribute('.reef-help','aria-pressed')=='true'


def muted_route(p):
    """Keep two stops through rest, then end the route and start fresh."""
    p.tap('#sound')
    assert p.get_attribute('#sound','aria-pressed')=='false'
    p.evaluate("""()=>{
      window.mediaStarts=0;
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        window.mediaStarts++;
        return play.call(this);
      };
    }""")
    p.set_viewport_size(dict(width=320,height=568))
    p.tap('.reef-entry')
    p.tap('.reef-help')
    p.tap('.reef-port.reef-cue')
    p.tap('#rest')
    assert not p.is_visible('.rest-continue')
    assert '처음부터' in p.inner_text('#rest-panel p')
    p.tap('.rest-motion')
    assert p.get_attribute('.rest-motion','aria-pressed')=='false'
    p.tap('#rest-panel [value=resume]')
    assert p.locator('.reef-port.visited').count()==1
    p.tap('.reef-port.reef-cue')
    assert p.evaluate("!document.querySelector('.reef-pilot').getAnimations().length")
    p.set_viewport_size(dict(width=568,height=320))
    p.tap('#rest')
    assert not p.is_visible('.rest-continue')
    assert '처음부터' in p.inner_text('#rest-panel p')
    p.tap('#rest-panel [value=resume]')
    assert p.locator('.reef-port.visited').count()==2
    assert p.locator('.reef-port.reef-cue').count()==1
    p.tap('#rest')
    p.tap('#rest-panel [value=end]')
    p.tap('.reef-entry')
    assert p.locator('.reef-port.visited,.reef-port.reef-cue').count()==0
    assert p.get_attribute('.reef-help','aria-pressed')=='false'
    assert p.evaluate('window.mediaStarts')==0


def check(browser,url,shortcut):
    p=browser.new_page(has_touch=True,viewport=dict(width=390,height=844))
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    if not shortcut:
        p.tap('#age-2')
        p.tap('.card.bubbles')
        p.tap('.reef-enter')
        crossing(p)
        return
    p.tap('#age-little')
    assert not p.locator('.reef-entry').count()
    for age,title in enumerate(['진주 왕관','산호 짝꿍','보물 항로']):
        p.tap('#age-'+str(age))
        assert title in p.inner_text('.reef-entry')
        for w,h in [(320,568),(844,390),(768,1024)]:
            p.set_viewport_size(dict(width=w,height=h))
            assert p.evaluate("""()=>{
              const b=document.querySelector('.reef-entry');
              return b.clientWidth>=b.scrollWidth && b.clientHeight>=44 &&
                document.documentElement.scrollWidth<=innerWidth;
            }""")
        p.set_viewport_size(dict(width=390,height=844))
        p.tap('.reef-link .listen')
        assert p.get_attribute('.reef-link .listen','aria-label')=='멈추기'
        p.locator('.reef-entry').press('Enter')
        assert p.inner_text('.reef-head h1')==title
        assert p.locator('.bubble').count()==0
        assert p.evaluate("document.activeElement.matches('.reef-head h1')")
        if age==2:
            crossing(p)
            p.emulate_media(reduced_motion='reduce')
            p.tap('.reef-port.reef-cue')
            assert p.evaluate("!document.querySelector('.reef-pilot').getAnimations().length")
        p.tap('.reef-return')
        assert p.is_visible('.bubbles-room')
        assert p.locator('.bubble').count()==[4,6,9][age]
        assert p.evaluate("document.activeElement.matches('.reef-enter')")
        p.tap('#home')
        assert p.evaluate("document.activeElement.matches('.reef-entry')")
        assert not errors,errors
    p.emulate_media(reduced_motion='no-preference')
    p.reload()
    p.tap('#age-2')
    muted_route(p)
    assert not errors,errors
    p.close()
    print(url,'three direct entries, audio, layout, focus, moving tap, reduced motion and muted rest passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server, sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        for path in sys.argv[1:] or ['source']:
            check(browser,'http://127.0.0.1:%s/'%server.server_port+('' if path in ('source','crossing') else path+'/'),path!='crossing')
        browser.close()
