"""Check the word expansion, interactive jamo diagrams and continuity with old queues."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def run(browser, url):
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(12000)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.evaluate("""()=>{
      window.one=s=>document.querySelector(s);
      window.all=s=>[...document.querySelectorAll(s)];
      window.check=(pass,msg)=>{if(!pass)throw Error(msg)};
      window.setup=(id,age,level,word)=>{
        filters.age=age;
        const generate=courseQuestions;
        courseQuestions=run=>{
          window.unit=run;
          for(let n=0;n<16;n++){
            const q=generate(run);
            const at=q.findIndex(r=>r.label===word);
            if(at<0)continue;
            q.unshift(...q.splice(at,1));
            return window.question=q[0],q;
          }
          throw Error(word);
        };
        try {startActivity(courses.find(c=>c.id===id),age,level)}
        finally {courseQuestions=generate}
        stopAudio();
      };
    }""")
    page.evaluate("setup('letters',2,2,'로켓')")
    page.tap('.try-how')
    assert page.locator('#tutorial .focus-word .syllable-tap').all_inner_texts()==['로','켓']
    assert page.inner_text('#tutorial .focus-word mark')=='켓'
    page.tap('#tutorial .sound-word')
    page.wait_for_function("one('#tutorial .syllable-tap.speaking')?.textContent==='로'")
    page.wait_for_function("one('#tutorial .syllable-tap.speaking')?.textContent==='켓'")
    page.wait_for_function("one('#tutorial .demo-image.speaking') && !player.paused")
    page.tap('#tutorial [data-pick]')
    assert page.inner_text('#tutorial [data-pick]')=='받침 ㅅ'
    page.tap('#tutorial [data-pick]')
    page.tap('#tutorial .use-demo')
    assert page.evaluate('!unit.started && !unit.count && !unit.review.size')
    page.tap('.clue')
    for i,c in enumerate('ㅋㅔㅅ'):
        page.locator('.letter-parts button').nth(i).tap()
        page.wait_for_function("c=>player.src.endsWith('letter-'+(consonants+vowels).indexOf(c)+'.mp3') && !player.paused",arg=c)
        assert page.evaluate("all('.jamo-strokes').findIndex(g=>g.matches('.lit'))")==i
    page.tap('.glass')
    page.wait_for_function("player.src.endsWith('syllable-'+ '켓'.charCodeAt(0)+'.mp3') && !player.paused")
    assert page.evaluate("all('.jamo-strokes.lit').length===3 && !unit.count && unit.review.size===1")
    page.tap('.answer:has-text("ㅅ")')
    assert page.evaluate("one('.goal-count').innerText==='1 / 5' && unit.review.size===1")
    page.locator('.letter-parts button').nth(0).press('Enter')
    page.tap('.trace-word')
    assert page.input_value('.sketch-select')=='로켓'
    page.tap('.finish-sketch')
    assert page.is_visible('.advance')
    print('New example, three jamo clips, whole syllable, pen practice and return passed')
    # Two identical files, three distinct positions. Stop in the second 나.
    page.evaluate("setup('letters',0,1,'바나나')")
    page.evaluate("""()=>{
        window.framesRead=[];
        player.addEventListener('play',()=>{
          const i=all('.syllable-tap').findIndex(b=>b.classList.contains('speaking'));
          framesRead.push([i,player.src.split('/').at(-1)]);
        });
        voiceRate=.8;
        player.addEventListener('timeupdate',function pauseHere(){
          if(one('.syllable-tap:nth-child(3).speaking') && player.currentTime>.05){
            player.removeEventListener('timeupdate',pauseHere);
            openRest();
          }
        });
    }""")
    page.tap('.sound-word')
    page.wait_for_selector('#rest-panel[open]')
    assert page.evaluate("player.paused && !one('.speaking') && !!interruptedSpeech")
    page.tap('.rest-continue')
    page.wait_for_function("one('.syllable-tap:nth-child(3).speaking') && !player.paused")
    page.wait_for_function("one('.objects.speaking') && !player.paused")
    page.wait_for_function("!one('.speaking') && player.paused")
    assert page.evaluate('framesRead')==[
        [0,f'syllable-{ord("바")}.mp3'],[1,f'syllable-{ord("나")}.mp3'],
        [2,f'syllable-{ord("나")}.mp3'],[2,f'syllable-{ord("나")}.mp3'],[-1,'picture-ko-B.mp3']]
    page.tap('.sound-word')
    page.tap('.sound-word')
    assert page.evaluate("player.paused && !one('.speaking')")
    page.locator('.syllable-tap').nth(1).press('Enter')
    page.wait_for_function("one('.syllable-tap:nth-child(2).speaking') && !player.paused")
    page.tap('.syllable-tap:nth-child(3)')
    assert page.evaluate("""one('.syllable-tap:nth-child(3).speaking') && all('.speaking').length===1 &&
      all('.syllable-tap')[question.focusIndex].querySelector('mark') && !unit.started &&
      !unit.count && !unit.review.size && one('.advance').hidden && one('.explain').hidden""")
    page.tap('#sound')
    assert page.evaluate("""player.paused && !one('.speaking') && !one('.sound-word').offsetWidth &&
        all('.syllable-tap').every(b=>b.disabled && b.offsetWidth>=44) && !unit.started""")
    page.tap('#sound')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function('!effectsOn')
    page.tap('.syllable-tap:nth-child(2)')
    assert page.evaluate("""one('.syllable-tap.speaking') && !one('.syllable-strip').getAnimations({subtree:true}).length""")
    page.evaluate("setup('letters',0,0,'달')")
    assert page.locator('.syllable-tap').count()==1 and not page.is_visible('.sound-word')
    page.tap('.syllable-tap')
    page.wait_for_function("player.src.endsWith('word-0-1.mp3') && !player.paused")
    print('Banana repeated sound, pause/resume, stop, Enter, touch, mute and single syllable passed')
    # Exercise the real button closures without waiting several minutes
    # for repeated playback. Check each requested MP3 separately on disk.
    samples=page.evaluate("""()=>{
      const original=speak, samples=[];
      let last;
      speak=(lines,control,resume,targets)=>{last={lines,targets}};
      try {
        for(const [age,group] of pictureWords.entries())for(const {word,sound} of group){
          setup('letters',age,0,word);
          const keys=word.length===1?[sound]:[...word].map(c=>'syllable-'+c.charCodeAt(0));
          const taps=all('.syllable-tap');
          check(taps.length===keys.length && taps.map(b=>b.textContent).join('')===word,word);
          check(new Set(taps.map(b=>b.getAttribute('aria-label'))).size===word.length,word);
          taps.forEach((b,i)=>{
            b.click();
            check(last.lines.length===1 && last.lines[0]===keys[i] && last.targets[0]===b,word);
          });
          if(word.length>1){
            one('.sound-word').click();
            check(last.lines.join()===keys.concat(sound).join(),word+' order');
            check(last.targets.at(-1)===one('.objects') && taps.every((b,i)=>last.targets[i]===b),word+' targets');
          } else check(!one('.sound-word'),word);
          check(!unit.started && !unit.count && !unit.review.size,word+' score');
          samples.push([...keys,sound]);
        }
      } finally {speak=original}
      return samples;
    }""")
    assert len(samples)==72
    sounds={clip for row in samples for clip in row}
    for key in sounds:
        assert (Path(__file__).resolve().parents[1]/'prototype/assets/voice'/(key+'.mp3')).stat().st_size>0
    print(len(samples),'words,',len(sounds),'unique recordings, positions and score isolation passed')
    page.evaluate("setup('letters',2,2,'태양')")
    page.tap('.clue')
    page.locator('.letter-parts button').last.tap()
    assert page.evaluate("all('.jamo-strokes')[2].matches('.lit') && !one('.jamo-strokes').matches('.lit')")
    page.tap('#sound')
    assert page.evaluate('player.paused')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function('!effectsOn')
    result=page.evaluate("""()=>{
      let total=0;
      for(const [age,group] of pictureWords.entries()){
        for(const {word,image,sound} of group.slice(18)){
          for(const level of [0,1,2]){
            setup('letters',age,level,word);
            check(one('.word-picture').getAttribute('aria-label')===word,word+' art');
            check(one('.word-picture svg path') && !one('.word-picture').getAnimations({subtree:true}).length,word+' motion');
            one('.clue').click();
            const parts=decompose(question.focusChar).filter(Boolean);
            const buttons=all('.letter-parts button');
            check(buttons.length===parts.length && buttons[level].getAttribute('aria-pressed')==='true',word);
            buttons.forEach((b,i)=>{
              b.click();
              check(b.textContent.trim().endsWith(parts[i]),word+' label');
              check(all('.lit.jamo-strokes').length===1 && all('.jamo-strokes')[i].matches('.lit'),word+' part');
              check(!one('.glass').getAnimations({subtree:true}).length,word+' reduces motion');
            });
            one('.glass').click();
            check(player.paused && one('.advance').hidden && unit.review.size===1 && !unit.count,'score or audio');
            all('.answer').find(b=>b.innerText===question.answer).click();
            check(!one('.advance').hidden && one('.trace-word'),word+' next');
            total++;
          }
        }
      }
      return total;
    }""")
    assert result==54
    print('All 18 pictures × 3 levels, hint, reduced motion and muted controls passed')
    page.tap('#sound')
    for w,h in [(320,568),(360,640),(390,844),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("""()=>{
          setup('letters',2,2,'헬리콥터');
          const buttons=all('.answers button,.clue,.sound-word,.syllable-tap');
          check(buttons.every(b=>b.getBoundingClientRect().bottom<=innerHeight),'below '+innerWidth);
          one('.clue').click();
          for(const b of all('.jamo-lens button,.answers button,.clue,.sound-word,.syllable-tap')){
            const r=b.getBoundingClientRect();
            check(r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth,'target '+b.className+' '+innerWidth);
          }
          check(document.documentElement.scrollWidth<=innerWidth,'sideways');
        }""")
    print('Nine phone and tablet dimensions passed including 545 by 320')
    migrated=page.evaluate("""()=>{
      const key='soyoul.deck-order.v1';
      let total=0;
      for(const age of [0,1,2])for(const [id,level] of [['train',1],['names',0],['letters',0],['letters',2]]){
        const pool=pictureWords[age].filter(({word})=>id==='train'?word.length>1:
          id==='letters' && level===2?[...word].some(c=>decompose(c)[2]):true);
        const before=pool.filter(q=>q.image<62);
        const k=wordDeck(id,age,level),size=before.length;
        const waiting=[5,4,3,2,1],last=[0,6,7,8,9];
        localStorage.setItem(key,JSON.stringify({enabled:true,decks:[[k,size,waiting,last]]}));
        courseDecks.clear();
        const batch=questionOrder.next({item:courses.find(c=>c.id===id),age,level,target:5});
        check(waiting.every(i=>batch.some(q=>q.label===before[i].word)),id+' legacy');
        const stored=JSON.parse(localStorage[key]).decks.find(r=>r[0]===k);
        check(stored.length===4 && stored[1]===pool.length && stored[2].length===pool.length-size &&
            stored[2].every(i=>i>=size),'queue '+k);
        courseDecks.clear();
        const next=questionOrder.next({item:courses.find(c=>c.id===id),age,level,target:5});
        check(next.every(q=>q.image>=62),k+' next');
        check(!localStorage[key].includes('lastLetter') && !/[가-힣ㄱ-ㅣ]/.test(localStorage[key]),'unexpected data');
        total++;
      }
      return total;
    }""")
    assert migrated==12
    print('12 old queues keep pending and newly appended pictures, only indices stored')
    assert not errors,errors
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,'http://127.0.0.1:%d/'%server.server_port)
        browser.close()
        server.shutdown()
