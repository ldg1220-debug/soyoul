"""Opt-in probe: does the next lock holder see the previous tab's save?

Two tabs finish while a lock is held, then it is released. Counts depend on
timing. Options: --no-locks (IndexedDB queue), --rounds N.
"""
from argparse import ArgumentParser
from collections import Counter
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright
from test_award_lock import NO_LOCKS, hold, hold_database, prepare
from test_web_build import Quiet, root


def probe(browser,url,rounds,no_locks):
    seen=Counter()
    with browser.new_context(has_touch=True,reduced_motion='reduce') as context:
        if no_locks:context.add_init_script(NO_LOCKS)
        pages=[context.new_page(),context.new_page()]
        for i,page in enumerate(pages):prepare(page,url,i)
        for _ in range(rounds):
            pages[0].evaluate('localStorage.clear()')
            for page in pages:page.wait_for_function('localStorage.length===0')
            for level,page in enumerate(pages):
                page.evaluate("""level=>{
                    earned.clear();stars.clear();
                    startActivity(activities.find(i=>i.id==='bubbles'),1,level);
                }""",level)
            (hold_database if no_locks else hold)(pages[0])
            for page in pages:page.evaluate('finishWith(.99)')
            pages[0].evaluate('releaseAwards()')
            for page in pages:page.wait_for_function('!awardTask')
            pages[0].wait_for_timeout(250)
            stored=[page.evaluate('readAwards().map(a=>a?.length??0)') for page in pages]
            warned=any(page.evaluate('temporaryStars||temporaryStickers') for page in pages)
            seen[str(stored)+(' warned' if warned else '')]+=1
    return seen


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--rounds',type=int,default=60)
    parser.add_argument('--no-locks',action='store_true')
    args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        print('IndexedDB' if args.no_locks else 'Web Locks','[stars, stickers] per tab, want [2, 2] in both:',
              dict(probe(browser,'http://127.0.0.1:%s/'%server.server_port,args.rounds,args.no_locks)))
        browser.close()
