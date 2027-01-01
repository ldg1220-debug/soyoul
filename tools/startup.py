"""Measure menu, first play and load separately on a local HTTP server.

Usage: python3 tools/startup.py old.html new.html --runs 4
Only the HTML documents named on the command line are served. Use the same
host and Chromium binary for both versions. Do not treat these numbers as a
mobile network measurement or as an app quality score.
"""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfileobj, which
from statistics import median
from threading import Thread

from playwright.sync_api import sync_playwright


def measure(browser,url):
    page=browser.new_page(viewport={'width':390,'height':844}, has_touch=True)
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:140]))
    # Two animation callbacks provide a frame boundary after insertion.
    page.add_init_script("""const menuProbe=new MutationObserver(()=>{
      if (!document.querySelector('.card.cake')) return;
      menuProbe.disconnect();
      window.menuReady=performance.now();
      requestAnimationFrame(()=>requestAnimationFrame(()=>window.menuFrame=performance.now()));
    });
    menuProbe.observe(document,{subtree:true,childList:true});""")
    page.goto(url,wait_until='commit')
    page.wait_for_function('!!window.menuFrame')
    page.tap('.card.cake')
    page.wait_for_function('!player.paused && player.currentTime>.05')
    play=page.evaluate('performance.now()')
    page.wait_for_load_state()
    dom,frame,loaded=page.evaluate("""()=>[menuReady, menuFrame,
        performance.getEntriesByType('navigation')[0].loadEventEnd]""")
    assert page.is_visible('.cake-room') and not errors,errors
    page.close()
    return tuple(round(ms) for ms in [dom,frame,play,loaded])


def compare(files,runs):
    routes={f'/{i}.html':f for i,f in enumerate(files)}

    class Documents(BaseHTTPRequestHandler):
        def do_GET(self):
            file=routes.get(self.path)
            if not file:
                return self.send_error(404)
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(file.stat().st_size))
            self.send_header('Cache-Control','no-store')
            self.end_headers()
            with file.open('rb') as src:
                copyfileobj(src,self.wfile)

        def log_message(self,*args):
            pass

    sample={path:[] for path in routes}
    with ThreadingHTTPServer(('127.0.0.1',0),Documents) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            print('Chromium',browser.version,'ms, menu DOM, menu frame, first play, full document')
            for n in range(runs):
                for path in (routes if n%2==0 else reversed(routes)):
                    data=measure(browser,f'http://127.0.0.1:{server.server_port}'+path)
                    print(routes[path].name,n+1,*data,flush=True)
                    sample[path].append(data)
            for path,rows in sample.items():
                print('Median',routes[path].name,*map(median,zip(*rows)))
        finally:
            browser.close()
            server.shutdown()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('files',nargs='+',type=Path)
    args.add_argument('--runs',type=int,default=4)
    opts=args.parse_args()
    compare(opts.files,opts.runs)
