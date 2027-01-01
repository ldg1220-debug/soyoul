const freightLines={
  'freight-in':'하나씩 기차에 실어요. 눌러도 되고, 끌어 놓아도 돼요.',
  'freight-out':'하나씩 기차에서 내려요. 눌러도 되고, 끌어 놓아도 돼요.',
  'freight-ten':'열 개가 모였어요. 다음 칸에 이어서 실어요.',
  'freight-left':'열 개가 남았어요. 첫 칸에서 이어서 내려요.',
  'freight-now':'지금 기차에 있는 수는',
  'freight-done':'다 옮겼어요! 기차에 몇 개가 있는지 살펴봐요.',
  'freight-hint':'그림 기차를 눌러서 하나씩 옮겨 볼까요?',
  'freight-back':'돌아가서 답을 골라 봐요.',
};

// A session belongs to one open problem, including a return from the train.
// No answers, visits, or cargo positions are kept in a child's profile.
function openFreight(trigger,row,level,session) {
  const add=row.ask==='plus', start=row.divide;
  const load=Math.abs(row.answer-start), direction=add?1:-1;
  const picture=studyImage(row.icon), name=vocabulary.flat()[row.icon];
  const guide=add?'freight-in':'freight-out';
  const go=add?'싣기':'내리기';
  const panel=document.createElement('dialog');
  panel.className='freight route-'+Math.floor(row.icon/12);
  panel.setAttribute('aria-labelledby','freight-title');
  const box=(train,body)=>{
    const tag=add!==train?'button':'div';
    const kind=train?'wagon':'platform';
    return `<${tag} class="freight-bin ${kind}">${body}</${tag}>`;
  };
  const frame=length=>`<span class="freight-grid" aria-hidden="true">${rangeOf(length).map(
    ()=>'<span class="parcel"></span>').join('')}</span>`;
  panel.innerHTML=`
    <div class="group-head">
      <h2 id="freight-title">그림 기차</h2>${listen(guide,'그림 기차 설명')}
      <button class="pill freight-close" autofocus>돌아가기</button>
    </div>
    <div class="freight-ticket">
      <svg viewBox="0 0 235 64" aria-hidden="true">${railScene()}</svg>
      <span>${row.equation}</span>
    </div>
    <div class="freight-yard">
      ${box(true,`<span class="bin-title"></span><span class="wagons">${frame(level?10:5)}${level===2?frame(10):''}</span>`)}
      <div class="freight-bridge" aria-hidden="true"></div>
      ${box(false,`<span class="bin-title"></span><span class="load-strip" aria-hidden="true">${frame(load)}</span>`)}
      <span class="flying-parcel" aria-hidden="true" hidden>${picture}</span>
    </div>
    <div class="freight-progress" role="status" aria-atomic="true">
      <div class="freight-sum"></div>
      <div class="freight-tip"></div>
    </div>
    <div class="freight-controls">
      <button class="pill freight-undo">하나 취소</button>
      <button class="pill freight-jump"></button>
      <button class="pill freight-step"></button>
    </div>`;
  const get=s=>panel.querySelector(s);
  const train=get('.wagon'), station=get('.platform');
  const source=get('button.freight-bin'),target=get('div.freight-bin');
  const speaker=get('.listen'), undo=get('.freight-undo'), step=get('.freight-step');
  const jump=get('.freight-jump'), vehicle=get('.vehicle');
  const op=add?' + ':' − ';
  function current(){
    const moved=session.moved;
    const onboard=start+direction*moved;
    const left=load-moved, done=!left;
    const bridge=(start-10)*direction<0 && (row.answer-10)*direction>0;
    const atTen=bridge && onboard===10;
    const toTen=bridge && (10-onboard)*direction>1 ? Math.abs(onboard-10) : 0;
    const line=done?'freight-done':atTen?(add?'freight-ten':'freight-left'):guide;
    return {moved,onboard,left,done,toTen,line,bridge};
  }
  function read(){
    const {line,onboard}=current();
    speak([line,'freight-now','num-'+onboard],speaker);
  }
  function paint(initial=false){
    const {moved,onboard,left,done,toTen,line,bridge}=current();
    const parked=add?left:moved;
    const progress=158*moved/load;
    vehicle.style.setProperty('--x',progress+38+'px');
    vehicle.querySelector('.ride-letter').textContent=onboard;
    vehicle.style.setProperty('--spin',progress/6+'rad');
    get('.freight-ticket span').textContent=done?row.explain:row.equation;
    train.querySelector('.bin-title').textContent='기차 '+onboard+'개';
    station.querySelector('.bin-title').textContent=(add?'실을 짐 ':'내린 짐 ')+parked+'개';
    for(const bin of [train,station]){
      const n=bin===train?onboard:parked;
      const label=bin.querySelector('.bin-title').textContent;
      bin.setAttribute('aria-label',name+' · '+label+(bin===source&&!done?' · 하나 '+go:''));
      if(bin===target)bin.setAttribute('role','img');
      bin.querySelectorAll('.parcel').forEach((slot,i)=>{
        const full=i<n;
        if(full!==!!slot.firstChild)slot.innerHTML=full?picture:'';
        slot.classList.toggle('new-load',bin===train && add && i>=start && full);
        slot.classList.toggle('arrived',!initial && bin===target && i===n-1);
      });
    }
    get('.freight-bridge').textContent=(add?'↑  ':'↓  ')+moved+' / '+load+'개 이동';
    const first=Math.abs(start-10);
    const via=bridge && moved>first?'10'+op+(moved-first):start+op+moved;
    const full=start+op+moved;
    get('.freight-sum').textContent=moved ? (via===full?'':full+' = ')+via+' = '+onboard :
      '처음에 '+start+'개';
    get('.freight-tip').textContent=freightLines[line];
    const jumping=document.activeElement===jump;
    jump.hidden=!toTen;
    jump.innerHTML='<small>10까지</small>'+toTen+'개 '+go;
    jump.setAttribute('aria-label',jump.textContent+' · 10 만들기');
    step.textContent=done?'돌아가기':'하나 '+go;
    undo.disabled=!moved;
    source.disabled=done;
    if(!initial && (done || !moved || jump.hidden && jumping))
      step.focus({preventScroll:true});
  }
  function move(n){
    if(session.moved+n<0 || session.moved+n>load)return;
    session.moved+=n;
    paint();
    const {line,onboard,done}=current();
    const clips=['num-'+onboard];
    if(done){
      clips.push('freight-done');
      if(!session.solved)clips.push('freight-back');
    }
    else if(line!==guide)clips.push(line);
    speak(clips);
  }
  const cancel=bindFreightDrag(panel,source,target,()=>move(1));
  function close(){
    cancel();
    stopAudio();
    panel.close();
    panel.remove();
    trigger.focus({preventScroll:true});
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  get('.freight-close').onclick=close;
  speaker.onclick=read;
  step.onclick=()=>current().done?close():move(1);
  undo.onclick=()=>move(-1);
  jump.onclick=()=>{const {toTen}=current();if(toTen)move(toTen);};
  document.body.append(panel);
  paint(true);
  panel.showModal();
  read();
}

// Only an intentional release over the other bin commits a drop.
// A keyboard click has detail 0 and remains available after a cancelled drag.
function bindFreightDrag(panel,source,target,take){
  const ghost=panel.querySelector('.flying-parcel');
  let lift=null,skip=false;
  function hit(e){
    const r=target.getBoundingClientRect();
    return e.clientX>=r.left-5 && e.clientX<=r.right+5 && e.clientY>=r.top-6 && e.clientY<=r.bottom+6;
  }
  function cancel(){
    if(lift)skip=true;
    lift=null;
    ghost.hidden=true;
    target.classList.remove('landing');
  }
  source.onclick=e=>{if(!e.detail || !skip)take();};
  source.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || lift || source.disabled)return;
    skip=false;
    lift={id:e.pointerId,x:e.clientX,y:e.clientY,active:false};
    source.setPointerCapture(e.pointerId);
  };
  // Avoid turning a quick drop into a scroll that consumes the next tap.
  source.addEventListener('touchmove',e=>{
    if(e.cancelable && e.touches.length===1 && lift?.active)e.preventDefault();
  },{passive:false});
  source.onpointermove=e=>{
    if(e.pointerId!==lift?.id)return;
    if(!lift.active){
      if(Math.hypot(e.clientX-lift.x,e.clientY-lift.y)<9)return;
      lift.active=true;
      stopAudio();
    }
    ghost.hidden=false;
    ghost.style.left=e.clientX+'px';
    ghost.style.top=e.clientY+'px';
    target.classList.toggle('landing',hit(e));
  };
  source.onpointerup=e=>{
    if(e.pointerId!==lift?.id)return;
    if(!lift.active){lift=null;return;}
    cancel();
    if(hit(e))take();
  };
  source.onpointercancel=source.onlostpointercapture=e=>{if(e.pointerId===lift?.id)cancel();};
  panel.addEventListener('interrupt',cancel);
  return cancel;
}
