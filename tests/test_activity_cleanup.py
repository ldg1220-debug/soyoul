"""Pending animation and active touch disposal on a real menu transition."""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def run(b,url):
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
    issues=[]
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.goto(url)
    p.tap('#sound')
    p.evaluate("""()=>{
      window.cancellations=[];
      const cancel=window.cancelAnimationFrame;
      window.cancelAnimationFrame=id=>{cancellations.push(id);cancel(id)};
      window.oldSession=()=>render.session.signal;
    }""")
    result=p.evaluate("""()=>{
      const one=s=>document.querySelector(s);
      const keys=[];
      for(let n=0;n<6;n++){
        for(const game of ['voyage','bounce','rocket']){
          const item=activities.find(a=>a.id===game);
          startActivity(item,0,0);
          const active=oldSession();
          one(game==='rocket'?'.sky-star':'.launch').click();
          cancellations.length=0;
          showHome();
          if(!active.aborted || !cancellations.some(k=>k>0))throw Error('animation still active: '+game);
          keys.push(game);
        }
      }
      return keys.length;
    }""")
    print(result,'screen transitions aborted the previous signal and cancelled pending frames')
    c=p.context.new_cdp_session(p)
    def send(event,*points):
        c.send('Input.dispatchTouchEvent',dict(type='touch'+event,
            touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(points)]))
    def center(b):
        r=b.bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    p.evaluate("openJuice(0)")
    first=p.locator('.juice-fruit').first
    send('Start',center(first))
    send('Move',center(p.locator('.juice-blend')))
    p.wait_for_selector('.juice-carry:not(:empty)')
    p.evaluate("""()=>{
        window.oldField=app.querySelector('.juice-field');
        showHome();
        if(oldField.querySelector('.piece-held,.juice-over,.juice-carry:not(:empty)'))
          throw Error('old drag still held');
    }""")
    send('End')
    assert p.is_visible('#mode-fun')
    edge=(1,370)
    for mode in ['fruit','post']:
        if mode=='fruit':
            p.evaluate('playLittle(littleMenu.fun[1],3)')
            source=p.locator('.harvest').first
        else:
            p.evaluate('openPost(0,showHome)')
            idx=p.evaluate("""()=>[...document.querySelectorAll('.tile-letter')].findIndex(b=>
              b.textContent===document.querySelector('.here').dataset.char)""")
            assert idx>=0
            source=p.locator('.tile-letter').nth(idx)
        x,y=center(source)
        send('Start',edge)
        send('Start',edge,(x,y))
        send('Move',edge,(x+15,y))
        send('End')
        if mode=='fruit':assert p.locator('.unpack').count()==1
        else:assert p.is_visible('.send-more')
    assert not issues,issues
    print('Mid-drag Home, resting contact plus 15 px wobble in the orchard and post passed')
    b.close()


if __name__=='__main__':
    handler=partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        run(sw.chromium.launch(executable_path=which('chromium')),'http://127.0.0.1:%d/'%server.server_port)
        server.shutdown()
