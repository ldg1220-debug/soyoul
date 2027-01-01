const drawingInks=['#e74759','#ff902e','#ffc928','#2bb38a','#3984de','#9559bf','#553d3a','#fff'];
const inkNames=['빨강','주황','노랑','초록','파랑','보라','갈색','지우개'];
// A separate shape for each ink, including the eraser. No color-only clues.
const inkSigns=['●','▲','★','◆','■','♥','＋','×'];
const mosaics=[
  [
    ['하트','0..0','0000','0000','.00.'],
    ['네잎클로버','3..3','3333','3333','3..3'],
    ['집','.00.','0000','2112','2662'],
    ['꽃','.55.','5225','.55.','.33.'],
    ['나비','1..1','1661','2552','5..5'],
    ['선물','2..2','0220','0220','0220']
  ],[
    ['사과','..63.','.000.','02000','00000','.000.'],
    ['우산','.444.','44544','45454','..6..','.66..'],
    ['배','..6..','..60.','..600','16661','.111.'],
    ['버섯','.000.','02020','00000','.161.','.111.'],
    ['나무','..3..','.333.','33333','.333.','..6..'],
    ['왕관','..2..','2.2.2','22222','25252','22222']
  ],[
    ['로켓','..00..','.0110.','.1441.','.1441.','001100','..22..'],
    ['꽃게','0....0','00..00','.0660.','000000','.0000.','0.00.0'],
    ['곰','66..66','666666','626626','661166','.1661.','..66..'],
    ['튤립','0.00.0','000000','.0000.','..33..','3.33.3','.3333.'],
    ['자동차','......','.0000.','.0440.','000000','122221','.6..6.'],
    ['고양이','1....1','11..11','111111','161161','110011','.1111.']
  ]
];
const mosaicLines={
  'mosaic-model':'같은 모양과 색을 찾아 칸을 칠해요. 다음 칸을 누르면 색을 골라 줄게요.',
  'mosaic-free':'그림을 남겨 두고 자유롭게 칠해요.',
  'mosaic-mirror':'왼쪽과 오른쪽을 함께 칠해요.',
  'mosaic-step':'테두리가 있는 칸을 눌러요.',
  'mosaic-match':'그림이 완성됐어요! 내 그림이랑 산책해 볼까요?',
  'mosaic-clear':'그림을 모두 지울까요? 그대로 두고 더 그려도 돼요.',
  'mosaic-trip':'그림이 움직여요. 반짝이는 별을 누르거나 화살표로 가 보세요.',
  'mosaic-end':'별을 다 만났어요! 그림을 더 꾸며도 좋아요.',
  'mosaic-undo':'마지막에 칠한 곳을 되돌렸어요.',
  'mosaic-ahead':'다시 칠했어요.'
};
inkNames.forEach((n,i)=>mosaicLines['mosaic-ink-'+i]=n);
mosaics.forEach((rows,k)=>rows.forEach(([title],i)=>mosaicLines['mosaic-pic-'+k+'-'+i]=title));

function tiledPicture(colors,size,title) {
  const tiles=colors.map((v,i)=>v===7?'':`<rect x="${i%size}" y="${Math.floor(i/size)}" width="1" height="1" fill="${drawingInks[v]}"/>`).join('');
  return `<svg viewBox="0 0 ${size} ${size}" class="pixel-picture" shape-rendering="crispEdges"
     role="img" aria-label="${title}">${tiles}</svg>`;
}
function pixelPlay(area,update,run) {
  const {age,level}=run;
  const size=level+4;
  const paper=Array(size*size).fill(7);
  const tray=app.querySelector('.palette');
  const actions=app.querySelector('.play-actions');
  const past=[],future=[];
  let brush=0,chosenBrush=0,model=null,mirror=false,pointed=-1,stroke=null,matched=false;
  tray.innerHTML=drawingInks.map((color,i)=>`<button style="--paint:${color}" aria-label="${inkNames[i]}"
    aria-pressed="${i===brush}"><span aria-hidden="true">${inkSigns[i]}</span></button>`).join('');
  const pens=[...tray.children];
  area.dataset.studio=age;
  area.setAttribute('role','group');
  area.setAttribute('aria-label',size+'줄 그림판');
  area.style.setProperty('--grid',size);
  area.innerHTML=paper.map(()=>'<button></button>').join('');
  const cells=[...area.children];
  const tools=document.createElement('div');
  tools.className='art-tools';
  tools.innerHTML=`<div class="art-options">
    <button class="pill art-model" aria-pressed="false">${icon('picture')}본보기</button>
    <button class="pill reflect" aria-pressed="false">양쪽 칠하기</button>
    <button class="pill art-trip" disabled aria-haspopup="dialog">그림 산책</button></div>
    <div hidden class="art-helper">
      <button class="art-preview"></button>
      <button class="pill art-next">다른 그림</button>
      <button class="pill art-step">다음 칸</button>
    </div>`;
  area.before(tools);
  const pick=s=>tools.querySelector(s);
  const guide=pick('.art-model');
  const both=pick('.reflect');
  const trip=pick('.art-trip');
  const help=pick('.art-helper');
  const preview=pick('.art-preview');
  const step=pick('.art-step');
  const edits=document.createElement('div');
  edits.className='art-history';
  edits.innerHTML=`<button class="pill undo" disabled>되돌리기</button>
    <button class="pill redo" disabled>다시 칠하기</button>`;
  area.after(edits);
  const [undo,redo]=edits.children;
  const total=()=>paper.filter(v=>v!==7).length;
  const differs=i=>model && model.cells[i]!==paper[i];
  const nextCell=()=>paper.findIndex((_,i)=>differs(i));
  function draw(i) {
    const cell=cells[i],v=paper[i],goal=model?.cells[i];
    const mismatch=differs(i);
    cell.dataset.value=v===7?'':drawingInks[v];
    cell.style.backgroundColor=drawingInks[v];
    cell.classList.toggle('art-here',pointed===i);
    cell.classList.toggle('hint-ink',!!mismatch);
    cell.classList.toggle('erase-ink',!!mismatch && goal===7);
    if(mismatch)cell.style.setProperty('--ink',drawingInks[goal]);
    else cell.style.removeProperty('--ink');
    cell.innerHTML=mismatch?`<span aria-hidden="true">${inkSigns[goal]}</span>`:'';
    const label=(Math.floor(i/size)+1)+'행 '+(i%size+1)+'열, '+(v===7?'빈칸':inkNames[v]);
    cell.setAttribute('aria-label',label+(mismatch?', '+inkNames[goal]+' 사용':''));
  }
  function redraw() {
    cells.forEach((_,i)=>draw(i));
    matched=!!model && nextCell()<0;
    app.querySelector('.play-message').textContent=matched?model.name+' 완성!':'';
    step.disabled=matched;
    step.textContent=matched?'완성!':'다음 칸';
    undo.disabled=!past.length;
    redo.disabled=!future.length;
    trip.disabled=!total();
    guide.setAttribute('aria-pressed',!!model);
    both.setAttribute('aria-pressed',mirror);
    help.hidden=!model;
  }
  function select(k,read) {
    brush=k;
    pens.forEach((b,i)=>b.setAttribute('aria-pressed',i===brush));
    if(read)speak(['mosaic-ink-'+k]);
  }
  pens.forEach((b,i)=>b.onclick=()=>{
    if(stroke)return;
    pointed=-1;
    chosenBrush=i;
    select(i,true);
    redraw();
  });
  function clearModel() {
    pointed=-1;
    model=null;
    select(chosenBrush,false);
    redraw();
  }
  function chooseModel() {
    if(stroke)return;
    // A hint can temporarily select an eraser. Keep the child’s own tool between pictures.
    select(chosenBrush,false);
    const pool=mosaics[level];
    const m=takeQuestions('pattern-'+level,rangeOf(pool.length),1)[0];
    const [name,...rows]=pool[m];
    model={name,audio:'mosaic-pic-'+level+'-'+m,cells:[...rows.join('')].map(ch=>ch==='.'?7:Number(ch))};
    mirror=false;
    pointed=-1;
    preview.innerHTML=tiledPicture(model.cells,size,name)+`<span>${name}</span>`;
    preview.setAttribute('aria-label',name+' 본보기 크게 보기');
    preview.setAttribute('aria-haspopup','dialog');
    redraw();
    speak([model.audio,matched?'mosaic-match':'mosaic-model']);
  }
  preview.onclick=()=>{
    if(!model || stroke)return;
    const panel=document.createElement('dialog');
    const line=matched?'mosaic-match':'mosaic-model';
    panel.className='art-sample';
    panel.setAttribute('aria-labelledby','sample-name');
    panel.innerHTML=`<div class="walk-top"><h2 id="sample-name">${model.name}</h2>
      ${listen(line,model.name+' 본보기')}<button class="pill close-sample" autofocus>돌아가기</button></div>
      ${tiledPicture(model.cells,size,model.name)}<p>${mosaicLines[line]}</p>`;
    const speaker=panel.querySelector('.listen');
    const play=()=>speak([model.audio,line],speaker);
    function close() {
      stopAudio();
      panel.close();
      panel.remove();
      preview.focus({preventScroll:true});
    }
    speaker.onclick=play;
    panel.oncancel=e=>{e.preventDefault();close();};
    panel.querySelector('.close-sample').onclick=close;
    document.body.append(panel);
    panel.showModal();
    play();
  };
  pick('.art-next').onclick=chooseModel;
  guide.onclick=()=>{
    if(stroke)return;
    if(!model)return chooseModel();
    clearModel();
    speak(['mosaic-free']);
  };
  both.onclick=()=>{
    if(stroke)return;
    mirror=!mirror;
    clearModel();
    speak([mirror?'mosaic-mirror':'mosaic-free']);
  };
  step.onclick=()=>{
    if(stroke || !model)return;
    pointed=nextCell();
    if(pointed<0)return;
    select(model.cells[pointed],false);
    redraw();
    cells[pointed].focus({preventScroll:true});
    cells[pointed].scrollIntoView({block:'nearest'});
    speak(['mosaic-ink-'+brush,'mosaic-step']);
  };
  function refresh(voice) {
    const wasMatched=matched,won=run.won;
    pointed=-1;
    redraw();
    const n=total();
    update(n,matched?model.name+' 완성!':'');
    if(!n && !run.won)actions.querySelector('.done').disabled=true;
    if(run.won===won) {
      if(matched && !wasMatched)speak(['mosaic-match']);
      else if(voice)speak([voice]);
    }
  }
  function revise(from,to,after,voice) {
    if(!from.length||stroke)return;
    const edits=from.pop();
    for(const [i,previous,now] of edits)paper[i]=after?now:previous;
    to.push(edits);
    refresh(voice);
  }
  undo.onclick=()=>revise(past,future,false,'mosaic-undo');
  redo.onclick=()=>revise(future,past,true,'mosaic-ahead');
  // Paint provisionally, then commit one history entry per complete stroke.
  // An interrupted stroke must not award a star or change the previous art.
  function dab(i) {
    if(!stroke.before.has(i))stroke.before.set(i,paper[i]);
    paper[i]=brush;
    draw(i);
  }
  function paint(i) {
    dab(i);
    if(mirror)dab(i+size-1-2*(i%size));
  }
  function finish(save) {
    const {before}=stroke;
    stroke=null;
    const changes=[];
    for(const [i,prev] of before) {
      if(!save)paper[i]=prev;
      if(paper[i]!==prev)changes.push([i,prev,paper[i]]);
    }
    if(!changes.length)return redraw();
    past.push(changes);
    if(past.length>150)past.shift();
    future.length=0;
    refresh();
  }
  function across(i) {
    const last=stroke.last;
    stroke.last=i;
    if(i===-1)return;
    if(last===-1)return paint(i);
    const ax=last%size,ay=Math.floor(last/size);
    const dx=i%size-ax,dy=Math.floor(i/size)-ay;
    const steps=Math.max(Math.abs(dx),Math.abs(dy));
    for(let n=1;n<=steps;n++){
      paint(Math.round(ax+dx*n/steps)+size*Math.round(ay+dy*n/steps));
    }
  }
  function move(e) {
    if(stroke?.id!==e.pointerId)return;
    const dest=document.elementFromPoint(e.clientX,e.clientY);
    across(cells.indexOf(dest?.closest('button')));
  }
  function interrupt() {
    if(stroke)finish(false);
  }
  area.addEventListener('interrupt',interrupt);
  area.onpointerdown=e=>{
    const i=cells.indexOf(e.target.closest('button'));
    if(i<0 || e.button!==0 || !e.isPrimary || stroke)return;
    stroke={id:e.pointerId,last:i,before:new Map()};
    area.setPointerCapture(e.pointerId);
    paint(i);
  };
  area.onpointermove=move;
  area.onpointerup=e=>{
    if(stroke?.id!==e.pointerId)return;
    move(e);
    finish(true);
  };
  area.onpointercancel=area.onlostpointercapture=e=>{
    if(stroke?.id===e.pointerId)finish(false);
  };
  cells.forEach((b,i)=>{
    b.onclick=e=>{
      if(stroke || e.detail)return;
      stroke={before:new Map()};
      paint(i);
      finish(true);
    };
    b.onkeydown=e=>{
      const col=i%size;
      const delta={ArrowLeft:col?-1:0,ArrowRight:col===size-1?0:1,ArrowUp:-size,ArrowDown:size}[e.key];
      if(delta!==undefined){e.preventDefault();cells[i+delta]?.focus();}
    };
  });
  actions.querySelector('.reset').onclick=()=>{
    if(stroke)return;
    if(!total())return clearModel();
    artReset(()=>{
      stroke={before:new Map(paper.map((v,i)=>[i,v]))};
      paper.fill(7);
      finish(true);
    });
  };
  trip.onclick=()=>{if(!stroke)pictureWalk(paper,size,age,trip);};
  redraw();
}

function artReset(clear) {
  const panel=document.createElement('dialog');
  panel.className='art-confirm';
  panel.setAttribute('aria-labelledby','reset-art-title');
  panel.innerHTML=`<h2 id="reset-art-title">그림을 모두 지울까요?</h2>
    <button class="primary keep-art" autofocus>그대로 두기</button>
    <button class="secondary clear-art">모두 지우기</button>`;
  function close() {
    stopAudio();
    panel.close();
    panel.remove();
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.querySelector('.keep-art').onclick=close;
  panel.querySelector('.clear-art').onclick=()=>{close();clear();};
  document.body.append(panel);
  panel.showModal();
  speak(['mosaic-clear']);
}

function walkBackdrop(scene) {
  const [sky,sun,far,near,ground,soil]=[
    ['#94def4','#ffe44e','#b7cfe5','#49a078','#9cdd5d','#87543e'],
    ['#72c7eb','#ffdc64','#a3dded','#259ece','#ffe48e','#cf7f54'],
    ['#252454','#fff9bc','#535896','#403775','#b3a9ee','#583c74']
  ][scene];
  const block=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  const mountain=(x,y,color)=>rangeOf(12).map(i=>block(x-3*i,y+i*3,6*i+4,42-i*3,i<3?'white':color)).join('');
  const house=(x,y)=>block(x,y,14,64-y,near)+block(x+2,y-2,10,2,near)+rangeOf(6).map(i=>block(x+2+i%3*4,y+4+6*Math.floor(i/3),2,3,i%2?'#ffcd75':'#9799c8')).join('');
  const cloud=x=>block(x,14,21,3,'white')+block(x+3,11,15,4,'white')+block(x+7,9,7,4,'white');
  return `<svg class="pixel-landscape" viewBox="0 0 140 78" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
    ${block(0,0,140,78,sky)}
    ${block(108,6,13,17,sun)+block(106,8,17,13,sun)+block(104,11,21,7,sun)}
    ${scene===2?block(112,4,13,14,sky)+rangeOf(21).map(i=>block(i*37%139,i*i*7%29,1,1,'#ffd986')).join(''):cloud(11)+cloud(62)}
    ${scene===0? mountain(15,20,far)+mountain(57,24,far)+mountain(89,17,far)+mountain(123,31,far)
      +block(0,42,140,21,near)+rangeOf(10).map(i=>block(i*17,35+i%3*3,11,13,near)+block(i*17+3,33+i%3*3,5,3,near)).join(''):
    scene===1? block(0,26,140,39,near)+rangeOf(36).map(i=>block(i*39%140,26+i*13%36,7,1,far)).join('')+
      block(15,14,7,33,'white')+block(15,21,7,6,'#da4659')+block(15,35,7,6,'#da4659')+block(14,12,9,4,'#873b37')+
      block(16,13,5,3,'#ffe963')+block(16,10,5,2,'#e95b42')+block(5,44,25,5,'#826658'):
      rangeOf(12).map(i=>block(i*12,19+i*i%12,10,43,far)).join('')+rangeOf(10).map(i=>house(14*i,27+(13*i)%19)).join('')}
    ${block(0,61,140,17,soil)+block(0,61,140,5,ground)}
    ${rangeOf(29).map(i=>block(i*11%140,67+i*19%10,3,2,'#ffffff30')).join('')}
  </svg>`;
}

// A short no-score trip. Players may visit any stop by touch or keyboard.
// The artwork stays in memory and is never uploaded or placed in storage.
function pictureWalk(paper,size,age,trigger) {
  const panel=document.createElement('dialog');
  panel.className='art-walk';
  panel.setAttribute('aria-labelledby','walk-title');
  panel.innerHTML=`<div class="walk-top"><h2 id="walk-title">그림 산책</h2>
    ${listen('mosaic-trip','그림 산책')}<button class="pill walk-end">돌아가기</button></div>
    <div class="walk-board"></div>
    <span class="walk-progress" role="status"></span>
    <div class="walk-controls">
      <button class="pill walk-left" aria-label="왼쪽으로 한 칸">←</button>
      <button class="pill walk-new">다른 길</button>
      <button class="pill walk-right" aria-label="오른쪽으로 한 칸">→</button>
    </div>`;
  const one=s=>panel.querySelector(s);
  const board=one('.walk-board');
  const speaker=one('.listen');
  const progress=one('.walk-progress');
  let scene=age,pos,stars,stops,sprite;
  const replay=()=>speak([stars.size?'mosaic-trip':'mosaic-end'],speaker);
  function update() {
    stops.forEach((b,i)=>{
      b.setAttribute('aria-label',`${i+1}번 자리${stars.has(i)?', 반짝이':''}${pos===i?', 내 그림':''}`);
      b.classList.toggle('spark',stars.has(i));
      b.setAttribute('aria-current',pos===i);
    });
    progress.textContent=stars.size?`반짝이 ${3-stars.size} / 3 · 별을 눌러요`:'반짝이를 다 모았어요!';
    sprite.style.left=(pos*20+10)+'%';
    one('.walk-left').setAttribute('aria-disabled',pos===0);
    one('.walk-right').setAttribute('aria-disabled',pos===4);
  }
  function go(to) {
    if(to<0 || to>=5 || to===pos)return;
    pos=to;
    const found=stars.delete(to);
    update();
    if(found){
      popSound();
      if(!stars.size){stopAudio();replay();}
    }
  }
  function start() {
    pos=2;
    stars=new Set(shuffled([0,1,3,4]).slice(0,3));
    board.innerHTML=walkBackdrop(scene)+
      rangeOf(5).map(i=>`<button class="walk-stop" style="left:${i*20}%">
        <svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 2L23 12L35 14L26 23L28 34L18 28L8 34L10 23L1 14L13 12Z"
        fill="#ffcf42" stroke="#985121" stroke-width="2" stroke-linejoin="round"/><path d="M14 15L18 9M9 17H11" stroke="white" stroke-width="3"/></svg></button>`).join('')+
      `<div class="art-sprite">${tiledPicture(paper,size,'내 그림')}</div>`;
    sprite=one('.art-sprite');
    stops=[...board.querySelectorAll('button')];
    stops.forEach((b,i)=>b.onclick=()=>go(i));
    update();
    stopAudio();
    replay();
  }
  one('.walk-left').onclick=()=>go(pos-1);
  one('.walk-right').onclick=()=>go(pos+1);
  panel.onkeydown=e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return;
    e.preventDefault();
    go(pos+(e.key==='ArrowLeft'?-1:1));
  };
  one('.walk-new').onclick=()=>{scene=(scene+1)%3;start();};
  speaker.onclick=replay;
  function close() {
    stopAudio();
    panel.close();
    panel.remove();
    trigger.focus({preventScroll:true});
  }
  one('.walk-end').onclick=close;
  panel.oncancel=e=>{e.preventDefault();close();};
  document.body.append(panel);
  panel.showModal();
  start();
}
