"""Check user-initiated card speech and the return to conversations in each build."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys
from playwright.sync_api import sync_playwright
from test_web_build import Quiet

ROOT=Path(__file__).resolve().parents[1]


def check(browser,path,url,shots=None):
    standalone=path.is_file()
    p=browser.new_page(offline=standalone,has_touch=True,viewport={'width':390,'height':844})
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:100]) if r.status>=400 else None)
    if standalone:
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with path.open() as f:
            while chunk:=f.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("""()=>{const html=parts.join('');delete window.parts;
            document.open();document.write(html);document.close()}""")
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    assert not errors,errors
    demo=p.is_visible('[data-friend]')
    def shot(name):
        if shots:p.screenshot(path=shots/(name+'.png'))
    def card(n):
        p.tap(f'[data-message="{n}"]')
    def saved():
        return p.evaluate("""()=>[document.querySelector('main').innerText,location.href,
          location.protocol==='about:'?null:JSON.stringify([localStorage,sessionStorage])]""")
    p.evaluate("""()=>{
      window.el=s=>document.querySelector(s);
      window.clickItem=s=>el(s).click();
      window.activeKeys=()=>[...document.querySelectorAll('.big-message')].map(b=>b.dataset.line);
    }""")
    assert not p.is_visible('#quick-message')
    if demo:
        p.tap('[data-friend="2"]')
    else:
        p.tap('#mode-chat')
        p.tap('.forest-entry')
    assert p.locator('.choice').count()==2
    p.locator('.choice').first.tap()
    p.tap('.forest-more')
    assert p.locator('.choice').count()==2
    before=saved()
    shot('story')
    p.tap('#quick-message')
    assert p.locator('[data-message]').count()==8
    card(4)
    shot('one')
    p.tap('.add-message')
    assert p.is_disabled('[data-message="4"]')
    card(2)
    assert p.evaluate('activeKeys()')==['express-4','express-2']
    assert p.inner_text('.express-controls .read')=='말하기'
    shot('pair')
    p.tap('.express-controls .read')
    p.wait_for_selector('.big-message.speaking[data-line="express-4"]')
    assert p.inner_text('.express-controls .read')=='멈추기'
    p.wait_for_selector('.big-message.speaking[data-line="express-2"]')
    p.tap('.express-controls .read')
    assert not p.locator('.speaking').count()
    p.tap('.add-message')
    assert p.evaluate("document.activeElement.dataset.message==='2'")
    p.tap('.more-messages')
    card(11)
    assert p.evaluate('activeKeys()')==['express-4','express-11']
    p.tap('.keep-one')
    assert p.evaluate('activeKeys()')==['express-4']
    p.tap('.add-message')
    p.tap('.keep-one')
    assert p.evaluate('activeKeys()')==['express-4']
    p.tap('.add-message')
    card(3)
    p.tap('.express-controls .read')
    p.keyboard.press('Escape')
    assert saved()==before
    assert p.evaluate("!el('#express').open && !el('.express-body').childElementCount && !el('.speaking')")
    assert p.evaluate("document.activeElement.id==='quick-message'")
    p.keyboard.press('Enter')
    assert not p.locator('.first-message,.message-strip').count()
    p.tap('.close-express')
    p.tap('#sound')
    p.tap('#quick-message')
    card(0)
    p.tap('.add-message')
    card(1)
    assert not p.is_visible('.express-controls .read')
    assert p.evaluate('activeKeys()')==['express-0','express-1']
    p.tap('.close-express')
    p.locator('.choice').last.tap()
    assert p.is_visible('.retry-forest')
    p.tap('.forest-end')
    assert not p.is_visible('#quick-message')
    if not demo:
        for selector in ['.card.no','.pond-entry','#age-little']:
            p.tap(selector)
            if selector=='#age-little':
                p.tap('.card.join')
            p.locator('.little-choice,.choice').last.tap()
            before=saved()
            p.tap('#quick-message')
            card(1)
            p.tap('.add-message')
            card(2)
            p.tap('.close-express')
            assert before==saved()
            p.tap('#home')
    assert not errors,errors
    print(path.name,'first and second cards, edit, stop, mute, shortcut and return passed',flush=True)
    p.close()


def audit(browser,url,shots=None):
    p=browser.new_page(has_touch=True,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{
      window.el=s=>document.querySelector(s);
      window.press=s=>el(s).click();
      window.pick=n=>press('[data-message="'+n+'"]');
      window.state=()=>JSON.stringify([localStorage,sessionStorage,recent,[...earned]]);
      window.starts=[];
      messagePlayer.addEventListener('playing',()=>starts.push([messagePlayer.src.split('/').pop(),
        el('.speaking')?.dataset.line,player.paused]));
      filters.age=2;filters.mode='chat';showHome();
    }""")
    original=p.evaluate('state()')
    for w,h in [(320,568),(568,320),(390,844),(844,390),(768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("""()=>{
          const all=s=>[...document.querySelectorAll(s)];
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          function inspect(){
            const box=el('#express');
            check(box.scrollWidth<=box.clientWidth+1,'sideways');
            for (const b of all('#express button'))if(b.offsetWidth){
              const r=b.getBoundingClientRect();
              check(r.height>=44&&r.width>=44&&r.y>=0&&r.bottom<=innerHeight+1&&
                r.bottom<=box.getBoundingClientRect().bottom+1&&b.scrollWidth<=b.clientWidth+1,
                b.outerHTML.slice(0,60)+' '+[r.bottom,r.width,r.height]);
            }
          }
          press('.express-entry');
          for(let i=0;i<12;i++){
            pick(i);
            inspect();
            for(let j=0;j<12;j++)if(i!==j){
              press('.add-message');pick(j);
              const controls=all('.big-message');
              check(controls.length===2&&controls[0].innerText===messageCards[i][1]&&
                controls[1].innerText===messageCards[j][1],i+' '+j);
              check(el('.express-controls .read').dataset.play==='express-'+i+' express-'+j,'clip order');
              check(messagePlayer.paused&&!messagePlayer.hasAttribute('src'),'spoke on selection');
              inspect();
            }
            press('.pick-again');
            check(document.activeElement.dataset.message===String(i),'return focus');
          }
          press('.close-express');
        }""")
        assert original==p.evaluate('state()')
        print(w,h,'all 132 ordered pairs silent with visible controls, no stored answer',flush=True)
    assert p.evaluate('starts')==[]
    # A repeated contact at the same point must never voice a card.
    p.evaluate("""()=>{
      press('.express-entry');
      const send=b=>b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientX:120,clientY:303}));
      send(el('[data-message="4"]'));send(el('.express-controls .read'));
      if(!messagePlayer.paused||messagePlayer.hasAttribute('src'))throw Error('double tap');
      press('.add-message');pick(2);
    }""")
    p.tap('.express-controls .read')
    p.wait_for_function('starts.length===2 && messagePlayer.paused && !messagePlayer.onended')
    assert p.evaluate('starts')==[['express-4.mp3','express-4',True],['express-2.mp3','express-2',True]]
    p.tap('.express-controls .read')
    p.wait_for_function('starts.length===3')
    p.evaluate("window.dispatchEvent(new Event('pagehide'))")
    assert p.evaluate("messagePlayer.paused && !messagePlayer.hasAttribute('src') && !messagePlayer.onended")
    # Missing audio must be acknowledged inside the modal without losing the cards.
    p.route('**/express-11.mp3',lambda route:route.abort())
    p.evaluate("""()=>{press('.add-message');pick(11);press('.express-controls .read')}""")
    p.wait_for_selector('.message-status:not(:empty)')
    assert p.evaluate("""messagePlayer.paused && !messagePlayer.onended && !el('.speaking') &&
      el('.express-controls .read').dataset.play==='express-4 express-11' &&
      document.querySelectorAll('.big-message').length===2""")
    p.unroute('**/express-11.mp3')
    p.tap('.close-express')
    assert p.evaluate('state()')==original
    # The overlay must not replace a paused sentence or its reading position.
    p.tap('.card[data-line="wait"]')
    p.wait_for_function('player.currentTime>.15 && !player.paused')
    p.tap('#rest')
    pos=p.evaluate('[player.src,player.currentTime]')
    p.tap('.rest-express')
    p.evaluate("pick(1);press('.add-message');pick(11);press('.express-controls .read')")
    p.wait_for_function('starts.length===5')
    p.tap('.close-express')
    assert pos==p.evaluate('[player.src,player.currentTime]')
    p.tap('.rest-continue')
    p.wait_for_function('pos=>!player.paused && player.src===pos[0] && player.currentTime>pos[1]',arg=pos)
    assert p.evaluate('messagePlayer.paused && starts.length===5')
    assert not errors,errors
    print('Double contact, ordered speech and highlight, page hide, missing second clip and exact resume passed')
    p.close()


if __name__=='__main__':
    path=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT
    shots=Path(sys.argv[2]) if len(sys.argv)>2 else None
    with sync_playwright() as sw,ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(path))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        url='http://127.0.0.1:%d/'%server.server_port
        check(browser,path,url,shots)
        if path==ROOT:audit(browser,url,shots)
        browser.close()
        server.shutdown()
