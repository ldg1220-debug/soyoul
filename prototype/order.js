// Optional, local, shared by this browser. Only new sets have a cursor.
// Exclude choices, responses, reviews, free play and personal identifiers.
const questionOrder = (() => {
  const storageKey = 'soyoul.deck-order.v1';
  const settings = document.querySelector('#order-settings');
  const button = document.querySelector('#remember-order');
  const status = document.querySelector('#order-status');

  // Allow only known lesson keys. Don't retain one decorative deck for
  // every arithmetic expression. Store only positions, including for picture sets.
  const lesson = /^(?:names|train|letters)[0-2]{2}$|^(?:count|compare|usage|quiz|problem|abc|times|shareMath|reading|talkEn|first-op-sums|first-op-compare|pond-words-|picnic-base-)[0-2]$|^sums[0-2](?:true|false)$/;
  const counters = /^(?:shape-[0-2]|image-[0-2]-count-[0-2])-(?:[1-9]|1\d|20)(?:-0)?$/;
  const syllable = /^slot-[0-2]{2}-(?:[0-9]|1[0-9]|2[0-3])$/;
  const illustrated = /^(?:cards-(?:scene|phrase|build)-[0-2]|pair-faces-[234]|table-[2-9])$/;
  const sharedWords = /^(?:names|train|letters)-bank-[0-2]$|^abc-bank$|^post-[0-2]$/;
  const eligible = key => sharedWords.test(key) || illustrated.test(key) || lesson.test(key) || counters.test(key) || syllable.test(key);
  const bankKey = /^(usage|quiz|problem|reading|talkEn)([0-2])$/;
  function keepLimit(key) {
    const m=key.match(bankKey);
    return m ? 2*(3+Number(m[2])) : 5;
  }
  const positions = (list,size) => Array.isArray(list) && list.length <= size &&
    list.every(i=>Number.isInteger(i) && i>=0 && i<size) && new Set(list).size===list.length;

  function read() {
    let raw;
    try { raw = localStorage.getItem(storageKey); }
    catch { return {blocked:true}; }
    if (raw === null) return {};
    try {
      const data = JSON.parse(raw);
      if (data.enabled !== true || !Array.isArray(data.decks)) return {invalid:true};
      const decks = new Map();
      for (const entry of data.decks) {
        if(!Array.isArray(entry)) continue;
        const [key,size,remaining,last] = entry;
        if(typeof key==='string' && eligible(key) && Number.isInteger(size) && size>0 &&
           size<=2000 && positions(remaining,size) && positions(last,size) && last.length<=keepLimit(key))
          decks.set(key,[key,size,remaining,last]);
      }
      return {decks,raw};
    } catch { return {invalid:true}; }
  }

  function write(decks) {
    const data = {enabled:true,decks:[...decks.values()]};
    localStorage.setItem(storageKey, JSON.stringify(data));
  }

  // Encode only positions, never arbitrary pool values. The previous set
  // may straddle a reshuffle, so last and remaining may intersect.
  function cursor(decks) {
    return {
      // Read a neighbouring deck without drawing, migrating or saving it.
      last(key,pool) {
        const entry=decks.get(key);
        if(entry?.[1]===pool.length)return entry[3].map(i=>pool[i]);
      },
      restore(key,pool) {
        const entry=decks.get(key);
        if (!entry) return;
        const value=i=>pool[i];
        if(entry[1]===pool.length)return {remaining:entry[2].map(value),last:entry[3].map(value)};
        // The themed words follow the original pictures, including in the
        // filtered sets. Finish pending words first, then meet the new ones.
        const words=key.match(/^(names|letters|train)-bank-([0-2])$/);
        const finals=key.match(/^letters([0-2])2$/);
        if(words || finals) {
          const old=pictureWords[Number(words?.[2]??finals[1])].slice(0,18);
          const size=old.filter(({word})=>finals?[...word].some(c=>decompose(c)[2]):
            words[1]!=='train' || word.length>1).length;
          if(entry[1]===size && pool.length>size)return {
            remaining:[...entry[2].map(value),...shuffled(pool.slice(size))],
            last:entry[3].map(value)
          };
        }
        // Only the five append-only banks have a known 12-row predecessor.
        // Preserve the pending order and weave the new material into it.
        if(entry[1]===12 && bankKey.test(key) && pool.length>12){
          const remaining=entry[2].map(value);
          for(const id of pool.slice(12))remaining.splice(Math.floor(Math.random()*(remaining.length+1)),0,id);
          return {remaining,last:entry[3].map(value)};
        }
      },
      record(key,pool,state) {
        if (!eligible(key)) return;
        const ids = new Map(pool.map((value,i)=>[value,i]));
        decks.set(key,[key,pool.length,state.remaining.map(v=>ids.get(v)),state.last.map(v=>ids.get(v))]);
      }
    };
  }

  let saveFailed=false;
  // Older releases saved separate cursors for identical word banks.
  // Prefer the level used on entry, then any compatible earlier cursor.
  // Never combine remaining lists or reset the unrelated lesson orders.
  function upgradeWords(decks,{item:{id},age,level}) {
    if(!['abc','names','train','letters'].includes(id) || (id==='letters' && level===2))return;
    const shared=wordDeck(id,age,level);
    const prefix=id==='abc'?id:id+age;
    for(const n of [level,0,1,2]){
      if(id==='letters' && n===2)continue;
      const old=decks.get(prefix+n);
      if(!old)continue;
      if(!decks.has(shared))decks.set(shared,[shared,...old.slice(1)]);
      decks.delete(prefix+n);
    }
  }
  function draw(generate,run) {
    const {decks,raw}=read();
    if(!decks || saveFailed) return generate();
    if(run)upgradeWords(decks,run);
    activeOrder=cursor(decks);
    let questions;
    try { questions=generate(); }
    finally { activeOrder=null; }
    try {
      // Do not resurrect a preference switched off in another tab.
      if(localStorage.getItem(storageKey)===raw) write(decks);
    } catch {
      // Keep drawing in memory instead of replaying the stale saved set.
      saveFailed=true;
    }
    return questions;
  }

  // The same control can enable persistence, erase an order or clear a
  // damaged record. Never infer the user's intent from a newer tab's state.
  const actionFor=({blocked,invalid,decks})=>blocked?'blocked':invalid?'clear':decks?'erase':'enable';
  let shown='enable',pressed,lastTap;
  function render(message) {
    const state=read();
    const {blocked,decks,invalid}=state;
    shown=actionFor(state);
    button.disabled=!!blocked;
    button.textContent=invalid?'저장된 순서 지우기':decks?'끄고 순서 지우기':'순서 기억 켜기';
    status.textContent=message || (blocked?'이 브라우저는 저장을 막고 있어요. 이 창에서만 이어 가요.':
      invalid?'저장한 순서를 읽지 못했어요. 이 창에서만 이어 가요.':
      saveFailed?'이번 순서를 저장하지 못했어요. 이 창에서만 이어 가요.':
      decks?'켜짐 · 꺼도 반 이름과 모은 별, 스티커는 남아요.':'꺼짐 · 이 창에서만 이어 가요.');
  }
  function reset() {
    saveFailed=false;
    for(const key of courseDecks.keys()) if(eligible(key)) courseDecks.delete(key);
    render();
  }

  button.onpointerdown=()=>{pressed=shown;};
  button.onpointercancel=()=>{pressed=undefined;};
  button.onkeydown=e=>{
    if(e.key!=='Enter' && e.key!==' ')return;
    if(e.repeat){
      if(e.key==='Enter')e.preventDefault();
      return;
    }
    pressed=shown;
  };
  button.onclick=e=>{
    const intent=pressed??shown;
    pressed=undefined;
    // A second touch can land on the opposite action, even after reflow.
    // A fresh key press or assistive activation stays immediate.
    if(e.detail){
      const burst=lastTap!==undefined && e.timeStamp-lastTap<350;
      lastTap=e.timeStamp;
      if(burst)return;
    }
    const current=read();
    const {blocked,decks,invalid}=current;
    if(blocked) return render();
    if(intent!==shown || intent!==actionFor(current))
      return render('순서 기억 설정이 바뀌었어요. 버튼을 확인하고 다시 선택해 주세요.');
    try {
      if(decks || invalid){
        localStorage.removeItem(storageKey);
        reset();
      } else {
        write(new Map());
        saveFailed=false;
        render();
      }
    } catch {
      render(decks || invalid?'순서를 지우지 못했어요. 브라우저 설정을 확인해 주세요.':
        '기억을 켜지 못했어요. 이 창에서만 이어 가요.');
    }
  };
  settings.ontoggle=()=>{ if(settings.open) render(); };
  window.addEventListener('storage',event=>{
    if(event.key===null || event.key===storageKey && event.newValue===null) reset();
    else if(event.key===storageKey && settings.open) render();
  });
  return {draw, next:run=>draw(()=>courseQuestions(run),run)};
})();
