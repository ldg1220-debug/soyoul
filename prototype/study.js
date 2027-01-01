// Draw from an activity-specific deck. Across a refill, keep the entire
// previous round out when possible, or repeat its oldest items first.
// Only the guardian-enabled course generator supplies a persistent order.
let activeOrder = null;
const courseDecks = new Map();
const rangeOf = (n, start = 0) => Array.from({length: n}, (_, i) => i + start);
// Keep exact IDs for saved progress. When we refill, spread related IDs
// (for instance 3×4 and 4×3) apart without deleting any questions.
function spacedDeck(pool,group,prior,span) {
  const buckets=new Map(),recent=new Map();
  for(const id of shuffled(pool)){
    const k=group(id);
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(id);
  }
  prior.forEach((id,i)=>recent.set(group(id),i-prior.length));
  const result=[];
  const sizes=Array(pool.length+1).fill(0);
  for(const items of buckets.values()){
    sizes[items.length]++;
    // Draw a different member of this group first after a refill.
    items.sort((a,b)=>Number(prior.includes(b))-Number(prior.includes(a)));
  }
  let largest=pool.length;
  while(!sizes[largest])largest--;
  span=Math.min(span,Math.floor(pool.length/largest));
  while(buckets.size){
    // Only force a large group to the front when postponing it would
    // leave too few slots for the requested spacing. Otherwise draw freely.
    const urgent=(largest-1)*span+sizes[largest]>=pool.length-result.length;
    let best=[],score=-1;
    for(const [k,items] of buckets){
      const distance=Math.min(span,result.length-(recent.get(k)??-span));
      const rank=2*distance+Number(urgent && items.length===largest);
      if(rank>score){best=[];score=rank;}
      if(rank===score)best.push(k);
    }
    const key=best[Math.floor(Math.random()*best.length)];
    const items=buckets.get(key);
    recent.set(key,result.length);
    sizes[items.length]--;
    result.push(items.pop());
    sizes[items.length]++;
    if(!sizes[largest])largest--;
    if(!items.length)buckets.delete(key);
  }
  return result;
}

function takeQuestions(key, pool, count, group, span, remember) {
  return drawQuestions(key,pool,count,{group,span,remember});
}

// Reuse the latest assigned sets. No timeline, answers or new history.
function lastDraw(key,pool) {
  return activeOrder?.last(key,pool) ?? courseDecks.get(key)?.last ?? [];
}

function postPool(level) {
  return alphabet.flatMap(([,,word],i)=>level===0 || (level===1?word.length<=5:word.length>=5)?[i]:[]);
}

function recentEnglish(key) {
  const ids=new Set();
  for(const deck of ['abc-bank','post-0','post-1','post-2']){
    if(deck===key)continue;
    const pool=deck==='abc-bank'?rangeOf(alphabet.length):postPool(Number(deck.at(-1)));
    for(const i of lastDraw(deck,pool))ids.add(i);
  }
  return ids;
}

// Moving a repeated picture or equation must not put two identical answers
// together. Swap only if both new neighbours still respect the deck's spacing.
function deferGrouped(queue,at,prior,group,span,cost) {
  let best=at,score=cost(queue[at]);
  if(!score)return;
  const here=group(queue[at]);
  const fits=(slot,value,ignored)=>{
    for(let i=Math.max(-prior.length,slot-span+1);i<Math.min(queue.length,slot+span);i++){
      if(i===slot || i===ignored)continue;
      if(group(i<0?prior.at(i):queue[i])===value)return false;
    }
    return true;
  };
  for(let i=at+1;i<queue.length;i++){
    const id=queue[i];
    const candidate=cost(id);
    if(candidate>=score || prior.includes(id))continue;
    const there=group(id);
    if(here===there || (fits(at,there,i) && fits(i,here,at))) {
      best=i;
      score=candidate;
      if(!score)break;
    }
  }
  if(best!==at)[queue[best],queue[at]]=[queue[at],queue[best]];
}

function drawQuestions(key,pool,count,{group,span=count,remember=count,picked,previous,defer,related,penalty}) {
  if (count<1 || new Set(pool).size < count) throw Error('Too few questions for ' + key);
  const state=activeOrder?.restore(key,pool) || courseDecks.get(key) || {remaining:[],last:[]};
  // A restored queue can contain older, pending pictures followed by an
  // expansion. Honour that order through the first refill in this session.
  let keepOrder=picked && state.remaining.length && (courseDecks.get(key)?.keepOrder??true);
  const counts=picked && new Map();
  const chosen=[];
  const recent=new Map(state.last.map((id,i)=>[id,i+1]));
  while(chosen.length<count) {
    if(!state.remaining.length){
      keepOrder=false;
      const distinct=[...new Set(pool)];
      state.remaining=group ? spacedDeck(distinct,group,[...state.last,...chosen],span) : shuffled(distinct);
    }
    let best=-1, cost=Infinity;
    for (const [i,id] of state.remaining.entries()) {
      if(chosen.includes(id))continue;
      // After a level change, several pictures left in the word deck
      // can now ask for the same sound. Defer surplus copies, never skip
      // a word or move a recently seen picture ahead of an unseen one.
      let rank=4*(recent.get(id)||0);
      // Only reorder still-pending IDs. Exhausting this cycle takes priority.
      if((!group || picked) && defer?.has(id))rank++;
      if(penalty && !group)rank+=penalty(id,chosen,state.remaining);
      if(picked && !keepOrder){
        const answer=group(id);
        // With the same preceding sound, only every other slot starting
        // at the second position is available without a repetition.
        const limit=answer===previous?Math.floor(count/2):Math.ceil(count/2);
        if(counts.get(answer)>=limit)rank+=2;
      }
      if(rank<cost) {best=i;cost=rank;}
      if(!cost)break;
    }
    if (best<0)throw Error('Changing question pool for '+key);
    if(group && !picked && (defer?.size || related || penalty)){
      const used=related && new Set(chosen.map(related));
      const cost=id=>(used?.has(related(id))?2:0)+(defer?.has(id)?1:0)+(penalty?.(id,chosen,state.remaining)||0);
      deferGrouped(state.remaining,best,[...state.last,...chosen],group,span,cost);
    }
    const id=state.remaining.splice(best,1)[0];
    chosen.push(id);
    if(picked) {
      const answer=group(id);
      counts.set(answer,1+(counts.get(answer)||0));
      picked(id);
    }
  }
  if(picked)state.keepOrder=keepOrder;
  state.last=[...state.last.filter(id=>!chosen.includes(id)),...chosen].slice(-remember);
  courseDecks.set(key,state);
  activeOrder?.record(key,pool,state);
  return chosen;
}

// Four sets per difficulty. Keep two sets away from the start of a
// refill, including the cases where an older saved set spans a refill.
function bankDraw(id,level,pool,target) {
  const answer=i=>{
    const text=pool[i].answer;
    // A three is still a three, whether we count apples or ducks.
    if(/^\d+(개|송이|마리)?$/.test(text))return Number.parseInt(text,10);
    if(text==='넷')return 4;
    if(text==='●●')return 2;
    return text;
  };
  return takeQuestions(id+level,rangeOf(pool.length),target,
    reviewBank[id] ? answer : null, target, 2*(level+3));
}

function studyImage(id) {
  if (id >= 62) return themeImage(id-62);
  if (id < 12) return sticker(id);
  if (id >= 36) return letterImage(id-36);
  const index = id % 12;
  return `<span role="img" aria-label="${vocabulary.flat()[id]}" class="sticker ${id < 24 ? 'school' : 'world'}"
    style="background-position:${index%4*100/3}% ${Math.floor(index/4)*50}%"></span>`;
}

function optionsFor(answer, pool, size) {
  const others = shuffled([...new Set(pool)].filter(x => x !== answer));
  return shuffled([answer, ...others.slice(0, size - 1)]);
}

// Keep a correct choice out of the other questions' distractors. Reuse an
// option only when the pool is too small, avoiding neighbours first. For
// number work keep a nearby number to support meaningful comparisons.
function variedOptions(rows,pool,size,allow) {
  const reserved=new Set(rows.map(r=>r.answer));
  const used=new Map();
  let previous=[];
  for(const row of rows){
    const available=pool.filter(v=>v!==row.answer && (!allow || allow(row,v)));
    const choices=[row.answer];
    const numeric=typeof row.answer==='number';
    const rank=value=>Number(reserved.has(value))*100 + Number(previous.includes(value))*20 + (used.get(value)||0);
    const options=shuffled(available).sort((a,b)=>rank(a)-rank(b));
    if(numeric){
      const nearby=options.find(n=>Math.abs(n-row.answer)<=2);
      if(nearby!==undefined)choices.push(nearby);
    }
    for(const value of options){
      if(choices.length>=size)break;
      if(!choices.includes(value))choices.push(value);
    }
    for(const value of choices)used.set(value,1+(used.get(value)||0));
    previous=row.choices=shuffled(choices);
  }
  return rows;
}

function syllableClips(chars) {
  return Object.fromEntries(chars.map(c=>[c,'syllable-'+c.charCodeAt(0)]));
}

// Keep the entire drawn set, including every question's chosen syllable.
// Reorder only for display, before the distractors and buttons are placed.
function spaceLetters(rows,previous) {
  const queue=rows.slice();
  const counts=new Map();
  for(const {answer} of rows)counts.set(answer,1+(counts.get(answer)||0));
  const ordered=[];
  while(queue.length) {
    // When one answer fills every other place it must take the next slot.
    // Otherwise keep the original order as far as the spacing allows.
    let i=queue.findIndex(q=>counts.get(q.answer)>queue.length/2);
    if(i<0)i=queue.findIndex(q=>q.answer!==(ordered.at(-1)?.answer??previous));
    const row=queue.splice(i,1)[0];
    counts.set(row.answer,counts.get(row.answer)-1);
    ordered.push(row);
  }
  return ordered;
}

// When the word deck is shuffled, group by the actual upcoming jamo,
// not every jamo the word could have. Preparing a syllable queue must
// not use up a position. Only a word drawn for this round advances it.
function letterSlot(word,age,level,i,draw) {
  const slots=rangeOf(word.length).filter(n=>decompose(word[n])[level]);
  if(slots.length===1)return slots[0];
  const key='slot-'+age+level+'-'+i;
  if(draw)return takeQuestions(key,slots,1)[0];
  const state=activeOrder?.restore(key,slots)||courseDecks.get(key)||{remaining:[],last:[]};
  if(!state.remaining.length){
    state.remaining=shuffled(slots);
    courseDecks.set(key,state);
    activeOrder?.record(key,slots,state);
  }
  return state.remaining.find(n=>!state.last.includes(n))??state.remaining[0];
}

// Levels with the same source pictures share their order. Final consonant
// tasks use a smaller pool, so keep that cursor independent.
function wordDeck(id,age,level) {
  if(id==='abc')return 'abc-bank';
  if(id==='letters' && level===2)return id+age+level;
  return id+'-bank-'+age;
}
// Recover the last assigned sound from the same picture and syllable
// positions that already drive the optional saved order. No answer log.
function previousLetter(key,allowed,age,words) {
  const last=lastDraw(key,allowed);
  const level=last.length-3; // the shared deck draws 3 initials or 4 vowels
  if(level<0 || level>2)return;
  const i=last.at(-1),word=words[i];
  const slots=rangeOf(word.length).filter(n=>decompose(word[n])[level]);
  const index=slots.length===1?slots[0]:lastDraw('slot-'+age+level+'-'+i,slots).at(-1);
  if(index!==undefined)return decompose(word[index])[level];
}
function studyWords(id, age, level, target) {
  const bank = pictureWords[age];
  const words = bank.map(row=>row.word);
  const all=rangeOf(words.length);
  const key=wordDeck(id,age,level);
  const decks=new Map([
    [wordDeck('names',age,0),all],
    [wordDeck('train',age,0),all.filter(i=>words[i].length>1)],
    [wordDeck('letters',age,0),all],
    [wordDeck('letters',age,2),all.filter(i=>[...words[i]].some(c=>decompose(c)[2]))],
  ]);
  const allowed=decks.get(key);
  const defer=new Set();
  for(const [deck,pool] of decks)if(deck!==key){
    for(const i of lastDraw(deck,pool))defer.add(i);
  }
  const lettersPool=level===1?'ㅏㅓㅗㅜㅡㅣㅐㅔㅑㅕㅛㅠ':'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ';
  const nextLetter=i=>decompose(words[i][letterSlot(words[i],age,level,i,false)])[level];
  const previous=id==='letters'?previousLetter(key,allowed,age,words):undefined;
  const focus=new Map();
  const draw=id==='letters'?drawQuestions(key,allowed,target,{
    group:nextLetter,previous,defer,
    // Commit each position before a mid-round refill looks ahead again.
    picked:i=>focus.set(i,letterSlot(words[i],age,level,i,true))
  }):drawQuestions(key,allowed,target,{defer});
  // A spare tile must not give away a letter from another word in this round.
  const needed=new Set(draw.map(i=>words[i]).join(''));
  const spares=id==='train'?shuffled([...new Set(allowed.map(i=>words[i]).join(''))].filter(c=>!needed.has(c))):[];
  const rows=draw.map(i => {
    const {word,sound,image} = bank[i];
    const base = { image, sample: [sound], answer: word, label: word };
    if (id === 'names') {
      return { ...base, ask: 'names',
        clips: Object.fromEntries(bank.map(row=>[row.word,row.sound])),
        hint: word[0] + ' □'.repeat(word.length-1), hintAudio: [sound],
        explain: [...word].join(' · ') + ' → ' + word };
    }
    if (id === 'train') {
      const pieces = [...word];
      // Model, independent assembly, then selecting among spare syllables.
      const extra=Math.max(0,level+2-Math.min(3,pieces.length));
      const other=spares.splice(0,extra);
      const choices=shuffled([...pieces,...other]);
      return { ...base, ask:'load', help:'train', train:true, choices, clips:syllableClips(choices), intro:[sound],
        model: word, hint: pieces.join(' → '), hintAudio: [sound], explain: word + ' 완성!' };
    }
    const index=focus.get(i);
    const letters = decompose(word[index]).filter(Boolean);
    const answer = letters[level];
    const clips = Object.fromEntries([...(consonants+vowels)].map((c,j) => [c,'letter-'+j]));
    const split = letters.join(' + ') + ' = ' + word[index];
    return { ...base, ask: ['start','middle','end'][level], answer, intro: [sound], clips,
      focusIndex:index,focusChar:word[index],focusLabel:word+' 중 '+(index+1)+'번째 글자 '+word[index],
      focusWord: [...word].map((c,n)=> n === index ? '<mark>'+c+'</mark>' : c).join(''),
      hint: split,
      hintAudio: letters.map(c=>clips[c]), sample: [clips[answer], sound], explain: split };
  });
  if(id==='train')return rows;
  if(id==='names')return variedOptions(rows,words,level+2);
  const ordered=spaceLetters(rows,previous);
  // Keep the same IDs in their actual display order, including after a reload.
  const state=courseDecks.get(key);
  state.last=ordered.map(row=>draw[rows.indexOf(row)]);
  activeOrder?.record(key,allowed,state);
  return variedOptions(ordered,[...lettersPool],level+2);
}

// The same three numbers can give away the answer to a later question.
// Draw both operations together, keeping the original per-operation cursor IDs.
function drawSums(bank,level,target,startAdd) {
  const pool=rangeOf(bank.length);
  const familyOf=([n,b])=>n+'-'+Math.min(b,n-b);
  const family=bank.map(familyOf);
  const sibling=new Set();
  // "Up to 5" and "up to 10" overlap. The challenge uses totals 11–20.
  if(level<2) {
    const other=numberBank('sums',1-level);
    for(const add of [true,false])for(const i of lastDraw('sums'+(1-level)+add,rangeOf(other.length)))
      sibling.add(familyOf(other[i]));
  }
  const deck=[false,true].map(add=>{
    const key='sums'+level+add;
    const state=activeOrder?.restore(key,pool)||courseDecks.get(key)||{remaining:[],last:[]};
    return {key,state,ids:[],answer:bank.map(([n,b])=>add?n:n-b)};
  });
  const recent=new Set(deck.flatMap(({state})=>state.last.map(i=>family[i])));
  const used=new Set(),answers=new Set();
  // New sets at a given level always alternate starting signs. The last
  // generated answer can be recovered from the two existing cursors alone.
  const tail=deck[Number(target%2 ? !startAdd : startAdd)];
  const previous=tail.answer[tail.state.last.at(-1)];
  const result=[];
  for(let pos=0;pos<target;pos++){
    const add=(pos%2===0)===startAdd;
    const {state,ids,answer}=deck[Number(add)];
    if(!state.remaining.length)state.remaining=shuffled(pool);
    // Give large families enough space before the queue is exhausted.
    const sizes=new Map(),copies=new Map();
    for(const id of state.remaining){
      sizes.set(answer[id],(sizes.get(answer[id])||0)+1);
      copies.set(family[id],(copies.get(family[id])||0)+1);
    }
    const paired=[...copies.values()].filter(n=>n===2).length;
    let pick,best=Infinity;
    for(const [j,id] of state.remaining.entries()){
      if(ids.includes(id))continue;
      const f=family[id],n=answer[id];
      const repeated=state.last.includes(id) || add && [...state.last,...ids].some(i=>family[i]===f);
      const urgent=copies.get(f)>1 && state.remaining.length<=target+paired;
      const crowded=sizes.get(n)*target>=state.remaining.length*2;
      const score=Number(repeated)*1000 + Number(used.has(f))*200 +
        Number(answers.has(n))*100 + Number(recent.has(f))*50 + Number(state.remaining.length>target*2 && sibling.has(f))*35 +
        Number(!pos && n===previous)*20 - Number(urgent)*400 - Number(crowded)*10;
      if(score<best){best=score;pick=j;}
    }
    const [id]=state.remaining.splice(pick,1);
    ids.push(id);
    used.add(family[id]);
    answers.add(answer[id]);
    result.push(bank[id]);
  }
  for(const {key,state,ids} of deck){
    state.last=ids;
    courseDecks.set(key,state);
    activeOrder?.record(key,pool,state);
  }
  return result;
}

const numberBanks=new Map();
function numberBank(id,level) {
  const key=id+level;
  if(numberBanks.has(key))return numberBanks.get(key);
  const max=[5,10,20][level];
  const bank = [];
  if (id === 'count') {
    for (let n=1; n<=max; n++) bank.push([n,0]);
  } else if (id === 'compare') {
    const end = [9,20,99][level];
    for (let a=level===2?10:1; a<end; a++)
      for (let b=a+1;b<=Math.min(end,a+(level===2?20:7));b++)bank.push([a,b]);
  } else {
    for (let a=level===2?11:1; a<=max; a++)
      for (let b=1; b<=a; b++) bank.push([a,b]);
  }
  numberBanks.set(key,bank);
  return bank;
}

// Match the actual values, regardless of picture, button order or selected level.
function otherNumbers(id,level,bank) {
  const recent=new Set();
  for(const other of [0,1,2]){
    if(level===other)continue;
    const pool=numberBank(id,other);
    for(const i of lastDraw(id+other,rangeOf(pool.length)))recent.add(pool[i].join('-'));
  }
  const defer=new Set();
  if(recent.size)bank.forEach((pair,i)=>{if(recent.has(pair.join('-')))defer.add(i);});
  return defer;
}

function compareDraw(level,bank,ids,target,firstMore) {
  const key='compare'+level;
  const defer=otherNumbers('compare',level,bank);
  // In the first game the larger number is always the answer. Spread
  // equal maxima throughout the deck, including across a refill.
  const sharesNumber=(id,chosen)=>chosen.length && bank[id].some(v=>bank[chosen.at(-1)].includes(v)) ? .25 : 0;
  if(!level)return drawQuestions(key,ids,target,{defer,group:i=>bank[i][1],penalty:sharesNumber});
  const last=lastDraw(key,ids);
  const answer=(id,i)=>bank[id][Number(firstMore===(i%2===0))];
  // Larger/smaller alternates within a set and its first instruction flips
  // on the next draw, so the previous set began at the opposite parity.
  const previous=last.length?answer(last.at(-1),last.length):undefined;
  // At the end of a cycle, assigning the only pair that fits a later
  // smaller/larger slot too early can force a repeat. At most five pairs
  // remain here. Look ahead only in this last set, never across a refill.
  function fitsTail(pending,values){
    return !pending.length || pending.some((id,i)=>{
      const next=answer(id,values.length);
      return !values.includes(next) &&
        fitsTail(pending.filter((_,j)=>j!==i),[...values,next]);
    });
  }
  return drawQuestions(key,ids,target,{defer,penalty(id,chosen,pending){
    const n=chosen.length,value=answer(id,n);
    const before=n?answer(chosen.at(-1),n-1):previous;
    if(value===before)return 2;
    const values=chosen.map(answer);
    if(values.includes(value))return 1.5;
    if(pending.length+n<=target &&
      !fitsTail(pending.filter(i=>i!==id),[...values,value]))return .5;
    return sharesNumber(id,chosen);
  }});
}

function studyNumbers(id, age, level, target) {
  const max = [5,10,20][level];
  const pictures=[[0,6,7,9,11],[13,20,21,22,12],[31,33,32,35,34]][age];
  const numbers = rangeOf(max+1);
  const numberVoices = Object.fromEntries(rangeOf(100).map(n=>[n, 'num-'+n]));
  const bank=numberBank(id,level);
  const ids=rangeOf(bank.length);
  const startAdd=takeQuestions('first-op-'+id+level,[true,false],1)[0];
  const plus=i=>(i%2===0)===startAdd;
  // Separate decks let us alternate the two operations without discarding
  // unsampled expressions. Merely reversing the choices isn't a new problem.
  let selected;
  if(id==='sums') {
    selected=drawSums(bank,level,target,startAdd);
  } else if(id==='compare') {
    selected=compareDraw(level,bank,ids,target,startAdd).map(i=>shuffled(bank[i]));
  } else {
    const defer=otherNumbers(id,level,bank);
    selected=drawQuestions(id+level,ids,target,{defer}).map(i=>bank[i]);
  }
  const rows=selected.map(([a,b], i) => {
    const icon=takeQuestions('image-'+[age,id,level,a,b].join('-'),pictures,1)[0];
    const base = { clips: numberVoices, icon };
    if (id === 'compare') {
      const more = level === 0 || plus(i);
      const answer = more ? Math.max(a,b) : Math.min(a,b);
      const place = n=>`10씩 ${Math.floor(n/10)}묶음 · 낱개 ${n%10}개`;
      const row = n=>n+'　'+'●'.repeat(n);
      const hint = level === 0 ? [row(a),row(b)] : [a+' → '+place(a),b+' → '+place(b)];
      return { ...base, ask: more?'more':'less', answer, choices:[a,b], intro:[numberVoices[a],numberVoices[b]],
        hint: hint.join('\n'), help:level===0?'one':'compare', sample:[numberVoices[answer]],
        explain:`${Math.max(a,b)} > ${Math.min(a,b)}　·　${more?'큰':'작은'} 수는 ${answer}` };
    }
    const count = id === 'count';
    const add = !count && plus(i);
    const first = add ? a-b : a;
    const answer = add || count ? a : a-b;
    const ask = count ? 'count' : add ? 'plus' : 'minus';
    const sum = first+(add?' + ':' − ')+b;
    const columns=count?takeQuestions('shape-'+level+'-'+a,[3,4,5],1)[0]:5;
    return { ...base, ask, answer, columns,
      counters: a, crossed: add ? 0 : b, divide: first, equation: count ? '' : sum+' = ?',
      intro: count ? [] : [numberVoices[first],'op-'+ask,numberVoices[b]],
      hint: courseLines['hint-'+ask], sample:[numberVoices[answer]],
      explain: count ? '모두 '+answer+'개예요.' : sum+' = '+answer };
  });
  return id==='compare'?rows:variedOptions(rows,id==='count'?numbers.slice(1):numbers,level+2);
}

// Keep answers unpredictable without letting one tap position solve a round.
// Never change the order of the questions or the associated spoken options.
function spreadChoices(rows) {
  const used=[];
  let streak=0,prev=-1;
  for(const row of rows){
    // For two syllables both orders must be possible. Always scrambling
    // a two-tile word made every answer a right-to-left tap.
    const answers=row.choices;
    const at=answers.indexOf(row.train?row.model[0]:row.answer);
    if(at<0 || answers.length<2)continue;
    const limit=Math.ceil(rows.length/2);
    const allowed=rangeOf(answers.length).filter(i=>(used[i]||0)<limit && !(prev===i && streak>=2));
    let pick=at;
    if(allowed.length && !allowed.includes(pick)){
      pick=allowed[Math.floor(Math.random()*allowed.length)];
      [answers[at],answers[pick]]=[answers[pick],answers[at]];
    }
    if(row.train && answers.length>2 && answers.slice(0,row.model.length).join('')===row.model) {
      const swap=answers.findIndex((c,i)=>i>1 && c!==answers[1]);
      if(swap>1)[answers[swap],answers[1]]=[answers[1],answers[swap]];
    }
    if(row.ask==='more'||row.ask==='less'){
      row.intro=answers.map(n=>row.clips[n]);
      const lines=row.hint.split('\n');
      row.hint=answers.map(n=>lines.find(text=>parseInt(text,10)===n)).join('\n');
    }
    used[pick]=(used[pick]||0)+1;
    streak=prev===pick?streak+1:1;
    prev=pick;
  }
  return rows;
}
function courseQuestions(run) {
  return spreadChoices(makeCourseQuestions(run));
}
function makeCourseQuestions(run) {
  if (run.item.pondPage!==undefined) return pondLesson(run);
  const { item:{id}, level, age, target } = run;
  if (readingSets[id]) return passageQuestions(run);
  if (id==='times'||id==='shareMath') return factQuestions(run);
  if (reviewBank[id]) {
    const pool = reviewBank[id][level];
    return bankDraw(id,level,pool,target).map(i=>{
      const r = pool[i];
      const line = [id,level,i].join('-');
      return { line, prompt:r.question, image:r.art, answer:r.answer,
        icon:r.icon, counters:r.counters, crossed:r.crossed || 0, divide:r.divide ?? r.counters, twoColors:r.twoColors,
        picture:r.picture, wallet:r.wallet, clips:Object.fromEntries(r.choices.map(text=>[text,choiceAudio.get(text)])),
        choices:optionsFor(r.answer,r.choices,level+2), help:'bank', hint:r.explanation,
        hintAudio:['why-'+line], explain:r.explanation, sample:['why-'+line] };
    });
  }
  if (id === 'abc') {
    const options=alphabet.map(r=>level<2?r[0].toLowerCase():r[3]);
    const pictures=new Map(pictureWords.flat().map(r=>[r.word,r]));
    const clips=Object.fromEntries(options.map((v,i)=>[v,level===2?pictures.get(v).sound:'alphabet-'+i]));
    const key=wordDeck(id,age,level);
    const rows=drawQuestions(key,rangeOf(alphabet.length),target,{
      group:i=>alphabet[i][2].slice(1),span:10,defer:recentEnglish(key)
    }).map(i=>{
      const [upper,name,word,meaning] = alphabet[i];
      const lower = upper.toLowerCase();
      const answer = [lower,lower,meaning][level];
      const model = [upper,'□'+word.slice(1),word][level];
      const text = `${upper} ${lower} · ${name}\n${word} · ${meaning}`;
      const sample = ['alphabet-'+i, 'english-'+i];
      return {ask:['upper','abc','meaning'][level], answer, alphabetIndex:i, english:model, meaning:level===1?meaning:'', help:'abc', hint:text, hintAudio:sample,
        sample, explain:text, intro:[sample[level===0?0:1]],
        image:level===1?pictures.get(meaning).image:undefined, lang:level<2?'en':'ko', clips };
    });
    // Both cat and hat fit □at. Keep a second taught word out of the choices.
    const taught=new Set(alphabet.map(row=>row[2]));
    return variedOptions(rows,options,level+2,
      (row,c)=>level!==1 || !taught.has(c+row.english.slice(1)));
  }
  return run.item.mode === 'math' ? studyNumbers(id,age,level,target) : studyWords(id,age,level,target);
}

function counterMarkup(row) {
  const columns=row.columns||5;
  const name=row.icon<36?vocabulary.flat()[row.icon]:alphabet[row.icon-36][3];
  // Describe where a picture is. Its counting order only exists once
  // the child chooses it, and can be different from reading order.
  const tiles=rangeOf(row.counters).map(i=>{
    const crossed=i>=row.counters-(row.crossed||0),added=!crossed && i>=row.divide;
    const color=row.twoColors?(added?'파란 ':'빨간 '):'';
    const action=crossed?'뺀 ':added?'더한 ':'';
    const label=`${action}${color}${name}, ${Math.floor(i/columns)+1}줄 ${i%columns+1}칸`;
    return `<button class="counter ${crossed?'removed':added?'added':''}" aria-label="${label}"
      ${crossed?'disabled':'aria-pressed="false"'}>${studyImage(row.icon)}<b></b></button>`;
  });
  return `<div class="count-work" role="group" aria-label="그림 세기">
    <div style="--count-cols:${columns}" class="counter-grid ${row.twoColors?'balloons':''}">${tiles.join('')}</div>
    <div class="count-tools">
      <button class="pill count-step">${icon('tap')}하나씩 세기</button>
      <span class="count-total" role="status" aria-atomic="true">센 수 <b>0</b></span>
      <button class="pill count-back" disabled>${icon('replay')}되돌리기</button>
    </div></div>`;
}

function bindCounters(area,run,next){
  const tiles=[...area.querySelectorAll('.counter:not(:disabled)')];
  const step=area.querySelector('.count-step');
  const undo=area.querySelector('.count-back');
  const total=area.querySelector('.count-total b');
  const order=[];
  const labels=new Map(tiles.map(b=>[b,b.getAttribute('aria-label')]));
  function update(){
    const n=order.length;
    total.textContent=n;
    step.setAttribute('aria-disabled',String(n===tiles.length));
    undo.disabled=!n;
    area.querySelector('.counter.last-counted')?.classList.remove('last-counted');
    order.at(-1)?.classList.add('last-counted');
  }
  function count(tile){
    if(!tile || !next.hidden || order.includes(tile))return;
    run.started=true;
    order.push(tile);
    tile.setAttribute('aria-pressed','true');
    tile.setAttribute('aria-label',labels.get(tile)+', '+order.length+'번째로 셌어요');
    tile.querySelector('b').textContent=order.length;
    update();
    speak(['count-'+order.length]);
  }
  tiles.forEach(b=>b.onclick=()=>count(b));
  step.onclick=()=>count(tiles.find(b=>!order.includes(b)));
  undo.onclick=e=>{
    if(!next.hidden || !order.length)return;
    const tile=order.pop();
    tile.setAttribute('aria-pressed','false');
    tile.setAttribute('aria-label',labels.get(tile));
    tile.querySelector('b').textContent='';
    update();
    if(!e.detail && !order.length)step.focus({preventScroll:true});
    speak([order.length?'count-'+order.length:'num-0']);
  };
  update();
  // Lock the model on a solved question without changing the child's count.
  return ()=>area.querySelectorAll('.count-work button').forEach(b=>b.disabled=true);
}

// Place both sets in the same fixed grid. Pairing keeps the objects in
// place so an unpaired item can be identified without relying on colour.
function comparisonTrays(choices,age,level){
  const item=[0,13,7][age],name=vocabulary.flat()[item];
  const picture=studyImage(item);
  const places=(n,tens)=>{
    const count=tens?Math.floor(n/10):n%10;
    const max=Math.max(...choices.map(v=>tens?Math.floor(v/10):v%10));
    const cells=rangeOf(count).map(i=>`<span class="match-object" data-pair="${i+1}">
      ${tens?'<b>10</b>':picture}</span>`).join('');
    return `<div class="match-place ${tens?'tens':'ones'}"
      style="--rows:${Math.max(1,Math.ceil(max/3))};--wide-rows:${Math.max(1,Math.ceil(max/5))}">
      ${cells||'<span class="match-zero">0</span>'}</div>`;
  };
  return `<div class="match-trays ${level?'place-values':'single-units'}">
    ${choices.map((n,i)=>{
      const desc=level?`10개씩 ${Math.floor(n/10)}묶음, 낱개 ${n%10}개`:n+'개';
      return `<div role="img" class="match-tray" aria-label="${i?'오른쪽':'왼쪽'} ${name} ${desc}">
        ${level?places(n,true):''}${places(n,false)}</div>`;
    }).join('')}</div>`;
}

function markCompared(trays,place,limit,showRest){
  for(const el of trays.querySelectorAll('.'+place+' .match-object')){
    const paired=Number(el.dataset.pair)<=limit;
    el.classList.toggle('paired',paired);
    el.classList.toggle('left-over',!paired && showRest);
  }
}

function bindComparison(area,run,row){
  const trays=area.querySelector('.match-trays');
  const button=area.querySelector('.pair-step');
  const status=area.querySelector('.pair-note');
  const tens=row.choices.map(n=>Math.floor(n/10)),ones=row.choices.map(n=>n%10);
  let phase=run.level?'tens':'one',pairs=0;
  const label=()=>{
    const names={tens:'묶음 비교',ones:'낱개 비교',one:'하나씩 짝짓기',again:'다시 보기'};
    button.innerHTML=icon(phase==='again'?'replay':'tap')+names[phase];
  };
  const mark=(place,limit)=>markCompared(trays,place,limit,phase==='again');
  label();
  button.onclick=()=>{
    if(phase==='again'){
      stopAudio();
      phase=run.level?'tens':'one';
      pairs=0;
      mark('ones',0);
      mark('tens',0);
      trays.classList.remove('compared-tens','compared-ones');
      status.textContent='';
    }else{
      run.started=true;
      run.review.add(row);
      if(phase==='one'){
        pairs++;
        if(pairs===Math.min(...ones))phase='again';
        mark('ones',pairs);
        status.textContent=pairs+'쌍'+(phase==='again'?' · '+Math.abs(ones[1]-ones[0])+'개 남아요':'');
        speak(['count-'+pairs]);
      }else{
        const place=phase;
        const values=place==='tens'?tens:ones;
        const same=values[0]===values[1];
        phase=same?'ones':'again';
        trays.classList.add('compared-'+place);
        mark(place,Math.min(...values));
        // For 19 and 20 it is the number of tens, not the difference
        // between the two quantities, that is being compared.
        const unit=place==='tens'?'묶음':'개';
        status.textContent=same?'묶음 수가 같아요':values.map(n=>n+unit).join('  ·  ');
        speak(same?['hint-compare']:values.map(n=>'num-'+n));
      }
    }
    label();
  };
  return ()=>{button.hidden=true;status.textContent='';};
}

function playCourse(run, practice) {
  const questions = practice || questionOrder.next(run);
  run.review = new Set();
  run.practice = !!practice;
  function round() {
    const row = questions[run.count];
    const prompt = row.prompt || courseLines['ask-'+row.ask];
    const line = row.line || 'ask-'+row.ask;
    const {area, status, next, feedback} = gameBoard(run, line, prompt);
    const screen = area.closest('.game');
    screen.classList.add('study');
    if (['times','train','sums','shareMath'].includes(run.item.id)) mountRide(run,area);
    if (row.step) {
      screen.classList.add('pond-study');
      screen.querySelector('.goal-label').textContent=row.step;
    }
    const audio = row.passage?[...row.intro,line]:[line,...(row.intro || [])];
    const replay = screen.querySelector('.prompt .listen');
    replay.onclick = () => speak(audio,replay);
    const answers = row.choices;
    const bank = !!reviewBank[run.item.id] || !!row.passage;
    const art = row.image === undefined ? [] : [row.image].flat();
    const freight=run.item.id==='sums';
    const comparing=run.item.id==='compare';
    const show = row.train && run.level === 0;
    area.innerHTML = `
      ${row.passage?`<div class="passage" data-line="${row.intro[0]}"><span lang="${row.lang}">${row.passage}</span>
        ${listen(row.intro[0],'글만 다시')}</div>`:''}
      ${row.pondPage!==undefined ? pondPicture(row.pondPage) : ''}
      ${art.length ? `<div class="objects ${art.length>1?'many':''}">${art.map(studyImage).join('')}</div>` : ''}
      ${row.focusChar ? syllableStrip(row) : row.focusWord ? `<div class="focus-word" ${row.focusLabel?`role="img" aria-label="${row.focusLabel}"`:''}>${row.focusWord}</div>` : ''}
      ${row.english ? `<div class="focus-word" lang="en">${row.english}</div>` : ''}
      ${row.meaning ? `<div class="translation">${row.meaning}</div>` : ''}
      ${row.equation ? `<div class="equation">${row.equation}</div>` : ''}
      ${row.counters ? counterMarkup(row) : ''}
      ${row.groups ? factTools(row) : ''}
      ${row.picture ? mathPicture(row.picture) : ''}
      ${row.train ? `<div class="carriages" role="group" aria-label="낱말 기차">${[...row.model].map(c=>`<span>${show?c:'·'}</span>`).join('')}</div>` : ''}
      ${comparing?comparisonTrays(answers,run.age,run.level):''}
      <div class="answers ${row.train?'train':''} ${answers.every(x=>String(x).length<=2)?'compact':''}">
        ${answers.map((option,i)=>`<div class="answer-wrap" data-line="${row.clips?.[option] || ''}">
          <button class="pick answer"><span lang="${row.lang||'ko'}">${option}</span></button>
          ${row.clips ? listen(row.clips[option],String(option)) : ''}
        </div>`).join('')}
      </div>
      <div class="study-tools">
        ${comparing?'<button class="pill pair-step"></button>':''}
        ${freight?`<button class="pill open-freight" aria-haspopup="dialog">${icon('picture')}그림 기차</button>`:''}
        ${row.focusChar && row.label.length>1 ? soundWordButton() : ''}
        ${row.a && !row.groups ? groupButton() : ''}
        ${row.wallet?`<button class="pill money-help" aria-haspopup="dialog">${purseArt()}놀이 지갑</button>`:''}
        <button class="pill clue">${icon('help')}${bank?'풀이 보기':'힌트 보기'}</button>
      </div>
      ${comparing?'<div class="pair-note" role="status" aria-atomic="true"></div>':''}
      <div class="explain" hidden><span></span><button class="listen" aria-label="설명 다시 듣기">${icon('sound')}</button></div>`;
    const lockComparison=comparing?bindComparison(area,run,row):null;
    const lift=area.querySelector('.open-freight');
    if(lift){
      const session={moved:0};
      lift.onclick=()=>{
        lift.classList.remove('suggest-help');
        if(next.hidden){
          run.started=true;
          run.review.add(row);
        }
        session.solved=!next.hidden;
        openFreight(lift,row,run.level,session);
      };
    }
    if(row.focusChar) bindSyllableStrip(area,row);
    if(row.groups) bindFactTools(area,row,run,next);
    const groups=area.querySelector('.show-bundles');
    if(groups)groups.onclick=()=>{
      if(next.hidden){
        run.started=true;
        run.review.add(row);
      }
      openGroups(groups,{age:run.age,width:row.divide?row.b:row.a,lines:row.divide?row.a:row.b,
        divide:row.divide,remainder:row.r,expression:row.equation});
    };
    if(row.picture) bindMathPicture(area,row.picture,run,next);
    if(row.wallet){
      const wallet=area.querySelector('.money-help');
      const session={...row.wallet,voice:line};
      wallet.onclick=()=>{
        if(next.hidden){
          run.started=true;
          run.review.add(row);
        }
        openWallet(wallet,run.level,session);
      };
    }
    if(row.passage){
      screen.classList.add('with-passage');
      const read=area.querySelector('.passage .listen');
      read.onclick=()=>speak(row.intro,read);
    }
    const picks = [...area.querySelectorAll('.answer')];
    const markCarriages=row.train?bindCarriages(area,picks):null;
    const hint = area.querySelector('.clue');
    const note = area.querySelector('.explain');
    const repeat = note.querySelector('button');
    const help = ['hint-'+(row.help || row.ask),...(row.hintAudio || [])];
    function explain(solution) {
      note.hidden = false;
      note.querySelector('span').textContent = solution ? row.explain : row.hint;
      if(row.focusChar)showLetterParts(note,row,run.level);
      const clips = solution ? row.sample : help;
      repeat.dataset.listen = '설명 다시 듣기';
      repeat.onclick = () => speak(clips, repeat);
    }
    hint.setAttribute('aria-expanded','false');
    hint.onclick = () => {
      hint.classList.remove('suggest-help');
      if (!note.hidden) {
        note.hidden = true;
        stopAudio();
      } else {
        run.review.add(row);
        explain(false);
        speak(help);
        note.scrollIntoView({block:'nearest'});
      }
      hint.setAttribute('aria-expanded',!note.hidden);
      hint.innerHTML = icon('help') + (bank?'풀이':'힌트')+(note.hidden?' 보기':' 닫기');
    };
    area.querySelectorAll('.answer-wrap .listen').forEach(b=>{
      b.onclick=()=>speak([b.dataset.play], b);
    });
    const lockCounters=row.counters?bindCounters(area,run,next):null;
    let placed = 0;
    let retries = 0;
    picks.forEach((b,i)=>{
      b.onclick=()=>{
        if (b.disabled || !next.hidden) return;
        area.querySelector('.try')?.classList.remove('try');
        if (answers[i] !== (row.train?row.model[placed]:row.answer)) {
          b.classList.add('try');
          run.review.add(row);
          feedback(false);
          if (++retries>=2 && note.hidden) {
            (lift||hint).classList.add('suggest-help');
            status.textContent = lift ? freightLines['freight-hint'] : bank ? '풀이를 볼 수도 있어요.' : '힌트를 볼 수도 있어요.';
            if(lift)speak(['freight-hint']);
          }
          return;
        }
        retries = 0;
        hint.classList.remove('suggest-help');
        if (row.train) {
          const slot = area.querySelectorAll('.carriages span')[placed++];
          slot.textContent = answers[i];
          slot.classList.add('filled');
          markCarriages();
          b.disabled = true;
          status.textContent = '';
          stopAudio();
          if (placed < row.model.length) {
            status.textContent=answers[i]+' · '+placed+'칸을 채웠어요.';
            moveRide(run,placed/row.model.length);
            return;
          }
        }
        b.classList.add('found');
        picks.forEach(btn=>btn.disabled=true);
        lockCounters?.();
        lockComparison?.();
        if(row.picture?.quarters)area.querySelectorAll('.pizza-tool button').forEach(b=>b.disabled=true);
        lift?.classList.remove('suggest-help');
        hint.hidden = true;
        explain(true);
        moveRide(run,1);
        const id=run.item.id;
        const letter=id==='abc'?row.english[0]==='□'?row.answer.toUpperCase():row.english[0]:
          id==='letters'?row.answer:id==='names'||id==='train'?decompose(row.label[0])[0]:null;
        if(letter){
          const english=id==='abc';
          const index=row.alphabetIndex;
          const word=english?alphabet[index][2]:row.label;
          if(english){
            if(row.ask==='abc')area.querySelector('.focus-word').textContent=word;
            solvedEnglish(note,index);
          }
          const links=document.createElement('div');
          links.className='writing-links';
          const link=(kind,label,action)=>{
            const b=document.createElement('button');
            b.className='pill '+kind;
            b.innerHTML=icon('edit')+label;
            b.onclick=()=>action(b);
            links.append(b);
          };
          if(sketchPaths[letter])link('trace-letter',letter+' 따라 쓰기',b=>practiceWriting(run.age,letter,b));
          link('trace-word','낱말 쓰기',b=>openNotebook(run.age,english?'en':'ko',word,b));
          note.after(links);
        }
        feedback(true,'correct',row.sample);
      };
    });
    next.onclick=()=>run.won ? finishActivity(run) : round();
    speak([...(run.count?[]:['level-'+run.level]),...audio]);
  }
  round();
}

// Describe only actions the app can observe. No persistent child history.
function subjectIdea(item, level) {
  const tips = {
    pondWords: '책 속 그림 하나를 정하고 소리 내어 이름을 불러 보세요. 종이에 한 글자씩 적은 뒤 섞어서 아이와 나란히 놓아 보세요.',
    picnic: '두 사람이 종이 조각을 간식처럼 가져와요. 한데 모아 센 뒤 하나씩 나눠 주고 몇 개가 남았는지 함께 확인해요.',
    names: '주변 물건 두 개를 가리키고 이름을 들려주세요. 아이가 원하는 물건을 눈길이나 손으로 골라도 좋아요.',
    train: '아이와 고른 물건 이름을 한 글자씩 종이에 써요. 순서를 섞고 나란히 놓아 보세요.',
    letters: '‘한 글자씩’을 누르면 글자 소리를 차례로 듣고 낱말을 통째로 들어요. 글자를 하나만 눌러도 돼요. ' +
      ['종이에 ‘나비’와 ‘나무’를 써요. 두 낱말이 어떤 자음으로 시작하는지 함께 짚어 보세요.',
      '‘나’와 ‘너’를 써서 서로 다른 모음을 짚어 보세요.', '‘가’ 아래에 ㅇ을 붙여 ‘강’을 만들어요. 아래에 붙은 받침을 함께 찾아보세요.'][level],
    usage: '집에서 물건 하나를 정하고 특징을 말해 주세요. 아이가 가리켜 맞히면 역할을 바꿔 봐요.',
    count: '수건을 한 장씩 접어 옆으로 옮기며 세어 보세요. 자리를 바꿔도 몇 장일까요?',
    compare: '양말을 두 무더기로 나누고 하나씩 짝지어 보세요. 어느 쪽에 더 남는지 짚어도 좋아요.',
    sums: '손가락 세 개를 펴고 두 개를 더 펴요. 한 개를 접으면 몇 개가 남을까요?',
    quiz: '동그라미와 세모를 번갈아 그려요. 다음에 올 모양을 손으로 그리거나 가리켜 봐요.',
    problem: '가게 놀이를 해요. 종이로 만든 동전 다섯 개로 세 개짜리 간식을 사면 몇 개가 남을까요?',
    times: '같은 수의 블록을 두 줄로 놓아요. 줄을 한 줄 더 만들면 몇 개가 늘어나는지 살펴보세요.',
    shareMath: '연필을 두 통에 하나씩 번갈아 넣어 보세요. 똑같이 나누고 남는 연필이 있는지 확인해요.',
    reading: '이야기에서 마음에 드는 한 줄을 가리키고, 그 줄을 고른 까닭을 말이나 그림으로 나눠 보세요.',
    talkEn: '한 사람이 영어로 인사하고 다른 사람은 손을 흔들거나 말로 답해 보세요. 역할을 바꾸어도 좋아요.',
    abc: '종이에 A와 a를 쓰고 둘을 선으로 이어요. 주변 포장지에서 같은 글자를 찾아보세요.',
  };
  return tips[item.id];
}

function familyNote({item, level, review, target, practice}) {
  return `<details class="family-note">
    <summary>함께하는 어른께</summary>
    <p>${practice?'이번 복습':'이번 활동'}에서 ${target}문제를 마쳤어요. ${review.size?
      `그중 ${review.size}문제에서 다시 고르거나 힌트 또는 풀이를 열었어요.`:
      '모두 첫 시도에 힌트나 풀이를 열지 않고 골랐어요.'}</p>
    <p><strong>화면을 끄고 함께 해 봐요</strong>${subjectIdea(item, level)}</p>
    <small>이번 화면에서만 볼 수 있어요. 듣기와 그림 세기도 자유롭게 이용해요.</small>
  </details>`;
}
