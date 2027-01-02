// A shared-play space for ages 2–4. Kept separate from the school age/level
// indices so young children never enter a timed game or a scored lesson.
const littleMenu = {
  fun: [
    {id:'peek', title:'누구게? 까꿍!', cover:[23,5], pool:[23,5,4,8,11,35,2,41,47,55], prompt:'누가 숨었을까? 톡 눌러 봐.'},
    {id:'fruit', title:'과일 쏙쏙', cover:[9,0], pool:[0,9,37,42,50,62,63], prompt:'과일을 톡! 바구니에 쏙!'},
  ],
  tale: [
    {id:'puddle', title:'오리랑 풍덩', story:'pond', pages:[
      [1,'뒤뚱뒤뚱, 오리야!'], [8,'작은 웅덩이가 있네.'], [10,'친구랑 같이 풍덩!'],
    ]},
    {id:'hop', title:'깡충 엉금', story:'race', pages:[
      [0,'토끼가 깡충!'], [1,'거북이가 엉금엉금.'], [11,'우리 같이 가자!'],
    ]},
  ],
  chat: [
    {id:'taste', title:'뭐 먹을까?', cover:[0,9], prompt:'어떤 과일이 좋아? 가리켜도 돼.',
      options:[[0,'사과','사과가 좋구나!'],[9,'딸기','딸기가 좋구나!']]},
    {id:'join', title:'같이 놀까?', cover:[10,1], prompt:'기차 놀이 할까? 쉬어도 돼.',
      options:[[10,'같이 놀자','좋아. 같이 놀자!'],[1,'쉴래','그래. 편하게 쉬어.']]},
  ],
  learn: [
    {id:'meet', title:'동물 친구', cover:[11,4], pool:[11,4,5,23,35,8,2,41,47,55], prompt:'동물 친구를 톡 눌러 봐.'},
    {id:'few', title:'하나 둘 셋', cover:[7,7,7], prompt:'별을 하나씩 눌러 봐.'},
  ],
};

const littleLines = {
  'clouds':'구름 톡톡.',
  'clouds-ask':'구름을 톡! 꽃을 피워 볼까?',
  'clouds-night':'잘 자, 구름아.',
  'clouds-bloom':'우와! 꽃이 피었어!',

  'little-where':'어디 있지?',
  'little-here':'여기 있구나!',
  'little-again':'또 숨자!',
  'little-carry':'과일을 눌러 봐. 끌어도 돼.',
  'little-back':'담은 과일을 누르면 다시 나와!',
  'little-door':'문을 톡톡! 누가 나올까?',
  'little-return':'쏙! 다시 나왔네!',
  'little-welcome':'어른과 함께 그림을 골라 봐.',
  'little-found':'까꿍! 다 찾았네!',
  'little-basket':'바구니에 쏙! 다 담았네!',
  'little-together':'바구니에 쏙! 같이 먹을까?',
  'little-offer':'친구를 톡 눌러 봐.',
  'little-pick':'누구한테 줄까?',
  'little-refill':'접시에 다시 놓았어.',
  'little-thanks-tori':'와, 고마워!',
  'little-thanks-bori':'냠냠, 맛있다!',
  'little-yum-tori':'한 입에 쏙!',
  'little-yum-bori':'나눠 줘서 고마워!',
  'little-pass':'괜찮아. 나중에 골라도 돼.',
  'little-done':'여기까지! 함께해서 즐거웠어.',
};
for (const item of Object.values(littleMenu).flat()) {
  littleLines[item.id] = item.title;
  if (item.prompt) littleLines[item.id+'-ask'] = item.prompt;
  item.pages?.forEach(([,text],i)=>littleLines[item.id+'-page-'+i]=text);
  item.options?.forEach(([,label,reply],i)=>{
    littleLines[item.id+'-pick-'+i]=label;
    littleLines[item.id+'-reply-'+i]=reply;
  });
}

function littlePage(item, index) {
  const source = item.story === 'pond' ? book : classics.find(s=>s.id===item.story);
  const cell = artCell(source,item.pages[index][0],true);
  return `<span class="picture ${cell.className}" style="${cell.style}" aria-hidden="true"></span>`;
}

function littleCover(item) {
  if (item.id==='peek'||item.id==='fruit') return picnicCover(item);
  return item.story ? littlePage(item,0) :
    `<span class="little-cover art-${item.id}" aria-hidden="true">${item.cover.map(studyImage).join('')}</span>`;
}

function playLittle(item, size = 1, page = 0, pageGuard) {
  setScreen(false);
  const {id, title, pages, options, pool} = item;
  const ideas = {
    peek:'문을 열고 동물을 다시 누르면 이름이 들려요. 둘이나 셋을 고르고 모두 찾으면 ‘또 숨자’로 같은 자리에 숨은 친구를 찾을 수 있어요.',
    fruit:'과일을 누르거나 바구니로 끌어 보세요. 담은 과일은 다시 꺼낼 수 있어요. 다 담고 ‘같이 먹자’를 누르면 친구를 눌러 나눠 줄 수 있어요. 빈 접시를 누르면 과일이 돌아와요.',
    meet:'좋아하는 동물의 소리를 내 보세요. 몸짓으로 따라 해도 좋아요.',
    few:'손가락을 하나씩 펴며 하나, 둘, 셋 하고 천천히 세어 보세요.',
    taste:'눈앞에 과일 두 가지를 두고 아이가 눈길이나 손으로 고를 때까지 기다려 주세요.',
  };
  opened(title,pages ? bookIdea : ideas[id] || talkIdea);
  const number = id === 'few';
  const hide = id === 'peek';
  const collect = id === 'fruit';
  const names = id === 'meet';
  const scaled = hide || collect;
  const key = pages ? id+'-page-'+page : hide?'little-door':collect?'little-carry':id+'-ask';
  const tokens = number ? [7,7,7] : pool ? takeQuestions('little-'+id,pool,names?2:size,undefined,0,3) : [];
  const last = pages && page === pages.length-1;
  const restart = () => playLittle(item, size);
  const pageButtons = pages ? `<nav>
      <button class="pill previous" ${page===0?'disabled':''}>이전</button>
      <span>${page+1} / ${pages.length}</span>
      <button class="pill forward">${last?'처음부터':'다음'}${icon(last?'replay':'next')}</button>
    </nav>` : '';
  render(`<section class="little-room${scaled?' picnic-room':''}">
    <h1 tabindex="-1">${title}</h1>
    ${scaled ? `<div class="little-size" role="group" aria-label="한 번에 몇 개로 놀까요?">${['하나','둘','셋'].map((label,i)=>
      `<button class="pill" aria-pressed="${i+1===size}">${label}</button>`).join('')}</div>`:''}
    ${pages ? littlePage(item,page) : ''}
    <div class="little-line" aria-live="polite">${lineRow(key,littleLines[key],'prompt')}</div>
    ${pageButtons}
    ${id==='puddle' ? shoreLink('story'):''}
    ${last && id==='puddle' ? '<button class="secondary pond-talk">'+icon('chat')+'오리와 이야기하기</button>' : ''}
    ${options ? `<div class="little-grid">${options.map(([art,label],i)=>
      `<div class="little-option"><button class="little-choice">${studyImage(art)}${label}</button>${listen(id+'-pick-'+i,label)}</div>`).join('')}</div>
      <button class="pill skip">다음에 할래</button>` : ''}
    ${scaled ? picnicField(collect,tokens) : tokens.length ? `<div class="little-grid size-${tokens.length}">
      ${tokens.map((art,i)=>`<button class="little-token" aria-label="${number?'별 '+(i+1):picnicWord(art).word}">
        ${studyImage(art)}</button>`).join('')}
    </div>` : ''}
    ${scaled?'<div class="picnic-actions">':''}
    ${hide && size>1?`<button class="secondary seek" hidden>${icon('tap')}또 숨자</button>`:''}
    ${collect?`<button class="secondary share-snack" hidden>${icon('tap')}같이 먹자</button>`:''}
    ${!pages ? `<button class="secondary again" ${names?'':'hidden'}>${icon('replay')}${names?'다른 동물':'한 번 더'}</button>` : ''}
    <button class="primary more">${icon('home')}여기까지</button>
    ${scaled?'</div>':''}
  </section>`);
  attachTutorial(id,item);
  bindShoreLinks(()=>playLittle(item,size,page));
  const room = app.querySelector('.little-room');
  const again = room.querySelector('.again');
  if (again) again.onclick = restart;
  room.querySelector('.more').onclick = () => { showHome(); speak(['little-done']); };
  const sayLine = (clip,text = littleLines[clip],first) => {
    const line = room.querySelector('.little-line');
    line.innerHTML = lineRow(clip,text,'prompt');
    const clips = first ? [first,clip].flat() : [clip];
    const replay = line.querySelector('.listen');
    replay.onclick = () => speak(clips,replay);
    speak(clips);
  };
  if (last && id==='puddle') room.querySelector('.pond-talk').onclick=()=>pondConversation('little');
  if (pages) {
    // Each turn rebuilds the controls. A second Next is fine, but
    // returning to page one should take a separate choice.
    pageGuard ??= replacementTapGuard(undefined,button=>button.textContent);
    room.querySelector('nav').addEventListener('click',pageGuard,true);
    room.querySelector('.previous').onclick = () => playLittle(item,size,page-1,pageGuard);
    room.querySelector('.forward').onclick = () => playLittle(item,size,last?0:page+1,pageGuard);
  }
  if (options) {
    const choose = i => {
      room.querySelectorAll('.little-choice').forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
      if (i < 0) sayLine('little-pass');
      else sayLine(id+'-reply-'+i, options[i][2], id+'-pick-'+i);
      again.hidden=false;
    };
    room.querySelectorAll('.little-choice').forEach((button,i)=>button.onclick=()=>choose(i));
    room.querySelector('.skip').onclick=()=>choose(-1);
  }
  room.querySelectorAll('.little-size button').forEach((b,i)=>{
    b.onclick=()=>{ if (size !== i+1) playLittle(item,i+1); };
  });
  if(scaled) {
    playPicnic(room,collect,tokens,sayLine);
    speak([key]);
    return;
  }
  let tapped = 0;
  room.querySelectorAll('.little-token').forEach((button,i)=>{
    const art=tokens[i];
    const {word,sound}=picnicWord(art);
    button.onclick=()=>{
      if (names) {
        room.querySelectorAll('.little-token').forEach(b=>b.setAttribute('aria-pressed',button===b));
        sayLine(sound,word);
        return;
      }
      button.disabled=true;
      tapped++;
      button.insertAdjacentHTML('beforeend','<span class="numbered">'+tapped+'</span>');
      button.setAttribute('aria-label','별 '+tapped+'개');
      again.hidden=tapped!==tokens.length;
      sayLine('count-'+tapped,['하나','둘','셋!'][tapped-1]);
    };
  });
  speak([key]);
}

// Free play. The same three clouds stay in place when the sky changes.
const cloudFriends=[
  {name:'하트',sky:'#ffcee0',petals:['#ff789b','#ffad69','#fa92da'],pitch:320},
  {name:'별',sky:'#ffeb9a',petals:['#ffca3e','#ff9561','#ffed76'],pitch:405},
  {name:'물방울',sky:'#b9dfff',petals:['#978cff','#5acbff','#d790f7'],pitch:490}
];

function cloudFace(i){
  const badge=['M60 32C42 22 51 12 60 20C69 12 78 22 60 32',
    'M60 13L64 20L73 21L66 27L68 36L60 31L52 36L54 27L47 21L56 20Z',
    'M60 12Q42 35 60 35Q78 35 60 12'][i];
  return `<svg aria-hidden="true" viewBox="0 0 120 90">
    <path fill="${cloudFriends[i].sky}" stroke="#465073" stroke-width="3" d="M28 81C-3 81 -4 40 20 38Q20 20 39 21C49 -2 86 6 87 30Q107 27 109 47C125 61 109 81 95 81Z"/>
    <path fill="white" opacity=".68" d="M16 51Q21 38 30 42Q25 27 41 27Q43 39 34 46Z"/>
    <path fill="${['#ed5685','#ffa528','#4a92eb'][i]}" stroke="#fff" stroke-width="2" d="${badge}"/>
    <g fill="#ff8b87" opacity=".7"><ellipse cx="31" cy="61" rx="8" ry="5"/><ellipse cx="89" cy="61" rx="8" ry="5"/></g>
    <g fill="#383452" class="cloud-eyes"><ellipse cx="40" cy="50" rx="4" ry="6"/><ellipse cx="80" cy="50" rx="4" ry="6"/></g>
    <g fill="none" stroke="#383452" stroke-width="3.5" stroke-linecap="round">
      <path class="cloud-grin" d="M34 52q6 -11 12 0M74 52q6 -11 12 0"/>
      <path class="cloud-snooze" d="M34 50q6 8 12 0M74 50q6 8 12 0"/>
      <path class="cloud-smile" d="M53 58q7 9 14 0"/>
      <path class="cloud-grin" fill="#e55b75" d="M50 57h20q-10 23 -20 0Z"/>
    </g>
  </svg>`;
}

function cloudPlant(index,step){
  const n=5+step;
  const petals=Array.from({length:n},(_,j)=>
    `<ellipse cx="60" cy="22" rx="14" ry="19" transform="rotate(${j*360/n} 60 43)"/>`).join('');
  return `<svg class="cloud-plant" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="110" rx="35" ry="6" fill="#3d9369" opacity=".4"/>
    <path d="M60 110V48M60 99Q27 102 20 72Q52 71 60 99M60 92Q67 63 99 66Q91 94 60 92" stroke-linejoin="round" stroke="#357854" stroke-width="5" fill="#92d85a"/>
    ${step===0?'<path d="M60 66Q31 53 60 29Q89 53 60 66" fill="#fff3be" stroke="#357854" stroke-width="4"/>':
    `<g fill="${cloudFriends[index].petals[step-1]}" stroke="#694764" stroke-width="2.4">${petals}
      <circle cx="60" cy="43" r="17" fill="#fff59c"/></g>
      <path d="M53 39v3m14 -3v3m-11 5q4 5 8 0" fill="none" stroke="#603758" stroke-width="3" stroke-linecap="round"/>`}
  </svg>`;
}

function cloudEntry(){
  return `<div class="reef-link cloud-link"><button class="cloud-entry" data-line="clouds">
    <span>${cloudFace(0)}</span><span><small>꽃을 피워요</small>구름 톡톡</span>${icon('next')}</button>
    ${listen('clouds-ask','구름 톡톡 놀이 방법')}</div>`;
}

function skyControl(asleep){
  const picture=asleep
    ? '<circle cx="12" cy="12" r="5" fill="#ffd85a"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
    : '<path d="M15 2a10 10 0 1 0 7 14A10 10 0 0 1 15 2Z" fill="#ffda71"/>';
  return `<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">${picture}</svg>${asleep?'일어나':'잘 자'}`;
}

function playClouds(){
  setScreen(false);
  opened('구름 톡톡','아이가 고른 구름의 표정과 소리를 따라 해요. 꽃을 한 송이씩 피우고 쉬고 싶을 때 함께 잘 자 인사를 해요.');
  render(`<section class="little-room cloud-room">
    <h1 tabindex="-1">구름 톡톡</h1>
    ${lineRow('clouds-ask',littleLines['clouds-ask'],'prompt')}
    <div class="cloud-field">
      <div class="cloud-sky" aria-hidden="true"></div>
      ${cloudFriends.map(({name},i)=>`<button class="cloud-pad" aria-label="${name} 구름">
        ${cloudFace(i)}<span class="cloud-rain" aria-hidden="true"><i></i><i></i><i></i></span>
        ${cloudPlant(i,0)}</button>`).join('')}
      <span class="cloud-tip" aria-hidden="true" hidden>${icon('tap')}</span>
      <span class="cloud-ghost" hidden></span>
    </div>
    <p class="cloud-report" role="status"></p>
    <div class="cloud-tools"><button class="pill cloud-night">${skyControl(false)}</button>
    <button class="primary more">${icon('home')}여기까지</button></div>
  </section>`);
  attachTutorial('clouds');
  const field=app.querySelector('.cloud-field');
  const pads=[...field.querySelectorAll('.cloud-pad')];
  const report=app.querySelector('.cloud-report');
  const restSky=app.querySelector('.cloud-night');
  const steps=[0,0,0];
  let tone;
  function quiet(){
    if(tone){
      tone.disconnect();
      tone.stop();
      tone=null;
    }
    field.getAnimations({subtree:true}).forEach(a=>a.cancel());
  }
  field.addEventListener('silence',quiet);
  field.addEventListener('interrupt',quiet);
  render.session.signal.addEventListener('abort',quiet,{once:true});
  function drip(pitch){
    if(!tapsOn || !window.AudioContext)return;
    try {
      popContext ||= new AudioContext();
      const ctx=popContext,time=ctx.currentTime;
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const gain=ctx.createGain(),sound=ctx.createOscillator();
      sound.frequency.setValueAtTime(pitch,time);
      sound.frequency.exponentialRampToValueAtTime(pitch*1.65,time+.08);
      gain.gain.setValueAtTime(.0001,time);
      gain.gain.exponentialRampToValueAtTime(.055,time+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,time+.36);
      sound.connect(gain).connect(ctx.destination);
      sound.onended=()=>{if(tone===sound)tone=null;gain.disconnect();};
      tone=sound;
      sound.start();
      sound.stop(time+.38);
    }catch{ /* The garden remains playable when audio is unavailable. */ }
  }
  const tip=field.querySelector('.cloud-tip');
  let waitForTap;
  function dismissTip(){
    clearTimeout(waitForTap);
    tip.hidden=true;
  }
  field.addEventListener('interrupt',dismissTip);
  field.addEventListener('pointerdown',dismissTip,{once:true});
  render.session.signal.addEventListener('abort',dismissTip,{once:true});
  function night(asleep){
    dismissTip();
    const prompt=app.querySelector('.cloud-room .prompt');
    const key=asleep?'clouds-night':'clouds-ask';
    if(prompt.dataset.line!==key){
      const read=prompt.querySelector('.listen');
      prompt.dataset.line=read.dataset.play=key;
      prompt.querySelector('span').textContent=littleLines[key];
      read.dataset.listen=littleLines[key]+' 듣기';
      read.setAttribute('aria-label',read.dataset.listen);
    }
    field.classList.toggle('asleep',asleep);
    restSky.innerHTML=skyControl(asleep);
    pads.forEach(b=>b.classList.remove('singing'));
    report.textContent=asleep?'구름이 잠들었어요.':'';
  }
  restSky.onclick=()=>{
    const asleep=!field.classList.contains('asleep');
    night(asleep);
    speak([asleep?'clouds-night':'clouds-ask']);
  };
  app.querySelector('.more').onclick=()=>{showHome();speak(['little-done']);};
  bindPieceInput(field,{buttons:pads,ghost:field.querySelector('.cloud-ghost'),targets:()=>[]});
  pads.forEach((button,i)=>{
    button.onclick=()=>{
      stopAudio();
      night(false);
      steps[i]=steps[i]%3+1;
      button.querySelector('.cloud-plant').outerHTML=cloudPlant(i,steps[i]);
      button.classList.add('singing');
      const {name,pitch}=cloudFriends[i];
      report.textContent=name+' 구름이 '+['톡!','퐁!','똑!'][i]+' '+(steps[i]===1?'꽃이 피었어요.':'꽃잎이 '+(5+steps[i])+'장이에요.');
      drip(pitch*(1+.08*(steps[i]-1)));
      if(effectsOn && !motionPreference.matches){
        const pulse=(node,frames,ms)=>node.animate(frames,{duration:ms,easing:'ease-out'});
        pulse(button.firstElementChild,[{transform:'scale(.91)'},{transform:'scale(1.04)'},{transform:'none'}],320);
        pulse(button.querySelector('.cloud-rain'),[{opacity:1,transform:'translateY(-40%)'},{opacity:0,transform:'translateY(80%)'}],410);
        pulse(button.querySelector('.cloud-plant'),[{transform:'scale(.68)'},{transform:'none'}],360);
      }
    };
  });
  speak(['clouds-ask']);
  // One silent suggestion. Never move the focus or choose a cloud for the child.
  waitForTap=setTimeout(()=>{
    if(!document.hidden && !document.querySelector('dialog[open]'))tip.hidden=false;
  },4000);
}
