"""Use the real download panel and worker with small replaceable test releases."""
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Event, Thread
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
index=(root/'index.html').read_text()
panel=index[index.index('<details id="offline">'):].split('</details>',1)[0]+'</details>'
js='prototype/offline.js'
game='prototype/game.js'
stable='prototype/assets/meadow.webp'
voice='prototype/assets/voice/juice-pick.mp3'
removed='prototype/old.css'
added='prototype/new.css'
files={'index.html':('<meta charset="utf-8">'+panel+'<script src="'+js+'"></script>').encode(),
       js:(root/js).read_bytes(),game:b'original',stable:(root/stable).read_bytes(),voice:(root/voice).read_bytes(),removed:b'body{}'}
requests=[]
waiting=Event()
resume=Event()


class Host(BaseHTTPRequestHandler):
    broken=''
    held=''

    def log_message(self,*args):
        pass

    def do_GET(self):
        name=self.path.removeprefix('/games/') or 'index.html'
        if name=='offline-worker.js':
            body=(root/name).read_bytes()
        elif name=='offline-list.json':
            body=json.dumps([[k,len(v),sha256(v).hexdigest()] for k,v in files.items()]).encode()
        elif name in files:
            requests.append(name)
            if self.held==name:
                waiting.set()
                resume.wait(15)
            body=files[name]
            if self.broken==name:
                body=b'X'+body[1:]
        else:
            return self.send_error(404)
        self.send_response(200)
        ct='text/javascript' if name.endswith('.js') else 'text/html' if name.endswith('.html') else 'application/octet-stream'
        self.send_header('Content-Type',ct)
        self.send_header('Cache-Control','no-cache')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (ConnectionResetError,BrokenPipeError):
            pass


def run(b,url):
    ctx=b.new_context()
    p=ctx.new_page()
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    def open_panel():
        if p.locator('#offline[open]').count():
            p.click('summary')
            p.wait_for_selector('.save-pack',state='hidden')
        p.click('summary')
        p.wait_for_selector('.save-pack')
        p.wait_for_function("!document.querySelector('.offline-message').textContent")
    def wait_for(msg):
        try:
            p.wait_for_function("m=>document.querySelector('.offline-message').textContent.includes(m)",arg=msg)
        except Exception:
            print('Expected',msg,'Current panel',p.inner_text('#offline'),'requests',requests,'errors',errors)
            raise
    def asset():
        return p.evaluate("async u=>(await fetch(u)).text()",game)
    def keys():
        return p.evaluate("async()=> (await (await caches.open((await caches.keys())[0])).keys()).map(k=>k.url).sort()")
    open_panel()
    p.click('.save-pack')
    wait_for('준비를 마쳤어요')
    p.wait_for_function("!!navigator.serviceWorker.controller && document.querySelector('.offline-note').textContent.includes('최신판')")
    assert asset()=='original'
    initial=keys()
    files.pop(removed)
    files[added]=b'html{}'
    files[game]=b'new-game'
    open_panel()
    assert '2개' in p.inner_text('.offline-note')
    requests.clear()
    Host.broken=game
    p.click('.save-pack')
    wait_for('기존 저장본')
    actual=asset()
    current=keys()
    assert actual=='original' and initial==current,(actual,set(current)^set(initial),requests,p.evaluate('!!navigator.serviceWorker.controller'))
    assert set(requests)<={game,added}
    print('Corrupt replacement rejected, current release and keys unchanged')
    Host.broken=''
    Host.held=game
    p.click('.save-pack')
    assert waiting.wait(10)
    assert asset()=='original'
    other=ctx.new_page()
    other.goto(url)
    other.click('summary')
    other.click('.save-pack')
    other.wait_for_function("document.querySelector('.offline-message').textContent.includes('다른 창')")
    other.close()
    p.click('.cancel-pack')
    wait_for('취소했어요')
    assert initial==keys()
    resume.set()
    Host.held=''
    print('Other window excluded, cancel preserved prior release')
    requests.clear()
    p.click('.save-pack')
    wait_for('새 내용을 저장')
    assert sorted(requests)==sorted([game,added]),requests
    assert asset()=='new-game'
    assert not any(removed in k for k in keys())
    p.wait_for_function("document.querySelector('.offline-note').textContent.includes('최신판')")
    assert not p.is_visible('.save-pack')
    print('Only two changed files downloaded. Removed asset pruned. No update on same release.')
    files[game]=b'third'
    files['index.html']+=b'<div id="third">3</div>'
    open_panel()
    Host.held=game
    waiting.clear()
    resume.clear()
    p.click('.save-pack')
    assert waiting.wait(10)
    ctx.set_offline(True)
    resume.set()
    wait_for('기존 저장본')
    assert asset()=='new-game'
    cold=ctx.new_page()
    cold.goto(url)
    assert cold.is_visible('summary') and not cold.is_visible('#third')
    cold.close()
    print('Network interruption before new index, previous edition still opens offline')
    Host.held=''
    ctx.set_offline(False)
    p.wait_for_function("navigator.onLine")
    open_panel()
    requests.clear()
    p.click('.save-pack')
    wait_for('새 내용을 저장')
    assert sorted(requests)==sorted([game,'index.html']),requests
    ctx.set_offline(True)
    p.goto(url+'index.html')
    assert p.is_visible('#third') and asset()=='third'
    assert not errors,errors
    print('Changed home and game published together, cold offline reload passed')
    ctx.close()


def legacy(b,url):
    # Recreate the previous flat cache, including an obsolete settings script.
    ctx=b.new_context()
    page=ctx.new_page()
    page.set_default_timeout(12000)
    page.goto(url)
    await_ready="""async names=>{
        await navigator.serviceWorker.register('./offline-worker.js');
        await navigator.serviceWorker.ready;
        const cache=await caches.open('soyoul.offline.v1:'+location.href);
        for(const n of names){
          const response=n==='prototype/offline.js'?new Response('/* old version */',
             {headers:{'Content-Type':'text/javascript'}}):await fetch(n,{cache:'no-store'});
          await cache.put(n,response);
        }
    }"""
    page.evaluate(await_ready,list(files))
    page.reload()
    page.click('summary')
    page.wait_for_selector('.save-pack')
    assert '기존 파일' in page.inner_text('.offline-note')
    requests.clear()
    page.click('.save-pack')
    page.wait_for_function("document.querySelector('.offline-message').textContent.includes('새 내용을 저장')")
    assert requests==[js],requests
    ctx.set_offline(True)
    page.reload()
    page.click('summary')
    page.wait_for_selector('.remove-pack')
    assert page.evaluate("async u=>(await fetch(u)).text()",game)=='third'
    assert page.evaluate("""async u=>{
        const r=await fetch(u,{headers:{Range:'bytes=0-9'}});
        return r.status===206 && (await r.arrayBuffer()).byteLength===10;
    }""",voice)
    print('Pre-catalog cache migrated. Only outdated settings downloaded, offline reload passed')
    ctx.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Host) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/games/'%server.server_port)
        legacy(browser,'http://127.0.0.1:%d/games/'%server.server_port)
        browser.close()
        server.shutdown()
