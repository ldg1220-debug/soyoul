"""Hold back narration while a fresh user plays in the single HTML edition."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread, Event

from playwright.sync_api import sync_playwright


def verify(browser, url, release, complete):
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:200]))
    p.set_default_timeout(16000)
    p.goto(url,wait_until='commit')
    p.wait_for_selector('.card.cake')
    assert p.evaluate("document.readyState==='loading' && !clips['pond-1-book-0']")
    p.tap('.card.cake')
    p.wait_for_function("!player.paused && player.currentTime>.1")
    p.locator('.playfield button').first.tap()
    assert p.inner_text('.goal-count')=='1 / 6'
    p.tap('#home')
    p.tap('#mode-tale')
    p.tap('.card.pond')
    p.wait_for_function('!!pendingVoice')
    assert '준비' in p.inner_text('#notice')
    p.tap('.continuous')
    p.tap('.continuous')
    assert p.evaluate("!pendingVoice && player.paused")
    assert '이어 보기' in p.inner_text('.continuous')
    p.tap('.continuous')
    assert p.evaluate('!!pendingVoice')
    p.tap('#rest')
    assert p.evaluate("!pendingVoice && player.paused")
    assert not p.is_visible('.rest-continue')
    p.tap('.rest-sample')
    p.wait_for_function("!messagePlayer.paused && messagePlayer.src===clips['gentle-sample']")
    p.tap('#rest-panel .primary')
    p.wait_for_function("messagePlayer.paused && !pendingVoice")
    p.tap('#home')
    p.tap('.card.pond')
    p.tap('#sound')
    assert p.evaluate('!pendingVoice && player.paused')
    p.tap('#sound')
    p.tap('.forward')
    line=p.get_attribute('.narration','data-line')
    assert p.evaluate('pendingVoice.line')==line
    p.evaluate("""()=>{
        window.played=[];
        player.addEventListener('playing',()=>played.push(player.src===clips[pendingPage]));
        window.pendingPage=pendingVoice.line;
    }""")
    release.set()
    p.wait_for_load_state(timeout=60000)
    if complete:
        p.wait_for_function('played.length>0')
        assert p.evaluate('played.length===1 && played[0] && !pendingVoice && !notice.textContent')
        print('Withheld audio. Start, pause, mute, resume and play only the latest page passed')
    else:
        assert p.evaluate('!pendingVoice && player.paused && !played.length')
        assert '불러오지' in p.inner_text('#notice')
        p.tap('#home')
        assert p.is_visible('#mode-tale')
        print('Truncated voice pack. Recovery message, no network fallback and exit passed')
    assert not errors,errors
    p.close()


def run(path):
    data=path.read_bytes()
    boundary=data.index(b'<script>receiveVoices(')
    print('Starter bytes',boundary,'of',len(data))
    release=Event()
    requests=[]

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path not in ['/full','/truncated']:
                requests.append(self.path)
                return self.send_error(404)
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(memoryview(data)[:boundary])
            self.wfile.flush()
            if not release.wait(70):
                return
            if self.path=='/full':
                self.wfile.write(memoryview(data)[boundary:])
            else:
                self.wfile.write(b'</body></html>')

    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            for case in ['full','truncated']:
                release.clear()
                verify(browser,f'http://127.0.0.1:{server.server_port}/'+case,release,case=='full')
            assert not requests,requests
        finally:
            release.set()
            browser.close()
            server.shutdown()


if __name__=='__main__':
    run(Path(sys.argv[1]))
