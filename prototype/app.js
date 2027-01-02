const app = document.querySelector('#app');
const sound = document.querySelector('#sound');
const help = document.querySelector('#help');
const home = document.querySelector('#home');
const guide = document.querySelector('dialog');
const rest = document.querySelector('#rest');
const restPanel = document.querySelector('#rest-panel');
const album = document.querySelector('#album');
const collection = document.querySelector('#collection');
const filters = { age: 1, mode: 'fun', shelf: 'picks', support: 'both' };
const notice = document.querySelector('#notice');
const paths = {
  basket: '<path d="m6 10 4-6m8 6-4-6M2 10h20l-3 10H5zM9 14l.5 2m5.5-2-.5 2"/>',
  edit: '<path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4"/>',
  tap: '<path d="M8 12V6a2 2 0 1 1 4 0v6-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v4q0 6-6 6h-2q-3 0-5-3l-4-5a2 2 0 0 1 3-2l2 2ZM3 6H1M5 2 3 1m12 3 2-2"/>',
  fun: '<path d="M8 5h8c4 0 5 4 6 12 .3 3-3 4-5 2l-3-3h-4l-3 3c-2 2-5.3 1-5-2C3 9 4 5 8 5Z"/><path d="M6 11h5m-2.5-2.5v5m7-2h.1m2-2h.1"/>',
  learn: '<path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v8"/>',
  play: '<path d="M6 3 21 12 6 21Z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="5"/>',
  tale: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  star: '<path fill="#ffd352" stroke="#b57711" stroke-width="1.5" d="m12 2 3.3 6.4 7.2 1-5.2 5.1 1.2 7.2-6.5-3.4-6.5 3.4 1.2-7.2L1.5 9.4l7.2-1Z"/>',
  picture: '<rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="m3 18 5-4 3 2 5-6 6 7"/>',
  words: '<path d="M3 18V6q0-3 3-3h12q3 0 3 3v8q0 3-3 3h-7l-6 4v-4zM8 8h8m-8 4h5"/>',
  chat: '<path d="M3 3h13v11H9l-5 4v-4H2V3zM19 8h3v11h-2v3l-5-3h-5"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.5 2.3q-1.8 1-1.8 2.3m0 3v.2"/>',
  next: '<path d="m9 5 7 7-7 7" stroke-width="3.2"/>',
  home: '<path d="M3 10 12 3l9 7v10H15v-7H9v7H3z"/>',
  replay: '<path d="M3 4v6h6m-6 0a9 9 0 1 1 1 7"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

home.innerHTML = icon('home') + '처음으로';
help.innerHTML = icon('help') + '<span>도움말</span>';
// Keep at most two distinct titles and one suggested activity in this tab.
// No timestamps, answers, age, inferred ability, or localStorage writes.
const family = document.querySelector('#family');
const recent = [];
let suggestion = '';
function opened(title, idea) {
  const previous = recent.indexOf(title);
  if (previous !== -1) recent.splice(previous,1);
  recent.unshift(title);
  if (recent.length>2) recent.pop();
  if (readingPlace && !recent.includes(readingPlace.story.title)) clearReadingPlace();
  if (!recent.includes(sequenceGame.title)) clearSequenceRounds();
  suggestion = idea;
}
function renderFamily() {
  family.querySelector('.recent-heading').textContent = recent.length ?
    '최근에 열어 본 활동' : '아직 열어 본 활동이 없어요.';
  family.querySelector('ul').replaceChildren(...recent.map(title=>{
    const li = document.createElement('li');
    li.textContent = title;
    return li;
  }));
  family.querySelector('.suggestion').textContent = recent.length ? '집에서 함께 해 봐요. '+suggestion : '';
  family.querySelector('button').hidden = !recent.length;
}
function forgetRecent() {
  clearSequenceRounds();
  chooser.returnTo = null;
  app.querySelector('.located')?.classList.remove('located');
  clearReadingPlace();
  recent.length = 0;
  suggestion = '';
  renderFamily();
}
family.querySelector('button').onclick = forgetRecent;
const playIdeas = {
  boats:'종이배를 접어 식탁에 놓고 손바닥으로 살짝 부채질해 보세요. 어느 쪽으로 움직일까요?',
  bloom:'종이에 작은 꽃잎을 그려요. 한 장씩 번갈아 그리며 꽃밭을 만들어 보세요.',
  cake:'동그라미를 그리고 좋아하는 과일을 하나씩 그려서 케이크를 꾸며 보세요.',
  bubbles:'손으로 큰 동그라미와 작은 동그라미를 만들어요. 서로 따라 해 보세요.',
  pixels:'모눈종이에 한 칸씩 색을 채워 둘만의 그림을 만들어 보세요.',
  voyage:'종이를 바닥에 놓아 작은 섬을 만들어요. 손가락으로 섬을 건너며 별을 찾아보세요.',
  bounce:'접은 수건을 공처럼 둥글게 말아 서로에게 살살 굴려 보세요.',
  rocket:'종이에 별을 흩어 그려요. 별을 이어 어떤 그림이 나오는지 살펴보세요.',
  sequence:'오늘 있었던 일 두 가지를 떠올려요. 먼저 한 일을 그림으로 짚어도 좋아요.',
  pairs:'깨끗한 양말을 섞어 놓고 무늬가 같은 양말을 찾아 짝을 지어 보세요.',
  scene:'집 안에서 서로 다른 물건 두 개를 정하고 이름을 들으며 가리켜 보세요.',
};
const talkIdea = '한 사람이 “같이 놀까?” 하고 물어요. 고개를 젓거나 손으로 기다려 달라고 표시하면 그대로 받아 주세요.';
const bookIdea = '책에서 기억에 남은 한 장면을 몸짓으로 보여 주세요. 서로 번갈아 따라 해 봐요.';
const classGuide = document.querySelector('#class-guide');
initClassSettings();
const guideBody = guide.querySelector('.guide-body');
for(const topic of guideBody.querySelectorAll('[data-topic]')) {
  topic.querySelector('summary').insertAdjacentHTML('afterbegin',icon(topic.dataset.topic));
}
help.onclick = () => {
  pauseReader();
  stopAudio();
  pauseArcade();
  classGuide.open = false;
  family.open = false;
  for(const panel of guideBody.querySelectorAll('.guide-topic,#order-settings')) panel.open=false;
  renderFamily();
  guide.showModal();
  guideBody.scrollTop = 0;
};
home.onclick = () => showHome();
rest.innerHTML = icon('pause')+'쉬기';
const restSound = restPanel.querySelector('.rest-sound');
const restTaps = restPanel.querySelector('.rest-taps');
const restMotion = restPanel.querySelector('.rest-motion');
const restBackground = restPanel.querySelector('.rest-background');
const restRate=restPanel.querySelector('#rest-rate');
const restContinue=restPanel.querySelector('.rest-continue');
const restSample=restPanel.querySelector('.rest-sample');
const restNote=restPanel.querySelector('p');
let voiceRate=1;
let interruptedSpeech=null;
let soundOn = true;
let tapsOn = true;
let backgroundOn = true;
let previousAudio = [true,true];

restContinue.innerHTML=icon('play')+'이어서 듣기';
restSample.innerHTML=icon('sound')+'미리 듣기';
const quickMessage=document.querySelector('#quick-message');
quickMessage.innerHTML=forestCue('heart')+'<span><span>내 </span>마음<span> 카드</span></span>';
quickMessage.onclick=openMessages;
restPanel.querySelector('.rest-express').innerHTML=forestCue('heart')+'내 마음 카드';
restPanel.querySelector('.primary').innerHTML=icon('replay')+'돌아가기';
restPanel.querySelector('.secondary').innerHTML=icon('home')+'여기서 마치기';

function restControls() {
  for (const [button,label,value,art] of [
    [restSound,'목소리',soundOn,icon(soundOn?'sound':'mute')],
    [restTaps,'효과음',tapsOn,icon('tap')],
    [restMotion,'움직임',effectsOn,icon('fun')],
    [restBackground,'배경 그림',backgroundOn,icon('picture')],
  ]) {
    button.innerHTML=art+`<span>${label} <b>${value?'켜짐':'꺼짐'}</b></span>`;
    button.setAttribute('aria-pressed',value);
  }
  restContinue.hidden=!soundOn || !interruptedSpeech;
  if(app.querySelector('.reef-room:not([hidden])')){
    restNote.textContent=restContinue.hidden?
      '돌아가면 이어서 해요. 마치면 다음엔 처음부터 해요.':
      '돌아가면 소리는 멈춰요. 마치면 다음엔 처음부터 해요.';
  }else{
    restNote.textContent=restContinue.hidden?'하던 곳에서 다시 할 수 있어요.':'그냥 돌아가면 소리는 멈춰 있어요.';
  }
  const bookOpen=!!app.querySelector('.reader');
  const reading=bookOpen || interruptedSpeech?.readPage;
  restPanel.querySelector('.rest-pace label').textContent=reading?'읽기 속도':'말 속도';
  restRate.value=String(reading?readingRate:voiceRate);
  restRate.closest('.rest-pace').hidden=!soundOn && !bookOpen;
}
restRate.onchange=()=>{
  const pace=app.querySelector('.reader .pace');
  if(pace){
    pace.value=restRate.value;
    pace.onchange();
  } else if(interruptedSpeech?.readPage) readingRate=Number(restRate.value);
  else voiceRate=Number(restRate.value);
  if(currentControl===restSample)messagePlayer.playbackRate=Number(restRate.value);
};
restSample.onclick=()=>speak(['gentle-sample'],restSample);
restContinue.onclick=()=>{
  if(!soundOn || !interruptedSpeech)return;
  const {lines,control,continueBook,targets}=interruptedSpeech;
  restPanel.close('listen');
  speak(lines,control,true,targets);
  continueBook?.();
};
function openRest() {
  // The primary audio element retains the playback position. Only keep
  // the remaining lines while the pause sheet is open.
  const active=!rest.hidden && !player.paused && !player.ended && !pendingVoice && activeSpeech;
  const continueBook=pauseReader();
  interruptedSpeech=active?{...active,continueBook}:null;
  stopAudio();
  pauseArcade();
  document.body.classList.add('resting');
  restPanel.querySelector('h2').textContent = rest.hidden ? '소리와 화면 설정' : '잠깐 쉬어 가요';
  restNote.hidden = rest.hidden;
  restPanel.querySelector('h2').insertAdjacentHTML('afterbegin',forestCue('rest'));
  restPanel.querySelector('.secondary').hidden = rest.hidden;
  restPanel.returnValue = 'resume';
  restControls();
  restPanel.showModal();
  restPanel.scrollTop = 0;
}
rest.onclick = ()=>{if(!restPanel.open)openRest();};
// Secondary touches do not always produce a click. Allow a second finger
// to pause while the first is still holding a piece, but not on a slide off.
for(const button of [rest,restPanel.querySelector('[value="resume"]')]){
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch' || e.isPrimary)return;
    const id=e.pointerId;
    const release=event=>{
      if(event.pointerId!==id)return;
      button.removeEventListener('pointerup',release);
      button.removeEventListener('lostpointercapture',release);
      button.removeEventListener('pointercancel',release);
      if(event.type==='pointerup' && button.contains(document.elementFromPoint(event.clientX,event.clientY)))button.click();
    };
    button.addEventListener('pointerup',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('pointercancel',release);
  });
}
restPanel.querySelector('.rest-express').onclick = openMessages;
guide.querySelector('.guide-settings').onclick = () => {
  guide.close();
  openRest();
};
restSound.onclick = () => {
  stopAudio();
  soundOn = !soundOn;
  updateSound();
};
restTaps.onclick = () => {
  tapsOn = !tapsOn;
  updateSound();
};
restMotion.onclick = () => setEffects(!effectsOn);
restBackground.onclick = () => {
  backgroundOn = !backgroundOn;
  document.body.classList.toggle('plain',!backgroundOn);
  restControls();
};
restPanel.onclose = () => {
  if(restPanel.open)return;
  interruptedSpeech=null;
  if(currentControl===restSample)stopAudio();
  if(!soundOn)syncReaderSound(true);
  document.body.classList.remove('resting');
  if (restPanel.returnValue==='end') showHome();
  else syncReaderEffects();
};
function setEffects(value) {
  effectsOn = value;
  document.body.classList.toggle('calm',!effectsOn);
  app.querySelector('.playfield')?.dispatchEvent(new Event('effectschange'));
  syncReaderEffects();
  restControls();
}
motionPreference.addEventListener('change', e=>{ if(e.matches) setEffects(false); });

// The secondary player is for short overlays, never simultaneous speech.
// Cards, previews and tutorials must not replace a paused book or prompt.
const player = new Audio();
const messagePlayer = new Audio();
let activeSpeech=null;
let currentControl;
let playback = 0;
// The single file edition streams narration after its playable first screen.
// Keep only the latest request. Leaving an activity must cancel it immediately.
let pendingVoice = null;
let endExcerpt;
function receiveVoices(part) {
  Object.assign(clips,part);
  if (pendingVoice && clips[pendingVoice.line]) pendingVoice.resume();
}
if (typeof clips!=='undefined') document.addEventListener('DOMContentLoaded',()=>{
  if (pendingVoice) pendingVoice.resume();
},{once:true});

function updateSound() {
  const audible = soundOn || tapsOn;
  if (!tapsOn) shoreNoise?.stop();
  if (audible) previousAudio = [soundOn,tapsOn];
  sound.setAttribute('aria-pressed', audible);
  const label = !audible ? '소리 꺼짐' : soundOn && tapsOn ? '소리 켜짐' : soundOn ? '목소리만' : '효과음만';
  sound.innerHTML = icon(audible ? 'sound':'mute') + label;
  sound.setAttribute('aria-label',label);
  document.body.classList.toggle('muted', !soundOn);
  app.querySelectorAll('.syllable-tap,.word-key').forEach(button=>button.disabled=!soundOn);
  restControls();
}
sound.onclick = () => {
  stopAudio();
  [soundOn,tapsOn] = soundOn || tapsOn ? [false,false] : previousAudio;
  updateSound();
  syncReaderSound();
};

function stopAudio() {
  document.querySelector('.cloud-field')?.dispatchEvent(new Event('silence'));
  playback++;
  endTitlePreview();
  activeSpeech=null;
  pendingVoice = null;
  shoreNoise?.stop();
  endExcerpt?.();
  endExcerpt = null;
  player.onerror = messagePlayer.onerror = null;
  player.onended = null;
  player.pause();
  messagePlayer.onended = null;
  messagePlayer.pause();
  if (messagePlayer.hasAttribute('src')) {
    messagePlayer.removeAttribute('src');
    messagePlayer.load();
  }
  document.querySelector('.speaking')?.classList.remove('speaking');
  if (currentControl) {
    const feedback=currentControl.closest('.express-body')?.querySelector('.message-status');
    if(feedback)feedback.textContent='';
    currentControl.innerHTML = icon('sound') + (currentControl.dataset.label || '');
    currentControl.setAttribute('aria-label', currentControl.dataset.listen);
    currentControl = null;
  }
  notice.textContent = '';
}

// Three readings of each frequent response. The words and speaker stay
// the same. Keep the position in this tab only, and advance on playback
// (never while muted, rehearsing a queued line or resuming a pause).
const responseReadings = new Map(['say-correct','say-matched','say-retry'].map(key=>
  [key,[key,key+'-b',key+'-c']]));
const nextReading = new Map();
function responseTake(line) {
  const takes = responseReadings.get(line);
  if (!takes) return line;
  // Some small standalone samples contain just the first reading.
  const n = nextReading.get(line) || 0;
  const take = takes[n];
  if (typeof clips!=='undefined' && !clips[take]) return line;
  nextReading.set(line,(n+1)%takes.length);
  return take;
}

function speak(lines, control, resume=false, targets, excerpt) {
  const shouldStop = control && currentControl === control;
  stopAudio();
  if (shouldStop || !soundOn) return;

  // A modal makes the page status inert, including when the second card fails.
  const feedback=control?.closest('.express-body')?.querySelector('.message-status')||notice;
  const token = playback;
  currentControl = control;
  if (control) {
    control.innerHTML = icon('stop') + (control.dataset.label ? '멈추기' : '');
    control.setAttribute('aria-label', '멈추기');
  }
  let index = 0;
  function playNext() {
    if (token !== playback) return;
    document.querySelector('.speaking')?.classList.remove('speaking');
    if (index === lines.length) return stopAudio();
    const line = lines[index];
    const fileMode = typeof clips!=='undefined';
    if (fileMode && !clips[line]) {
      if (document.readyState==='loading') {
        pendingVoice = {line,resume:playNext};
        feedback.textContent = '목소리를 준비하고 있어요.';
      } else {
        stopAudio();
        feedback.textContent = '목소리를 불러오지 못했어요. 그림과 글로 계속할 수 있어요.';
        if(!excerpt && !restPanel.open && !tutorial.open && !app.querySelector('.chapters'))
          app.querySelector('.reader')?.dispatchEvent(new Event('readerror'));
      }
      return;
    }
    index++;
    pendingVoice = null;
    feedback.textContent = '';
    const selector=`[data-line="${line}"]`;
    // A repeated sound (the two 나 in 바나나) has distinct positions.
    const speaking=targets?.[index-1]||control?.closest(selector)||app.querySelector(selector);
    speaking?.classList.add('speaking');
    followTitle(speaking,control);
    followReply(speaking);
    const bookOpen=!!app.querySelector('.reader');
    const overlay=!!excerpt || restPanel.open || line.startsWith('express-') || line==='leaf-pick' || (bookOpen && tutorial.open);
    const target=overlay?messagePlayer:player;
    const take=resume && index===1 ? line : responseTake(line);
    const src=fileMode ? clips[take] : `prototype/assets/voice/${take}.mp3`;
    if(!resume || index!==1 || target.getAttribute('src')!==src)target.src=src;
    const readPage=!!excerpt || !overlay && (bookOpen || !!control?.closest('.sequence-choice'));
    if(!overlay)activeSpeech={lines:[take,...lines.slice(index)],control,readPage,targets:targets?.slice(index-1)};
    target.playbackRate=control===restSample ? Number(restRate.value) : readPage ? readingRate : voiceRate;
    target.onended = playNext;
    function failed() {
      if (token !== playback) return;
      stopAudio();
      feedback.textContent = '소리를 재생할 수 없어요. 그림과 글로 계속할 수 있어요.';
      if (bookOpen && !overlay) app.querySelector('.reader')?.dispatchEvent(new Event('readerror'));
    }
    // A stream can also fail after play() has already succeeded.
    target.onerror = failed;
    // A side story can replace the paused book's source. Seek the first
    // line only, after its source is ready to load and before requesting play.
    if(index===1 && resume?.seconds>0){
      try { target.currentTime=resume.seconds; }
      catch { return failed(); }
    }
    if(excerpt)endExcerpt = playExcerpt(target,excerpt,token,failed);
    target.play().catch(failed);
  }
  playNext();
}

function listen(line, text) {
  return `<button class="listen" data-play="${line}" data-listen="${text} 듣기"
    aria-label="${text} 듣기">${icon('sound')}</button>`;
}

// The old scroll position may leave a restored button outside the viewport
// after rotation. A dialog can already have focused it without scrolling.
function restoreControl(button) {
  if(!button?.isConnected)return;
  button.focus({preventScroll:true});
  const r=button.getBoundingClientRect();
  if(r.top<0 || r.left<0 || r.bottom>innerHeight || r.right>innerWidth ||
     !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))){
    button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
}

function trackSheetFocus(panel,content) {
  function revealFocus() {
    const active=document.activeElement;
    if(!content.contains(active))return;
    // The grid changes column count on rotation. Scroll only inside the sheet,
    // leaving room for its sticky heading and preserving the underlying task.
    const top=panel.querySelector('.guide-head').getBoundingClientRect().bottom;
    const bottom=panel.getBoundingClientRect().top+panel.clientTop+panel.clientHeight;
    const r=active.getBoundingClientRect();
    if(r.top<top || r.height>bottom-top)panel.scrollTop+=r.top-top;
    else if(r.bottom>bottom)panel.scrollTop+=r.bottom-bottom;
  }
  window.addEventListener('resize',revealFocus);
  return ()=>window.removeEventListener('resize',revealFocus);
}

function picture(story) {
  if (story.id === 'wait') return talkPicture(story,-1);
  if (story.id === 'sequence') {
    const cover = classics.find(b => b.age === filters.age && pictureBooks[b.id]);
    return artwork(cover);
  }
  const source = story.art ? stories.find(s => s.id === story.art) : story;
  return `<span class="picture ${source.id === "scene" ? "scene-game" : source.id}" role="img" aria-label="${source.picture || source.title}"></span>`;
}

function render(html, focus = true) {
  // Each mounted screen owns its active gestures and animation frames.
  render.session?.abort();
  render.session=new AbortController();
  pauseReader = syncReaderSound = syncReaderEffects = () => {};
  stopAudio();
  releaseShelf();
  app.innerHTML = html;
  if(typeof showAwardRetry==='function' && app.querySelector('.reward'))showAwardRetry();
  app.querySelectorAll('[data-play]').forEach(button => {
    button.onclick = () => speak(button.dataset.play.split(' '), button);
  });
  if (focus) {
    app.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

const stickerNames = ['사과', '달', '고래', '튤립', '고양이', '거북이', '나비', '별', '판다', '딸기', '기차', '오리'];
const stickerIds = stickerNames.map((_, i) => i);
const storageKey = 'soyoul.stickers.v1';
let temporaryStickers=false;
const earned = new Set();
function mergeSavedStickers() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) stickerIds.filter(id => saved.includes(id)).forEach(id => earned.add(id));
  } catch { /* Storage can be disabled. Keep the album in memory. */ }
}
mergeSavedStickers();

function sticker(id) {
  if (id === 11) return '<span role="img" aria-label="오리" class="sticker duck"></span>';
  return `<span role="img" aria-label="${stickerNames[id]}" class="sticker"
    style="background-position:${id % 4 * 100 / 3}% ${Math.floor(id / 4) * 50}%"></span>`;
}

function updateAlbum() {
  const pending=temporaryStars || temporaryStickers;
  album.classList.toggle('save-pending',pending);
  album.innerHTML = `${icon('star')}<span>내 별</span> ${stars.size}`;
  album.setAttribute('aria-label', `내 보물함, 별 ${stars.size}개, 스티커 ${earned.size}개`+(awardTask?', 저장 중':pending?', 저장 필요':''));
}

album.onclick = () => openCollection('stars');

// Award one new picture per completed play, regardless of retries or answers.
function reward() {
  // Another tab may have earned a sticker since this page opened.
  // Merge before the draw, retaining any unsaved rewards in this tab.
  mergeSavedStickers();
  const available = stickerIds.filter(id => !earned.has(id));
  const id = shuffled(available.length ? available : stickerIds)[0];
  earned.add(id);
  queueAward(storageKey,available.length ? id : undefined);
  updateAlbum();
  const message = available.length ? `${stickerNames[id]} 스티커를 받았어요!` : '스티커를 모두 모았어요!';
  return `<div class="reward" role="status">${sticker(id)}<span>${message}</span></div>`;
}

function setScreen(isHome) {
  home.hidden = isHome;
  rest.hidden = isHome;
  album.hidden = !isHome || filters.age === 'little';
  document.querySelector('.brand').hidden = !isHome;
  document.body.classList.toggle('browsing', isHome);
}

function tabs(key, label, values) {
  const entries = key === 'age'
    ? classrooms.map(({id,name,fruit})=>[String(id),name,fruitIcon(fruit)])
    : Object.entries(values);
  return `<div role="tablist" aria-label="${label}" class="${key}-tabs">
    ${entries.map(([id, text, art]) => {
      const active = id === String(filters[key]);
      return `<button role="tab" aria-controls="choices" id="${key}-${id}" data-key="${key}" data-id="${id}"
        aria-selected="${active}" tabindex="${active ? 0 : -1}">${key === 'mode' ? icon(id) : art || ''}${text}</button>`;
    }).join('')}
  </div>`;
}

function cardGroup(items, label, featured = false) {
  const ids = items.map(item => item.id).join(' ');
  return `<section class="group ${featured ? 'featured' : ''}">
    <div class="group-label"><h2>${label}</h2>
      ${items.length>4?gridButton(label):''}
      <button class="pill read" data-play="${ids}" data-listen="${label} 제목 듣기" data-label="제목 듣기"
        aria-label="${label} 제목 듣기">${icon('sound')}제목 듣기</button>
    </div>
    <div class="shelf count-${items.length}">
      ${items.map(item => {
        const art = item.id === 'scene' ? 'scene-game' : item.art || item.id;
        const isBook = item.origin || item === book;
        const edition = pictureBooks[item.id];
        const shortCount = isBook && (item === book ? book.pages[filters.age] : item.pages).length;
        const hint = isBook ? (edition && !(filters.mode === 'tale' && filters.shelf === 'short')
          ? '그림책 ' + edition.length + '장' : '짧게 ' + shortCount + '장')
          : item.detail?.[filters.age] || (item.action || '대화 연습');
        const badges = item.mode && !isBook ? starCount(item) : 0;
        return `<div class="menu-choice" data-title="${item.title}"><button class="card ${art} ${isBook ? 'tale' : item.mode || 'chat'}-card" data-line="${item.id}" aria-label="${item.title}${isBook ? ', ' + hint : badges ? ', 별 ' + badges + '개' : ''}">
          ${itemCover(item)}
          ${badges ? `<span class="card-stars">${icon('star')}${badges} / 3</span>` : ''}
          <span class="caption"><span><small class="${edition ? 'long-book' : ''}">${hint}</small>${item.title}</span>
          <span class="arrow">${icon('next')}</span></span>
        </button>${listen(item.id,item.title+' 제목')}</div>`;
      }).join('')}
    </div>
  </section>`;
}

function showHome(focus = true) {
  setScreen(true);
  const { age, mode, shelf, support } = filters;
  document.body.classList.toggle('older', age===2);
  const collections = [];
  let subMenu = '';
  if (age === 'little') {
    collections.push([littleMenu[mode], '어른과 함께하는 '+modes[mode], true]);
  } else if (mode === 'fun') {
    collections.push([playground[age], `${classroom(age).name} 추천 놀이`, true],
      [playground.filter((_, i) => i !== age).flat(), '다른 놀이도 해 볼까요?']);
  } else if (mode === 'tale') {
    subMenu = tabs('shelf', '책장', { picks: '추천', full: '그림책', local: '우리 전래', world: '세계 명작', short: '짧게' });
    const books = [...classics].sort((a, b) =>
      Number(b.age === age) - Number(a.age === age) || Number(!!pictureBooks[b.id]) - Number(!!pictureBooks[a.id]));
    if (shelf === 'picks') {
      collections.push([[...books.filter(b => b.age === age), book], classroom(age).name + ' 추천 동화']);
    } else if (shelf === 'full') {
      collections.push([[...books, book], '그림책 ' + (books.length + 1) + '편']);
    } else if (shelf === 'short') {
      collections.push([[...books, book], '짧은 동화 ' + (books.length + 1) + '편']);
    } else {
      const label = shelf === 'local' ? '우리 전래' : '세계 명작';
      collections.push([books.filter(b => b.origin === label), label + ' 12편']);
    }
  } else if (mode === 'chat') {
    collections.push([conversations[age], classroom(age).name + ' 친구와 대화', age !== 1]);
  } else {
    const groups = {
      hangul: '국어', math: '수학', english: '영어', picture: '그림 중심', words: '짧은 말',
    };
    subMenu = tabs('support', '배움 고르기', { both: '모두', ...groups });
    const names = {
      hangul: ['국어 · 그림과 한글', '국어 · 낱말과 문장', '국어 · 단서와 중심 생각'][age],
      math: ['수학 · 수와 모양', '수학 · 연산과 구구단', '수학 · 곱셈과 나눗셈'][age],
      english: ['영어 · 알파벳과 인사','영어 · 낱말과 대화','영어 · 짧은 글 읽기'][age],
      picture: ['그림 · 물건 찾기', '그림 · 행동 찾기', '그림 · 상황 추리'][age],
      words: ['짧은 말 · 인사와 거절', '짧은 말 · 부탁과 제안', '짧은 말 · 내 의견'][age],
    };
    const picks=[
      ['names','count','train','abc'],
      ['usage','sums','times','talkEn'],
      ['reading','times','shareMath','talkEn'],
    ][age];
    const first=picks.map(key=>games.find(item=>item.id===key));
    if (support==='both') collections.push([first,classroom(age).name+' 추천 배움']);
    for (const id of Object.keys(groups)) {
      if (support!=='both' && support!==id)continue;
      const group=games.filter(g=>g.mode===id);
      const rest=group.filter(g=>!first.includes(g));
      const list=support==='both'?rest:[...first.filter(g=>g.mode===id),...rest];
      if(list.length) collections.push([list,support==='both' && rest.length<group.length?groups[id]+' 더 보기':names[id]]);
    }
  }
  const extra = mode==='tale' && (age==='little' || shelf==='picks') ? shoreLink('story') :
    mode==='learn' && (age==='little' || ['both','hangul','math'].includes(support)) ? shoreLink('draw') : '';
  const forestLink = mode==='chat'?forestEntry(age):'';
  const choices = collections.flatMap(group => group[0]);
  render(`
    <section class="library age-${age} ${chooser.paired?'pair-mode':''}">
      <h1 tabindex="-1"><span>오늘은</span> 뭘 해 볼까요?</h1>
      ${tabs('age', '함께 놀 반 고르기')}
      <div class="class-tools">
        <button class="pill edit-classes" aria-label="반 이름 바꾸기" aria-haspopup="dialog">${icon('edit')}반 이름<span>바꾸기</span></button>
        ${chooserSwitch()}
        ${tutorialButton()}
      </div>
      <div class="mode-row">${tabs('mode', '활동 메뉴', modes)}</div>
      ${subMenu}
      <div id="choices" role="tabpanel" aria-labelledby="age-${age} mode-${mode}">
        ${chooser.paired?'':`${readingLink(age,mode)}
        ${mode==='fun'?(age==='little'?cloudEntry():reefEntry(age)):''}
        ${mode==='fun'?juiceEntry(age):''}
        ${age!=='little' && mode==='fun'?voyagePortal():''}
        ${mode==='learn'?boardLinks(age,support)+notebookEntry(age,support):''}
        ${mode==='chat'?messageEntry():''}
        ${age!=='little'?forestLink:''}
        ${pondEntry(age,mode,support)}
        ${age!=='little' && support!=='both'?extra:''}
        ${collections.map((group,i) => cardGroup(...group)+(i===0 && age!=='little' && support==='both'?extra:'')).join('')}`}
        ${age==='little'?forestLink+extra:''}
      </div>
    </section>`, focus);
  app.querySelector('.edit-classes').onclick = editClassNames;
  app.querySelector('.try-how').onclick = ()=>openTutorial('menu');
  app.querySelector('.age-tabs').classList.toggle('long-labels',classrooms.some(room=>room.name.length>3));
  bindChooser(collections);
  if(chooser.paired)drawPairs(choices);
  bindShoreLinks();
  app.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>openLearningBoard(b.dataset.learn,age));
  const post=app.querySelector('.open-post');
  if(post)post.onclick=()=>{ setScreen(false);openPost(age,()=>showHome()); };
  const shop=app.querySelector('.shop-entry');
  if(shop)shop.onclick=()=>openWallet(shop,age);
  const notebook=app.querySelector('.notebook-entry');
  if(notebook)notebook.onclick=()=>openNotebook(age,notebook.dataset.lang);
  const reefLink=app.querySelector('.reef-entry');
  if(reefLink)reefLink.onclick=()=>{
    rememberChoice(reefLink);
    startActivity(activities.find(item=>item.id==='bubbles'),age,age,true);
  };
  const clouds=app.querySelector('.cloud-entry');
  if(clouds)clouds.onclick=()=>{rememberChoice(clouds);playClouds();};
  const juiceLink=app.querySelector('.juice-entry');
  if(juiceLink)juiceLink.onclick=()=>openJuice(age);
  const voyageLink=app.querySelector('.voyage-entry');
  if (voyageLink) voyageLink.onclick=()=>startActivity(voyage,age,age);
  const resumeBook=app.querySelector('.resume-book');
  if(resumeBook)resumeBook.onclick=()=>{
    const {story,expanded,index}=readingPlace;
    readBook(age,story,expanded,null,{index,read:true});
  };
  const messages=app.querySelector('.express-entry');
  if(messages)messages.onclick=openMessages;
  const forest=app.querySelector('.forest-entry');
  if(forest)forest.onclick=()=>visitForest(age,Number(forest.dataset.index));
  const portal=app.querySelector('.pond-entry');
  if (portal) portal.onclick=()=>openPondRoute(portal.dataset.route,age);
  app.querySelectorAll('.card').forEach((button, index) => {
    const item = choices[index];
    button.onclick = () => {
      rememberChoice(button);
      launchChoice(item);
    };
  });
  app.querySelectorAll('[role=tab]').forEach(button => {
    const { key, id } = button.dataset;
    button.onclick = () => {
      if (key==='age' && String(filters.age)!==id) forgetRecent();
      filters[key] = key === 'age' && id !== 'little' ? Number(id) : id;
      if (key === 'age') filters.shelf = 'picks';
      showHome(false);
      if (key==='age') {
        const room = classroom(filters.age);
        const custom = room.name !== originalNames[classrooms.indexOf(room)];
        const intro = custom ? [] : ['class-' + room.fruit];
        if (room.id==='little') intro.push('little-welcome');
        else if (custom) intro.push('how-ready');
        speak(intro);
      } else if (filters.age==='little' && !chooser.paired) speak(littleMenu[id].map(item=>item.id));
      else if (key === 'mode') speak(['start-' + id]);
      document.getElementById(button.id).focus({ preventScroll: true });
    };
    button.onkeydown = event => {
      const group = [...button.parentElement.children];
      const i = group.indexOf(button);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: group.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      group[(to + group.length) % group.length].click();
    };
  });
  restoreChoice(focus);
}
resumeAwardWrites();
updateAlbum();

function lineRow(id, text, type) {
  return `<div class="line ${type}" data-line="${id}">
    <span>${text}</span>${listen(id, text)}
  </div>`;
}

// A pointer held across a dialog, rotation or app switch is no longer a
// valid drop. Each activity keeps its last committed work in its own units.
function interruptContact(){
  for(const el of document.querySelectorAll('.sketch-pad,.playfield,.cloud-field,.reef-board,.reef-demo,.demo-decorations,.carriages,.orchard,.snack-board,.post-game,.freight,.juice-field'))el.dispatchEvent(new Event('interrupt'));
}
window.addEventListener('blur',interruptContact);
window.addEventListener('resize',interruptContact);
document.addEventListener('beforetoggle',e=>{
  if(e.newState==='open' && e.target.matches('dialog'))interruptContact();
},true);
// Also cover browsers without beforetoggle on dialogs.
document.addEventListener('focusin',e=>{
  const panel=e.target.closest('dialog');
  // Moving focus to the piece just lifted *inside* the tutorial is not a pause.
  if(panel && !panel.contains(e.relatedTarget))interruptContact();
});
function suspendActivity(){
  interruptContact();
  pauseReader();
  pauseArcade();
  stopAudio();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendActivity();});
window.addEventListener('pagehide',suspendActivity);
updateSound();
setEffects(effectsOn);
showHome(false);
