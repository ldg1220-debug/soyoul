"""Interactive word card in the classroom edition and the offline download."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys
from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def check_card(browser, url, html=None, shots=None):
    ctx=browser.new_context(has_touch=True,viewport={'width':390,'height':844},
                            offline=bool(html),reduced_motion='reduce')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:100]) if r.status>=400 else None)
    p.set_default_timeout(18000)
    if html:
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with html.open() as stream:
            while chunk:=stream.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("""()=>{const data=parts.join('');delete window.parts;
            document.open();document.write(data);document.close()}""")
    else:
        p.goto(url)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{
        window.events=[];
        const playerKey=key=>typeof clips==='undefined'?player.src.endsWith('/'+key+'.mp3'):player.src===clips[key];
        player.addEventListener('playing',()=>{
          const keys=[...document.querySelectorAll('.word-key')];
          const position=keys.findIndex(el=>el.classList.contains('speaking'));
          if(position>=0)events.push([position,playerKey(abcSound(keys[position].textContent))]);
          if(document.querySelector('.recall-art.speaking'))events.push(['word',playerKey('english-1')]);
        });
        window.example=(index,level)=>{
          courseDecks.set('abc-bank',{remaining:[index,...rangeOf(26).filter(i=>i!==index)],last:[]});
          startActivity(courses.find(t=>t.id==='abc'),level,level);
          const row=alphabet[index],answer=level===2?row[3]:row[0].toLowerCase();
          const button=[...app.querySelectorAll('.answer')].find(b=>b.textContent===answer);
          if(!button || app.querySelector('.abc-recall'))throw Error('unexpected prompt');
          button.click();
        };
    }""")
    p.tap('#sound')
    sizes=[(320,568),(390,844),(844,390),(768,1024)]
    if html:sizes=[(390,844)]
    for w,h in sizes:
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate("""all=>{
          let i=0;
          for(const [upper,name,word,meaning] of alphabet){
            if(all || ['xylophone','banana','ice'].includes(word))for(const level of [0,1,2]){
              example(i,level);
              const panel=app.querySelector('.abc-recall'),keys=[...panel.querySelectorAll('.word-key')];
              const buttons=panel.querySelectorAll('button');
              const result=app.querySelector('.focus-word').textContent;
              if(keys.map(b=>b.textContent).join('')!==word || keys.some(b=>!b.disabled) ||
                 result!==(level===0?upper:word) || !panel.textContent.includes(meaning) ||
                 panel.querySelector('[role=img]').getAttribute('aria-label')!==meaning ||
                 !player.paused || panel.querySelector('.spell-it').offsetWidth ||
                 document.documentElement.scrollWidth>innerWidth || app.querySelector('.advance').hidden)
                    throw Error(word+' '+level+' '+innerWidth);
              for(const b of buttons){
                const r=b.getBoundingClientRect();
                if(r.width && (r.width<44||r.height<44||r.left<0||r.right>innerWidth))throw Error(word+' tap');
              }
            }
            i++;
          }
        }""",not html)
        if shots and w==320:
            p.evaluate('example(23,2)')
            p.screenshot(path=shots/'long.png',full_page=True)
    p.set_viewport_size({'width':390,'height':844})
    p.evaluate("example(1,1)")
    p.tap('#sound')
    assert not p.locator('.word-key:disabled').count()
    p.locator('.word-key').nth(3).tap()
    p.wait_for_function('events.length>0')
    assert p.evaluate('events')==[[3,True]]
    p.evaluate("events.length=0")
    p.tap('.abc-recall .spell-it')
    p.wait_for_function("events.length===7")
    assert p.evaluate('events')==[[j,True] for j in range(6)]+[['word',True]]
    assert not p.evaluate("app.querySelector('.abc-recall').getAnimations({subtree:true}).length")
    if shots:p.screenshot(path=shots/'banana.png',full_page=True)
    p.wait_for_function('player.paused && !app.querySelector(".speaking")')
    p.tap('.abc-recall .spell-it')
    p.wait_for_selector('.word-key.speaking')
    p.tap('#sound')
    assert p.evaluate("player.paused && !app.querySelector('.speaking') && document.querySelectorAll('.word-key:disabled').length===6")
    p.tap('.trace-word')
    assert p.input_value('.sketch-select')=='banana'
    p.keyboard.press('Escape')
    p.tap('#home')
    p.evaluate('example(1,0)')
    p.tap('#sound')
    p.tap('.abc-recall .listen')
    p.wait_for_selector('.recall-art.speaking')
    p.tap('.advance')
    assert not p.locator('.abc-recall').count()
    assert p.inner_text('.goal-count')=='1 / 3'
    assert not errors,errors
    print('English answer cards, repeated letters, muted controls, spelling, writing and advancing passed',html or sizes)
    ctx.close()


if __name__=='__main__':
    handler=partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        check_card(browser,'http://127.0.0.1:%d/'%server.server_port,
                  Path(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1]!='-' else None,
                  Path(sys.argv[2]) if len(sys.argv)>2 else None)
        browser.close()
        server.shutdown()
