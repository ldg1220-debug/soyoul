// Hand-drawn botanical shapes share a 100 x 112 view box so the tool,
// the floating seedling and the planted flower always look alike.
const gardenNames=['분홍 튤립','해바라기','하얀 데이지','빨간 양귀비','보라 수국','파란 수레국화'];
const gardenLines = {
  'garden-lift':'옮기고 싶은 그림을 눌러 봐요.',
  'garden-place':'어디에 놓을까요?',
  'garden-walk':'나비랑 꽃을 하나씩 만나 볼까요?',
  'garden-home':'꽃을 모두 만났어요. 고마워요!',
  'garden-start':'꽃을 끌어 심어요. 꽃과 자리를 차례로 눌러도 돼요.',
  'garden-move':'심은 꽃을 끌면 자리가 바뀌어요.',
  'garden-order':'나비가 찾는 꽃을 하나씩 심어 볼까요?',
  'garden-yes':'나비가 꽃을 찾았어요!',
  'garden-next':'다른 꽃도 심어 볼까요?',
};
gardenNames.forEach((name,i)=>gardenLines['garden-'+i]=name);
function petals(n,art) {
  return Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n})">${art}</g>`).join('');
}
function flowerArt(index) {
  const head = [
    ()=>`<path d="M-27-25Q-19-24-14-14Q-4-42 5-30L19-13L30-24C38 14 25 32 0 32S-36 12-27-25" fill="#d83b63"/>
      <path d="M-16-17Q-7-41 2-31Q17-21 17 1L-3 12Z" fill="#ffadc4"/>
      <path d="M-30-25Q7-8 10 28Q-34 27-30-25" fill="#fa638c"/>
      <path d="M30-27Q-3-7-11 24Q27 34 30-27" fill="#ff84aa"/>
      <path d="M-23-14Q-20 3-11 8" stroke="#ffd3dc" fill="none" stroke-width="5"/>`,
    ()=>`${petals(14,'<path fill="#ec881a" d="M0 0Q-17-22 0-40Q17-22 0 0"/>')}
      ${petals(14,'<path fill="#ffd331" d="M0 0Q-16-23 0-38Q13-23 0 0"/><path fill="#fff08c" d="M0-35Q6-26 2-19Z"/>')}
      <circle r="19" fill="#a84b24"/><circle cy="-2" r="16" fill="#713621"/>
      ${petals(10,'<circle cy="-12" r="2.3" fill="#d68538"/>')}
      ${petals(5,'<circle cy="-6" r="1.8" fill="#fab65a"/>')}`,
    ()=>`${petals(11,'<ellipse cy="-19" rx="9" ry="20" fill="#bbd3ee"/><ellipse cy="-21" rx="8" ry="17" fill="#fffdf2"/>')}
      <circle r="16" fill="#e8801f"/><circle cy="-3" r="14" fill="#ffcd34"/><ellipse cx="-5" cy="-9" rx="6" ry="3" fill="#fff397"/>`,
    ()=>`${petals(5,'<path fill="#ce2e3a" d="M0 6Q-35-19-14-33Q3-43 17-31Q31-18 0 6"/><path fill="#ff5146" d="M0 0Q-31-20-12-32Q12-42 20-22Q18-1 0 0"/><path fill="#ff9472" d="M-14-28Q-11-37 6-32Z"/>')}
      ${petals(12,'<path stroke="#791e31" stroke-width="3" d="M0-14V0"/><circle cy="-15" r="2" fill="#591f31"/>')}
      <circle r="10" fill="#52283b"/><circle cy="-2" r="6" fill="#ffc33e"/>`,
    ()=>[[0,0],[-17,-16],[17,-16],[21,9],[-20,10],[0,21],[0,-6]].map(([x,y],j)=>
      `<g transform="translate(${x} ${y}) rotate(${j*31})" fill="${['#8541ba','#bf95ff','#a56cec','#a777f4','#9564e0','#774dc8','#d4b4ff'][j]}">
      ${petals(5,'<ellipse cy="-8" rx="6.4" ry="9.2"/>')}<circle r="4" fill="#ffe686"/></g>`).join(''),
    ()=>`${petals(9,'<path fill="#1e65bf" d="M0 5L-12-31L-7-30L0-40L5-31L13-34Z"/><path fill="#5bc7fc" d="M0-5L-9-33L-4-29L0-39L8-31Z"/>')}
      ${petals(9,'<path fill="#308cec" d="M0 0L-10-19L0-25L11-20Z"/>')}
      <circle r="12" fill="#34347c"/>${petals(8,'<circle cy="-9" r="2" fill="#ffe885"/>')}`,
  ];
  return `<svg class="flower-art" viewBox="0 0 100 112" aria-hidden="true" stroke-linecap="round">
    <ellipse cx="50" cy="103" rx="28" ry="6" fill="#417128" opacity=".23"/>
    <path d="M48 100Q60 80 47 46" fill="none" stroke="#237744" stroke-width="7"/>
    <path d="M50 101Q14 104 6 68Q43 65 50 101M51 95Q54 62 93 68Q82 99 51 95" fill="#378842"/>
    <path d="M48 96L6 68Q40 65 48 96M55 89Q58 64 93 68Z" fill="#8fcf3e"/>
    <path d="M48 99L20 78M53 92L80 74" stroke="#b8db57" stroke-width="2.7"/>
    <g transform="translate(49 41) rotate(${index%2?-6:7})">${head[index]()}</g>
  </svg>`;
}
function gardenFriend(butterfly) {
  return `<svg viewBox="0 0 76 64" aria-hidden="true">${butterfly ?
    [-1,1].map(sign=>`<g transform="translate(38 31) scale(${sign} 1)">
      <path d="M0 3C4-20 32-37 34-17Q35-4 20 4C36 20 17 39 0 10" fill="#933779" stroke="#652653" stroke-width="3"/>
      <path d="M6 0Q22-23 29-19Q35-7 6 0M6 8Q29 6 21 20Q16 25 6 8" fill="#ff8c52"/>
      <circle cx="25" cy="-12" r="4" fill="#ffdc79"/></g>`).join('')+
      '<path d="M38 28Q35 14 28 14M38 27Q43 14 49 14M38 23V50" stroke="#522e4f" stroke-linecap="round" stroke-width="6" fill="none"/>' :
    '<g stroke="#482738" stroke-width="3"><path fill="#e3f9ff" d="M32 31Q-1 9 23 6Q35 6 36 26Q42-4 56 9Q65 22 36 32Z"/><ellipse cx="37" cy="40" rx="28" ry="18" fill="#ffcf30"/><path stroke-width="8" d="M25 24Q15 42 25 55M38 23Q29 39 37 58" fill="none"/><circle cx="52" cy="35" r="2"/><path d="M53 44q4 5 8 0" fill="none"/></g>'}</svg>`;
}

// The scene stays with the classroom even when the child changes difficulty.
function gardenSky(age) {
  const day=`<g transform="translate(302 34)">
    <g stroke="#fff1a1" stroke-width="4.5" stroke-linecap="round">
      ${petals(12,'<path d="M0-23V-28"/>')}
    </g>
    <circle fill="#ffcf3f" stroke="#fff5b1" stroke-width="3" r="19"/>
    <path d="M-6-2v2M6-2v2M-3 5q3 4 6 0" fill="none" stroke="#864927" stroke-linecap="round" stroke-width="2.2"/>
    <g fill="#ff9971"><ellipse cx="-11" cy="4" rx="4" ry="2"/><ellipse cx="11" cy="4" rx="4" ry="2"/></g>
  </g>`;
  const noon=`<g fill="none" stroke-width="5" stroke-linecap="round" opacity=".82">
    ${['#f97877','#ffae54','#ffe479','#7ad790','#699de7','#b088dd'].map((c,i)=>
      `<path stroke="${c}" d="M${120+i*5} 66 Q197 ${-53+i*10} ${274-i*5} 66"/>`).join('')}
  </g>
  <path fill="#fffdf5" d="M102 68a10 10 0 0 1 12-14a16 16 0 0 1 30 2a11 11 0 0 1 17 12Z
    M235 69a10 10 0 0 1 15-12a15 15 0 0 1 28-3a12 12 0 0 1 15 15Z"/>`;
  const evening=`<path fill="#fff4b6" d="M282 10a23 23 0 1 0 24 32a24 24 0 0 1-24-32"/>
    ${[[25,35],[121,39],[147,16],[207,30],[246,49],[193,64],[330,16]].map(([x,y],i)=>
      `<path transform="translate(${x} ${y}) scale(${.53+i%3*.25})" fill="#fff3b6" d="M0-10Q0-1 8 0Q0 1 0 10Q0 1-8 0Q0-1 0-10"/>`).join('')}
    ${[[69,53],[162,49],[95,19],[222,13],[317,32],[56,21],[234,67],[20,70],[350,62]].map(([x,y])=>
      `<circle fill="#fff8ce" cx="${x}" cy="${y}" r="1.6"/>`).join('')}`;
  return `<span class="garden-sky" aria-hidden="true"><svg viewBox="0 0 360 80" preserveAspectRatio="xMidYMid meet">${[day,noon,evening][age]}</svg></span>`;
}

function gardenPlay(area,update,level,age) {
  area.dataset.light=age;
  area.setAttribute('role','group');
  area.setAttribute('aria-label',['아침 햇살 꽃밭','무지개 꽃밭','별이 뜬 꽃밭'][age]);
  const columns=3+level;
  const rows=2+level;
  const tools=app.querySelector('.palette');
  const art=gardenNames.map((_,i)=>flowerArt(i));
  const plants=Array(columns*rows).fill(null);
  const history=[];
  const undo=document.createElement('button');
  undo.className='pill undo';
  undo.textContent='되돌리기';
  undo.disabled=true;
  app.querySelector('.done').before(undo);
  area.style.setProperty('--grid',columns);
  area.style.setProperty('--grid-rows',rows);
  area.innerHTML=plants.map(()=>'<button></button>').join('')+
    `<span class="visitor bee" hidden>${gardenFriend(false)}</span><span class="visitor butterfly" hidden>${gardenFriend(true)}</span>
    ${gardenSky(age)}<span class="garden-trail" aria-hidden="true"></span>
    <span class="drag-bloom" hidden></span>`;
  const cells=[...area.querySelectorAll('button')];
  tools.innerHTML=art.map((svg,i)=>`<button aria-label="${gardenNames[i]}" aria-pressed="${i===0}">${svg}</button>`).join('');
  area.after(tools);
  const brushes=[...tools.children];
  const ghost=area.querySelector('.drag-bloom');
  const bee=area.querySelector('.bee');
  const butterfly=area.querySelector('.butterfly');
  const wish=document.createElement('div');
  wish.className='garden-wish';
  wish.innerHTML=`<button class="pill ask-garden" aria-pressed="false">${gardenFriend(true)}나비의 부탁</button>
    <button class="pill garden-visit" disabled>나비 산책 ${icon('next')}</button>
    <span role="status"></span>`;
  tools.after(wish);
  const orderButton=wish.querySelector('button');
  const enter=wish.querySelector('.garden-visit');
  const orderDisplay=wish.querySelector('span');
  let order=null;
  function orderStatus() {
    const met=order && order.every(k=>plants.includes(k));
    butterfly.hidden=!(met || !order && app.querySelector('.mission.achieved'));
    orderDisplay.innerHTML=!order?'':met?'나비가 찾아왔어요!':
      order.map(i=>`<span class="wish-item ${plants.includes(i)?'planted':''}" role="img"
        aria-label="${gardenNames[i]} ${plants.includes(i)?'있음':'심기'}">${art[i]}</span>`).join('');
    return met;
  }
  orderButton.onclick=()=>{
    if (order) order=null;
    else {
      const list=shuffled([0,1,2,3,4,5]);
      order=list.sort((a,b)=>Number(plants.includes(a))-Number(plants.includes(b))).slice(0,level+2);
    }
    orderButton.setAttribute('aria-pressed',!!order);
    const met=orderStatus();
    speak([!order?'garden-move':met?'garden-yes':'garden-order']);
  };
  function paint(i) {
    const value=plants[i];
    const cell=cells[i];
    cell.innerHTML=value===null?'':art[value];
    cell.dataset.value=value===null?'':String(value);
    cell.setAttribute('aria-label',(i+1)+'번 '+(value===null?'심을 자리':gardenNames[value]));
  }
  function change(moves,save=true) {
    const met=order && order.every(k=>plants.includes(k));
    if (save) history.push(moves.map(([i])=>[i,plants[i]]));
    for (const [i,value] of moves) { plants[i]=value;paint(i); }
    undo.disabled=!history.length;
    const count=plants.filter(v=>v!==null).length;
    bee.hidden=!count;
    enter.disabled=!count;
    const won=!!app.querySelector('.mission.achieved');
    update(count);
    if (orderStatus() && !met && (won || !app.querySelector('.mission.achieved'))) speak(['garden-yes']);
    if (save) popSound();
  }
  undo.onclick=()=>{if(history.length)change(history.pop(),false);};
  cells.forEach((b,i)=>paint(i));
  // The walk uses the existing buttons and artwork. It neither edits the
  // garden nor starts a new round. Revisit a flower, or use a single switch.
  const guide=bindDecorations({brushes,cells,art,ghost,values:plants,voice:'garden',change,visit});
  const walk=document.createElement('div');
  walk.className='garden-walk';
  walk.hidden=true;
  walk.innerHTML=`<div class="walk-note" role="status"></div>
    <button class="pill back-garden">${flowerArt(0)}더 심기</button>
    <button class="pill next-flower"></button>`;
  wish.after(walk);
  const note=walk.querySelector('.walk-note');
  const back=walk.querySelector('.back-garden');
  const next=walk.querySelector('.next-flower');
  const trail=area.querySelector('.garden-trail');
  const visited=new Set();
  const actions=app.querySelector('.play-actions');
  let last=-1;
  function places(){
    return plants.flatMap((v,i)=>v===null?[]:[i]);
  }
  function describe(i){
    const v=plants[i];
    const name=v===null?'심을 자리':gardenNames[v];
    const state=walk.hidden || v===null?'':visited.has(i)?', 다녀간 꽃':', 나비 부르기';
    cells[i].setAttribute('aria-label',(i+1)+'번 '+name+state);
  }
  function resetWalk(on){
    area.dispatchEvent(new Event('interrupt'));
    visited.clear();
    last=-1;
    area.classList.toggle('on-walk',on);
    walk.hidden=!on;
    for(const el of [tools,wish,actions])el.hidden=on;
    cells.forEach((b,i)=>{
      b.disabled=on && plants[i]===null;
      b.classList.remove('visited','perched');
      describe(i);
    });
    trail.replaceChildren();
    guide(on?'garden-walk':null);
    stopAudio();
    if(on){
      note.textContent='만나고 싶은 꽃을 눌러요.';
      next.innerHTML=gardenFriend(true)+'다음 꽃';
      speak(['garden-walk']);
      next.focus({preventScroll:true});
    }else{
      enter.focus({preventScroll:true});
    }
  }
  enter.onclick=()=>resetWalk(true);
  back.onclick=()=>resetWalk(false);
  next.onclick=()=>{
    const first=places().find(i=>!visited.has(i));
    if(first===undefined)return resetWalk(true);
    visit(first);
  };
  function visit(i){
    if(walk.hidden || plants[i]===null)return;
    const already=visited.has(i);
    visited.add(i);
    const all=visited.size===places().length;
    const here=cells[i];
    const center=cell=>[
      100*(cell.offsetLeft+cell.offsetWidth*.5)/area.clientWidth,
      100*(cell.offsetTop+cell.offsetHeight*.34)/area.clientHeight
    ];
    const [x,y]=center(here);
    const [a,b]=last<0?[38,12]:center(cells[last]);
    if(last>=0)cells[last].classList.remove('perched');
    here.classList.add('visited','perched');
    describe(i);
    // A quadratic arc joins only the latest two flowers so crossing paths
    // do not obscure the next choice. Percent coordinates survive rotation.
    if(last!==i){
      const dx=(x+a)/2,dy=Math.max(1,(y+b)/2-15);
      const arc=`M${a} ${b} Q${dx} ${dy} ${x} ${y}`;
      trail.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="${arc}" stroke="#46325390" stroke-width="1.6"/>
        <path d="${arc}" stroke="#fff8c4" stroke-width="1"/></svg>
        <span class="walking-friend" style="left:${x}%;top:${y}%;--ax:${a}%;--ay:${b}%;--bx:${dx}%;--by:${(dy+(b+y)/2)/2}%">${gardenFriend(true)}</span>`;
    }
    last=i;
    const name=gardenNames[plants[i]];
    note.textContent=all?'꽃을 모두 만났어요!':name+' · '+visited.size+' / '+places().length;
    if(all)next.innerHTML=icon('replay')+'한 번 더';
    popSound();
    speak(['garden-'+plants[i],...(all&&!already?['garden-home']:[])],null,false,[here]);
  }
}

// A brush stamps many cells. Moving a piece by tap is an explicit, single
// action so that a change of colour never silently overwrites another cell.
function bindDecorations({brushes,cells,art,ghost,values,voice,change,visit}) {
  const area=ghost.closest('.playfield');
  const tools=app.querySelector('.garden-wish,.cake-tools');
  const move=document.createElement('button');
  move.className='pill move-piece';
  move.innerHTML=`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 7H21L16 2M21 17H3L8 22"/></svg><span>옮기기</span>`;
  move.setAttribute('aria-pressed','false');
  move.disabled=true;
  tools.prepend(move);
  const prompt=app.querySelector('.prompt');
  const caption=prompt.querySelector('span'),read=prompt.querySelector('.listen');
  const original=caption.textContent, say=read.onclick, label=read.dataset.listen;
  let brush=0,moving=false,from=-1,misses=0;
  function guide(key){
    caption.textContent=key?gardenLines[key]:original;
    read.dataset.listen=key?gardenLines[key]+' 듣기':label;
    read.setAttribute('aria-label',read.dataset.listen);
    read.onclick=key?()=>speak([key],read):say;
  }
  function clearHelp(){
    misses=0;
    area.querySelector('.place-here')?.classList.remove('place-here');
  }
  function select(i){
    brush=i;
    brushes.forEach((b,n)=>b.setAttribute('aria-pressed',!moving && n===i));
  }
  function arrange(on,index=-1){
    clearHelp();
    moving=on;
    from=index;
    area.classList.toggle('arranging',on);
    cells.forEach((b,i)=>{
      b.classList.toggle('pick-up',on && from<0 && values[i]!==null);
      b.classList.toggle('picked-up',from===i);
      if(on)b.setAttribute('aria-pressed',from===i);
      else b.removeAttribute('aria-pressed');
    });
    move.setAttribute('aria-pressed',on);
    move.querySelector('span').textContent=on?'취소':'옮기기';
    select(brush);
    const key=on?(from<0?'garden-lift':'garden-place'):null;
    guide(key);
    if(key)speak([key]);
    else stopAudio();
  }
  move.onclick=()=>arrange(!moving);
  const undo=app.querySelector('.undo');
  const restore=undo.onclick;
  function update(changes){
    clearHelp();
    if(moving)arrange(false);
    change(changes);
    move.disabled=!values.some(v=>v!==null);
  }
  undo.onclick=()=>{
    interrupt();
    restore();
    move.disabled=!values.some(v=>v!==null);
  };
  function stamp(i,index){
    if(values[i]!==index)update([[i,index]]);
    else speak([voice+'-'+index]);
  }
  function exchange(i,j){
    if(i!==j && values[i]!==values[j])update([[i,values[j]],[j,values[i]]]);
    else if(moving)arrange(false);
  }
  function interrupt(){
    area.dispatchEvent(new Event('interrupt'));
  }
  area.addEventListener('interrupt',()=>{
    clearHelp();
    if(moving)arrange(false);
  });
  brushes.forEach((b,i)=>b.onclick=()=>{
    if(moving)arrange(false);
    select(i);
    speak([voice+'-'+i]);
  });
  cells.forEach((b,i)=>b.onclick=()=>{
    clearHelp();
    if(area.classList.contains('on-walk'))return visit(i);
    if(!moving)return stamp(i,brush);
    if(from>=0)return exchange(from,i);
    if(values[i]!==null)arrange(true,i);
    else speak(['garden-lift']);
  });
  bindPieceInput(area,{
    buttons:[...brushes,...cells],ghost,over:'over-soil',
    targets:b=>{
      const index=cells.indexOf(b);
      return area.classList.contains('on-walk') || (index>=0 && values[index]===null)?[]:cells;
    },
    draw:b=>art[brushes.includes(b)?brushes.indexOf(b):values[cells.indexOf(b)]],
    lift:stopAudio,
    drop(button,target){
      const i=cells.indexOf(button),j=cells.indexOf(target);
      clearHelp();
      if(i!==-1)return exchange(i,j);
      if(moving)arrange(false);
      select(brushes.indexOf(button));
      stamp(j,brush);
    },
    miss(){
      if(++misses<2)return;
      // Only suggest an empty spot. The child can still choose any cell.
      const empty=values.indexOf(null);
      if(empty>=0)cells[empty].classList.add('place-here');
    }
  });
  return guide;
}

// The same gesture as on the board. A simple tap switches to the separate
// destination step and never changes the child's actual garden or cake.
function decorationExample(id,stage,done){
  const flower=id==='bloom';
  const names=flower?gardenNames:bakeryNames;
  const art=names.slice(0,3).map((_,i)=>flower?flowerArt(i):bakeryPiece(i));
  const pieces=art.map((svg,i)=>`<button data-pick="${i}" aria-label="${names[i]}">${svg}</button>`).join('');
  const field=content=>`<div class="demo-place demo-${id}">${content}</div>`;
  const finish=i=>done(field(art[i]),'done',[flower?'garden-move':'bakery-how']);
  const label=flower?'심을 자리':'올릴 자리';
  stage(flower?'flower':'topping',`<div class="demo-decorations">
    ${field('<span aria-hidden="true">+</span>')}
    <div class="demo-row">${pieces}</div>
    <div class="demo-drag" hidden></div>
  </div>`,i=>stage('space',art[i]+field(`<button data-pick="0" aria-label="${label}">+</button>`),()=>finish(i)));
  const board=tutorial.querySelector('.demo-decorations');
  const slot=board.querySelector('.demo-place');
  bindPieceInput(board,{
    buttons:board.querySelectorAll('button'),targets:()=>[slot],
    ghost:board.querySelector('.demo-drag'),draw:(_,i)=>art[i],
    drop:b=>finish(b.dataset.pick),lift:stopAudio
  });
}
