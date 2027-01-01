"""Verify split-page audio, highlighted text, interruption and silent practice."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
import sys
from threading import Thread
from playwright.sync_api import sync_playwright


def controls(p):
    p.evaluate("""()=>{
      window.events=[];
      for (const playerNode of [player,messagePlayer]){
        playerNode.addEventListener('playing',()=>{
          events.push([playerNode===player?'page':'piece',playerNode.currentTime,playerNode.playbackRate,
            [player,messagePlayer].filter(el=>!el.paused).length]);
        });
      }
    }""")
    p.tap('#mode-tale')
    p.tap('.card.axe')
    p.wait_for_function("player.currentTime>.45 && !player.paused && !!app.querySelector('.narration.speaking .reading-now')")
    p.tap('.chapter-button')
    clock=p.evaluate('player.currentTime')
    p.tap('.close-chapters')
    assert p.get_attribute('.narration .listen','aria-label')=='이 장 이어 듣기'
    p.tap('.continuous')
    p.wait_for_function('!player.paused && player.currentTime>.04')
    assert p.evaluate('player.currentTime')>=clock-.05
    p.tap('.continuous')
    assert p.evaluate("!activeSpeech && player.paused && !app.querySelector('.speaking')")
    p.tap('.continuous')
    p.evaluate('player.currentTime=5.7')
    p.wait_for_function("""app.querySelector('.reading-now')?.textContent.startsWith('달랑달랑')""")
    p.tap('.reading-zoom')
    assert p.evaluate('player.paused && !messagePlayer.onended')
    assert p.inner_text('.along-lines [aria-pressed=true] .along-text').startswith('달랑달랑')
    clock=p.evaluate('player.currentTime')
    rows=p.locator('.along-lines button')
    rows.first.tap()
    p.wait_for_function("!messagePlayer.paused && messagePlayer.currentTime>.15")
    rows.last.tap()
    p.wait_for_function("events.at(-1)[0]==='piece' && events.at(-1)[1]>5")
    assert abs(p.evaluate("events.at(-1)[1]")-5.07)<.18
    assert p.evaluate("player.paused && !messagePlayer.paused && app.querySelectorAll('.speaking').length===1")
    rows.last.tap()
    assert p.evaluate("messagePlayer.paused && !endExcerpt && !app.querySelector('.speaking')")
    rows.last.press('Enter')
    p.wait_for_function("messagePlayer.currentTime>5.15 && !messagePlayer.paused")
    p.keyboard.press('Escape')
    assert p.evaluate("messagePlayer.paused && player.paused && document.activeElement.matches('.reading-zoom')")
    assert abs(p.evaluate('player.currentTime')-clock)<.055
    assert '이어 보기' in p.inner_text('.continuous')
    p.tap('.continuous')
    p.wait_for_function('!player.paused && player.currentTime>5.7')
    assert p.evaluate("player.currentTime")>=clock-.05
    print('Manual reading position, continuous pause, highlighted second phrase, switching, replay and Escape passed')
    p.evaluate("player.pause();player.dispatchEvent(new Event('error'))")
    assert p.evaluate("!activeSpeech && !app.querySelector('.speaking') && player.paused")
    assert '재생할 수 없어요' in p.inner_text('#notice')
    assert '연속 재생' in p.inner_text('.continuous')
    p.tap('.narration .listen')
    p.wait_for_function('player.currentTime>.28 && !player.paused && !notice.textContent')
    p.tap('.reading-zoom')
    clock=p.evaluate('player.currentTime')
    p.tap('.close-along')
    p.tap('.narration .listen')
    p.wait_for_function('!player.paused')
    assert p.evaluate('player.currentTime')>=clock-.05
    assert '연속 재생' in p.inner_text('.continuous')
    p.tap('#rest')
    p.tap('.rest-sample')
    p.tap('.rest-continue')
    p.wait_for_function("!player.paused && messagePlayer.paused && !restPanel.open && !app.querySelector('.reading-zoom[hidden]')")
    assert p.get_attribute('.narration .listen','aria-label')=='이 장 다시 듣기'
    p.tap('.forward')
    p.wait_for_function("player.currentTime>.2 && !player.paused")
    p.tap('.reading-zoom')
    rows.nth(1).tap()
    p.wait_for_function("messagePlayer.currentTime>3.66 && !messagePlayer.paused")
    p.evaluate("window.dispatchEvent(new Event('pagehide'))")
    assert p.evaluate('player.paused && messagePlayer.paused && !endExcerpt && !pendingVoice')
    p.tap('.close-along')
    p.tap('#home')
    assert p.evaluate("player.paused && messagePlayer.paused && app.querySelector('.resume-book')")
    print('Media error after start, retry, manual resume, rest, pagehide and exit passed')
    p.tap('#shelf-full')
    p.tap('.card.race')
    for pace in (1.15,.8,1):
        p.select_option('.pace',str(pace))
        p.tap('.reading-zoom')
        assert rows.count()==3
        p.evaluate("window.last=0")
        rows.first.tap()
        p.wait_for_function("messagePlayer.currentTime>.25 && !messagePlayer.paused")
        assert p.evaluate('messagePlayer.playbackRate')==pace
        p.evaluate("""()=>{
           const end=endExcerpt;
           endExcerpt=()=>{window.last=messagePlayer.currentTime;end()};
        }""")
        p.wait_for_function("messagePlayer.paused && !endExcerpt && !app.querySelector('.along-lines .speaking')")
        last=p.evaluate("window.last")
        assert 1.424<=last<=1.555,(pace,last)
        p.tap('.close-along')
        print('First phrase stop',pace,round(last,3))
    p.tap('#sound')
    p.tap('.reading-zoom')
    assert not p.is_visible('.along-sound')
    rows.nth(1).tap()
    assert rows.nth(1).get_attribute('aria-pressed')=='true'
    assert p.evaluate('player.paused && messagePlayer.paused && !endExcerpt')
    p.tap('.close-along')
    assert p.inner_text('.count')=='1 / 12'
    p.tap('.short')
    assert p.inner_text('.count')=='1 / 4'
    p.tap('.reading-zoom')
    assert rows.count()==2
    assert p.evaluate("events.every(e=>e[3]===1) && !stars.size && !earned.size")
    p.tap('.close-along')
    print('Three speeds, manual silent selection, short edition and no simultaneous playback passed')


def screens(p):
    p.evaluate('document.fonts.ready')
    for w,h in [(320,568),(390,844),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        total=p.evaluate("""()=>{
          const one=s=>app.querySelector(s);
          let count=0,parts=0,scroll=0;
          const saved=speak;
          soundOn=true;
          updateSound();
          speak=stopAudio;
          for(const [story,a] of [...classics.map(s=>[s,s.age]),...[0,1,2].map(a=>[book,a])]){
            for(const full of [true,false]){
              readBook(a,story,full);
              const {pages,audioKey}=storyContent(story,a,full);
              pages.forEach((page,i)=>{
                if(i)one('.forward').click();
                const text=one('.narration span').textContent;
                const pic=one('.page .picture');
                const image=el=>getComputedStyle(el,'::before').backgroundImage;
                one('.reading-zoom').click();
                const panel=one('.read-along');
                const rows=[...panel.querySelectorAll('.along-lines button')];
                const line=audioKey+'-'+i;
                const check=(valid,n)=>{if(!valid)throw Error([line,n,innerWidth]);};
                check(one('.narration').dataset.line===line && page===text,'text');
                check(one('.narration span').children.length===rows.length,'marks');
                check(rows.map(r=>r.querySelector('.along-text').textContent).join(' ')===page,'phrases');
                check(image(pic)===image(one('.along-scene .picture')),'image');
                check(pic.style.cssText===one('.along-scene .picture').style.cssText,'scene');
                const r=panel.getBoundingClientRect();
                check(r.top>=0 && r.bottom<=innerHeight+1 && panel.scrollWidth<=panel.clientWidth+1,'dialog');
                for(const el of [one('.reading-zoom'),one('.close-along'),...rows]){
                  const pos=el.getBoundingClientRect();
                  check(pos.width>=43.98 && pos.height>=43.98 && el.scrollWidth<=el.clientWidth+1,'tap area');
                  check(pos.left>=0 && pos.right<innerWidth+1,'x');
                }
                const view=one('.along-view'),copy=one('.along-copy');
                for(const el of [view,copy])check(el.scrollWidth<=el.clientWidth+1,'overflow');
                if(view.scrollHeight>view.clientHeight+1 || copy.scrollHeight>copy.clientHeight+1)scroll++;
                const last=rows.at(-1);
                last.scrollIntoView({block:'nearest'});
                const pos=last.getBoundingClientRect();
                check(pos.bottom<=r.bottom+1 && pos.top>=r.top-1,'last row');
                one('.close-along').click();
                count++;parts+=rows.length;
              });
            }
          }
          speak=saved;
          return [count,parts,scroll];
        }""")
        assert total[:2]==[432,942],total
        print(w,h,'pages, pieces, panels with scroll',*total)


def verify_starts(p):
    p.tap('#mode-tale')
    p.tap('.card.axe')
    p.evaluate('stopAudio()')
    p.on('console',lambda m:print(m.text[:90]) if m.type=='log' else None)
    result=p.evaluate("""async()=>{
      const one=s=>app.querySelector(s);
      let pagesSeen=0,clipsSeen=0,maxError=0;
      const each=(target,timeout)=>new Promise((resolve,reject)=>{
        const late=setTimeout(()=>reject(Error('audio timeout '+target)),timeout);
        messagePlayer.addEventListener('playing',()=>{
          clearTimeout(late);
          if(!messagePlayer.src.endsWith('/'+target+'.mp3') || !player.paused ||
             messagePlayer.paused || !one('.along-lines button.speaking'))throw Error(target);
          resolve(messagePlayer.currentTime);
        },{once:true});
      });
      for(const [story,a] of [...classics.map(s=>[s,s.age]),...[0,1,2].map(a=>[book,a])]){
        for(const full of [true,false]){
          soundOn=false;
          readBook(a,story,full);
          const {pages,audioKey}=storyContent(story,a,full);
          for(const [i,text] of pages.entries()){
            if(i)one('.forward').click();
            soundOn=true;
            one('.reading-zoom').click();
            const line=audioKey+'-'+i;
            const expected=[0,...(readingCues[line]||[]).map(p=>p[1]/1000)];
            const rows=one('.along-lines').children;
            if(rows.length!==expected.length)throw Error('size '+line);
            for(const [j,t] of expected.entries()){
              const ready=each(line,7000);
              rows[j].click();
              const at=await ready;
              const distance=Math.abs(at-t);
              if(distance>.09)throw Error([line,t,at].join(' '));
              maxError=Math.max(maxError,distance);
              rows[j].click();
              if(!messagePlayer.paused || endExcerpt || one('.speaking'))throw Error('did not stop');
              clipsSeen++;
            }
            one('.close-along').click();
            soundOn=false;
            pagesSeen++;
          }
        }
        console.log(story.id,a,pagesSeen,clipsSeen);
      }
      return [pagesSeen,clipsSeen,maxError];
    }""")
    assert result[:2]==[432,942]
    print('All page and piece starts, maximum time difference in seconds',*result)


def run():
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]))) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:160]))
        p.set_default_timeout(12000)
        try:
            p.goto(f'http://127.0.0.1:{server.server_port}/')
            if '--clips' in sys.argv:
                verify_starts(p)
            elif '--screens' in sys.argv:
                p.tap('#sound')
                screens(p)
            else:
                controls(p)
            assert not errors,errors
        finally:
            if errors:
                print(errors[:6])
            b.close()
            server.shutdown()


if __name__=='__main__':
    run()
