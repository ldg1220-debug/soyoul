// Keep the first four messages in the same places in every room. A choice is
// visible only while its card is open. Nothing is saved, graded or sent.
const messageCards = [
  ['stop', '그만해 줘.'],
  ['help', '도와줘.'],
  ['rest', '쉬고 싶어.'],
  ['wait', '기다려 줘.'],
  ['quiet', '소리가 너무 커.'],
  ['no', '만지지 말아 줘.'],
  ['ball', '같이 놀고 싶어.'],
  ['heart', '고마워.'],
  ['ask', '다시 말해 줄래?'],
  ['wave', '나중에 이야기하자.'],
  ['pencil', '글로 쓰고 싶어.'],
  ['teacher', '선생님께 같이 가 줘.'],
];
const expressLines = Object.fromEntries(messageCards.map(([,line],i)=>['express-'+i,line]));
expressLines['express-how']='마음에 드는 그림을 눌러요. 큰 카드를 옆 사람에게 보여 줘요. 소리로 전하려면 말하기를 눌러요.';

function messageEntry() {
  return `<button class="express-entry" aria-haspopup="dialog">
    ${forestCue('heart')}<span>내 마음 카드<small>그림으로 말해요</small></span>${icon('next')}</button>`;
}

function openMessages(source) {
  // Direct click handlers receive an event. The two-cover chooser passes its button.
  const trigger=source.currentTarget || source;
  stopAudio();
  const panel=document.querySelector('#express');
  const content=panel.querySelector('.express-body');
  const initial=filters.age==='little'?4:[6,8,12][filters.age];
  let limit=initial;
  const protect=replacementTapGuard();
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
  function leave() {
    window.removeEventListener('resize',revealFocus);
    stopAudio();
    panel.oncancel=null;
    panel.querySelector('.close-express').onclick=null;
    panel.close();
    content.removeEventListener('click',protect,true);
    content.replaceChildren();
    restoreControl(trigger);
  }
  function show(html,focus) {
    stopAudio();
    content.innerHTML=html+'<div class="message-status" role="status"></div>';
    panel.scrollTop=0;
    if (focus) content.querySelector(focus).focus();
  }
  function face(index) {
    const [cue,line]=messageCards[index];
    return forestCue(cue)+`<span>${line}</span>`;
  }
  function grid(index,first) {
    const adding=first!==undefined;
    const intro=adding?`<div class="first-message" tabindex="-1">
        ${face(first)}<button class="pill keep-one">한 장만</button>
      </div><p class="pick-second">이어 보여 줄 그림을 골라요.</p>`:
      `<p>그림을 눌러 보여 줘요. ${listen('express-how','카드 쓰는 법')}</p>`;
    // Keep the same grid when adding a message. Only the first card is taken.
    show(`${intro}<div class="express-grid">
      ${messageCards.slice(0,limit).map((_,i)=>`<button data-message="${i}" ${i===first?'disabled':''}>
        ${face(i)}</button>`).join('')}</div>
      ${limit<messageCards.length?`<button class="pill more-messages">${icon('all')}카드 더 보기</button>`:''}`,
      index!==undefined?`[data-message="${index}"]`:adding?'.first-message':null);
    if(adding)content.querySelector('.keep-one').onclick=()=>choose(first);
    else {
      const guide=content.querySelector('.listen');
      guide.onclick=()=>speak(['express-how'],guide);
    }
    content.querySelectorAll('[data-message]').forEach(b=>b.onclick=()=>{
      const n=Number(b.dataset.message);
      if(adding)choose(first,n);
      else choose(n);
    });
    const more=content.querySelector('.more-messages');
    if (more) more.onclick=()=>{
      const start=limit;
      limit=Math.min(limit+4,messageCards.length);
      grid(start,first);
    };
  }
  function choose(first,second) {
    const paired=second!==undefined;
    const indices=paired?[first,second]:[first];
    const lines=indices.map(i=>'express-'+i);
    const label=indices.map(i=>messageCards[i][1]).join(' ');
    const cards=indices.map((i,n)=>`<div class="big-message" data-line="${lines[n]}">${face(i)}</div>`);
    // Only an explicit press on the speech control may voice either message.
    show(`<div class="message-strip${paired?' paired':''}" role="group" tabindex="-1" aria-label="${label}">
        ${cards.join(icon('next'))}
      </div>
      <div class="express-controls">
        <button class="primary read" data-label="말하기" data-play="${lines.join(' ')}"
          data-listen="${label} 말하기" aria-label="${label} 말하기">${icon('sound')}말하기</button>
        <button class="secondary pick-again">${icon('all')}다른 카드</button>
      </div>
      <div class="message-tools">
        ${paired?`<button class="pill keep-one">${icon('replay')}한 장만</button>`:''}
        <button class="pill add-message">${icon(paired?'edit':'picture')}${paired?'둘째 바꾸기':'한 장 더'}</button>
      </div>`,'.message-strip');
    const read=content.querySelector('.read');
    const targets=[...content.querySelectorAll('.big-message')];
    read.onclick=()=>speak(lines,read,false,targets);
    content.querySelector('.pick-again').onclick=()=>grid(first);
    content.querySelector('.add-message').onclick=()=>grid(second,first);
    if(paired)content.querySelector('.keep-one').onclick=()=>choose(first);
  }
  panel.oncancel=e=>{ e.preventDefault();leave(); };
  panel.querySelector('.close-express').onclick=leave;
  content.addEventListener('click',protect,true);
  grid();
  panel.showModal();
  window.addEventListener('resize',revealFocus);
}
