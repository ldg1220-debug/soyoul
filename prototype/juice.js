// Make and share drinks with Tori and Bori. Only the recipes found in this
// play session are collected. There is no clock, purchase or saved history.
const juiceLines = {
  'juice':'별빛 주스 가게',
  'juice-sleep':'오늘은 여기까지. 잘 자, 토리야. 잘 자, 보리야.',
  'juice-goodnight-tori':'잘 자. 다음에 또 만나.',
  'juice-goodnight-bori':'응, 좋은 꿈 꿔.',
  'juice-pick':'어떤 과일을 넣을까?',
  'juice-first':'과일을 누르거나 믹서에 넣어 봐.',
  'juice-blend':'이제 주스를 만들어 볼까?',
  'juice-share':'누구한테 줄까? 친구를 골라 봐.',
  'juice-give':'친구에게 주스를 건네 봐.',
  'juice-recipe':'그림처럼 담아 볼까? 네가 좋아하는 맛으로 바꿔도 돼.',
  'juice-memory':'과일을 보고 가려 볼까? 언제든 다시 볼 수 있어.',
  'juice-mix':'빙글빙글, 섞어 줘!',
  'juice-ready':'주스가 다 됐어!',
  'juice-done':'새로운 맛을 찾았어!',
  'juice-tori':'토리야, 안녕!',
  'juice-bori':'보리야, 안녕!',
  'juice-night':'어라? 반딧불이가 나왔어!',
  'juice-day':'햇살이 반짝반짝!',
  'juice-undo':'하나 꺼냈어.',
  'juice-menu':'우리가 만든 주스야.',
  'juice-0-tori':'우와, 볼이 딸기처럼 빨개졌어!',
  'juice-0-bori':'딸기 하트가 둥실둥실!',
  'juice-1-tori':'보라색 방울이 퐁퐁 솟아!',
  'juice-1-bori':'톡톡! 블루베리 방울이네!',
  'juice-2-tori':'귤 향기가 솔솔 나!',
  'juice-2-bori':'와, 햇살을 마신 것 같아!',
  'juice-3-tori':'키위 씨가 콕콕 박혔네!',
  'juice-3-bori':'초록 잎이 살랑살랑!',
  'juice-4-tori':'와! 두 가지 맛이 잘 어울려.',
  'juice-4-bori':'두 과일이 만나니까 색이 달라졌어!',
  'juice-5-tori':'알록달록 무지개 맛이야!',
  'juice-5-bori':'하늘에 무지개가 떴어!',
  'juice-6-tori':'네 가지 과일이 별이 됐어!',
  'juice-6-bori':'와! 별이 쏟아져!',
  'juice-match-tori':'내가 고른 과일이 다 들어 있네!',
  'juice-match-bori':'내가 기다리던 주스야. 고마워!',
};

// Shop art shares both character models and the cake kitchen's fruit.
const juiceFruit = [0,1,2,5];
const juiceName = i=>bakeryNames[juiceFruit[i]];
const juicePiece = i=>bakeryPiece(juiceFruit[i]);
const juiceTypes = ['마음대로','주문 보기','기억하기'];
const juiceTint = ['#f65b75','#8164c9','#ffab29','#88bb35'];
const juiceFriends = ['토리','보리'];
const juiceFlavor = fruits=>[...new Set(fruits)].sort().join('');
function juiceColor(fruits){
  const colors=fruits.map(i=>juiceTint[i]);
  return '#'+[1,3,5].map(j=>Math.round(colors.reduce((s,c)=>s+parseInt(c.slice(j,j+2),16),0)/colors.length).toString(16).padStart(2,'0')).join('');
}
function juiceCup(fruits){
  const fill=juiceColor(fruits);
  return `<svg class="juice-cup" viewBox="0 0 140 180" aria-hidden="true">
    <ellipse cx="71" cy="166" rx="51" ry="8" fill="#603728" opacity=".22"/>
    <path d="M79 100L98 22 124 10" stroke="#9f434f" fill="none" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M79 100L98 22 124 10" stroke="#ff878c" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M79 100L98 22 124 10" stroke="white" fill="none" stroke-width="10" stroke-dasharray="6 10"/>
    <path d="M17 57H121L107 151Q105 166 93 166H48Q34 166 32 151Z" fill="#f7fdff" stroke="#487888" stroke-width="4"/>
    <path d="M26 68H112L100 150Q99 157 89 157H50Q41 157 40 150Z" fill="${fill}"/>
    <ellipse cx="69" cy="67" rx="44" ry="9" fill="${fill}"/>
    <path d="M17 55Q70 72 121 55" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M33 80L41 134" stroke="#fff" opacity=".59" stroke-width="6" stroke-linecap="round"/>
    <g fill="white" opacity=".6">${rangeOf(6).map(i=>`<circle cx="${48+i*19%46}" cy="${84+i*13%56}" r="${3+i%2}"/>`).join('')}</g>
    <circle cx="71" cy="114" r="24" fill="#fffae4"/>
    <g transform="translate(48 91) scale(.46)">${bakeryShapes[4]}</g>
    <g transform="translate(1 21) scale(.54)">${bakeryShapes[juiceFruit[fruits.at(-1)]]}</g>
  </svg>`;
}
function juiceSlice(v,i){
  const [x,y]=[[29,81],[73,80],[47,47],[83,38]][i];
  return `<g data-slice="${v}" transform="translate(${x} ${y}) scale(.46)"><g class="juice-fall">${bakeryShapes[juiceFruit[v]]}</g></g>`;
}
function juiceMachine(fruits){
  return `<svg class="juice-machine" viewBox="0 0 152 202" aria-hidden="true">
    <ellipse cx="77" cy="190" rx="66" ry="9" fill="#673421" opacity=".26"/>
    <path d="M119 47Q160 42 135 93Q130 103 118 102" fill="none" stroke="#377687" stroke-width="15"/>
    <path d="M119 47Q160 42 135 93Q130 103 118 102" fill="none" stroke="#d7fafd" stroke-width="8"/>
    <path d="M19 27H128L116 135H34L24 52 7 31Z" fill="#e1fbff" fill-opacity=".88" stroke="#427685" stroke-width="4" stroke-linejoin="round"/>
    <path d="M39 117H111L109 128H41Z" fill="#8aced7"/>
    <g class="juice-contents">${fruits.map(juiceSlice).join('')}</g>
    <path d="M37 44L40 76M44 102L46 115" stroke="white" stroke-opacity=".82" stroke-width="7" stroke-linecap="round"/>
    <path d="M108 56H119M107 76H117M105 96H114" stroke="#548399" stroke-width="3" stroke-linecap="round"/>
    <rect x="54" y="5" width="44" height="20" rx="9" fill="#f76750" stroke="#994235" stroke-width="3"/>
    <rect x="16" y="16" width="116" height="17" rx="8" fill="#ff9870" stroke="#994235" stroke-width="3"/>
    <path d="M28 144Q31 130 41 130H108Q118 130 121 145L128 177Q132 192 114 192H33Q14 192 20 174Z" fill="#ed6048" stroke="#933934" stroke-width="4"/>
    <path d="M33 145Q75 132 116 145L121 170Q75 182 27 170Z" fill="#ff8262"/>
    <circle cx="74" cy="159" r="22" fill="#8d3b2d"/><circle cx="74" cy="157" r="19" fill="#fff9dd"/>
    <path d="M68 147V167L85 157Z" fill="#168477"/>
  </svg>`;
}
function juiceGuest(id,pose=''){
  return `<svg class="juice-guest" viewBox="-107 -178 214 272" aria-hidden="true"><g transform="scale(${id?-1:1} 1)">${forestAnimal(!id,pose,false)}</g></svg>`;
}
function juiceWeather(night){
  return `<svg viewBox="-38 -38 76 76" aria-hidden="true">${night?`<path fill="#ffed95" stroke="#ffc768" stroke-width="3" d="M8-30A31 31 0 1 0 31 14Q-10 21 8-30Z"/>
    <path d="M-18 1q4 4 7 0m-4 10q4 4 8 0" stroke="#854525" stroke-width="3.1" fill="none" stroke-linecap="round"/>`:forestSun()}</svg>`;
}
function juiceScenery(theme){
  const colors=[['#fcbca5','#fe755d'],['#f3aea6','#de4757'],['#7dd4b2','#138b7b'],['#b8a4f1','#6655aa']][theme];
  return `<svg class="juice-view" viewBox="0 0 600 360" preserveAspectRatio="none" aria-hidden="true">
    <g class="juice-cloud" fill="white" opacity=".82"><path d="M140 106q-28-16 4-33q13-29 38-13q39-38 54 14q42 10 11 32ZM365 137q-33 0 2-27q-4-27 26-16q21-33 43 7q52-3 20 32Z"/></g>
    <g class="juice-stars" fill="#ffefb3">${rangeOf(19).map(i=>`<path transform="translate(${19+i*173%569} ${53+i*79%144}) scale(${.55+i%3*.3})" d="M0-8Q1 0 7 0Q1 0 0 8Q-1 0-7 0Q-1 0 0-8"/>`).join('')}</g>
    <g class="juice-hills">
    <path d="M0 192Q142 105 320 186Q500 79 600 176V302H0Z" fill="#9dd58c"/>
    <path d="M0 200Q80 136 210 213Q490 125 600 211V299H0" fill="#6cbc89"/>
    ${[0,1].map(i=>`<g transform="translate(${i*600} 0) scale(${1-2*i} 1)">
      <path fill="#b26b42" d="M0 48H20L32 230H0Z"/><path fill="#55a869" d="M0 72Q81 120 39 174Q50 219 0 210Z"/>
      ${rangeOf(7).map(j=>stageFlower(19+j*31%256,215+j%3*9,.44+j%2*.2,j%2?'#ffdf58':'#fff2be')).join('')}
    </g>`).join('')}
    </g>
    <path d="M0 235H600V360H0Z" fill="#f4bd7e"/>
    <g fill="none" stroke="#d09456" stroke-width="4">
      <path d="M0 266H600M0 313H600M0 354H600M64 235L24 360M152 235L124 360M262 235L248 360M416 235L440 360M512 235L550 360"/>
    </g>
    <path d="M0 235H600" stroke="#ffdfa5" stroke-width="10"/>
    <path d="M0 327H600V360H0Z" fill="#b86844"/><path d="M0 329H600" stroke="#ffdd94" stroke-width="10"/>
    <g class="juice-lights">${rangeOf(9).map(i=>`<ellipse cx="${35+66*i}" cy="347" rx="6" ry="7" fill="#fff4c6"/>`).join('')}</g>
    <path d="M0 31H600" stroke="#4c324844" stroke-width="21"/>
    ${rangeOf(12).map(i=>`<g transform="translate(${50*i} 0)"><path d="M0 0H50V21A25 24 0 0 1 0 21Z" fill="${i%2?'#fff1c6':colors[1]}"/><path d="M0 0H50V22H0Z" fill="${i%2?'#fff9da':colors[0]}"/></g>`).join('')}
  </svg>`;
}
function juiceCover(theme){
  return `<span class="juice-cover theme-${theme}" aria-hidden="true">${juiceGuest(theme%2,'wave')}${juiceCup([[2,0],[0],[3],[1]][theme])}</span>`;
}
function juiceEntry(age){
  const theme=age==='little'?0:age+1;
  return `<button class="juice-entry">${juiceCover(theme)}<span><small>${['함께 만들기','과일 섞기','친구의 주문','기억 놀이'][theme]}</small>별빛 주스 가게</span>${icon('next')}</button>`;
}

// Inclusive hit targets for both the jug and the two friends. Native buttons
// remain the single source of actions for touch, pen, switch and keyboard.
function bindJuiceDrag(field) {
  let misses=0;
  const blend=field.querySelector('.juice-blend');
  const friends=[...field.querySelectorAll('.juice-friend')];
  bindPieceInput(field,{
    buttons:field.querySelectorAll('button'),ghost:field.querySelector('.juice-carry'),over:'juice-over',
    targets:button=>button.matches('.juice-fruit')?[blend]:button===blend && field.dataset.phase==='serve'?friends:[],
    draw:button=>button.querySelector('svg').outerHTML,
    drop(button,target){
      misses=0;
      (button===blend?target:button).click();
    },
    miss(targets){
      if(++misses>=2)targets.forEach(b=>b.classList.add('juice-show'));
    }
  });
}

function juiceSpark(flavor){
  const star='<path d="M0-23L7-8 23-6 11 6 14 22 0 14-14 22-11 6-23-6-7-8Z" stroke="#ef8c30" stroke-width="3" fill="#ffe57a"/>';
  const icons=[forestHeart(),'<circle r="20" fill="#a68ce8"/>'+forestBubble(0,0,22),forestSun(),
    '<path d="M-19 20Q-31-22 21-19Q27 26-19 20" stroke="#378767" stroke-width="3" fill="#a4e86b"/><path d="M-21 21L12-10" stroke="#4a9852" stroke-width="4"/>'];
  const rainbow=flavor.length===3?['#ff7888','#ffb531','#ffeb7f','#75dbb8','#a79bea'].map((c,i)=>
    `<path d="M${112+i*12} 212a${188-i*12} ${150-i*12} 0 1 1 ${376-i*24} 0" fill="none" stroke="${c}" stroke-width="13"/>`).join(''):'';
  return `<svg class="juice-spark" viewBox="0 0 600 360" aria-hidden="true">${rainbow}${[64,145,219,293,371,455,536].map((x,i)=>
    `<g transform="translate(${x} ${70+(i*57)%90}) scale(${.57+i%3*.15})"><g class="juice-pop" style="--beat:${i*.058}s">${flavor.length>=3?star:icons[flavor[i%flavor.length]]}</g></g>`).join('')}</svg>`;
}

function openJuice(age){
  const little=age==='little',theme=little?0:age+1;
  const choices=little?[0,2]:rangeOf(4);
  const found=new Map();
  let mode=little?0:age, dark=age===2, fruits=[],order=[],covered=false,phase='fill',guest=-1;
  let lastOrder='', lastLine='';
  setScreen(false);
  opened('별빛 주스 가게','손가락으로 과일을 넣고 섞은 뒤 토리나 보리에게 건네 보세요. 서로 다른 두 가지를 섞으면 어떤 색이 될까요?');
  render(`<section class="juice-shop theme-${theme}">
    <h1 tabindex="-1">별빛 주스 가게</h1>
    ${little?'':`<div class="juice-tabs" role="group" aria-label="놀이 방법">${juiceTypes.map(s=>`<button>${s}</button>`).join('')}</div>`}
    <div class="juice-guide"><div class="juice-ticket"></div>
      <div class="juice-speech"><span role="status"></span>${listen('juice-pick','한 번 더')}</div></div>
    <div class="juice-field" data-phase="fill">
      <div class="juice-stage">
        ${juiceScenery(theme)}<button class="juice-weather"></button><div class="juice-fx"></div>
        ${juiceFriends.map((name,i)=>`<button class="juice-friend pal-${i}"></button>`).join('')}
        <button class="juice-blend"></button>
      </div>
      <div class="juice-tray">${choices.map(i=>`<button class="juice-fruit" data-fruit="${i}" aria-label="${juiceName(i)} 넣기">${juicePiece(i)}<span>${juiceName(i)}</span></button>`).join('')}</div>
      <span class="juice-carry" aria-hidden="true"></span>
      <p class="juice-description" role="status"></p>
    </div>
    <div class="juice-actions">
      <button class="pill juice-undo">${icon('replay')}하나 빼기</button>
      <button class="pill juice-book" aria-expanded="false">맛 모음</button>
      <button class="pill juice-end">잘 자요</button>
    </div>
    <div class="juice-list" hidden></div>
    <div class="juice-finish" hidden>
      <button class="pill juice-wake">더 놀기</button>
      <button class="primary juice-leave">${icon('home')}가게 나가기</button>
    </div>
  </section>`);
  attachTutorial('juice');
  const root=app.querySelector('.juice-shop'),one=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const field=one('.juice-field'),blend=one('.juice-blend'),ticket=one('.juice-ticket');
  const book=one('.juice-book'),list=one('.juice-list'),weather=one('.juice-weather');
  const replay=one('.juice-speech .listen'),friends=all('.juice-friend'),tabs=all('.juice-tabs button');
  const setCue=(line,play=true)=>{
    if(lastLine!==line){
      lastLine=line;
      one('.juice-speech span').textContent=juiceLines[line];
      replay.dataset.play=line;
    }
    if(play){stopAudio();speak([line],replay);}
  };
  replay.onclick=()=>speak([lastLine],replay);
  function themeSky(){
    root.classList.toggle('night',dark);
    weather.innerHTML=juiceWeather(dark);
    weather.setAttribute('aria-label',dark?'해 띄우기':'달 띄우기');
  }
  weather.onclick=()=>{
    dark=!dark;
    themeSky();
    popSound();
    speak([dark?'juice-night':'juice-day']);
  };
  let ticketState;
  function showOrder(){
    const state=[mode,covered,order.join(''),phase==='served'].join('/');
    if(ticketState===state)return;
    ticketState=state;
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
    ticket.hidden=!mode || phase==='served';
    ticket.innerHTML=mode?`<span>주문</span><span class="juice-recipe" role="img" aria-label="${covered?'가린 주문':order.map(juiceName).join(', ')}">
      ${order.map(i=>covered?'<b>?</b>':juicePiece(i)).join('')}</span>
      ${mode===2?`<button class="peek-juice">${covered?'다시 보기':'가리기'}</button>`:''}
      <button class="swap-juice" aria-label="다른 주문">${icon('replay')}</button>`:'';
    if(mode===2)one('.peek-juice').onclick=()=>{
      covered=!covered;
      showOrder();
      one('.peek-juice').focus({preventScroll:true});
      if(!covered)speak(order.map(i=>'bakery-'+juiceFruit[i]));
    };
    if(mode)one('.swap-juice').onclick=()=>{
      newOrder();
      one('.swap-juice').focus({preventScroll:true});
      speak(order.map(i=>'bakery-'+juiceFruit[i]));
    };
  }
  function newOrder(){
    covered=false;
    if(mode){
      // Draw a pair or trio of different fruits. Sequence never matters.
      const pool=mode===1?['01','02','03','12','13','23']:['012','013','023','123'];
      order=[...shuffled(pool.filter(k=>k!==lastOrder))[0]].map(Number);
      lastOrder=order.join('');
    }else order=[];
    showOrder();
  }
  function guests(){
    friends.forEach((b,i)=>{
      const happy=guest===i,ready=phase==='serve';
      b.classList.toggle('sipping',happy);
      b.innerHTML=juiceGuest(i,happy?'wave':ready?'five':'')+(happy?juiceCup(fruits):'')+`<span>${juiceFriends[i]}</span>`;
      b.setAttribute('aria-label',juiceFriends[i]+(ready?'에게 주기':'에게 인사하기'));
    });
  }
  function gallery(){
    book.setAttribute('aria-expanded',!list.hidden);
    if(list.hidden)return;
    list.innerHTML=found.size?[...found.values()].map(f=>`<button aria-label="${f.map(juiceName).join(', ')} 다시 만들기">
      ${juiceCup(f)}<span>${f.map(juicePiece).join('')}</span></button>`).join(''):'주스를 건네면 여기 모여요.';
    all('.juice-list button').forEach((b,i)=>b.onclick=()=>{
      fruits=[...[...found.values()][i]];
      phase='fill';guest=-1;
      list.hidden=true;
      draw('juice-blend');
      blend.focus();
    });
  }
  function draw(line,play=true){
    field.dispatchEvent(new Event('interrupt'));
    const changed=!blend.firstChild || field.dataset.phase!==phase;
    if(changed)field.dataset.phase=phase;
    all('.juice-show,.juice-hint').forEach(b=>b.classList.remove('juice-show','juice-hint'));
    const filling=phase==='fill', served=phase==='served',ready=phase==='serve';
    const content=fruits.map(juiceName).join(', ');
    if(changed){
      guests();
      one('.juice-fx').innerHTML=served?juiceSpark(juiceFlavor(fruits)):'';
      blend.innerHTML=(filling?juiceMachine(fruits):juiceCup(fruits))+'<span></span>';
      one('.juice-undo').innerHTML=icon('replay')+(ready?'섞기 전':'하나 빼기');
    }else if(filling){
      // Keep still fruit still. Only the new piece should fall into the jug.
      const slices=blend.querySelector('.juice-contents');
      let i=0;
      while(i<fruits.length && slices.children[i]?.dataset.slice===String(fruits[i]))i++;
      while(slices.children.length>i)slices.lastElementChild.remove();
      for(;i<fruits.length;i++)slices.insertAdjacentHTML('beforeend',juiceSlice(fruits[i],i));
    }
    blend.lastElementChild.textContent=served?'한 잔 더':ready?'건네기':fruits.length?'섞기':'과일 쏙';
    blend.setAttribute('aria-label',served?'한 잔 더 만들기':ready?'주스 건네기, 친구 고르기':fruits.length?content+' 섞기':'과일 쏙, 믹서에 과일 넣는 법');
    blend.classList.toggle('is-full',filling && !!fruits.length);
    one('.juice-description').textContent=served?juiceFriends[guest]+'에게 준 주스 · '+content:content;
    one('.juice-undo').hidden=served;
    one('.juice-undo').disabled=!fruits.length;
    one('.juice-tray').hidden=!filling;
    tabs.forEach(b=>b.disabled=served);
    for(const b of all('.juice-fruit'))b.disabled=fruits.length===4;
    (ready?friends:served || fruits.length?[blend]:[one('.juice-fruit')]).forEach(b=>b.classList.add('juice-hint'));
    showOrder();
    if(served || (list.hidden && book.getAttribute('aria-expanded')==='true'))gallery();
    setCue(line,play);
  }
  const welcome=()=>['juice-pick','juice-recipe','juice-memory'][mode];
  tabs.forEach((b,i)=>b.onclick=()=>{
    if(mode===i)return;
    mode=i;
    newOrder();
    setCue(phase==='serve'?'juice-share':welcome());
  });
  all('.juice-fruit').forEach(b=>b.onclick=()=>{
    if(phase!=='fill'||fruits.length>=4)return;
    const i=Number(b.dataset.fruit);
    fruits.push(i);
    if(mode===2 && fruits.length===1)covered=true;
    popSound();
    draw('juice-blend',false);
    speak(['bakery-'+juiceFruit[i]]);
    if(fruits.length===4)blend.focus({preventScroll:true});
  });
  function nextCup(){
    phase='fill';guest=-1;fruits=[];
    newOrder();
    draw(welcome());
    one('.juice-fruit').focus({preventScroll:true});
  }
  blend.onclick=()=>{
    if(phase==='served')return nextCup();
    if(phase==='serve'){
      friends.forEach(b=>b.classList.add('juice-show'));
      friends[0].focus({preventScroll:true});
      return setCue('juice-give');
    }
    if(!fruits.length){
      one('.juice-fruit').classList.add('juice-show');
      return setCue('juice-first');
    }
    phase='serve';
    popSound();
    draw('juice-share');
  };
  one('.juice-undo').onclick=()=>{
    const unmix=phase==='serve';
    if(unmix)phase='fill';
    else if(phase==='fill' && fruits.length)fruits.pop();
    else return;
    draw(fruits.length?'juice-blend':'juice-pick',false);
    speak([unmix?'juice-blend':'juice-undo']);
  };
  friends.forEach((b,i)=>b.onclick=()=>{
    const who=i?'bori':'tori';
    if(phase!=='serve'){
      b.querySelector('.juice-guest').outerHTML=juiceGuest(i,'wave');
      popSound();
      speak(['juice-'+who]);
      return;
    }
    guest=i;phase='served';
    const flavor=juiceFlavor(fruits);
    const match=mode && order.join('')===[...fruits].sort().join('');
    const group=flavor.length===1?flavor:flavor.length+2;
    if(!found.has(flavor))found.set(flavor,fruits.slice());
    popSound();
    draw('juice-'+(match?'match':group)+'-'+who);
  });
  book.onclick=()=>{
    list.hidden=!list.hidden;
    gallery();
    if(!list.hidden){speak(['juice-menu']);list.scrollIntoView({block:'nearest'});}
    else stopAudio();
  };
  function bedtime(sleep){
    if(sleep)field.dispatchEvent(new Event('interrupt'));
    root.classList.toggle('asleep',sleep);
    ['.juice-actions','.juice-guide','.juice-field','.juice-tabs','.how-heading .try-how'].forEach(sel=>{
      const el=one(sel);
      if(el)el.hidden=sleep;
    });
    one('.juice-finish').hidden=!sleep;
    if(sleep){
      list.hidden=true;
      gallery();
      one('.juice-finish').insertAdjacentHTML('afterbegin',`<div class="juice-bed"><h2>잘 자, 토리야. 잘 자, 보리야.</h2>
        ${juiceWeather(true)}<div>${juiceGuest(0,'rest')}${juiceGuest(1,'solo')}</div><span aria-hidden="true"></span></div>`);
      one('.juice-leave').focus();
      speak(['juice-sleep','juice-goodnight-tori','juice-goodnight-bori']);
    }else{
      stopAudio();
      one('.juice-bed').remove();
      one('.juice-end').focus();
    }
  }
  one('.juice-end').onclick=()=>bedtime(true);
  one('.juice-leave').onclick=()=>showHome();
  one('.juice-wake').onclick=()=>bedtime(false);
  bindJuiceDrag(field);
  themeSky();
  newOrder();
  draw(welcome());
}

function juiceDemo(stage,done){
  const pick=(art,label)=>`<button class="juice-example" data-pick="0" aria-label="${label}">${art}</button>`;
  stage('juice-first',pick(juicePiece(0),'딸기 넣기'),()=>{
    stage('juice-mix',pick(juiceMachine([0]),'섞기'),()=>{
      stage('juice-give',juiceCup([0])+pick(juiceGuest(0),'토리에게 주기'),()=>{
        done(juiceGuest(0,'wave')+juiceCup([0]),'juice-0-tori');
      });
    });
  });
}
