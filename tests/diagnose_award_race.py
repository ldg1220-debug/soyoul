"""Opt-in contention probe. Counts are timing-dependent, not a release score."""
from argparse import ArgumentParser
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def race(browser,url,rounds=10,*,no_locks=False):
    # Isolated browser storage. Schedule both finish buttons against one clock,
    # without wrapping the storage API or pausing either tab inside a write.
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        if no_locks:
            context.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        pages=[context.new_page(),context.new_page()]
        for page in pages:
            page.goto(url)
            page.tap('#sound')
        for label,second in [('different',0),('same',.99)]:
            lost=0
            for _ in range(rounds):
                pages[0].evaluate('localStorage.clear()')
                for page in pages:
                    page.evaluate("""()=>{
                        earned.clear();
                        startActivity(activities.find(item=>item.id==='bubbles'),1,1);
                        document.querySelector('.bubble').click();
                        window.finished=false;
                    }""")
                at=pages[0].evaluate('Date.now()+150')
                for page,draw in zip(pages,[.99,second]):
                    page.evaluate("""([at,draw])=>{
                        const random=Math.random;
                        setTimeout(()=>{
                            Math.random=()=>draw;
                            document.querySelector('.done').click();
                            Math.random=random;
                            window.finished=true;
                        },Math.max(0,at-Date.now()));
                    }""",[at,draw])
                for page in pages:
                    page.wait_for_function('window.finished')
                    assert page.is_visible('.reward') and not page.is_visible('.award-recovery')
                pages[0].wait_for_timeout(250)
                final=[page.evaluate('JSON.parse(localStorage.getItem(storageKey))') for page in pages]
                if any(not ids or len(set(ids))!=2 for ids in final):
                    lost+=1
            print(label,lost,'of',rounds,'rounds missing a sticker',flush=True)


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--no-locks',action='store_true',help='simulate a browser without Web Locks in both tabs')
    args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        race(browser,'http://127.0.0.1:%s/'%server.server_port,no_locks=args.no_locks)
        browser.close()
