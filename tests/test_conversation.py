"""Verify matching rehearsals, private expression cards, replay and changing a reply."""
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

    page.tap('#mode-chat')
    saved = page.evaluate('JSON.stringify([localStorage,recent])')
    page.tap('.express-entry')
    page.tap('[data-message="0"]')
    assert page.evaluate("messagePlayer.paused && player.paused")
    page.tap('.express-controls .read')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('express-0.mp3')")
    page.tap('.express-controls .read')
    assert page.evaluate("messagePlayer.paused && !messagePlayer.hasAttribute('src')")
    page.tap('.pick-again')
    assert page.evaluate("document.activeElement.dataset.message==='0'")
    page.tap('.express-body .listen')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('express-how.mp3')")
    page.keyboard.press('Escape')
    assert page.evaluate("messagePlayer.paused && !document.querySelector('.express-body').childElementCount")
    assert page.evaluate('JSON.stringify([localStorage,recent])') == saved

    # A book and a message must never borrow one another's audio position.
    page.tap('#mode-tale')
    page.tap('.card.pond')
    page.tap('.continuous')
    page.wait_for_function('!player.paused && player.currentTime>.18')
    page.tap('#rest')
    position = page.evaluate('[player.src,player.currentTime]')
    page.tap('.rest-express')
    page.tap('[data-message="2"]')
    page.tap('.express-controls .read')
    page.wait_for_function("!messagePlayer.paused && messagePlayer.src.endsWith('express-2.mp3')")
    page.keyboard.press('Escape')
    assert page.is_visible('#rest-panel') and page.evaluate('messagePlayer.paused && player.paused')
    assert page.evaluate('[player.src,player.currentTime]') == position
    page.tap('#rest-panel .primary')
    page.tap('.continuous')
    page.wait_for_function('pos=>player.src===pos[0] && !player.paused && player.currentTime>pos[1]',arg=position)
    page.tap('#home')
    print('Silent selection, explicit speech, stop, keyboard focus, book audio resume passed')

    page.tap('#mode-chat')
    page.tap('.card.no')
    page.locator('.choice').last.tap()
    page.tap('.try-how')
    page.wait_for_function("!player.paused && player.src.endsWith('/no-1.mp3')")
    page.tap('.demo-answers [data-pick="1"]')
    assert '나중에 봐' in page.inner_text('.demo-friend')
    page.tap('.close-how')
    assert page.evaluate("player.paused && !earned.size")
    page.locator('.choice').last.tap()
    page.wait_for_timeout(370)
    page.tap('.watch-talk')
    page.tap('.talk-review .read')
    page.wait_for_function("!player.paused && player.src.endsWith('/no-0.mp3')")
    page.wait_for_function("!player.paused && player.src.endsWith('/no-0-1.mp3')")
    page.wait_for_function("!player.paused && player.src.endsWith('/no-0-1-friend.mp3')")
    page.tap('.next-talk')
    assert page.evaluate("player.paused")
    page.focus('.change-talk')
    page.keyboard.press('Enter')
    assert '고개' in page.inner_text('.me')
    page.locator('.choice').first.tap()
    assert '놀이터' in page.inner_text('.friend')
    assert page.evaluate('earned.size===1')
    page.tap('#home')
    page.tap('#age-2')
    page.tap('.pond-entry')
    page.tap('.try-how')
    page.wait_for_function("!player.paused && player.src.endsWith('/pond-talk-2-0.mp3')")
    page.tap('.close-how')
    page.evaluate("window.audios=[];player.addEventListener('playing',()=>audios.push(player.src.split('/').pop()))")
    page.locator('.choice').nth(1).tap()
    page.wait_for_function("audios.length>=2 && player.paused && !player.onended",timeout=16000)
    assert page.evaluate('audios') == ['pond-talk-2-0-1.mp3','pond-talk-2-0-1-reply.mp3']
    page.tap('.end-talk')
    assert page.is_visible('#mode-chat[aria-selected=true]')
    print('Current question and reply audio, replay, corrected ending, no automatic role change passed')

    page.tap('#sound')
    page.tap('#age-1')
    page.tap('.card.no')
    box=page.locator('.choice').last.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    page.touchscreen.tap(x,y)
    assert page.evaluate('([x,y])=>!!document.elementFromPoint(x,y).closest(".choice")',[x,y])
    page.touchscreen.tap(x,y)
    assert '지금 놀고 싶나요' in page.inner_text('.question') and not page.is_visible('.reward')
    page.wait_for_timeout(370)
    page.touchscreen.tap(x,y)
    assert page.is_visible('.reward')
    page.tap('#home')
    print('Rapid repeated touch on overlapping choices protected, later deliberate tap passed')

    # Enumerate actual branches, including a replay after editing an earlier answer.
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>[...document.querySelectorAll(s)];
      window.tap=s=>one(s).click();
      window.check=(test,msg)=>{if(!test)throw Error(msg+' / '+innerWidth+' / '+one('h1')?.textContent);};
      window.layout=(scope)=>{
        const root=one(scope);
        check(root.scrollWidth<=root.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth,scope+' width');
        for(const b of root.querySelectorAll('button'))if(b.offsetWidth){
          check(b.offsetWidth>=44 && b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1,
            b.className+' '+b.textContent+' '+[b.offsetWidth,b.offsetHeight,b.scrollWidth,b.clientWidth]);
        }
        check(!root.innerHTML.includes('undefined') && !root.innerHTML.includes('NaN'),'missing picture');
      };
      window.compareGuide=(prompt,options,i)=>{
        const before=JSON.stringify([app.innerHTML,localStorage,recent]);
        tap('.try-how');
        const buttons=all('.demo-answers button');
        check(one('.demo-board').textContent.includes(prompt),'guide prompt '+prompt);
        check(buttons.length===options.length,'option count');
        buttons.forEach((b,n)=>{
          check(b.textContent.trim()===options[n][0] && b.querySelector('svg').outerHTML===all('.choice svg')[n].outerHTML,
                'text or gesture mismatch '+b.textContent);
        });
        buttons[i].click();
        check(one('.demo-me').textContent.includes(options[i][0]) && one('.demo-friend').textContent.includes(options[i][1]),'demo exchange');
        check(one('.use-demo'),'no forced switch');
        const art=one('.demo-board .picture').outerHTML;
        tap('.use-demo');
        check(before===JSON.stringify([app.innerHTML,localStorage,recent]),'guide changed session');
        return art;
      };
    }""")
    counts=page.evaluate("""()=>{
      let paths=0, roles=0, matches=0, revised=0;
      for(const age of ['little',0,1,2]){
        filters.age=age;showHome();
        for(const role of [0,1]){
          const [,q,,...rows]=pondTalk[age==='little'?0:age][role];
          const choices=rows.slice(0,age==='little'?2:3);
          choices.forEach(([me,friend],i)=>{
            pondConversation(age,role);
            const art=compareGuide(q,choices,i);
            all('.choice')[i].click();
            check(one('.me span').textContent===me && one('.friend span').textContent===friend,'pond reply');
            check(art===one('.pond-scene .picture').outerHTML,'pond picture');
            tap(age==='little'?'.leave-pond':'.end-talk');
            roles++;
          });
        }
        if(age==='little') continue;
        for(const story of conversations[age])for(let path=0;path<2**story.turns.length;path++){
          paths++;
          practice(story);
          const pictures=[];
          story.turns.forEach((turn,step)=>{
            const chosen=(path>>step)&1;
            const art=compareGuide(turn.question,turn.choices,chosen);
            all('.choice')[chosen].click();
            check(art===one('.scene .picture').outerHTML,'main picture');
            pictures.push(art);
            matches++;
          });
          const state=JSON.stringify([recent,localStorage,one('.reward').outerHTML]);
          tap('.watch-talk');
          story.turns.forEach((turn,step)=>{
            const chosen=(path>>step)&1;
            const [me,friend]=turn.choices[chosen];
            check(one('.question span').textContent===turn.question && one('.me span').textContent===me && one('.friend span').textContent===friend,'replay');
            check(pictures[step]===one('.scene .picture').outerHTML,'replay picture');
            const key=story.id+'-'+step, a=key+'-'+chosen;
            check(one('.talk-review .read').dataset.play===[key,a,a+'-friend'].join(' '),'replay files');
            tap('.next-talk');
          });
          tap('.watch-talk');
          if(story.turns.length>1){tap('.next-talk');tap('.prev-talk');}
          tap('.change-talk');
          check(!one('.exchange'),'old reply');
          story.turns.forEach((turn,step)=>{
            const replacement=1-((path>>step)&1);
            all('.choice')[replacement].click();
            check(one('.me span').textContent===turn.choices[replacement][0],'new answer');
            check(pictures[step]!==one('.scene .picture').outerHTML,'unchanged art');
          });
          check(state===JSON.stringify([recent,localStorage,one('.reward').outerHTML]),'duplicate reward');
          revised++;
          tap('.more');
        }
      }
      return {paths,roles,matches,revised};
    }""")
    assert counts==dict(paths=28,roles=22,matches=52,revised=28), counts
    print('Guide matches actual question, cue, story, reply and replay', counts)
    for width,height in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.evaluate("""()=>{
          const saved=JSON.stringify([localStorage,recent]);
          for(const mode of [false,true]){
            if(soundOn!==mode) tap('#sound');
            for(const [i,age] of ['little',0,1,2].entries()){
              filters.age=age;filters.mode='chat';showHome();
              tap('.express-entry');
              check(all('[data-message]').length===[4,6,8,12][i],'class size');
              while(one('.more-messages'))tap('.more-messages');
              layout('#express');
              check(all('[data-message]').length===12,'complete set');
              for(const [j,[art,text]] of messageCards.entries()){
                all('[data-message]')[j].click();
                layout('#express');
                const expected=document.createElement('div');
                expected.innerHTML=forestCue(art);
                check(one('.big-message span').textContent===text && one('.big-message svg').isEqualNode(expected.firstChild),'card');
                check(!!one('.express-controls .read').offsetWidth===mode,'sound settings');
                check(messagePlayer.paused,'unrequested speech');
                tap('.pick-again');
              }
              tap('.close-express');
              check(saved===JSON.stringify([localStorage,recent]),'card history');
            }
          }
          tap('#sound');
          for(const age of [0,1,2]){
            filters.age=age;showHome();
            for(const story of conversations[age]){
              practice(story);
              for(const turn of story.turns){
                layout('.practice');all('.choice')[1].click();
              }
              layout('.practice');tap('.watch-talk');
              for(const turn of story.turns){
                layout('.practice');tap('.next-talk');
              }
            }
          }
        }""")
        print(width,height,'message cards with and without sound, replay, 44px targets passed')
    page.emulate_media(reduced_motion='reduce')
    page.evaluate("practice(stories[3]);tap('.choice')")
    assert page.evaluate("one('.talk-picture').getAnimations({subtree:true}).length===0")
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("setEffects(true);practice(stories[3]);tap('.choice')")
    assert page.evaluate("one('.talk-picture').getAnimations({subtree:true}).length>0")
    page.evaluate("tap('#rest');tap('.rest-motion');tap('#rest-panel .primary')")
    assert page.evaluate("!effectsOn && one('.talk-picture').getAnimations({subtree:true}).length===0")
    assert not errors, errors
    print('OS and in-app reduced motion passed')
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
