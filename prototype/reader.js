// Artwork is kept intact. Wind, splashes, ripples and glints use their own
// timelines above the four fixed illustrations, at 768 x 512 per panel.
function paintPond(ctx, page, seconds) {
  ctx.clearRect(0, 0, 768, 512);
  const tau = Math.PI * 2;
  const t = seconds;
  function oval(x, y, rx, ry, angle, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ripple(x, y, phase) {
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + 61 * phase, 2 + 11 * phase, 0, 0, tau);
    ctx.strokeStyle = `rgba(255,255,255,${.95 * (1 - phase)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  function splash(x, y, offset) {
    const cycle = (t + offset) % 2.6;
    for (let i = 0; i < 10; i++) {
      const age = cycle - i * .035;
      if (age < 0) continue;
      const vx = (i % 2 ? 1 : -1) * (70 + (i * 73) % 140);
      const vy = 190 + (i * 97) % 176;
      const gravity = 730;
      const landing = 2 * vy / gravity;
      if (age < landing) {
        const px = x + vx * age;
        const py = y - vy * age + gravity * age * age / 2;
        const angle = Math.atan2(gravity * age - vy, vx);
        oval(px, py, 10, 5, angle, '#fffdf2');
        oval(px, py, 8, 3, angle, '#77ddff');
      } else if (age - landing < .74 && i % 3 === 0) {
        ripple(x + vx * landing, y, (age - landing) / .74);
      }
    }
  }
  function shine(x, y, phase) {
    const bright = Math.max(0, Math.sin(3.4 * t + phase)) ** 3;
    if (bright < .03) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(bright, bright);
    ctx.fillStyle = '#fffbd3';
    ctx.shadowColor = '#ffde40';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(1, -2, 15, 0);
    ctx.quadraticCurveTo(1, 2, 0, 21);
    ctx.quadraticCurveTo(-1, 2, -15, 0);
    ctx.quadraticCurveTo(-1, -2, 0, -21);
    ctx.fill();
    ctx.restore();
  }
  if (page === 0) splash(380, 363, 0);
  if (page === 1) {
    ripple(535, 417, t % 2 / 2);
    ripple(654, 444, (t + .8) % 2 / 2);
  }
  if (page === 2) {
    shine(102, 402, 1);
    shine(275, 441, 3);
    shine(330, 382, 5);
    ripple(200, 432, t % 3 / 3);
  }
  if (page === 3) {
    splash(232, 386, .2);
    splash(547, 391, 1.36);
  }
  for (let i = 0; i < 7; i++) {
    const elapsed = (t + i * 1.25) % 8;
    const x = (i * 281 + 24 * elapsed + 26 * Math.sin(elapsed * 1.8 + i)) % 820 - 22;
    const y = 72 * elapsed - 24 + 5 * Math.cos(elapsed * 3 + i);
    if (x > 90 && x < 675) ctx.globalAlpha = Math.min(1, Math.max(0, (150 - y) / 65));
    const angle = i + elapsed * 2.4;
    oval(x, y, 9, 2 + 3 * Math.abs(Math.cos(angle)), angle, '#ffb1bb');
    oval(x + 1, y - 2, 6, 2, angle, '#ffe2d8');
    ctx.globalAlpha = 1;
  }
}

let pauseReader = () => {};
let syncReaderSound = () => {};
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let effectsOn = !motionPreference.matches;
let syncReaderEffects = () => {};
let readingRate = 1;

// Slow, separate foreground details leave the printed characters unchanged.
function paintStory(ctx, story, page, time) {
  if (story === book && page >= 0) return paintPond(ctx, page, time);
  ctx.clearRect(0, 0, 768, 512);
  const snow = story.id === 'tiger' && page % 2 === 0 ||
    story.id === 'porridge' && page === 0 || story.id === 'ants' && page === 1;
  const wind = story.id === 'sun' && page === 1 || story.id === 'pigs' && [1, 2].includes(page);
  ctx.save();
  for (let i = 0; i < (snow ? 52 : 15); i++) {
    const phase = i * 1.738;
    const x = (i * 235 + 28 * Math.sin(phase + time) + (wind ? time * 220 : 0) + 840) % 840 - 36;
    const y = (i * 167 + (snow ? 42 : wind ? 16 : -9) * time + 55000) % 550 - 15;
    ctx.fillStyle = snow ? '#fff' : wind ? '#ffce56' : '#fff8b4';
    ctx.globalAlpha = .73;
    ctx.beginPath();
    if (snow || wind) {
      ctx.ellipse(x,y,wind ? 12 : 3,wind ? 4 : 3,time + phase,0,Math.PI*2);
    } else {
      if (x > 125 && x < 643 && y > 80 && y < 420) continue;
      const r = 10 * Math.max(0, Math.sin(2.4 * time + phase));
      ctx.moveTo(x, y-r);
      ctx.lineTo(x+r*.16, y-r*.17);
      ctx.lineTo(x+r*.8, y);
      ctx.lineTo(x+r*.16, y+r*.17);
      ctx.lineTo(x, y+r);
      ctx.lineTo(x-r*.16, y+r*.17);
      ctx.lineTo(x-r*.8, y);
      ctx.lineTo(x-r*.16, y-r*.17);
    }
    ctx.fill();
  }
  ctx.restore();
}

function storyContent(story, age, expanded) {
  const short = story === book ? book.pages[age] : story.pages;
  const pages = expanded ? pictureBooks[story.id].map(([, text]) => story === book ? text[age] : text) : short;
  const base = story === book ? 'pond-' + age : story.id;
  return { pages, audioKey: base + (expanded ? '-book' : ''), shortCount: short.length };
}

function readBook(age, story = book, expanded = !!pictureBooks[story.id], resumeGame, returnTo, entryEvent) {
  if (!resumeGame) opened(story.title,bookIdea);
  setScreen(false);
  const edition = pictureBooks[story.id];
  const { pages:originalPages, audioKey, shortCount } = storyContent(story, age, expanded);
  // A completed sequence plays a selection of original book pages. Keep
  // indices in the selection separate from illustration, sound and cue IDs.
  const scenes=returnTo?.scenes;
  const originalPage=i=>scenes?.[i]??i;
  const pages=scenes?scenes.map(i=>originalPages[i]):originalPages;
  render(`<section class="reader${scenes?' scene-reel':''}">
    <h1 tabindex="-1">${story.title}</h1>
    ${scenes?`<div class="scene-strip" role="group" aria-label="내가 이은 그림">
      ${scenes.map((page,i)=>`<button data-scene="${page}" aria-label="${i+1}번째 그림, 책 ${page+1}장">
        ${chapterPicture(story,page,expanded)}<span>${i+1}</span></button>`).join('')}
    </div>`:''}
    ${edition && !scenes ? `<div class="edition" role="group" aria-label="동화 길이">
      <button class="long" aria-pressed="${expanded}">${icon('tale')}그림책 ${edition.length}장</button>
      <button class="short" aria-pressed="${!expanded}">짧게 ${shortCount}장</button>
    </div>` : ''}
    <div class="page">
      <div class="picture" aria-hidden="true"><canvas width="768" height="512"></canvas></div>
      <div class="line narration"><span aria-live="polite"></span>
        <div class="reading-tools">
          <button class="listen" aria-label="이 장 다시 듣기">${icon('sound')}</button>
          <button class="reading-zoom" aria-label="글을 크게 보고 나눠 읽기" aria-haspopup="dialog" data-label="크게"></button>
        </div>
      </div>
    </div>
    <nav aria-label="동화 책장">
      <button class="pill back">이전</button>
      ${scenes?'<span class="count"></span>':`<button class="chapter-button" aria-haspopup="dialog">
        <span class="chapter-label">${icon('all')}그림 목차</span>
        <span class="count"></span></button>`}
      <button class="pill forward"></button>
    </nav>
    <div class="movie-tools">
      <button class="pill continuous"></button>
      <select class="pill pace" aria-label="읽기 속도">
        <option value="0.8">천천히</option>
        <option value="1">보통 속도</option>
        <option value="1.15">빠르게</option>
      </select>
      <button class="pill effects"></button>
    </div>
    ${story===book && !scenes?'<button class="pill enter-journey">'+icon('tap')+'오리랑 어디 갈까?</button>':''}
    ${resumeGame ? `<button class="pill resume-game">${icon('picture')}하던 놀이로 돌아가기</button>` : ''}
  </section>`);
  if(!scenes)attachTutorial('reader',{story,expanded});
  const reader = app.querySelector('.reader');
  if (resumeGame) reader.querySelector('.resume-game').onclick = resumeGame;
  if (edition && !scenes) {
    reader.querySelector('.long').onclick = () => { if (!expanded) readBook(age, story, true, resumeGame); };
    reader.querySelector('.short').onclick = () => { if (expanded) readBook(age, story, false, resumeGame); };
  }
  const canvas = reader.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const back = reader.querySelector('.back');
  const forward = reader.querySelector('.forward');
  const chapterButton = reader.querySelector('.chapter-button');
  const strip=reader.querySelectorAll('.scene-strip button');
  strip.forEach((b,i)=>b.onclick=()=>display(i));
  const continuous = reader.querySelector('.continuous');
  const effects = reader.querySelector('.effects');
  const pace = reader.querySelector('.pace');
  pace.value = String(readingRate);
  pace.onchange = () => {
    readingRate = Number(pace.value);
    player.playbackRate = readingRate;
  };
  const narration = reader.querySelector('.narration');
  let index = 0;
  let mode = 'manual';
  let elapsed = 0;
  let readingTime = 0;
  let lastTick = 0;
  let tail = 0;
  let frame = 0;
  let voiced = false;
  let held = false;
  let returnTime=null;
  // A sheet can disappear over the page controls or the header. Ignore
  // follow-up taps there, and separate the last turn from finish/replay.
  // Normal page turns, pause and a fresh keyboard activation stay immediate.
  const guardTap=replacementTapGuard(
    (before,after)=>!before.isConnected || before===after,
    button=>button===forward && index===pages.length-1 ? 'end' : button);
  if(entryEvent?.detail)guardTap(entryEvent);
  const events={capture:true,signal:render.session.signal};
  document.addEventListener('click',e=>{
    if(!e.target.closest('.reader,.chapters,.read-along,#home,#sound,#help'))return;
    const previous=guardTap(e);
    // Touch can focus the newly exposed button before the click is blocked.
    if(previous?.closest('.chapters'))restoreControl(chapterButton);
    if(previous?.closest('.read-along'))restoreControl(narration.querySelector('.reading-zoom'));
    if(previous?.closest('.journey'))restoreControl(reader.querySelector('.enter-journey'));
  },events);
  app.addEventListener('keydown',e=>{
    if(e.repeat && e.key==='Enter' && e.target.closest('button'))e.preventDefault();
  },events);
  const listenPage=narration.querySelector('.listen');
  const passage=readAlong(narration,story,expanded,()=>originalPage(index));
  function hold(value){
    held=value;
    listenPage.setAttribute('aria-label',value?'이 장 이어 듣기':'이 장 다시 듣기');
    listenPage.innerHTML=icon(value?'play':'sound');
  }
  reader.addEventListener('readerror',()=>{
    mode='manual';
    voiced=false;
    returnTime=null;
    hold(false);
    controls();
  });

  function controls() {
    const running = mode === 'running';
    const label = running ? '일시정지' : mode === 'paused' ? '이어 보기' : '연속 재생';
    continuous.innerHTML = icon(running ? 'pause' : 'play') + label;
    effects.textContent = effectsOn ? '효과 켜짐' : '효과 꺼짐';
    effects.setAttribute('aria-pressed', effectsOn);
    reader.classList.toggle('still', !effectsOn);
    reader.style.setProperty('--play', mode === 'paused' ? 'paused' : 'running');
  }

  function tick(now) {
    frame = 0;
    if (!reader.isConnected || mode === 'paused' || restPanel.open || tutorial.open || app.querySelector('.chapters,.read-along')) return;
    const reading=narration.classList.contains('speaking');
    if(reading)passage.follow(player.currentTime);
    const dt = lastTick ? Math.min((now - lastTick) / 1000, .1) : 0;
    lastTick = now;
    elapsed += dt;
    if (effectsOn) {
      // The splash and wind cues belong to specific pictures, not page numbers.
      const ref = expanded ? edition[originalPage(index)][0] : 's' + originalPage(index);
      const original = typeof ref === 'string' ? Number(ref.slice(1)) : -1;
      paintStory(ctx, story, original, elapsed);
    }
    if (mode === 'running' && !pendingVoice) {
      // With sound off, leave enough time to read each page independently.
      if (notice.textContent) voiced = false;
      readingTime += dt * readingRate;
      const finished = voiced ? player.ended : readingTime >= Math.max(4, pages[index].length * .19);
      if (finished) tail += dt;
      if (tail >= .85) {
        if (index + 1 < pages.length) return display(index + 1, true);
        mode = 'manual';
        controls();
      }
    }
    if (mode === 'running' || effectsOn || reading || pendingVoice) frame = requestAnimationFrame(tick);
  }
  function animate() {
    cancelAnimationFrame(frame);
    lastTick = 0;
    frame = requestAnimationFrame(tick);
  }
  function display(number, autoplay = false, returning = false) {
    index = number;
    mode = returning && returnTo.paused ? 'paused' : autoplay ? 'running' : 'manual';
    elapsed = tail = 0;
    readingTime=returning ? returnTo.readingTime??0 : 0;
    returnTime=returning && soundOn ? returnTo.seconds??null : null;
    const cell = artCell(story, originalPage(index), expanded);
    canvas.parentElement.className = 'picture ' + cell.className + (index % 2 ? ' alternating' : '');
    canvas.parentElement.style.cssText = cell.style;
    narration.dataset.line = `${audioKey}-${originalPage(index)}`;
    hold(returnTime!==null);
    passage.set(pages[index]);
    if(held)passage.follow(returnTime);
    reader.querySelector('.count').textContent = `${index + 1} / ${pages.length}`;
    strip.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
    chapterButton?.setAttribute('aria-label',`그림 목차, ${pages.length}장 중 ${index+1}장`);
    // Opening a cover for a quick look must not displace a saved page.
    if (!resumeGame && index>0 && recent.includes(story.title)) readingPlace={age,story,expanded,index};
    back.disabled = index === 0;
    forward.innerHTML = scenes && index+1===pages.length ? icon('replay')+'다시 보기' :
      (index + 1 === pages.length ? '다 읽었어요' : '다음') + icon('next');
    controls();
    voiced = soundOn && (!returning || held);
    if (!returning) speak([narration.dataset.line]);
    animate();
  }
  function continuePage(){
    hold(false);
    speak([narration.dataset.line],null,returnTime===null?true:{seconds:returnTime});
    returnTime=null;
  }
  continuous.onclick = () => {
    if (mode === 'running') {
      mode = 'paused';
      if (pendingVoice) voiced = false;
      stopAudio();
    } else if (mode === 'paused') {
      mode = 'running';
      if (!voiced && soundOn) return display(index, true);
      if (voiced && (held || !player.ended)) continuePage();
      animate();
    } else if (voiced && (held || (!player.paused && !player.ended))) {
      mode = 'running';
      if(held)continuePage();
      animate();
    } else {
      return display(index, true);
    }
    controls();
  };
  pauseReader = () => {
    if (mode !== 'running') {
      // The first page already speaks before automatic turns are chosen.
      // Preserve that position too, without enabling automatic turns.
      if(mode==='manual' && voiced && !player.ended && activeSpeech?.lines[0]===narration.dataset.line && !pendingVoice){
        hold(true);
        return ()=>{hold(false);animate();};
      }
      return;
    }
    continuous.click();
    // Only an explicit request to hear the interrupted line also restarts
    // page turns. Closing a dialog on its own always leaves them paused.
    return () => {
      mode='running';
      controls();
      animate();
    };
  };
  syncReaderSound = (silent = false) => {
    hold(false);
    returnTime=null;
    voiced = false;
    if (soundOn && !silent && mode !== 'paused') display(index, mode === 'running');
  };
  effects.onclick = () => setEffects(!effectsOn);
  syncReaderEffects = () => {
    if (!effectsOn) ctx.clearRect(0, 0, 768, 512);
    controls();
    animate();
  };
  listenPage.onclick = () => {
    if(!held)return display(index, mode === 'running');
    mode='manual';
    controls();
    continuePage();
    animate();
  };
  if(chapterButton)chapterButton.onclick = () => showChapters(story,expanded,pages,index,i=>display(i),chapterButton);
  back.onclick = () => display(index - 1);
  forward.onclick = () => {
    if (index + 1 < pages.length) return display(index + 1);
    if (scenes) return display(0,true);
    if (!resumeGame && readingPlace?.story===story && readingPlace.expanded===expanded) clearReadingPlace();
    render(`<section class="game finish">
      <h1 tabindex="-1">끝까지 읽었어요!</h1>${reward()}
      ${story===book && !resumeGame ? '<button class="primary pond-talk">'+icon('chat')+'오리와 이야기하기</button>' : ''}
      <button class="primary order-play">${icon('picture')}${resumeGame ? '하던 놀이로 돌아가기' : '동화 순서 놀이'}</button>
      <button class="secondary again">${icon('replay')}다시 읽기</button>
      <button class="secondary more">${icon('home')}${filters.mode === 'learn' ? '다른 놀이' : '다른 동화'}</button>
    </section>`);
    if (story===book && !resumeGame) {
      app.querySelector('.pond-talk').onclick=()=>pondConversation(age);
      speak(['pond-invite']);
    }
    app.querySelector('.order-play').onclick = resumeGame || (() => startActivity({ ...sequenceGame, story, expanded }, age, age));
    app.querySelector('.again').onclick = () => readBook(age, story, expanded, resumeGame);
    app.querySelector('.more').onclick = () => showHome();
  };
  if (story===book && !scenes) reader.querySelector('.enter-journey').onclick=e=>{
    // The journey uses the primary player too. Retain only this page's
    // position, including through another visit before the child resumes.
    const seconds=returnTime??(voiced && !player.ended && !pendingVoice ? player.currentTime : null);
    const saved = {index,paused:mode!=='manual',seconds,readingTime};
    startShore(age,back=>readBook(age,story,expanded,resumeGame,saved,back),e);
  };
  display(returnTo?.index ?? 0,!!scenes,!!returnTo && !returnTo.read);
  if(entryEvent)restoreControl(reader.querySelector('.enter-journey'));
}
