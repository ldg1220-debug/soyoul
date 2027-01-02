// Only the set of completed activity/level pairs survives a refresh.
// No names, ages, attempt counts, dates, wrong answers or drawings are stored.
const levelNames = ['쉬움', '보통', '도전'];
const voyage={id:'voyage',title:'별섬 탐험대',mode:'fun'};
const activities = [...playground.flat(), ...games, ...pondGames, voyage];
const levelKey = 'soyoul.stars.v1';
const stars = new Set();
const starId = (item, level) => item.id + '-' + level;
const hasStar = (item, level) => stars.has(starId(item, level));
const starCount = item => levelNames.filter((_, level) => hasStar(item, level)).length;
const changeLevel = document.querySelector('#change-level');
let temporaryStars = false;

function mergeSavedStars() {
  try {
    const saved = JSON.parse(localStorage.getItem(levelKey));
    if (Array.isArray(saved)) {
      for (const item of activities) levelNames.forEach((_, level) => {
        const id = starId(item, level);
        if (saved.includes(id)) stars.add(id);
      });
    }
  } catch { /* Keep playing. Retry only when there is an award to save. */ }
}
mergeSavedStars();

// A failed write must not replace earlier rewards when storage becomes available.
// Re-read before writing, including awards already saved from a different tab.
// Track only new, unsaved draws in this tab. A retry is never a new draw.
const pendingStickerIds=new Set();
const pendingStarIds=new Set();
function validAwardIds(key){
  return key===levelKey
    ? activities.flatMap(item=>levelNames.map((_,i)=>starId(item,i)))
    : stickerIds;
}

function parseStoredAwards(key,raw){
  if(raw===null)return [];
  let parsed;
  try { parsed=JSON.parse(raw); }
  catch { return []; }
  return Array.isArray(parsed)?validAwardIds(key).filter(id=>parsed.includes(id)):[];
}

function saveAwards(key,awards,minimum=0){
  try {
    const raw=localStorage.getItem(key);
    // A failed read must never overwrite an inaccessible album. Only
    // rebuild a successfully read but malformed value from this session.
    const prior=parseStoredAwards(key,raw);
    // Another writer has confirmed more awards than this tab can read.
    // Leave the draw pending, including its original collision check.
    if(prior.length<minimum)return null;
    const merged=key===storageKey
      ? mergeAlbum(awards,prior,pendingStickerIds)
      : new Set([...awards,...prior]);
    localStorage.setItem(key,JSON.stringify([...merged]));
    // Commit replacements only after a successful write, even on repeated retries.
    merged.forEach(id=>awards.add(id));
    if(key===storageKey)pendingStickerIds.clear();
    else pendingStarIds.clear();
    return true;
  } catch { return false; }
}

// One read/merge/write at a time across tabs. Collect draws before requesting
// the lock so several games finished in one turn cannot count a draw twice.
const awardWrites=new Set();
let awardTask=null;
// Only hand unfinished writes to a reload of this tab. Never copy the album,
// answers or classroom settings. A cached page keeps its own in-memory queue.
const reloadAwardsKey='soyoul.pending-awards.v1';
window.addEventListener('pagehide',event=>{
  if(!event.isTrusted || event.persisted)return;
  // Failed writes leave the active queue but keep their pending IDs until
  // a successful write. Never replay the successful half of a partial save.
  const levels=[...pendingStarIds];
  const pictures=[...pendingStickerIds];
  if(!levels.length && !pictures.length)return;
  try {
    const handoff={levels,pictures};
    const minimum=[
      levels.length ? awardMinimum.get(levelKey)??0 : 0,
      pictures.length ? awardMinimum.get(storageKey)??0 : 0
    ];
    if(minimum.some(Boolean))handoff.minimum=minimum;
    sessionStorage.setItem(reloadAwardsKey,JSON.stringify(handoff));
    // The next document owns these draws, even if the lock is released now.
    awardWrites.clear();
  } catch { /* Tab storage can also be unavailable. */ }
});

function resumeAwardWrites(){
  try {
    const raw=sessionStorage.getItem(reloadAwardsKey);
    if(raw===null)return;
    // Consume once before queueing. A copied tab or normal navigation must
    // not replay an earlier draw, including when another tab has saved it.
    sessionStorage.removeItem(reloadAwardsKey);
    if(performance.getEntriesByType('navigation')[0]?.type!=='reload')return;
    const {levels,pictures,minimum=[0,0]}=JSON.parse(raw);
    const valid=validAwardIds(levelKey);
    if(!Array.isArray(levels) || levels.length>valid.length || !levels.every(id=>valid.includes(id)) ||
       !Array.isArray(pictures) || pictures.length>stickerIds.length || !pictures.every(id=>stickerIds.includes(id)))return;
    if(!Array.isArray(minimum) || minimum.length!==2 ||
       !minimum.every(n=>Number.isInteger(n) && n>=0) ||
       minimum[0]>(levels.length?valid.length:0) || minimum[1]>(pictures.length?stickerIds.length:0))return;
    if(minimum[0])awardMinimum.set(levelKey,minimum[0]);
    if(minimum[1])awardMinimum.set(storageKey,minimum[1]);
    for(const id of levels){
      stars.add(id);
      pendingStarIds.add(id);
      awardWrites.add(levelKey);
    }
    for(const id of pictures){
      earned.add(id);
      pendingStickerIds.add(id);
      awardWrites.add(storageKey);
    }
    if(awardWrites.size)flushAwards();
  } catch { /* Invalid or blocked tab storage must not prevent startup. */ }
}

function queueAward(key,id){
  if(key===levelKey)pendingStarIds.add(id);
  else if(id!==undefined)pendingStickerIds.add(id);
  awardWrites.add(key);
  return flushAwards();
}

// A grant orders the writers but does not guarantee that the next renderer
// already sees both localStorage changes. Allow a short propagation window
// *after* successful writes. This mitigates lag, not an atomic storage API.
const awardHandoffMs=150;

function waitForAwardHandoff(){
  return new Promise(resolve=>{
    const timer=setTimeout(release,awardHandoffMs);
    // A frozen document must not retain the lock until the tab is restored.
    window.addEventListener('pagehide',release);
    function release(){
      clearTimeout(timer);
      window.removeEventListener('pagehide',release);
      resolve();
    }
  });
}

// In browsers without Web Locks, a readwrite transaction on an empty store
// queues tabs of this origin. Run the synchronous localStorage write inside
// the request callback, while the transaction is still exclusive. No records
// are added to IndexedDB. If it cannot open, keep single-tab saving available.
function withAwardTransaction(write){
  return new Promise((resolve,reject)=>{
    let open;
    try { open=indexedDB.open('soyoul.awards.v1',1); }
    catch { resolve(write()); return; }
    let waiting=true;
    function finish(save){
      if(!waiting)return;
      waiting=false;
      clearTimeout(timer);
      if(!save)return reject(new Error('Award transaction unavailable'));
      try {
        const saved=write();
        resolve();
        return saved;
      } catch(error){ reject(error); }
    }
    const timer=setTimeout(()=>finish(false),4000);
    open.onupgradeneeded=()=>open.result.createObjectStore('queue');
    open.onerror=()=>finish(true);
    open.onsuccess=()=>{
      const db=open.result;
      try {
        if(!waiting)return;
        const tx=db.transaction('queue','readwrite');
        tx.onabort=()=>finish(false);
        const queue=tx.objectStore('queue');
        queue.count().onsuccess=()=>{
          if(!waiting)return;
          if(!finish(true))return;
          // A timer would auto-commit the transaction. Use only empty
          // requests, bounded by time AND count even on a coarse clock.
          const until=performance.now()+awardHandoffMs;
          let remaining=64;
          function handoff(){
            if(remaining-- > 0 && performance.now()<until)
              queue.count().onsuccess=handoff;
          }
          handoff();
        };
      } catch { finish(false); }
      finally { db.close(); }
    };
  });
}

// A queued tab can see a stale localStorage snapshot even after the grant.
// Exchange only successful counts, never IDs, answers or the album itself.
// Only a pending reload can carry an unmet minimum to the next document.
const awardMinimum=new Map();
function hasPendingAward(key){
  return awardWrites.has(key) || (key===levelKey && pendingStarIds.size>0) ||
    (key===storageKey && pendingStickerIds.size>0);
}
function noteAwardCount(key,count){
  if(!hasPendingAward(key))return;
  const limit=key===levelKey?activities.length*levelNames.length:stickerIds.length;
  if(Number.isInteger(count) && count>0 && count<=limit)
    awardMinimum.set(key,Math.max(count,awardMinimum.get(key)??0));
}
window.addEventListener('storage',event=>{
  if(!event.isTrusted)return;
  try { if(event.storageArea!==localStorage)return; }
  catch { return; }
  if(event.newValue===null){
    if(event.key===null)awardMinimum.clear();
    else awardMinimum.delete(event.key);
  } else if(hasPendingAward(event.key)){
    // Storage events can arrive even when BroadcastChannel is unavailable.
    noteAwardCount(event.key,parseStoredAwards(event.key,event.newValue).length);
  }
});

function watchAwardCounts(){
  try {
    const channel=new BroadcastChannel('soyoul.awards.counts.v1');
    channel.onmessage=({data})=>{
      const {key,count}=data??{};
      noteAwardCount(key,count);
    };
    return channel;
  } catch { return null; } // Blocking messages must not block local saves.
}

function commitAwards(channel){
  let stale=false;
  let saved=false;
  for(const key of awardWrites){
    const awards=key===levelKey?stars:earned;
    const result=saveAwards(key,awards,awardMinimum.get(key));
    if(result===null){
      stale=true;
      continue;
    }
    awardWrites.delete(key);
    if(key===levelKey)temporaryStars=!result;
    else temporaryStickers=!result;
    if(!result)continue;
    saved=true;
    awardMinimum.delete(key);
    try { channel?.postMessage({key,count:awards.size}); }
    catch { /* The local write already succeeded. */ }
  }
  return {saved,stale};
}

async function withAwardLock(){
  const channel=watchAwardCounts();
  try {
    for(let attempt=0;;attempt++){
      let result;
      const commit=()=>{
        result=commitAwards(channel);
        return result.saved;
      };
      if(!navigator.locks?.request){
        await withAwardTransaction(commit);
      }else{
        const options=typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(4000)}:{};
        await navigator.locks.request('soyoul.awards.v1',options,()=>{
          if(commit())return waitForAwardHandoff();
        });
      }
      if(!result.stale || !awardWrites.size)return;
      // Release the lock before retrying, and never repeat a successful key.
      if(attempt===4)throw new Error('Previous awards not visible');
      await new Promise(resolve=>setTimeout(resolve,25*2**attempt));
      if(!awardWrites.size)return;
    }
  } catch {
    // A rejected or timed-out lock must not bypass the other tab's write.
    if(awardWrites.has(levelKey))temporaryStars=true;
    if(awardWrites.has(storageKey))temporaryStickers=true;
    awardWrites.clear();
  } finally {
    channel?.close();
  }
}

function flushAwards(){
  if(awardTask)return awardTask;
  album.setAttribute('aria-busy','true');
  const slow=setTimeout(()=>{
    if(!awardWrites.size)return; // Only the cross-tab handoff remains.
    const reward=app.querySelector('.reward');
    if(reward && !app.querySelector('.award-recovery')){
      const status=document.createElement('div');
      status.className='award-recovery award-saving';
      status.setAttribute('role','status');
      status.textContent='보물함에 저장하고 있어요. 잠시만 기다려 주세요.';
      reward.before(status);
    }
  },250);
  awardTask=withAwardLock().then(()=>{
    clearTimeout(slow);
    app.querySelector('.award-saving')?.remove();
    awardTask=null;
    // A new award may have arrived while the lock was being released.
    if(awardWrites.size)return flushAwards();
    album.removeAttribute('aria-busy');
    updateAlbum();
    if(app.querySelector('.reward'))showAwardRetry();
    if(collection.open && !collection.querySelector('.retry-awards').disabled)
      openCollection(collection.querySelector('.stars-panel').hidden?'stickers':'stars',false,true);
  });
  return awardTask;
}

function retryAwards(){
  if(temporaryStars)awardWrites.add(levelKey);
  if(temporaryStickers)awardWrites.add(storageKey);
  return flushAwards();
}

function showAwardRetry(){
  if(awardTask || app.querySelector('.award-recovery') || (!temporaryStars && !temporaryStickers))return;
  const warning=document.createElement('div');
  warning.className='award-recovery';
  warning.innerHTML='<span role="status" tabindex="-1">보물함에 저장되지 않았어요.</span><button type="button" class="pill">다시 저장하기</button>';
  const message=warning.querySelector('span');
  const button=warning.querySelector('button');
  button.onclick=async()=>{
    button.disabled=true;
    await retryAwards();
    button.disabled=false;
    if(!warning.isConnected)return;
    if(temporaryStars || temporaryStickers){
      message.textContent='창을 닫거나 새로고침하기 전에 다시 시도해 주세요.';
    }else{
      message.textContent='보물함을 저장했어요.';
      button.remove();
      message.focus({preventScroll:true});
    }
  };
  app.querySelector('.reward').before(warning);
}

const missions = {
  ...Object.fromEntries(courses.map(({id}) => [id, {
    targets: [3, 4, 5], label: '푼 문제', result: n => `문제 ${n}개를 풀었어요!`,
  }])),
  boats: { targets:[2,4,6], label:'띄운 배', result:n=>`종이배 ${n}척을 띄웠어요!` },
  pondWords: { targets:[3,3,3], label:'낱말 놀이', result: n=>`낱말 문제 ${n}개를 풀었어요!` },
  picnic: { targets:[3,3,3], label:'간식 놀이', result:n=>`간식 문제 ${n}개를 풀었어요!` },
  bubbles: { targets: [4, 6, 9], label: '방울', result: n => `방울 ${n}개를 터뜨렸어요!` },
  bloom: { targets: [3, 6, 10], label: '꾸민 칸', result: n => `꽃밭을 ${n}칸 꾸몄어요!` },
  cake: { targets: [3, 6, 10], label: '꾸민 칸', result: n => `케이크를 ${n}칸 꾸몄어요!` },
  pixels: { targets: [4, 9, 16], label: '칠한 칸', result: n => `${n}칸에 색을 칠했어요!` },
  rocket: { targets: [4, 6, 8], label: '이은 별', result: n => `별 ${n}개를 이었어요!` },
  voyage: { targets:[3,3,3], label:'밝힌 등대', result:n=>`등대 ${n}곳을 밝혔어요!` },
  bounce: { targets: [18, 36, 54], label: '깬 벽돌', result: n => `벽돌 ${n}개를 깼어요!` },
  pairs: { targets: [2, 3, 4], label: '찾은 짝', result: n => `그림 ${n}쌍을 찾았어요!` },
  sequence: { targets: [2, 3, 4], label: '이은 그림', result: n => `그림 ${n}장을 순서대로 이었어요!` },
  scene: { targets: [3, 4, 5], label: '찾은 장면', result: n => `장면 ${n}개를 찾았어요!` },
  phrase: { targets: [3, 4, 5], label: '고른 말', result: n => `알맞은 말 ${n}개를 찾았어요!` },
  build: { targets: [3, 4, 5], label: '만든 문장', result: n => `문장 ${n}개를 완성했어요!` },
};

function startActivity(item, age, level, reef=false, guardTap) {
  if(!reef)opened(item.title,item.subject ? subjectIdea(item, level) : playIdeas[item.id] || talkIdea);
  const mission = missions[item.id];
  const target = mission.targets[level];
  const run = { item, age, level, reef, guardTap, mission, target, count: 0, started: false, won: false, fresh: false };
  setScreen(false);
  if (item===voyage) startArcade(run);
  else if (item.id==='boats') playBoats(run);
  else if (item.mode === 'fun') startFun(run);
  else playGame(run);
}

function levelHeading({ item, level, mission, target, count }) {
  return `<h1 tabindex="-1">${item.title}</h1>
    <div class="level-box">
      <div class="levels" role="group" aria-label="난이도">
        <span>난이도</span>
        ${levelNames.map((name, i) => `<button class="level" data-level="${i}" aria-pressed="${level === i}"
          aria-label="${name}${hasStar(item, i) ? ', 별 받음' : ''}">
          <span class="medal ${hasStar(item, i) ? 'lit' : ''}">${icon('star')}</span>${name}
        </button>`).join('')}
      </div>
      <div class="mission">
        <span class="goal-label">${mission.label}</span>
        <progress aria-label="${mission.label}" value="${count}" max="${target}"></progress>
        <span class="goal-count" role="status">${count} / ${target}</span>
      </div>
    </div>`;
}

function bindLevels(run) {
  // The dialog takes focus from the level button and gives it back on
  // cancel. A held Enter must not activate either newly focused control.
  function preventRepeat(e){
    if(e.key==='Enter' && e.repeat)e.preventDefault();
  }
  app.querySelectorAll('.level').forEach((button, level) => {
    button.onkeydown=preventRepeat;
    button.onclick = event => {
      if (level === run.level) return;
      const switchTo = () => startActivity(run.item, run.age, level);
      // A hint can put the first question on the review list before a pick.
      if (!run.started && !run.review?.size) return switchTo();
      const guard=replacementTapGuard();
      guard(event);
      changeLevel.onkeydown=preventRepeat;
      changeLevel.onclick=e=>{
        if(!guard(e))return;
        // Stopping propagation alone does not cancel a dialog form submit.
        e.preventDefault();
        changeLevel.querySelector('.secondary').focus({preventScroll:true});
      };
      changeLevel.querySelector('.primary').textContent = levelNames[level] + '으로 바꾸기';
      changeLevel.returnValue = 'stay';
      changeLevel.onclose = () => {
        changeLevel.onclick=changeLevel.onkeydown=changeLevel.onclose=null;
        stopAudio();
        if (changeLevel.returnValue === 'change') switchTo();
      };
      changeLevel.showModal();
      speak(['level-change']);
    };
  });
}

// A decorated cell counts once. Edits can change the current drawing, but
// the goal stays achieved after the first time it was reached.
function showProgress(run, count) {
  run.started = true;
  run.count = count;
  if (run.won && run.item.id!=='rocket') return;
  const meter = app.querySelector('.mission');
  meter.querySelector('progress').value = count;
  const total = meter.querySelector('.goal-count');
  total.textContent = count + ' / ' + run.target;
  if (run.won) {
    // Undoing a segment changes the visible route, never the earned star.
    total.removeAttribute('aria-label');
    return;
  }
  if (count < run.target) return;
  run.won = true;
  run.fresh = !hasStar(run.item, run.level);
  if (run.fresh) {
    stars.add(starId(run.item, run.level));
    queueAward(levelKey,starId(run.item,run.level));
    updateAlbum();
  }
  const button = app.querySelector('.level[aria-pressed=true]');
  button.querySelector('.medal').classList.add('lit', 'celebrate');
  button.setAttribute('aria-label', levelNames[run.level] + ', 별 받음');
  meter.classList.add('achieved');
  meter.querySelector('.goal-label').textContent = run.fresh ? '별 받았어요!' : '또 해냈어요!';
  meter.querySelector('.goal-count').setAttribute('aria-label', run.mission.result(count));
  return run.fresh ? 'star-new' : 'star-again';
}

function finishActivity(run) {
  const { item, age, level, won, fresh, target, count, mission } = run;
  const nextLevel = won && level < levelNames.length - 1;
  const summary = won || count ? mission.result(won ? Math.max(count, target) : count) : '다음에도 함께 놀아요!';
  const celebration = fresh ? '새 별을 받았어요!' : won ? '또 해냈어요!' : '즐겁게 놀았어요!';
  render(`<section class="game finish activity-result">
    <h1 tabindex="-1">${celebration}</h1>
    <div class="achievement">
      <span>${item.title} · ${levelNames[level]}</span>
      <div class="level-stars">${levelNames.map((name, i) => `<div class="${i === level ? 'current' : ''}">
        <span class="medal ${hasStar(item,i) ? 'lit' : ''} ${i === level && won ? 'celebrate' : ''}"
          role="img" aria-label="${hasStar(item,i) ? '별 받음' : '빈 별'}">${icon('star')}</span>${name}</div>`).join('')}</div>
      <p>${summary}</p>
      ${run.arcScore!==undefined?`<p>${item===voyage?'모은 반짝이 '+run.arcScore+'개':run.arcScore+'점'}</p>`:''}
      ${reward()}
    </div>
    ${item.subject ? familyNote(run) : ''}
    ${run.review?.size ? `<button class="secondary revisit">${icon('replay')}다시 볼 문제 ${run.review.size}개 풀기</button>` : ''}
    ${item.pondPage!==undefined ? '<button class="secondary back-pond">'+icon('fun')+'연못 놀이터</button>' : ''}
    ${nextLevel ? `<button class="primary harder">${levelNames[level+1]} 단계 해 보기 ${icon('next')}</button>` : ''}
    <button class="${nextLevel ? 'secondary' : 'primary'} again">${icon('replay')}${run.review?'다른 문제 풀기':'한 번 더'}</button>
    <button class="secondary more">${icon('home')}${filters.mode === 'tale' ? '다른 동화' : filters.mode==='learn'?'다른 배움':'다른 놀이'}</button>
  </section>`);
  // Keep one contact history from the last answer through the result to
  // the first question of a replay. A blocked touch can still steal focus.
  if(run.guardTap){
    const result=app.querySelector('.activity-result');
    result.addEventListener('click',e=>{
      if(run.guardTap(e))result.querySelector('h1').focus({preventScroll:true});
    },true);
  }
  if (run.review?.size) app.querySelector('.revisit').onclick = () => {
    const practice = [...run.review];
    // Switching levels loses the selected questions even before the first pick.
    const again = { item, age, level, mission, guardTap:run.guardTap, count: 0, target: practice.length,
      started: true, won: false, fresh: false };
    if (item.subject) playCourse(again, spreadChoices(practice.map(r=>({...r,choices:shuffled(r.choices)}))));
    else playGame(again,practice);
  };
  if (item.pondPage!==undefined) app.querySelector('.back-pond').onclick=()=>openPond(age);
  if (nextLevel) app.querySelector('.harder').onclick = () => startActivity(item, age, level + 1, false, run.guardTap);
  app.querySelector('.again').onclick = () => startActivity(item, age, level, false, run.guardTap);
  if (item.id==='sequence') bindSequenceReplay(run);
  app.querySelector('.more').onclick = () => showHome();
  speak(['say-finish']);
}

function openCollection(view,retried=false,refresh=false) {
  if(!refresh)stopAudio();
  // Refresh both views without writing or dropping this tab's pending rewards.
  mergeSavedStars();
  mergeSavedStickers();
  updateAlbum();
  const chart = collection.querySelector('.stars-panel');
  const stickers = collection.querySelector('.stickers-panel');
  const switches = collection.querySelectorAll('.album-switch button');
  function choose(name) {
    chart.hidden = name !== 'stars';
    stickers.hidden = name !== 'stickers';
    switches.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name));
  }
  switches.forEach(b => { b.onclick = () => choose(b.dataset.view); });
  chart.innerHTML = `<p>${stars.size ? '별 ' + stars.size + '개를 모았어요!' : '목표를 채우면 별이 생겨요!'}</p>
    ${temporaryStars ? '<small>이 창에서는 새 별을 계속 볼 수 있어요.</small>' : ''}
    <div class="star-table">
      <div class="star-row legend"><span>놀이와 배움</span>${levelNames.map(name => `<span>${name}</span>`).join('')}</div>
      ${activities.map(item => `<div class="star-row">
        <span>${item===voyage ? sticker(11) : item.pondPage!==undefined ? pondPicture(item.pondPage) : item.mode === 'fun' || item.subject ? artwork(item) : picture(item)}${item.title}</span>
        ${levelNames.map((name, level) => `<span class="medal ${hasStar(item,level) ? 'lit' : ''}" role="img"
          aria-label="${name} ${hasStar(item,level) ? '별 받음' : '빈 별'}">${icon('star')}</span>`).join('')}
      </div>`).join('')}
    </div>`;
  stickers.querySelector('.book').innerHTML = stickerIds.map(id => earned.has(id) ? sticker(id)
    : '<span aria-label="빈 자리" class="empty">?</span>').join('');
  stickers.querySelector('p').textContent = earned.size === stickerNames.length
    ? '모든 스티커를 모았어요!' : `스티커 ${earned.size}개를 모았어요. 놀이를 마치면 하나씩 생겨요.`;
  const retry=collection.querySelector('.retry-awards');
  const note=collection.querySelector('.award-note');
  const pending=temporaryStars || temporaryStickers;
  const what=temporaryStars && temporaryStickers?'별과 스티커':temporaryStars?'별':'스티커';
  note.textContent=awardTask?'보물함에 저장하고 있어요. 잠시만 기다려 주세요.':pending
    ? (retried?'아직 저장할 수 없어요. ':'')+'새 '+what+' 저장이 안 됐어요. 창을 닫거나 새로고침하면 사라질 수 있어요.'
    : retried?'보물함을 저장했어요.':'';
  retry.hidden=!!awardTask || !pending;
  retry.onclick=async()=>{
    retry.disabled=true;
    await retryAwards();
    retry.disabled=false;
    if(!collection.open)return;
    openCollection(chart.hidden?'stickers':'stars',true);
  };
  choose(view);
  if(refresh)return;
  if(!collection.open)collection.showModal();
  collection.scrollTop = 0;
  const focus=retried && pending?retry:collection.querySelector('[aria-pressed=true]');
  focus.focus({preventScroll:true});
}
