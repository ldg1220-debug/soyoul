function replacementTapGuard(changed=()=>true,identity=button=>button) {
  // Keep a burst from activating another control that appears under the finger.
  let lastTap;
  function guardTap(e) {
    const button=e.target.closest('button');
    if(!e.detail || !button) return;
    // A page turn can reuse a button for a new action, or rebuild it
    // for the same action. Snapshot its identity before the click runs.
    const key=identity(button);
    if(lastTap && lastTap.key!==key && e.timeStamp-lastTap.time<350 &&
      Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<24 && changed(lastTap.button,button)) {
      // Keep the original button and position as the anchor. A burst can
      // outlast 350 ms, so require a quiet interval after the last contact.
      lastTap.time=e.timeStamp;
      e.stopPropagation();
      return lastTap.button;
    }
    lastTap={button,key,time:e.timeStamp,x:e.clientX,y:e.clientY};
  }
  return guardTap;
}

// Focus moves between the opener and Close while Enter can still be held.
// Reuse one listener on both sides, including after reopening a sheet.
function preventTalkRepeat(event) {
  if(event.key==='Enter' && event.repeat)event.preventDefault();
}

// The follow-up is a close-up of what happened to the object in the scene.
// No portraits are substituted, mirrored or stretched.
function football(x,y,k) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><circle r="28" fill="#fffdfa" stroke="#374861" stroke-width="2.4"/>
    <g fill="#334663"><path d="M0-11 11-3 7 9H-7L-11-3Z"/>
      ${rangeOf(5).map(i=>`<g transform="rotate(${i*72})"><path d="M-9-26Q0-30 9-26L7-21 0-18-7-21Z"/>
        <path d="M0-10V-20M7-21 18-17" stroke="#334663" stroke-width="1.8"/></g>`).join('')}</g></g>`;
}

function talkCrayon(x,y,color) {
  return `<g transform="translate(${x} ${y})" stroke="#875132" stroke-width="2" stroke-linejoin="round">
    <path d="M-6 13V-19Q0-22 6-19V13L0 25Z" fill="${color}"/>
    <path d="M-6 13 0 22 6 13Z" fill="#ffe2b5"/><path d="M-2-16V9" stroke="#fff" opacity=".5"/></g>`;
}

function drawingDesk(waiting,other) {
  const pencil=(x,y,color)=>`<g transform="translate(${x} ${y}) rotate(36) scale(2.5)">${talkCrayon(0,0,color)}</g>`;
  return `<path fill="#ffd7a5" d="M0 0H360V210H0Z"/><path stroke="#efb887" d="M0 50H360M0 140H360" stroke-width="3"/>
    <g transform="rotate(-6 210 103)"><rect x="87" y="20" width="218" height="172" rx="8" fill="#df9975"/>
      <rect x="84" y="15" width="218" height="172" rx="8" fill="#fffefa"/>
      <path d="M103 161q59-31 97 0t87-2" fill="none" stroke="#8ad18b" stroke-width="8" stroke-linecap="round"/>
      ${stageFlower(183,111,1.4,other?'#7ca9f4':'#faa04e')}
      <g transform="translate(240 68) scale(.98)">${forestSun()}</g>
    </g>
    ${waiting?`<g transform="translate(280 146) scale(.76)">${forestHeart()}</g>
      ${pencil(329,85,'#f55850')}`:`<g transform="translate(127 117) scale(.75)">${forestHeart()}</g>
      <g class="pencil-slide">${pencil(185,61,'#f55850')}</g>`}
    ${other?`<g class="pencil-slide">${pencil(155,66,'#548eee')}</g>`:''}
    ${[0,1,2].map(i=>`<g transform="translate(${20+i*23} 161) rotate(-7) scale(1.56)">${talkCrayon(0,0,['#57b677','#f4af2b','#ad83dd'][i])}</g>`).join('')}`;
}

function talkMeadow() {
  return `<path fill="#b7eafa" d="M0 0H360V210H0Z"/>
    <path fill="#fffef6" d="M96 48Q93 31 110 34Q127 0 151 32Q169 29 174 48ZM272 55Q288 27 304 40Q328 16 343 42Q357 38 362 55Z"/>
    <path d="M0 98Q72 52 154 97T360 83V210H0Z" fill="#8bcfb0"/>
    <path d="M0 108Q194 129 360 91V210H0Z" fill="#bfe48a"/>
    ${stageFlower(31,150,.76)}${stageFlower(56,168,.55,'white')}${stageFlower(335,152,.77,'#fc9186')}`;
}

function schoolPath(together) {
  const bag=(x,y,color)=>`<g transform="translate(${x} ${y})" stroke="#70453b" stroke-width="3">
    <ellipse cy="26" rx="34" ry="6" fill="#b38c56" opacity=".25" stroke="none"/>
    <rect x="-11" y="-36" width="22" height="24" rx="9" fill="none"/>
    <rect x="-25" y="-26" width="50" height="52" rx="12" fill="${color}"/>
    <rect x="-20" y="-2" width="40" height="23" rx="6" fill="#ffdc81"/>
    <path d="M-20 6H20M10 6v6" fill="none"/><circle cy="-14" r="4" fill="white" stroke="none"/></g>`;
  return `${talkMeadow()}<path d="M113 210 201 101H240L307 210Z" fill="#ffe49f"/>
    <g stroke="#a96742" stroke-width="3" stroke-linejoin="round">
      <path d="M146 58H296V110H146Z" fill="#fff5cf"/><path d="M135 59 155 38H285L307 59Z" fill="#fa795c"/>
      <path d="M195 110V40L221 17 247 40V110Z" fill="#fff0b0"/><path d="M205 110V78H237V110Z" fill="#69afc2"/>
      <circle cx="221" cy="50" r="15" fill="white"/><path d="M221 41v9l8 3" fill="none"/>
      ${[156,172,257,273].map(x=>`<rect x="${x}" y="73" width="12" height="18" fill="#9cdefa"/>`).join('')}
    </g>${bag(249,147,'#4ca0c2')}${bag(together?181:115,together?147:166,'#ee786b')}`;
}

function ballField(cue) {
  const fromLeft=cue!=='yours',end=fromLeft?257:114;
  const play=['yours','mine','once','twice'].includes(cue);
  return `${talkMeadow()}<g transform="translate(245 42) scale(.88)">${forestSun()}</g>
    <g fill="none" stroke="white" stroke-width="4">
      <path d="M82 125H306L349 194H29Z M192 125V194"/><ellipse cx="192" cy="158" rx="58" ry="23"/>
      <path d="M86 149V80H168V148M89 122H167M112 80V123M140 80V123" stroke-width="6"/></g>
    <ellipse fill="#557c44" opacity=".32" cx="${play?end:203}" cy="176" rx="41" ry="8"/>
    <g transform="translate(${play?end:203} 136)"><g class="${play?(fromLeft?'kick-right':'kick-left'):''}">
    ${football(0,0,1.4)}</g></g>`;
}

// A frame for each voice. The short exchange ends with acceptance.
// Only the longer version invites the child to the playground.
const replyDescriptions={
  decline:'친구가 사탕을 거두고 내 말을 들어요.',
  shake:'내가 고개를 살짝 저어요. 친구가 사탕을 거둬요.',
  nod:'친구가 고개를 끄덕여요.',
  invite:'친구가 공을 들고 같이 놀자고 해요.',
  join:'나는 웃으며 같이 놀자고 해요.',
  run:'둘이 놀이터로 달려가요.',
  rest:'나는 가슴에 손을 얹고 쉬고 싶다고 말해요.',
  bye:'나는 나무 그늘에서 쉬고 친구는 손을 흔들어요.',
};

function replyFrames(story,step,choice) {
  if((story.art||story.id)!=='no')return;
  if(step===0)return [choice?'shake':'decline',story.id==='pass'?'nod':'invite'];
  return choice?['rest','bye']:['join','run'];
}

function replyImage(frame) {
  return `<span class="reply-frame frame-${frame}" aria-hidden="true"></span>`;
}

function selectReply(button) {
  const scene=button.closest('.scene');
  scene.dataset.speaker=button.dataset.role;
  for(const other of scene.querySelectorAll('.reply-pick'))other.setAttribute('aria-pressed',String(other===button));
}

// Use the same cue as the active transcript. There is no independent timer
// to carry on after a pause, a skipped line, or a return to the menu.
function followReply(line) {
  const button=line?.previousElementSibling;
  if(!button?.matches('.reply-pick') || tutorial.open || !effectsOn ||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  selectReply(button);
}

function talkPicture(story,step,choice) {
  if(step<0 && story.id!=='wait') return picture(story);
  const frames=replyFrames(story,step,choice);
  if(frames)return `<span class="picture talk-picture reply-pair" role="img" aria-label="${frames.map(f=>replyDescriptions[f]).join(' ')}">
    ${frames.map(replyImage).join('')}
  </span>`;
  const turn=story.turns[step],cue=turn?.cues[choice]||'red';
  const topic=story.art||story.id;
  const art=topic==='pencil'?drawingDesk(story.id==='wait',cue==='colors'):
    topic==='hello'?schoolPath(cue==='nod'):ballField(cue);
  const label=turn?turn.choices[choice][0]:story.setting;
  return `<span class="picture talk-picture" role="img" aria-label="${label}">
    <svg viewBox="0 0 360 210" aria-hidden="true">${art}</svg>
    <span class="talk-sign">${forestCue(cue)}</span>
  </span>`;
}

// One visit owns its choices and a single reward. Going back invalidates the
// later turns. Leaving the activity discards the choices, including the replay.
function practice(story) {
  setScreen(false);
  opened(story.title,talkIdea);
  const choices=[];
  const guard=replacementTapGuard();
  let prize;
  const key=step=>story.id+'-'+step;
  const title=`<h1 tabindex="-1">${story.title}</h1>`;
  const end=`<button class="pill end-talk">${icon('home')}여기까지</button>`;
  function draw(body) {
    render(`<section class="practice ${story.art||story.id}">${body}</section>`);
    app.querySelector('.practice').addEventListener('click',guard,true);
    for(const button of app.querySelectorAll('.reply-pick'))button.onclick=()=>{
      stopAudio();
      selectReply(button);
    };
    const exit=app.querySelector('.end-talk');
    if(exit)exit.onclick=()=>showHome();
  }
  function exchange(step) {
    const index=choices[step],id=key(step)+'-'+index;
    const [me,friend]=story.turns[step].choices[index];
    const frames=replyFrames(story,step,index);
    function speaker(n,label) {
      if(!frames)return `<div class="who">${label}</div>`;
      return `<button class="reply-pick" data-role="${n?'friend':'me'}" aria-pressed="${!n}"
        aria-label="${label} 그림 크게 보기. ${replyDescriptions[frames[n]]}">${replyImage(frames[n])}${label}</button>`;
    }
    return {art:talkPicture(story,step,index),clips:[id,id+'-friend'],
      text:`<div class="exchange">
        ${speaker(0,'나')}${lineRow(id,me,'me')}
        ${speaker(1,'친구')}${lineRow(id+'-friend',friend,'friend')}
      </div>`};
  }
  function show(step,quiet=false) {
    choices.length=step;
    const turn=story.turns[step],line=key(step);
    const setting=story.id+'-setting';
    const {art,clips,text}=step?exchange(step-1):{
      art:talkPicture(story,-1),clips:[setting],text:lineRow(setting,story.setting,'setting')};
    if(turn)clips.push(line);
    else prize??=reward();
    draw(`${title}<div class="exercise">
      <div class="scene">${art}${text}</div>
      <div class="actions">
        ${turn?`${lineRow(line,turn.question,'question')}
          ${turn.choices.map(([label],i)=>`<div class="option" data-line="${line}-${i}">
            <button class="choice">${forestCue(turn.cues[i])}<span>${label}</span></button>
            ${listen(line+'-'+i,label)}
          </div>`).join('')}
          <div class="talk-actions">
            ${step?`<button class="pill retry-talk">${icon('replay')}앞 대답 바꾸기</button>`:''}${end}
          </div>`:`
          ${prize}<h2>이야기를 마쳤어요!</h2>
          <button class="primary watch-talk">${icon('tale')}내 대화 다시 보기</button>
          <div class="talk-actions">
            <button class="pill again">${icon('replay')}다시 해 보기</button>
            <button class="pill more">${icon('home')}다른 이야기</button>
          </div>`}
      </div>
    </div>`);
    if(turn) {
      attachTutorial('conversation',{story,step,art});
      if(step)app.querySelector('.retry-talk').onclick=()=>show(step-1);
      app.querySelectorAll('.choice').forEach((button,i)=>button.onclick=()=>{
        choices.push(i);
        show(step+1);
      });
    } else {
      app.querySelector('.watch-talk').onclick=()=>review(0);
      app.querySelector('.again').onclick=()=>{prize=null;show(0);};
      app.querySelector('.more').onclick=()=>showHome();
    }
    if(!quiet)speak(clips);
  }
  function review(step) {
    const {art,clips,text}=exchange(step);
    const last=step===choices.length-1;
    const lines=[key(step),...clips];
    draw(`<h1 tabindex="-1">내 대화 다시 보기 <small>${step+1} / ${choices.length}</small></h1>
      <div class="exercise talk-review">
        <div class="scene">${art}${text}</div>
        <div class="actions">
          ${lineRow(key(step),story.turns[step].question,'question')}
          <button class="pill read" data-play="${lines.join(' ')}" data-listen="대화 듣기" data-label="대화 듣기">${icon('sound')}대화 듣기</button>
          <button class="primary next-talk">${last?'다 봤어요':'다음 장면'}${icon('next')}</button>
          <div class="talk-actions">
            ${step?`<button class="pill prev-talk">앞 장면</button>`:''}
            <button class="pill change-talk">${icon('edit')}이 대답 바꾸기</button>
            ${end}
          </div>
        </div>
      </div>`);
    app.querySelector('.change-talk').onclick=()=>show(step);
    if(step)app.querySelector('.prev-talk').onclick=()=>review(step-1);
    app.querySelector('.next-talk').onclick=()=>last?show(choices.length,true):review(step+1);
  }
  show(0);
}
