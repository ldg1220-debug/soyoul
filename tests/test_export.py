"""Check embedded assets and record picture book lengths in offline Chromium."""

from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


def run(path, compact=False):
    with sync_playwright() as sw:
        browser = sw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        page.context.set_offline(True)
        page.set_default_timeout(90000)
        # Keep each Playwright message small even with an embedded audiobook library.
        page.evaluate("window.contents = []")
        with path.open() as source:
            while chunk := source.read(512 * 1024):
                page.evaluate("chunk => window.contents.push(chunk)", chunk)
        page.evaluate("""() => {
          const html = window.contents.join('');
          delete window.contents;
          document.open(); document.write(html); document.close();
        }""")
        page.evaluate('document.fonts.ready')
        page.evaluate('type => window.assetMime=type', 'image/avif' if compact else 'image/webp')
        if compact:
            assert page.evaluate("Object.values(clips).every(src=>src.startsWith('data:audio/ogg;'))")
            assert not page.locator('#format-note').count()
        assert page.locator('.card').count() == 6, errors
        assert page.locator('.age-tabs button').all_inner_texts()==['앵두반','자두반','사과반','포도반']
        page.tap('main .edit-classes')
        page.locator('.name-list input').nth(2).fill('햇살반')
        page.tap('.save')
        assert page.inner_text('#age-1')=='햇살반'
        page.tap('.change-shelf')
        page.wait_for_function("!player.paused && player.src===clips['choose-pair']")
        assert page.locator('.cover-pick').count()==2
        page.tap('.cover-pick:nth-child(2) .listen')
        page.wait_for_function("!player.paused && player.src===clips.rocket")
        page.tap('.cover-pick:nth-child(2) .rehearse')
        page.locator('.demo-board [data-pick]').first.tap()
        page.locator('.demo-board [data-pick]').first.tap()
        assert page.is_visible('.use-demo')
        page.tap('.close-how')
        page.tap('.later')
        page.tap('.earlier')
        assert page.is_visible('.start-pick[data-line=rocket]')
        page.tap('.change-shelf')
        assert page.evaluate("!chooser.paired && !recent.length && !stars.size")
        page.tap('.try-how')
        page.tap('[data-pick=chat]')
        page.tap('[data-pick]')
        page.tap('[data-pick="1"]')
        assert '같이 쉬어도 돼' in page.inner_text('.demo-friend')
        page.tap('.close-how')
        assert page.evaluate("!stars.size && !earned.size && !recent.length")
        page.tap('.card.bloom')
        assert page.evaluate("getComputedStyle(document.querySelector('.playfield')).backgroundImage.includes('data:'+window.assetMime)")
        page.tap('.palette button:first-child')
        page.tap('.playfield button:first-child')
        assert page.is_visible('.bee')
        page.tap('#home')
        page.tap('.card.bubbles')
        page.tap('.sea-seek')
        page.locator('.bubble').first.tap()
        page.tap('.sea-log')
        page.wait_for_function("!player.paused && player.currentTime>.1")
        page.tap('.close-sea')
        page.tap('#home')
        page.tap('.card.pixels')
        page.tap('.art-model')
        page.tap('.art-preview')
        page.tap('.close-sample')
        page.tap('.art-step')
        page.tap('.art-here')
        page.tap('.art-trip')
        page.locator('.walk-stop.spark').first.tap()
        page.tap('.walk-end')
        page.tap('#home')
        page.tap('.voyage-entry')
        page.tap('.launch')
        page.tap('.launch')
        assert page.inner_text('.launch')=='계속'
        page.tap('#home')
        page.tap('#mode-learn')
        page.tap('[data-learn=abcBoard]')
        page.tap('.letter-grid button:nth-child(2)')
        assert page.evaluate("getComputedStyle(document.querySelector('.abc-picture')).backgroundImage.includes('data:'+window.assetMime)")
        page.tap('.trace-letter')
        assert page.input_value('.sketch-select')=='B'
        page.tap('.finish-sketch')
        page.tap('.trace-word')
        assert page.input_value('.sketch-select')=='banana'
        page.tap('.spelling-title .listen')
        page.wait_for_function("!player.paused && player.src===clips['english-1']")
        page.tap('[data-tab="ko"]')
        page.select_option('.sketch-select','돼지')
        page.tap('.study-stroke')
        # The voice pack may still be loading while the pencil is animating.
        # Set a known first stroke and pause it before testing manual navigation.
        page.evaluate('''()=>{
          const run=app.querySelector('.run-model');
          app.querySelector('.restart-model').click();
          if(!run.hidden)run.click();
        }''')
        assert '1 /' in page.inner_text('.model-progress')
        page.tap('.model-name .listen')
        page.wait_for_function("!player.paused && player.src===clips[syllableClips(['돼'])['돼']]")
        page.tap('.later-stroke')
        assert '2 /' in page.inner_text('.model-progress')
        page.tap('.leave-model')
        assert page.evaluate("player.paused && !app.querySelector('.ink path')")
        print('Offline stroke guide and syllable audio passed')
        page.tap('.try-how')
        page.tap('.demo-board [data-pick]')
        assert page.is_visible('.demo-stroke')
        page.tap('.use-demo')
        page.evaluate('''()=>{
          for(let n=0;n<2;n++){
            const tap=app.querySelector('.tap-stroke');
            for(let i=0;i<15&&!tap.disabled;i++)tap.click();
            if(!n)app.querySelector('.next-symbol').click();
          }
        }''')
        page.tap('.show-word')
        assert page.get_attribute('.finished-ink','aria-label')=='돼지'
        page.tap('.close-word')
        page.tap('.finish-sketch')
        assert 'banana' in page.inner_text('.letter-view')
        page.tap('.spell-it')
        page.wait_for_function("!player.paused && player.src===clips['alphabet-1'] && document.querySelector('.english-example strong.speaking')")
        page.tap('.open-post')
        page.wait_for_function("!player.paused && player.src===clips['post-copy']")
        page.tap('.try-how')
        page.tap('#tutorial [data-pick]')
        page.tap('#tutorial .use-demo')
        page.evaluate('''()=>{
          const q=s=>app.querySelector(s);
          for(let i=0;i<9 && q('.here');i++)
            [...app.querySelectorAll('.tile-letter')].find(b=>b.textContent===q('.here').dataset.char).click();
        }''')
        assert page.is_visible('.post-stamps [role=img]') and page.is_visible('.stamp-write')
        page.tap('.post-back')
        assert 'banana' in page.inner_text('.letter-view')
        print('Offline mail, spelling, rehearsal, delivery and return passed')
        page.tap('#home')
        page.tap('.card.count')
        page.tap('.count-step')
        page.wait_for_function("player.src===clips['count-1'] && !player.paused")
        assert page.inner_text('.count-total b')=='1'
        page.tap('.count-back')
        page.wait_for_function("player.src===clips['num-0'] && !player.paused")
        assert page.inner_text('.count-total b')=='0'
        assert not page.locator('.counter[aria-pressed=true]').count()
        print('Offline counting, undo and zero voice passed')
        page.tap('#home')
        page.tap('[data-learn=table]')
        page.tap('.fact-grid button:nth-child(3)')
        assert '15' in page.inner_text('.large-fact')
        page.tap('.practice-table')
        page.tap('[data-method=blank]')
        page.tap('.show-bundles')
        page.tap('.group-next')
        page.wait_for_function("!player.paused && player.currentTime>.1")
        assert page.locator('.packed .group-unit').count()==5
        page.tap('.group-close')
        page.tap('.back-table')
        assert '15' in page.inner_text('.large-fact')
        page.tap('#home')
        page.tap('#mode-tale')
        page.tap('.story-link')
        page.tap('.spot:first-of-type')
        assert page.is_visible('.found-word strong')
        page.tap('#home')
        page.tap('#mode-fun')
        metrics = page.evaluate("""async () => {
          const audio = new AudioContext();
          const ids = new Set([...Object.keys(instructions).map(k=>'say-'+k),
            ...Object.keys(modes).map(k=>'start-'+k), ...games.map(g=>g.id), 'pond']);
          conversations.flat().forEach(s=>{
            ids.add(s.id); ids.add(s.id+'-setting');
            s.turns.forEach((t,i)=>{
              const line=s.id+'-'+i; ids.add(line);
              t.choices.forEach((c,j)=>{ids.add(line+'-'+j); ids.add(line+'-'+j+'-friend')});
            });
          });
          playground.flat().forEach(s => {ids.add(s.id); ids.add(s.id+'-hint')});
          bakeryNames.forEach((_,i)=>ids.add('bakery-'+i));
          for(const action of ['open','yes','free','light','party','how'])ids.add('bakery-'+action);
          for (const name of ['sky-next','sky-end','sky-back','sequence-order','sequence-help','sequence-done','star-new','star-again','level-change','build-guide','build-hidden']) ids.add(name);
          levelNames.forEach((_,n)=>{
            ids.add('level-'+n);
            playground.flat().forEach(item=>ids.add('goal-'+item.id+'-'+n));
          });
          lessons.forEach((rows,i)=>rows.forEach((r,j)=>{
            ids.add('phrase-'+i+'-'+j); ids.add('scene-'+i+'-'+j);
            ids.add(utterance(r.sample).audio);
            if(r.pieces && r.pieces.join(' ')!==utterance(r.buildSample||r.sample).text)throw Error(r.clue);
          }));
          for (const takes of responseReadings.values()) for (const take of takes) ids.add(take);
          const books = [];
          function track(title, age, prefix, pages) {
            const lines = pages.map((p,j) => prefix+'-'+j);
            lines.forEach(id => ids.add(id));
            books.push({title,age:classroom(age).name,chars:pages.join('').length,lines});
          }
          book.pages.forEach((pages,i)=>{
            track(book.title,i,'pond-'+i,pages);
            track(book.title,i,'pond-'+i+'-book',storyContent(book,i,true).pages);
          });
          classrooms.forEach(room=>ids.add('class-'+room.fruit));
          for(const lines of [juiceLines,freightLines,forestLines,shoreLines,arcadeLines,gardenLines,advancedLines,boardLines,writingLines,oceanLines,reefLines,mosaicLines,groupingLines,expressLines,notebookLines,leafLines,walletLines,chooserLines])Object.keys(lines).forEach(key=>ids.add(key));
          Object.keys(tutorialLines).forEach(key=>ids.add('how-'+key));
          Object.keys(pondLines).forEach(key=>ids.add(key));
          Object.keys(littleLines).forEach(key=>ids.add(key));
          Object.keys(courseLines).forEach(key=>ids.add(key));
          pictureWords.flat().forEach(row=>ids.add(row.sound));
          const words=pictureWords.flat().map(r=>r.word).filter(w=>w.length>1);
          words.push(...pondWords.flat().map(r=>r[0]));
          for(const c of words.join(''))ids.add('syllable-'+c.charCodeAt(0));
          Object.values(reviewBank).flat(2).forEach(q=>q.choices.forEach(text=>ids.add(choiceAudio.get(text))));
          alphabet.forEach((_,i)=>{ids.add('alphabet-'+i); ids.add('english-'+i)});
          Object.entries(reviewBank).forEach(([id,groups])=>groups.forEach((rows,level)=>rows.forEach((_,i)=>{
            const key = [id,level,i].join('-');
            ids.add(key); ids.add('why-'+key);
          })));
          rangeOf(100).forEach(i=>ids.add('num-'+i));
          rangeOf(20,1).forEach(i=>ids.add('count-'+i));
          rangeOf((consonants+vowels).length).forEach(i=>ids.add('letter-'+i));
          classics.forEach(s => {
            ids.add(s.id);
            track(s.title,s.age,s.id,s.pages);
            if(pictureBooks[s.id])track(s.title,s.age,s.id+'-book',pictureBooks[s.id].map(p=>p[1]));
          });
          ids.add('gentle-sample');
          for(const id of ids)if(!clips[id]) throw Error('Missing '+id);
          const durations = {};
          for(const [id,src] of Object.entries(clips)){
            // Decode each embedded payload directly. Thousands of data URL fetches
            // otherwise dominate this test on slower browser configurations.
            const comma=src.indexOf(',');
            if(comma<0 || !src.slice(0,comma).endsWith(';base64'))throw Error(id);
            const bytes=Uint8Array.from(atob(src.slice(comma+1)),c=>c.charCodeAt(0));
            const decoded=await audio.decodeAudioData(bytes.buffer);
            if(decoded.duration<.35||!decoded.getChannelData(0).some(x=>x>.03)) throw Error(id);
            durations[id] = decoded.duration;
          }
          await audio.close();
          const artwork = new Set();
          const preview = document.createElement('div');
          document.body.append(preview);
          function check(picture) {
            preview.innerHTML = '<span class="picture '+picture.className+'" style="'+picture.style+'"></span>';
            const bg = getComputedStyle(preview.firstChild,'::before').backgroundImage;
            if(!bg.startsWith('url("data:'+window.assetMime)) throw Error(picture.className);
            artwork.add(bg.slice(5,-2));
          }
          for(const s of [...classics,book,...playground.flat(),...courses]){
            check(artCell(s,0));
            if(pictureBooks[s.id])check(artCell(s,0,true));
          }
          const ox=classics.find(item=>item.id==='ox');
          check(artCell(ox,6,true));
          for(const step of [0,1]){
            preview.innerHTML=talkPicture(stories[3],step,0);
            const bg=getComputedStyle(preview.querySelector('.reply-frame'),'::before').backgroundImage;
            if(!bg.startsWith('url("data:'+window.assetMime))throw Error('reply '+step);
            artwork.add(bg.slice(5,-2));
          }
          const previous=filters.age;
          for(const age of [0,1,2]){
            filters.age=age;
            for(const item of [...courses,...playground.flat()])check(artCell(item,0));
          }
          filters.age=previous;
          for(const i of [12,24]){
            preview.innerHTML = studyImage(i);
            const bg = getComputedStyle(preview.firstChild).backgroundImage;
            if(!bg.startsWith('url("data:'+window.assetMime)) throw Error('study image '+i);
            artwork.add(bg.slice(5,-2));
          }
          preview.innerHTML = boatCover();
          const pondBg = getComputedStyle(preview.firstChild).backgroundImage;
          if (!pondBg.startsWith('url("data:'+window.assetMime)) throw Error('boat cover');
          artwork.add(pondBg.slice(5,-2));
          preview.remove();
          for(const src of artwork){
            const pic = new Image();
            pic.src = src;
            await pic.decode();
          }
          return [ids.size,Object.keys(clips).length,artwork.size,
            books.map(b=>[b.title,b.age,b.chars,b.lines.map(id=>durations[id])])];
        }""")
        print("Required clips, decoded clips, book and game sheets", metrics[:3])
        for title, age, chars, durations in metrics[3]:
            print(title, age, chars, len(durations), f"{sum(durations):.1f}s", f"max {max(durations):.1f}s")
        page.tap("#help")
        page.tap("#class-guide summary")
        assert page.locator('.class-example strong').all_text_contents()==['앵두반','자두반','햇살반','포도반']
        page.tap("#class-guide summary")
        page.tap("#order-settings summary")
        page.wait_for_function("document.querySelector('#order-status').textContent.length>0")
        assert page.is_disabled('#remember-order') or '꺼짐' in page.inner_text('#order-status')
        page.tap("#order-settings summary")
        page.tap("#offline summary")
        assert "이 파일" in page.inner_text(".offline-note")
        assert not page.is_visible('.save-pack')
        page.keyboard.press("Escape")
        page.tap("#age-little")
        page.tap(".card.peek")
        page.tap(".little-token")
        assert page.is_visible(".again")
        page.tap(".little-size button:last-child")
        for door in page.locator(".cabin").all():
            door.tap()
        page.tap(".seek")
        assert page.is_visible(".prompt [role=img]") and page.locator(".cabin.hiding").count()==3
        page.tap(".more")
        page.tap(".card.fruit")
        page.tap(".little-token")
        assert page.is_visible(".unpack")
        page.tap(".unpack")
        assert page.is_enabled(".harvest") and not page.is_visible(".again")
        page.tap(".more")
        print("Offline animal search, basket and undo passed")
        page.tap("#mode-tale")
        page.tap(".card.puddle")
        page.tap(".forward")
        page.wait_for_function("!player.paused && player.currentTime > .1")
        page.tap("#home")
        page.tap("#age-1")
        page.tap("#mode-chat")
        page.tap(".forest-entry")
        page.locator(".forest .choice").first.tap()
        assert '이야기 잇기' in page.inner_text('.forest-more')
        page.wait_for_function("!player.paused && player.currentTime > .1")
        page.tap('.forest-more')
        assert '다 쓰고 줄까' in page.inner_text('.buddy')
        page.tap('.forest-end')
        page.tap(".card.no")
        page.tap("#home")
        page.tap("#mode-learn")
        page.tap(".card.pairs")
        page.tap(".peek")
        page.tap("#home")
        page.evaluate("""()=>{
          const rows=lessons[1];
          courseDecks.set('cards-scene-1',{remaining:[rows[4],...rows.filter((_,i)=>i!==4)],last:[]});
        }""")
        page.tap('.card[data-line=scene]')
        page.tap('.pick .panel-1-4')
        page.tap('.see-panel')
        page.wait_for_function('!player.paused && player.currentTime>.1')
        page.tap('.lesson-page .primary')
        assert page.inner_text('.goal-count')=='1 / 4'
        page.tap('#home')
        page.tap('#mode-fun')
        page.tap('.card[data-line=rocket]')
        page.tap('.direction')
        page.tap('.next-star')
        page.tap('.next-star')
        page.tap('.fly-again')
        assert page.is_visible('.playfield.touring')
        page.tap('.step-back')
        assert page.inner_text('.goal-count')=='1 / 6'
        page.tap('#home')
        page.tap('#mode-learn')
        page.tap("#support-math")
        page.tap('.shop-entry')
        page.locator('.wallet-level button').last.tap()
        page.tap('.cash[data-value="100"]')
        page.wait_for_function("player.currentTime>.1 && !player.paused && player.src===clips['wallet-100']")
        assert '100원' in page.inner_text('.wallet-sum b')
        page.tap('.wallet-exit')
        assert page.evaluate("player.paused && document.activeElement.matches('.shop-entry')")
        page.evaluate("""()=>{
          courseDecks.set('quiz2',{remaining:[9,5,2,3,4],last:[]});
          startActivity(courses.find(c=>c.id==='quiz'),1,2);
        }""")
        page.locator('.quarters button').first.tap()
        assert '1조각' in page.inner_text('.pizza-tool')
        page.locator('.answer-wrap .listen').first.tap()
        page.wait_for_function("player.currentTime>.1 && !player.paused")
        assert page.inner_text('.goal-count')=='0 / 5'
        page.tap('#home')
        page.tap(".card.problem")
        page.tap(".clue")
        page.wait_for_function("player.currentTime > .1 && !player.paused")
        page.tap("#home")
        page.tap("#support-hangul")
        page.tap(".card.train")
        assert page.is_visible(".carriages")
        page.tap("#home")
        page.tap("#mode-tale")
        page.tap("#shelf-full")
        assert page.locator(".card").count() == 25
        page.tap(".find-grid")
        assert page.locator(".grid-items button").count() == 25
        page.tap(".grid-heading .listen")
        page.wait_for_function("!player.paused && player.src===clips['choose-grid']")
        page.locator('.grid-items button').nth(page.evaluate(
            "[...document.querySelectorAll('.card')].indexOf(document.querySelector('.card.kong'))")).tap()
        assert page.evaluate("player.paused && document.activeElement.matches('.card.kong')")
        page.tap(".card.kong")
        page.select_option(".pace", "0.8")
        page.wait_for_function("player.currentTime > .2 && player.playbackRate === .8")
        page.evaluate("for(let i=0;i<12;i++) document.querySelector('.forward').click()")
        page.tap(".order-play")
        assert page.locator(".order-pick").count() == 3
        page.tap(".hint")
        assert page.is_visible('.order-pick.suggested[data-page="0"]')
        page.tap('.sequence-choice[data-line="kong-book-11"] .listen')
        page.wait_for_function("player.currentTime > .2 && !player.paused && player.playbackRate === .8")
        page.tap('#rest')
        assert page.inner_text('.rest-pace label')=='읽기 속도'
        assert page.input_value('#rest-rate')=='0.8'
        page.select_option('#rest-rate','1.15')
        page.tap('.rest-sample')
        page.wait_for_function('!messagePlayer.paused && messagePlayer.playbackRate===1.15')
        page.tap('.rest-continue')
        page.wait_for_function("player.currentTime > .2 && !player.paused && player.playbackRate === 1.15")
        assert page.evaluate("readingRate===1.15 && voiceRate===1")
        page.tap('.order-pick[data-page="0"]')
        page.tap(".reread")
        assert page.input_value('.pace')=='1.15'
        page.tap(".resume-game")
        assert page.inner_text(".goal-count") == "1 / 3"
        assert page.is_disabled('.order-pick.placed[data-page="0"]')
        middle=page.eval_on_selector_all('.order-pick','bs=>bs.map(b=>+b.dataset.page).sort((a,b)=>a-b)[1]')
        page.tap(f'.order-pick[data-page="{middle}"]')
        page.tap('.order-pick[data-page="11"]')
        page.tap('.play-scenes')
        page.wait_for_function("!player.paused && player.src===clips['kong-book-0'] && player.playbackRate===1.15")
        page.tap(f'.scene-strip button[data-scene="{middle}"]')
        page.wait_for_function("key=>!player.paused && player.src===clips[key]",arg=f'kong-book-{middle}')
        assert page.inner_text('.scene-reel .count')=='2 / 3'
        page.tap('.resume-game')
        assert page.locator('.order-pick.placed').count()==3
        assert page.is_visible('.advance') and page.evaluate('player.paused')
        assert page.evaluate("stars.size===1 && stars.has('sequence-1')")
        print('Offline selected scenes played the original narration and returned with one star')
        page.tap("#home")
        page.tap("#shelf-full")
        assert page.locator(".card").count() == 25
        page.tap(".card.axe")
        page.select_option(".pace", "1")
        page.tap(".short")
        page.wait_for_function("player.currentTime > .2 && !player.paused")
        page.tap(".long")
        page.wait_for_function("player.currentTime>.4 && app.querySelector('.reading-now')")
        page.tap('.reading-zoom')
        saved=page.evaluate('player.currentTime')
        page.locator('.along-lines button').last.tap()
        page.wait_for_function("messagePlayer.currentTime>5.15 && messagePlayer.src===clips['axe-book-0'] && player.paused")
        page.tap('.close-along')
        assert page.evaluate('player.paused && messagePlayer.paused && !endExcerpt')
        page.tap(".continuous")
        page.wait_for_function('!player.paused')
        assert page.evaluate('player.currentTime')>=saved-.05
        print('Offline highlighting, selected phrase and original playback position passed')
        page.wait_for_selector(".page-1", timeout=16000)
        assert page.get_attribute(".narration", "data-line") == "axe-book-1"
        page.tap("#home")
        page.tap("#mode-fun")
        page.tap(".pond-entry")
        page.tap('[data-route="talk"]')
        page.locator(".choice").first.tap()
        page.wait_for_timeout(370)
        page.tap(".swap")
        assert '오리' in page.inner_text('.pond-dialogue h1')
        page.tap("#rest")
        page.tap(".rest-motion")
        page.tap("#rest-panel .primary")
        page.wait_for_timeout(370)
        page.tap(".leave-pond")
        page.tap('[data-route="boats"]')
        page.locator(".mooring").first.tap()
        assert page.locator(".mooring").first.get_attribute("data-paper") == "0"
        page.tap("#home")
        page.tap(".card.cake")
        page.tap('.level[data-level="0"]')
        page.tap('.request-cake')
        assert page.locator('.ticket-item').count()==2
        for i in range(3):
            page.locator(".playfield button").nth(i).tap()
        assert page.is_visible(".mission.achieved")
        page.tap('.light-cake')
        assert page.locator('.party-cake .topping').count()==3
        page.tap('.puff')
        page.wait_for_function('!player.paused && player.currentTime>.1')
        page.tap('.leave-table')
        page.tap(".done")
        assert page.is_visible(".reward")
        page.tap(".harder")
        assert page.get_attribute(".mission progress", "max") == "6"
        page.tap("#home")
        page.tap("#album")
        assert page.locator(".star-row .lit").count() == 2
        assert page.evaluate("stars.size===2 && stars.has('sequence-1') && stars.has('cake-0')")
        page.keyboard.press('Escape')
        page.tap('#age-1')
        page.tap('#mode-chat')
        page.tap('.express-entry')
        page.tap('[data-message="3"]')
        assert page.evaluate('messagePlayer.paused')
        page.tap('.express-controls .read')
        page.wait_for_function("!messagePlayer.paused && messagePlayer.src.startsWith('data:audio/')")
        page.tap('.close-express')
        page.tap('.card.no')
        page.locator('.choice').last.tap()
        page.tap('.try-how')
        assert '지금 놀고 싶나요' in page.inner_text('.demo-board')
        page.tap('.close-how')
        page.wait_for_timeout(370)
        page.locator('.choice').last.tap()
        page.wait_for_timeout(370)
        page.tap('.watch-talk')
        assert '고개' in page.inner_text('.me')
        page.tap('.talk-review .read')
        page.wait_for_function("!player.paused && player.src===clips['no-0']")
        page.tap('.next-talk')
        assert '쉬고 싶어' in page.inner_text('.me') and page.evaluate('player.paused')
        assert page.is_visible('.reply-pair .frame-rest')
        page.tap('.reply-pick[data-role=friend]')
        assert page.is_visible('.reply-pair .frame-bye') and page.evaluate('player.paused')
        page.tap('#home')
        page.tap('#mode-tale')
        page.tap('#shelf-full')
        page.tap('.card.pigs')
        page.tap('.chapter-button')
        page.tap('.chapter-hint .listen')
        page.wait_for_function("!messagePlayer.paused && messagePlayer.src===clips['leaf-pick']")
        page.tap('[data-sheet="7"]')
        page.wait_for_function("!player.paused && player.src===clips['pigs-book-7']")
        page.tap('#home')
        page.tap('.resume-book')
        assert page.inner_text('.count')=='8 / 12'
        page.wait_for_function("!player.paused && player.currentTime>.45")
        page.tap('#rest')
        saved=page.evaluate("player.currentTime")
        page.select_option('#rest-rate','0.8')
        page.tap('.rest-sample')
        page.wait_for_function("!messagePlayer.paused && messagePlayer.src===clips['gentle-sample']")
        page.tap('.rest-continue')
        page.wait_for_function("!player.paused && player.currentTime>0")
        assert page.evaluate('''saved=>player.currentTime>=saved && player.playbackRate===.8
          && player.src===clips['pigs-book-7'] && messagePlayer.paused''',saved)
        page.tap('#home')
        page.evaluate("""()=>{
          filters.age=2;
          const item=courses.find(c=>c.id==='letters');
          const original=courseQuestions;
          courseQuestions=run=>{
            const rows=original(run);
            const at=rows.findIndex(q=>q.label==='로켓');
            if(at>=0)rows.unshift(...rows.splice(at,1));
            return rows;
          };
          for(let i=0;i<12 && !app.querySelector('.theme-12');i++)startActivity(item,2,2);
          courseQuestions=original;
        }""")
        assert page.is_visible('.game-letters .theme-12 svg')
        page.tap('.sound-word')
        for pos,char in enumerate('로켓',1):
            page.wait_for_function('''([pos,char])=>player.src===clips['syllable-'+char.charCodeAt(0)] &&
                !player.paused && document.querySelector(`.syllable-tap:nth-child(${pos}).speaking`)''',arg=[pos,char])
        page.wait_for_function("document.querySelector('.objects.speaking') && !player.paused")
        assert not page.is_visible('.advance')
        print("Offline syllables and whole word with positional highlight passed")
        page.tap('.clue')
        page.tap('.letter-parts button:last-child')
        page.wait_for_function("player.src===clips['letter-'+consonants.indexOf('ㅅ')] && !player.paused")
        page.tap('.glass')
        page.wait_for_function("player.src===clips['syllable-'+'켓'.charCodeAt(0)] && !player.paused")
        assert page.locator('.jamo-lens .lit').count()==3 and not page.is_visible('.advance')
        page.tap('.answer:has-text("ㅅ")')
        assert page.is_visible('.advance') and page.is_visible('.trace-word')
        page.tap('.trace-word')
        assert page.input_value('.sketch-select')=='로켓'
        assert not errors, errors
        print("Offline rocket, final consonant, lens, letter name and writing passed")
        print("Offline checks passed")
        browser.close()


if __name__ == "__main__":
    run(Path(sys.argv[1]), '--compact' in sys.argv)
