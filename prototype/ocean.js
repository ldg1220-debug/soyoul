// The short clues describe this illustration. The next sentence is a fact
// about the animal, shared by the voice track and the illustrated guide.
const oceanFriends=[
  ['고래','등 위로 물기둥이 솟아요.','고래는 수면 위로 올라와 머리 위의 숨구멍으로 숨을 쉬어요.'],
  ['돌고래','길쭉한 주둥이와 파란 등지느러미가 보여요.','돌고래는 소리를 내고 되돌아오는 소리를 들어 먹이를 찾을 수 있어요.'],
  ['흰동가리','주황색 몸에 하얀 줄무늬가 있어요.','흰동가리는 말미잘의 촉수 사이에 몸을 숨겨요.'],
  ['복어','노란 몸이 공처럼 동그랗게 부풀었어요.','복어는 위험을 느끼면 물을 삼켜 몸을 크게 부풀려요.'],
  ['바다거북','초록색 등딱지에 조각 무늬가 있어요.','바다거북은 바다에서 살지만 알을 낳을 때는 모래사장으로 올라와요.'],
  ['가오리','넓은 날개 뒤에 가느다란 꼬리가 있어요.','가오리의 날개처럼 보이는 부분은 커다란 가슴지느러미예요.'],
  ['상어','회색 등에 뾰족한 삼각형이 있어요.','상어는 아가미로 숨을 쉬어요. 이빨이 빠지면 뒤에 있던 이빨이 그 자리를 채워요.'],
  ['해마','주둥이가 길고 꼬리가 돌돌 말려 있어요.','해마는 꼬리로 해초를 붙잡아요. 아빠 해마가 배의 주머니에서 알을 돌봐요.'],
  ['물범','동그란 얼굴 아래에 짧은 앞지느러미가 보여요.','물범은 물속에서 수염으로 물의 움직임을 느껴 먹이를 찾아요.'],
  ['펭귄','검은 날개에 주황색 부리와 발이 있어요.','펭귄은 물속에서 날개를 저어 헤엄치는 새예요.'],
  ['문어','동그란 빨간 머리 아래에 팔이 여덟 개예요.','문어의 팔에는 빨판이 있어요. 빨판으로 물건을 붙잡고 맛도 느껴요.'],
  ['오징어','분홍색 몸 위에 삼각형 모양 지느러미가 있어요.','오징어는 팔 여덟 개와 기다란 촉수 두 개로 먹이를 잡아요.'],
  ['해파리','보랏빛 우산 아래로 가느다란 촉수가 늘어져요.','해파리는 우산처럼 생긴 몸을 오므렸다 펴면서 움직여요.'],
  ['불가사리','바닷속에 주황색 별이 보여요.','불가사리는 몸 아래에 있는 작고 가느다란 발을 많이 써서 움직여요.'],
  ['꽃게','양쪽에 커다란 빨간 집게가 보여요.','꽃게는 옆으로 걸어요. 맨 뒷다리는 노처럼 납작해서 헤엄칠 때 써요.'],
  ['소라게','등에 나선 무늬 껍데기를 지고 있어요.','소라게는 빈 조개껍데기 속에 부드러운 배를 넣어 지켜요. 자라면 더 큰 집을 찾아요.'],
  ['가리비','부채꼴 껍데기에 분홍색 줄이 퍼져 있어요.','가리비는 두 껍데기를 빠르게 닫아 물을 밀어내면서 헤엄칠 수 있어요.'],
  ['해달','갈색 털이 보송한 친구가 조개를 안고 있어요.','해달은 물에 등을 대고 누워서 먹이를 먹어요. 돌로 조개껍데기를 깨기도 해요.'],
  ['나비고기','납작한 노란 몸에 검은 띠가 보여요.','나비고기 중에는 꼬리 가까이에 커다란 눈처럼 보이는 무늬가 있는 친구도 있어요.'],
  ['바다코끼리','입 옆으로 하얗고 기다란 이가 두 개예요.','바다코끼리는 기다란 엄니를 얼음에 걸고 몸을 끌어 올릴 수 있어요.']
];
const oceanLines={
  'sea-help':'그림과 같은 친구의 방울을 찾아보세요. 다른 방울부터 눌러도 괜찮아요.',
  'sea-free':'좋아하는 방울부터 톡톡 눌러요.',
  'sea-complete':'바다 친구를 모두 만났어요. 도감에서 다른 친구도 찾아볼까요?',
  'sea-log':'바다 도감',
};
oceanFriends.forEach(([name,clue,fact],i)=>{
  oceanLines['sea-name-'+i]=name;
  oceanLines['sea-clue-'+i]=clue;
  oceanLines['sea-fact-'+i]=fact;
});

function seaFloor(age,prefix='depth') {
  const themes=[
    ['#66dbdb','#168da5','#ffc658','#4ab789','#28a78d'],
    ['#68cce3','#205592','#eb827e','#33beb5','#0e7885'],
    ['#4359a5','#192a67','#bca0ff','#4688b8','#544996']
  ];
  const [top,deep,sand,leaf,rock]=themes[age];
  const weeds=x=>`<g transform="translate(${x} 444)">${rangeOf(5).map(i=>`<path
    d="M0 0Q${i*8-16} -65 ${i*22-42} ${-66-i%3*18}Q${i*6-24} -21 -7 2"
    fill="${i%2?leaf:rock}" stroke="${leaf}" stroke-width="2"/>`).join('')}</g>`;
  const coral=x=>`<g transform="translate(${x} 420)" stroke="${['#ff9985','#ffb870','#fe88b8'][age]}"
      stroke-linecap="round" stroke-width="9" fill="none">
    <path d="M0 0Q12-48 2-70M0-20Q-26-30-20-59M5-43Q28-42 32-68M-21-44L-34-54M31-59L44-62"/>
  </g>`;
  return `<svg class="sea-floor" aria-hidden="true" viewBox="0 0 500 460" preserveAspectRatio="none">
    <defs><linearGradient id="${prefix}-${age}" x2="0" y2="1">
      <stop stop-color="${top}"/><stop offset=".78" stop-color="${deep}"/>
    </linearGradient></defs>
    <rect width="500" height="460" fill="url(#${prefix}-${age})"/>
    <path d="M0 6Q43 34 105 12T200 9T300 14T399 12T500 10V0H0Z" fill="#c9faff65"/>
    <path d="M103 0L0 320L199 0M236 0L32 459L291 0M394 0L154 429L463 0" fill="#e0ffff1f"/>
    <path d="M0 332Q114 419 271 372T500 398V460H0" fill="${rock}" opacity=".78"/>
    ${[18,97,382,485].map(weeds).join('')}${coral(52)}${coral(434)}
    <path d="M0 440Q98 375 238 417T500 412V460H0" fill="${sand}"/>
    <path d="M0 448Q126 394 218 430T500 434V460H0" fill="${deep}" opacity=".21"/>
    ${rangeOf(29).map(i=>`<circle fill="white" opacity=".25" cx="${(77*i+25)%492}" cy="${(145*i+46)%416}" r="${2+i%5}"/>`).join('')}
    ${rangeOf(12).map(i=>`<ellipse fill="${i%2?rock:'#ffffff'}" opacity=".58" cx="${i*44+5}" cy="${433+(i*13)%22}" rx="${i%4+6}" ry="4"/>`).join('')}
  </svg>`;
}

// A bubble is always an invitation. The optional clue suggests which to
// explore next, but any choice counts and unlocks its name.
function bubblePlay(area,update,run) {
  const {age}=run;
  const guide=document.createElement('div');
  guide.className='ocean-tools';
  guide.innerHTML=`<div class="sea-actions">
    <button class="pill sea-seek" aria-pressed="false">${icon('picture')}친구 찾기</button>
    <button class="pill reef-enter">${reefGames[age].title}</button>
    <button class="pill sea-log" aria-haspopup="dialog">${icon('tale')}바다 도감</button>
    </div><div class="sea-hint" hidden></div>`;
  area.before(guide);
  let ready=false;
  function showBubbles(){
    if(ready)return;
    fillBubbles(area,guide,update,run);
    ready=true;
  }
  bindReef(guide.querySelector('.reef-enter'),run,{showBubbles});
  if(!run.reef)showBubbles();
}

// A reef shortcut leaves the ocean deck untouched until the first visit.
function fillBubbles(area,guide,update,run){
  const {target,age}=run;
  const selection=takeQuestions('ocean',rangeOf(oceanFriends.length),target);
  const friends=shuffled(selection);
  const opened=[];
  const remaining=()=>selection.filter(i=>!opened.includes(i));
  const search=guide.querySelector('.sea-seek');
  const hint=guide.querySelector('.sea-hint');
  const log=guide.querySelector('.sea-log');
  let guided=false;
  area.dataset.depth=age;
  area.style.setProperty('--bubble-cols',target===4?2:3);
  area.style.setProperty('--bubble-rows',target===9?3:2);
  area.innerHTML=seaFloor(age)+friends.map((id,i)=>`<button class="bubble" data-friend="${id}"
    aria-label="${i+1}번 방울, ${oceanFriends[id][0]}">${oceanArt(id)}<b hidden>${oceanFriends[id][0]}</b></button>`).join('');
  const buttons=[...area.querySelectorAll('.bubble')];
  function showClue() {
    const id=remaining()[0];
    search.setAttribute('aria-pressed',guided);
    hint.hidden=!guided;
    if(!guided)return;
    if(id===undefined) {
      hint.innerHTML=`<span>친구들을 모두 찾았어요!</span>${listen('sea-complete','바다 친구들')}`;
    } else {
      const [,clue]=oceanFriends[id];
      hint.innerHTML=`${oceanArt(id)}<span>${clue}</span>${listen('sea-clue-'+id,clue)}`;
    }
    const button=hint.querySelector('.listen');
    button.onclick=()=>speak([button.dataset.play],button);
  }
  search.onclick=()=>{
    guided=!guided;
    showClue();
    const next=remaining()[0];
    speak(!guided?['sea-free']:next===undefined?['sea-complete']:['sea-help','sea-clue-'+next]);
  };
  log.onclick=()=>showOceanBook(log,opened.at(-1)??selection[0]);
  buttons.forEach((b,i)=>{
    const id=friends[i],name=oceanFriends[id][0];
    b.onclick=()=>{
      if(b.disabled)return;
      const match=guided && remaining()[0]===id;
      opened.push(id);
      b.disabled=true;
      b.setAttribute('aria-label',name+' 만났어요');
      b.querySelector('b').hidden=false;
      popSound();
      stopAudio();
      showClue();
      const count=opened.length;
      update(count,count===target&&!guided?'바다 친구들을 모두 만났어요!':match?name+' 찾았어요!':name+' 안녕!');
      if(!run.won) speak(['sea-name-'+id]);
      // Keyboard users can continue with Space without traversing the toolbar.
      if(b.matches(':focus-visible') || b.dataset.fromKey) {
        delete b.dataset.fromKey;
        (buttons.slice(i+1).find(n=>!n.disabled)||buttons.find(n=>!n.disabled)||log).focus();
      }
    };
    b.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')b.dataset.fromKey='1';};
  });
}

function showOceanBook(trigger,start) {
  const panel=document.createElement('dialog');
  panel.className='ocean-book';
  panel.setAttribute('aria-labelledby','sea-title');
  panel.innerHTML=`<div class="sea-heading"><h2 id="sea-title">바다 도감</h2>
    <button class="pill close-sea">닫기</button></div>
    <div class="sea-topic"></div><div class="sea-pages">
      <button class="pill last-friend">이전</button>
      <span class="sea-count"></span>
      <button class="pill next-friend">다음 ${icon('next')}</button>
    </div><div class="sea-index" role="group" aria-label="바다 친구 고르기"></div>`;
  const body=panel.querySelector('.sea-topic');
  const index=panel.querySelector('.sea-index');
  index.innerHTML=oceanFriends.map(([name],i)=>`<button aria-label="${name}">${oceanArt(i)}</button>`).join('');
  const items=[...index.children];
  let active=start;
  function show(i) {
    stopAudio();
    active=(i+items.length)%items.length;
    const [name,,fact]=oceanFriends[active];
    items.forEach((b,n)=>b.setAttribute('aria-pressed',n===active));
    body.innerHTML=`<div class="sea-portrait">${oceanArt(active)}</div>
      <div class="sea-words" aria-live="polite"><div><h3>${name}</h3>${listen('sea-name-'+active,name+' 이야기')}</div>
        <p>${fact}</p></div>`;
    panel.querySelector('.sea-count').textContent=(active+1)+' / '+items.length;
    const button=body.querySelector('.listen');
    const play=()=>speak(['sea-name-'+active,'sea-fact-'+active],button);
    button.onclick=play;
    panel.scrollTop=0;
    play();
  }
  items.forEach((b,i)=>b.onclick=()=>{show(i); panel.querySelector('.close-sea').focus({preventScroll:true});});
  panel.querySelector('.last-friend').onclick=()=>show(active-1);
  panel.querySelector('.next-friend').onclick=()=>show(active+1);
  function close() {
    stopAudio();
    panel.close();
    panel.remove();
    trigger.focus({preventScroll:true});
  }
  panel.querySelector('.close-sea').onclick=close;
  panel.oncancel=e=>{e.preventDefault();close();};
  document.body.append(panel);
  panel.showModal();
  show(start);
}
