"""Test all forest conversations, gestures, retries and opt-outs."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(8000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.tap('#age-little')
    page.tap('#mode-chat')
    saved = page.evaluate('JSON.stringify(localStorage)')
    page.tap('.forest-entry')
    page.wait_for_function("!player.paused && player.src.endsWith('forest-roll-start-bear.mp3')")
    page.locator('.forest-picks .listen').last.tap()
    page.wait_for_function("!player.paused && player.src.endsWith('forest-roll-start-1.mp3')")
    assert page.locator('.forest .choice').count() == 2
    page.locator('.forest-picks .listen').last.tap()
    assert page.evaluate('player.paused')
    page.locator('.choice').first.tap()
    page.wait_for_function("!player.paused && player.src.endsWith('forest-roll-start-0.mp3')")
    page.wait_for_function("!player.paused && player.src.endsWith('forest-roll-start-0-bear.mp3')")
    assert page.is_visible('.buddy.speaking')
    page.tap('.retry-forest')
    page.locator('.choice').first.focus()
    page.keyboard.press('Enter')
    page.tap('#rest')
    assert page.evaluate("""player.paused && document.querySelector('.rolling')
                         .getAnimations().some(a=>a.playState==='paused')""")
    page.tap('.rest-motion')
    page.tap('.rest-background')
    page.tap('#rest-panel .primary')
    assert page.is_visible('body.calm.plain .rolling')
    assert not page.is_visible('.forest .backdrop-art')
    assert page.evaluate("!document.querySelector('.rolling').getAnimations().length")
    page.tap('#sound')
    assert not page.is_visible('.buddy .listen')
    previous = page.inner_text('.forest-lines')
    page.tap('.try-how')
    page.tap('.demo-board [data-pick="1"]')
    assert '편하게 쉬어' in page.inner_text('.demo-board')
    page.tap('.use-demo')
    assert previous == page.inner_text('.forest-lines')
    page.tap('.forest-end')
    assert '비눗방울' in page.inner_text('.forest-entry')
    page.tap('.forest-entry')
    page.locator('.choice').last.tap()
    assert '그만할게' in page.inner_text('.buddy')
    page.tap('.forest-more')
    assert '잘 가' == page.inner_text('.forest-switch span')
    page.tap('.forest-switch')
    page.locator('.forest-story').first.tap()
    assert '공놀이' == page.inner_text('.forest-switch span')
    # A second contact at the same point cannot skip past the reply.
    page.evaluate("""()=>{
      const press=s=>app.querySelector(s).dispatchEvent(new MouseEvent('click',
        {bubbles:true,detail:1,clientX:100,clientY:632}));
      press('.choice'); press('.forest-more');
    }""")
    assert '공이 간다' in page.inner_text('.buddy')
    page.tap('#rest')
    page.tap('.rest-background')
    page.tap('.rest-motion')
    page.tap('#rest-panel .secondary')
    page.wait_for_selector('.forest-entry')
    page.emulate_media(reduced_motion='reduce')
    assert page.evaluate("player.paused && !soundOn && JSON.stringify(localStorage)") == saved
    page.tap('#sound')
    assert page.evaluate("document.body.classList.contains('calm')")
    print('Listening, handoff, tap and keyboard input, rest, sound, motion and background passed')
    clips = [p.stem for p in (root / 'prototype/assets/voice').glob('forest-*.mp3') if p.stat().st_size > 1000]
    assert page.evaluate('Object.keys(forestLines).sort()') == sorted(clips)
    for width, height in [(320,568),(390,844),(768,1024),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        counts = page.evaluate(r"""()=>{
          const one=s=>document.querySelector(s);
          const all=s=>[...document.querySelectorAll(s)];
          const click=s=>one(s).click();
          const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+' '+msg)};
          const layout=id=>{
            check(document.documentElement.scrollWidth<=innerWidth,id+' width');
            for(const b of all('button').filter(el=>el.offsetWidth)){
              check(b.offsetWidth>=44 && b.offsetHeight>=44,id+' '+b.className+' '+b.offsetWidth+'x'+b.offsetHeight);
              if(b.matches('.shared-forest .choice'))check(b.offsetHeight>=56,'small shared target');
            }
            const dialog=one('#tutorial[open]');
            if(dialog) check(dialog.scrollWidth<=dialog.clientWidth,id+' tutorial clipped');
            check(!one('.forest .mission,.forest .reward,.forest .level'),id+' graded');
            check(!one('.forest').innerHTML.includes('undefined'),id+' undefined');
            check(one('.forest-art[aria-label]').getAttribute('aria-label').includes('토리'),id+' alt');
            check(!one('.stage-set').getAnimations({subtree:true}).length,id+' moving');
            for(const b of all('.forest [data-play]'))check(forestLines[b.dataset.play],b.dataset.play);
          };
          const names=new Set(),paths={scenes:0,choices:0,endings:0};
          const storage=JSON.stringify(localStorage);
          for(const age of ['little',0,1,2]){
            click('#age-'+age);
            check(forestStories[age].length===6,'variety');
            forestStories[age].forEach((story,n)=>{
              const id=story.id;
              check(!names.has(id),id);names.add(id);
              paths.scenes++;
              visitForest(age,n);
              check(suggestion===story.idea && recent[0]===story.title,id+' family');
              check(one('.forest-switch span').textContent===story.title,id+' title');
              click('.try-how');
              layout(id);
              click('.demo-answers button:last-child');
              layout(id);
              click('.use-demo');
              const turn=(key='start')=>{
                const [question,items]=story[key];
                check(all('.choice').length===items.length && one('.buddy').textContent.includes(question),id+' question');
                layout(id);
                if(key!=='start'){
                  check(!one('.reacted'),id+' repeated animation');
                  click('.try-how'); layout(id);
                  check(one('.demo-board').textContent.includes(question),id+' practice for follow-up');
                  click('.demo-answers button'); layout(id); click('.use-demo');
                  check(one('.buddy').textContent.includes(question),id+' follow-up preserved');
                }
                const picture=one('.forest-art').getAttribute('aria-label');
                items.forEach(([,me,reply,pose,follow],i)=>{
                  paths.choices++;
                  const choice=all('.choice')[i];
                  check(choice.textContent.trim()===me && choice.querySelector('.forest-cue>*'),id+' cue');
                  choice.click();
                  layout(id);
                  check(one('.mine').textContent.includes(me) && one('.buddy').textContent.includes(reply),id+' reply');
                  check(poseDescriptions[pose] && one('.forest-art').getAttribute('aria-label').endsWith(poseDescriptions[pose]),id+' art');
                  check(one('.forest-more').textContent.includes(follow?'이야기 잇기':'다른 장면'),id+' next');
                  click('.retry-forest');
                  check(one('.buddy').textContent.includes(question) && one('.forest-art').getAttribute('aria-label')===picture,id+' restore');
                  if(!follow){ paths.endings++; return; }
                  all('.choice')[i].click(); click('.forest-more'); turn(follow);
                  visitForest(age,n);
                });
              };
              turn();
              click('.forest-end');
              check(one('#mode-chat[aria-selected=true]') && one('#age-'+age+'[aria-selected=true]'),id+' exit');
              check(+one('.forest-entry').dataset.index===(n+1)%6,id+' repeat');
            });
          }
          check(JSON.stringify(localStorage)===storage,'unexpected storage change');
          stopAudio();
          return paths;
        }""")
        assert counts == {'scenes':24,'choices':78,'endings':66}, counts
        print(width, counts)
    page.tap('#age-1')
    page.tap('.card.no')
    assert page.locator('.practice .forest-cue').count() == 2
    page.locator('.choice').last.tap()
    page.tap('.retry-talk')
    assert '먹고 싶지 않아요' in page.inner_text('.setting')
    page.locator('.choice').first.tap()
    page.tap('.end-talk')
    assert page.is_visible('#mode-chat[aria-selected=true]')
    assert page.evaluate('JSON.stringify(localStorage)') == saved
    assert not errors, errors
    print('Unscored stop and retry passed. No answer storage or missing assets.')
    page.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
