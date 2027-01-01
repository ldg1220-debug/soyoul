// The side games share the ocean drawings and never change the bubble score.
const reefLines={
  "reef-crown": "진주를 톡! 왕관으로 끌어도 돼.",
  "reef-pairs": "같은 친구 둘을 찾아볼까?",
  "reef-chart": "지도대로 눌러 봐. 잠수함을 끌어도 돼.",
  "reef-crowned": "우와, 왕관이 반짝반짝해!",
  "reef-together": "짝꿍을 모두 만났어!",
  "reef-treasure": "보물 상자가 열렸어!",
  "reef-look": "조개 속을 살짝 볼까?",
  "reef-light": "빛나는 곳을 눌러 봐.",
  "reef-back": "방울 놀이로 돌아왔어."
};
const reefGames=[
  {title:'진주 왕관',intro:'reef-crown',short:'조개를 톡톡',idea:'종이에 왕관을 그려요. 아이가 고른 모양을 한 칸씩 함께 그려 넣어요.',end:'reef-crowned',count:[3,4,5],unit:'진주',hint:'다음 진주'},
  {title:'산호 짝꿍',intro:'reef-pairs',short:'같은 친구 찾기',idea:'같은 양말 두 짝을 나란히 놓아요. 섞은 뒤 무늬가 같은 짝을 함께 찾아요.',end:'reef-together',count:[2,3,4],unit:'짝꿍',hint:'살짝 보기'},
  {title:'보물 항로',intro:'reef-chart',short:'잠수함 길 찾기',idea:'별과 하트를 그려요. 아이가 가리킨 순서대로 손가락 잠수함을 움직여요.',end:'reef-treasure',count:[3,4,5],unit:'항로',hint:'길 안내'}
];
const reefMarks=['별','하트','물방울','세모','달','꽃'];

function reefGold(){
  return `<svg viewBox="0 0 260 100" preserveAspectRatio="none">
        <path d="M23 90 5 18 70 52 84 12 110 46 130 4 150 46 176 12 190 52 255 18 237 90Z" stroke="#985524" stroke-linejoin="round" stroke-width="5" fill="#ffd856"/>
        <path d="M25 86Q130 67 235 86" stroke="#fff0a9" fill="none" stroke-width="11"/>
      </svg>`;
}

function reefCover(age){
  return age===2?reefSub():oceanArt(age===0?3:10);
}

function reefEntry(age){
  const game=reefGames[age];
  const art=reefCover(age);
  const hint=game.short;
  return `<div class="reef-link reef-tone-${age}">
    <button class="reef-entry" data-line="${game.intro}">
      <span class="reef-bay" aria-hidden="true">${art}</span>
      <span><small>${hint}</small>${game.title}</span>${icon('next')}
    </button>${listen(game.intro,game.title+' 놀이 방법')}</div>`;
}

function reefJewel(n){
  const shapes=[
    'M25 3 32 17 47 19 36 30 38 46 25 39 11 46 14 30 3 19 18 17Z',
    'M25 45C12 35-3 24 5 12Q14 1 25 14Q35 1 45 12C53 24 38 35 25 45Z',
    'M25 4Q45 22 42 32C39 51 11 51 8 32Q5 22 25 4Z',
    'M25 5L47 43H3Z',
    'M33 4A21 21 0 1 0 45 33A19 19 0 0 1 33 4Z',
    'M16 14C14 0 36 0 34 14C49 7 54 29 39 29C51 42 29 52 25 37C20 52 0 43 11 29C-4 29 1 7 16 14Z'
  ];
  return `<svg class="reef-jewel" viewBox="0 0 50 50" aria-hidden="true">
    <path d="${shapes[n]}" stroke="#553563" stroke-width="3.2" stroke-linejoin="round"
      fill="${['#ffcf36','#ff708e','#4ccbe3','#a4db4f','#c49afa','#ff9945'][n]}"/>
    <path d="${['M23 15l-3 6','M10 19q0-6 6-6','M15 30l4-8','M17 31l5-9','M13 27q-1-7 5-12','M22 12l3-2'][n]}" stroke="white" stroke-width="4" stroke-linecap="round"/>
    ${n===5?'<circle cx="25" cy="24" r="6" fill="#ffe963"/>':''}</svg>`;
}

function reefShell(){
  return `<svg class="reef-shell" viewBox="0 0 112 100" aria-hidden="true">
    <ellipse cx="56" cy="87" rx="41" ry="8" fill="#113861" opacity=".27"/>
    <g stroke="#91416e" stroke-width="3.5" stroke-linejoin="round">
      <path fill="#ff8c88" d="M8 60Q1 82 37 88Q56 98 78 88Q111 82 104 60Z"/>
      <path fill="#ffbe9d" d="M39 82Q0 73 5 43Q6 34 14 32Q11 19 27 18Q29 6 43 10Q56-1 69 10Q83 6 85 18Q101 19 98 32Q106 34 107 43Q112 73 73 82Z"/>
      <path d="M14 32Q16 48 42 72M27 18Q32 47 48 68M43 10Q46 47 53 68M69 10Q66 47 59 68M85 18Q80 47 64 68M98 32Q96 48 70 72" fill="none" stroke="#f5897e"/>
      <path d="M37 86Q56 63 75 86Q56 94 37 86Z" fill="#ffd689"/>
    </g>
    <path d="M50 18Q54 13 61 16M35 22l2-3M79 25l-1-4" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
}

function reefSub(){
  return `<svg class="reef-sub" aria-hidden="true" viewBox="0 0 120 92">
    <g stroke="#492d52" stroke-width="4" stroke-linejoin="round">
      <path fill="#ff8259" d="M48 36V11Q48 4 57 4H74V17H61V36M32 54L6 34V74Z"/>
      <rect x="18" y="25" width="93" height="56" rx="28" fill="#ffb725"/>
      <path d="M28 48Q33 34 49 34H60" fill="none" stroke="#fff4a2" stroke-linecap="round"/>
      <circle cx="82" cy="52" r="19" fill="#fff6be"/>
      <circle cx="82" cy="52" r="13" fill="#76e3e7" stroke-width="2"/>
      <path d="M32 56h17m-13 8h10" stroke-linecap="round"/>
    </g><circle cx="78" cy="47" r="4" fill="white"/></svg>`;
}

function reefChest(){
  // The open frame is the default for static previews and reduced motion.
  return `<svg class="reef-chest" viewBox="0 0 110 96" aria-hidden="true">
    <g stroke="#462449" stroke-width="4" stroke-linejoin="round">
      <g class="reef-lid">
        <path d="M15 54 10 21Q8 5 25 5H85Q102 5 100 21L95 54Z" fill="#ffb049"/>
        <path d="M23 48 18 21Q17 14 26 14H84Q93 14 92 21L87 48Z" fill="#49265c"/>
        <path d="M23 41 21 29Q54 17 89 29L87 41Z" fill="#72336b" stroke="none"/>
        <path d="M13 45V23M97 45V23" stroke="#ffe78b" stroke-width="3"/>
      </g>
      <path d="M5 56 15 43H95L105 56Z" fill="#a55433"/>
      <g class="reef-loot" fill="#ffcb30" stroke="#ac5424" stroke-width="3">
        <circle cx="27" cy="49" r="11"/><circle cx="43" cy="45" r="12"/>
        <circle cx="80" cy="50" r="12"/><circle cx="66" cy="44" r="13"/>
        <circle cx="52" cy="52" r="13"/>
        <path d="M21 48Q24 41 30 44M59 42Q63 35 70 38M45 51Q48 44 55 46"
          stroke="#fff5a2" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M45 12Q46 22 55 23Q46 25 45 34Q43 25 35 23Q43 22 45 12Z" fill="#fff8ad" stroke="none"/>
      </g>
      <g class="reef-shut" visibility="hidden">
        <path d="M5 57V45Q5 24 26 24H84Q105 24 105 45V57Z" fill="#d86a38"/>
        <path d="M22 56V41Q22 31 30 26M88 56V41Q88 31 80 26" fill="none" stroke="#ffdb63" stroke-width="9"/>
      </g>
      <path d="M5 56H105L100 86Q99 91 93 91H17Q11 91 10 86Z" fill="#e87c39"/>
      <path d="M10 74H100" stroke="#ab4931" stroke-width="3"/>
      <path d="M21 57 24 89M89 57 86 89" stroke="#ffdc5b" stroke-width="9"/>
      <rect x="4" y="54" width="102" height="9" rx="4" fill="#ffcd55"/>
      <rect x="44" y="56" width="22" height="23" rx="6" fill="#ffdc56"/>
    </g><path d="M55 66V72" stroke="#462449" stroke-width="6" stroke-linecap="round"/></svg>`;
}

// The host stays mounted behind the activity. Level switches and the short
// rehearsal only swap the current board, preserving each unfinished move.
function bindReef(trigger,run,{leaveRoom,showBubbles}){
  const room=trigger.closest('.bubbles-room');
  const age=run.age,game=reefGames[age];
  const cache=new Map();
  let panel,level=run.level,active;
  function stop(){
    stopAudio();
    active?.querySelector('.reef-board').dispatchEvent(new Event('interrupt'));
  }
  function open(which,practice=false){
    stop();
    if(!practice)level=which;
    const key=practice?'practice':level;
    if(!cache.has(key)){
      const board=reefBoard(age,which,practice,open,close);
      if(!practice)cache.set(key,board);
      active=board;
    }else active=cache.get(key);
    panel.replaceChildren(active);
    window.scrollTo(0,0);
    active.querySelector('h1').focus({preventScroll:true});
    active.querySelector('.reef-prompt .listen').click();
  }
  function close(){
    stop();
    if(leaveRoom)return leaveRoom();
    showBubbles();
    opened(run.item.title,playIdeas.bubbles);
    panel.hidden=true;
    room.hidden=false;
    trigger.focus({preventScroll:true});
    trigger.scrollIntoView({block:'nearest'});
    speak(['reef-back']);
  }
  trigger.onclick=()=>{
    if(!leaveRoom)opened(game.title,game.idea);
    if(!panel){
      panel=document.createElement('div');
      panel.className='reef-room';
      room.after(panel);
      render.session?.signal.addEventListener('abort',stop,{once:true});
    }
    room.hidden=true;
    panel.hidden=false;
    open(level);
  };
  // A replay replaces only the finished board. Practice has no saved deck.
  function again(which,practice){
    if(!practice)cache.delete(which);
    open(which,practice);
  }
  function reefBoard(age,which,practice,choose,back){
    const n=practice?2:game.count[which];
    const section=document.createElement('section');
    section.className='reef-scene reef-'+age;
    section.innerHTML=`<div class="reef-head">
        <h1 tabindex="-1">${practice?'따라 해 보기':game.title}</h1>
        <button class="pill reef-try">${icon('tap')}${practice?'돌아가기':'따라 해 보기'}</button></div>
      ${practice?'':`<div class="reef-levels" role="group" aria-label="난이도">${levelNames.map((name,i)=>
        `<button class="pill" aria-pressed="${i===which}">${name}</button>`).join('')}</div>`}
      <div class="reef-prompt" aria-live="polite"></div>
      <div class="reef-board" role="group" aria-label="${game.title}">${seaFloor(age,'reef-'+which)}</div>
      <div class="reef-status"><span role="status" aria-atomic="true"><span class="reef-count"></span><span class="reef-announcement"></span></span>
        <button class="pill reef-help" aria-pressed="false">${game.hint}</button></div>
      <div class="reef-actions">
        <button class="pill reef-return">${practice?'돌아가기':leaveRoom?'놀이 고르기':'방울 놀이'}</button>
        <button class="pill reef-redo">${icon('replay')}${practice?'한 번 더':'새 놀이'}</button>
      </div>`;
    const board=section.querySelector('.reef-board'),line=section.querySelector('.reef-prompt');
    const help=section.querySelector('.reef-help'),status=section.querySelector('[role=status]');
    const redo=section.querySelector('.reef-redo');
    const practiceButton=section.querySelector('.reef-try');
    practiceButton.hidden=practice;
    practiceButton.onclick=()=>choose(0,true);
    section.querySelectorAll('.reef-levels button').forEach((b,i)=>b.onclick=()=>{
      if(which!==i)choose(i);
    });
    section.querySelector('.reef-return').onclick=practice?()=>choose(level):back;
    redo.onclick=()=>again(which,practice);
    function prompt(id){
      line.innerHTML=lineRow(id,reefLines[id],'line-reef');
      const button=line.querySelector('.listen');
      button.onclick=()=>speak([id],button);
    }
    const count=status.querySelector('.reef-count');
    const announcement=status.querySelector('.reef-announcement');
    function mark(button,label,hint){
      button.classList.toggle('reef-cue',!!hint);
      if(hint)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.setAttribute('aria-label',hint?label+', '+hint:label);
    }
    function progress(k){
      const complete=k===n;
      if(board.classList.contains('reef-finished')!==complete){
        prompt(complete?game.end:game.intro);
        if(complete)speak([game.end]);
      }
      board.classList.toggle('reef-finished',complete);
      const message=complete?'다 했어요!':game.unit+' '+k+' / '+n;
      const cue=board.querySelector('.reef-cue');
      const next=cue?' · '+cue.getAttribute('aria-label'):'';
      if(count.textContent!==message)count.textContent=message;
      if(announcement.textContent!==next)announcement.textContent=next;
      redo.classList.toggle('ready',complete);
      redo.disabled=!complete && !practice;
    }
    prompt(game.intro);
    progress(0);
    const config={board,n,help,progress,mark,practice,level:which};
    [reefCrown,reefPairs,reefChart][age](config);
    if(practice && !help.matches('[aria-pressed=true]'))help.click();
    return section;
  }
}

// Share the forgiving touch handling with the orchard. Bind before the board
// is mounted, so parked boards own their handlers, just like the post office.
function reefInput(board,buttons,options={}){
  const ghost=document.createElement('span');
  ghost.className='reef-ghost';
  ghost.hidden=true;
  ghost.setAttribute('aria-hidden','true');
  board.append(ghost);
  bindPieceInput(board,{buttons,ghost,targets:()=>[],lift:stopAudio,...options});
}

// Both the cover rehearsal and the game accept drops anywhere on the crown.
function bindCrownDrag(board,buttons){
  const crown=board.querySelector('.reef-gold,.reef-mini-gold');
  reefInput(board,buttons,{
    targets:button=>button.ariaPressed==='true'?[]:[crown],
    draw:button=>button.querySelector('.reef-jewel').outerHTML,
    drop:button=>{if(button.ariaPressed!=='true')button.click();}
  });
}

function reefCrown({board,n,help,progress,mark,practice}){
  const jewels=practice?[0,1]:takeQuestions('reef-jewels',rangeOf(6),n);
  board.insertAdjacentHTML('beforeend',`<div class="reef-royal">
    <div class="reef-gold" aria-hidden="true">
      ${reefGold()}
      <div>${jewels.map(id=>`<span>${reefJewel(id)}</span>`).join('')}</div>
    </div>${oceanArt(3)}</div>
    <div class="reef-shells">${jewels.map(id=>`<button aria-label="${reefMarks[id]} 진주" aria-pressed="false">
      ${reefShell()}${reefJewel(id)}</button>`).join('')}</div>`);
  const places=board.querySelectorAll('.reef-gold span');
  const buttons=[...board.querySelectorAll('button')];
  bindCrownDrag(board,buttons);
  function guide(){
    help.disabled=buttons.every(b=>b.ariaPressed==='true');
    const next=help.ariaPressed==='true' && buttons.find(b=>b.ariaPressed==='false');
    buttons.forEach((b,i)=>mark(b,reefMarks[jewels[i]]+' 진주',b===next && '다음 진주'));
    progress(board.querySelectorAll('.set').length);
  }
  help.onclick=()=>{
    help.ariaPressed=String(help.ariaPressed!=='true');
    guide();
    if(!practice && board.querySelector('.reef-cue'))speak(['reef-light']);
  };
  buttons.forEach((b,i)=>b.onclick=()=>{
    stopAudio();
    popSound();
    const adding=b.ariaPressed!=='true';
    b.ariaPressed=String(adding);
    places[i].classList.toggle('set',adding);
    const pal=board.querySelector('.reef-royal .sea-animal');
    pal.classList.toggle('reef-wiggle',adding);
    pal.classList.toggle('reef-bob',!adding);
    guide();
  });
}

function reefPairs({board,n,help,progress,mark,practice}){
  const ids=practice?[2,10]:takeQuestions('reef-friends',rangeOf(oceanFriends.length),n);
  const deck=practice?[2,10,2,10]:shuffled([...ids,...ids]);
  board.insertAdjacentHTML('beforeend',`<div class="reef-cards" style="--pairs:${n}">${deck.map(
    (id,i)=>`<button class="reef-card" aria-label="${i+1}번 조개">${reefShell()}${oceanArt(id)}${reefJewel(1)}</button>`
  ).join('')}</div>`);
  const buttons=[...board.querySelectorAll('button')];
  const found=new Set();
  let face=[],misses=0;
  function show(){
    const peek=help.ariaPressed==='true';
    const cue=face.length===1 && (practice || misses>=2);
    buttons.forEach((b,i)=>{
      const done=found.has(deck[i]);
      const visible=done||face.includes(i)||peek;
      b.classList.toggle('revealed',visible);
      b.classList.toggle('paired',done);
      // Peeking reveals the deck without changing which shell awaits a partner.
      b.setAttribute('aria-pressed',String(face.length===1 && face[0]===i));
      const label=(i+1)+'번 조개'+(visible?', '+oceanFriends[deck[i]][0]:'')+(done?', 짝꿍':'');
      mark(b,label,cue && deck[i]===deck[face[0]] && i!==face[0] && '같은 짝');
    });
    progress(found.size);
    help.disabled=found.size===n;
    help.textContent=peek?'다시 덮기':'살짝 보기';
  }
  help.onclick=()=>{
    help.ariaPressed=String(help.ariaPressed!=='true');
    show();
    if(!practice && help.ariaPressed==='true')speak(['reef-look']);
  };
  reefInput(board,buttons);
  buttons.forEach((b,i)=>b.onclick=()=>{
    const id=deck[i];
    if(found.has(id))return speak(['sea-name-'+id]);
    stopAudio();
    popSound();
    // Both different friends stay visible until the next intentional tap.
    if(face.length===2)face=[];
    if(!face.includes(i))face.push(i);
    if(face.length===2){
      if(deck[face[0]]===id){
        found.add(id);
        face=[];
        misses=0;
      }else misses++;
    }
    show();
    if(found.size<n)speak(['sea-name-'+id]);
  });
}

function reefChart({board,n,help,progress,mark,practice}){
  help.insertAdjacentHTML('afterbegin',`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"
    fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5">
    <path stroke-dasharray="2 4" d="M3 20Q3 8 16 8"/><path d="M13 8h8l-5-5m5 5-5 5"/></svg>`);
  const route=practice?[0,1]:takeQuestions('reef-voyage',rangeOf(6),n);
  const spare=shuffled(rangeOf(6).filter(id=>!route.includes(id)))[0];
  const tokens=practice?route:shuffled([...route,spare]);
  const points=[
    [[27,51],[76,60]],
    [[21,44],[77,44],[23,77],[77,77]],
    [[19,41],[50,37],[81,41],[23,74],[77,74]],
    [[18,38],[50,33],[82,38],[18,70],[50,61],[82,70]]
  ][n-2];
  const origin=[50,86];
  board.insertAdjacentHTML('beforeend',`<svg class="reef-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="#ffe072" stroke-width="1.4" stroke-dasharray="2 2" stroke-linecap="round"/>
    </svg>
    <div class="reef-map" role="img" aria-label="지도 순서, ${route.map(id=>reefMarks[id]).join(', ')}">
      ${route.map(id=>`<span>${reefJewel(id)}</span>`).join('')}</div>
    ${tokens.map((id,i)=>`<button class="reef-port" style="left:${points[i][0]}%;top:${points[i][1]}%" aria-label="${reefMarks[id]}">
      ${reefJewel(id)}</button>`).join('')}
    <button class="reef-pilot" aria-label="잠수함 끌기 또는 길 안내">${reefSub()}</button>
    ${reefChest()}`);
  const ports=[...board.querySelectorAll('.reef-port')],pilot=board.querySelector('.reef-pilot');
  const map=[...board.querySelectorAll('.reef-map span')];
  const steps=[origin];
  let misses=0,lastPortTap=-Infinity;
  function draw(){
    const k=steps.length-1,complete=k===n;
    const guide=misses>=2 || help.ariaPressed==='true';
    board.setAttribute('aria-label',complete?'보물 상자가 열렸어요':'다음 모양, '+reefMarks[route[k]]);
    map.forEach((b,i)=>{
      b.classList.toggle('visited',i<k);
      if(i!==k)b.classList.remove('reef-remind');
      b.classList.toggle('next',i===k);
    });
    // Capture focus before disabling a port blurs it. A held Enter must
    // land on the result, never on a button that starts another round.
    const focusResult=complete && board.contains(document.activeElement);
    ports.forEach((b,i)=>{
      b.disabled=complete;
      const j=route.indexOf(tokens[i]);
      b.classList.toggle('visited',j!==-1 && j<k);
      mark(b,reefMarks[tokens[i]]+(b.matches('.visited')?', 지나온 곳':''),guide && k===j && '다음 길');
    });
    board.querySelector('polyline').setAttribute('points',steps.map(p=>p.join(',')).join(' '));
    const [x,y]=steps.at(-1);
    pilot.style.left=x+'%';
    pilot.style.top=y+'%';
    pilot.hidden=complete;
    help.disabled=complete;
    if(complete)help.ariaPressed='false';
    progress(k);
    if(focusResult){
      board.tabIndex=-1;
      board.focus({preventScroll:true});
    }
  }
  function move(port){
    const i=ports.indexOf(port),k=steps.length-1;
    if(k===n || port.matches('.visited'))return;
    stopAudio();
    if(tokens[i]===route[k]){
      popSound();
      lastPortTap=performance.now();
      steps.push(points[i]);
      misses=0;
    }else{
      // Nothing is lost. The next symbol on the map is always visible.
      misses++;
    }
    draw();
    if(misses===1)map[k].classList.add('reef-remind');
    if(misses===2)speak(['reef-light']);
  }
  help.onclick=()=>{
    help.ariaPressed=String(help.ariaPressed!=='true');
    if(help.ariaPressed==='false'){
      // Explicitly declining help also clears the current automatic cue.
      misses=0;
      map.forEach(b=>b.classList.remove('reef-remind'));
      stopAudio();
    }
    draw();
    if(!practice && help.ariaPressed==='true')speak(['reef-light']);
  };
  pilot.onclick=()=>help.click();
  ports.forEach(b=>b.onclick=()=>move(b));
  // A follow-up tap can land on the submarine covering the last stop.
  // Keep keyboard activation, explicit help, drags and the next port available.
  reefInput(board,[...ports,pilot],{
    targets:button=>button===pilot?ports:[],
    draw:reefSub,
    drop:(_,target)=>move(target),
    ignoreTap:(button,event)=>{
      // A stalled frame can delay this handler past the 700 ms boundary.
      // Compare release times, not the time spent dispatching the events.
      const now=event.timeStamp;
      // During travel the same finger can still hit the port under the pilot.
      const sameStop=button===pilot || points[ports.indexOf(button)]===steps.at(-1);
      if(!sameStop || now-lastPortTap>=700)return false;
      // Wait for a pause in the tap sequence, even if it spans several seconds.
      lastPortTap=now;
      return true;
    }
  });
  draw();
}

// The drag is optional. The destination button serves tap, keyboard and switches.
function bindRouteDemo(scene){
  const pilot=scene.querySelector('.reef-mini-pilot');
  const port=scene.querySelector('[data-pick]');
  reefInput(scene,[pilot,port],{
    targets:piece=>piece===pilot?[port]:[],
    draw:reefSub,
    drop:()=>port.click()
  });
}

// Two guided moves use fixed pictures and never draw from the live decks.
function reefDemo(age,stage,done,target,board){
  const game=reefGames[age];
  const scene=html=>`<div class="reef-demo reef-tone-${age}">${html}</div>`;
  const tile=html=>`<span class="reef-tile">${html}</span>`;
  const row=html=>`<div class="reef-row">${html}</div>`;
  function turn(first){
    const pilot=`<span class="reef-mini-pilot" aria-hidden="true">${reefSub()}</span>`;
    let art='',pieces='';
    if(age===0){
      const crown=`<div class="reef-mini-gold">${reefGold()}${row([0,1].map(i=>
        tile(i===first||first===2?reefJewel(i):'')).join(''))}</div>`;
      art=crown;
    }else if(age===2){
      art=row(tile(reefJewel(0))+icon('next')+tile(reefJewel(1)));
      pieces=first===null?pilot:'<span class="reef-wake" aria-hidden="true"></span>';
    }
    for(const i of [0,1]){
      const seen=first===i || first===2;
      if(age===0){
        const shell=tile(reefShell()+(seen?'':reefJewel(i)));
        pieces+=seen?shell:target(shell,i,reefMarks[i]+' 진주');
      }else if(age===1){
        pieces+=seen?tile(oceanArt(10)):target(tile(reefShell()),i,(i+1)+'번 조개');
      }else{
        const next=first===null?0:1;
        if(seen)pieces+=pilot;
        else pieces+=i===next?target(tile(reefJewel(i)),i,reefMarks[i]):tile(reefJewel(i));
      }
    }
    const finished=first===2;
    if(finished && age!==1)pieces=tile(age===0?oceanArt(3):reefChest());
    const body=scene(art+row(pieces));
    if(finished)return done(body,game.end,[],[
      '별과 하트로 꾸민 왕관 아래 복어가 있어.',
      '문어 두 마리가 나란히 있어.',
      '별과 하트를 지나 보물 상자를 열었어.'
    ][age]);
    const description=first===null?[
      '별 진주와 하트 진주 중 하나를 골라 봐.',
      '조개 두 개 중 하나를 열어 봐.',
      '별 다음은 하트야. 먼저 별을 눌러 봐.'
    ][age]:[
      `왕관에 ${reefMarks[first]} 진주를 넣었어. ${reefMarks[1-first]} 진주를 눌러 봐.`,
      `${first+1}번 조개에서 문어가 나왔어. ${2-first}번 조개를 눌러 봐.`,
      '잠수함이 별에 도착했어. 하트를 눌러 봐.'
    ][age];
    stage(first===null?game.intro:'reef-light',body,i=>turn(first===null?Number(i):2),[],description);
    if(age===2)bindRouteDemo(board.querySelector('.reef-demo'));
    if(age===0)bindCrownDrag(board.querySelector('.reef-demo'),board.querySelectorAll('[data-pick]'));
  }
  turn(null);
}
