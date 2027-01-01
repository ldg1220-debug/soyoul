// Share the tracing path with both the quick hint and the full example.
// Keep arrows apart from the start and from the actual bends.
function strokeDirections({points,turns},start=0) {
  const ends=[...turns.map(t=>t.i).filter(i=>i>start),points.length-1];
  let arrows='',from=start;
  for(const last of ends){
    const lead=from===start?7:3;
    const count=Math.ceil((last-from-lead)/31);
    if(last-from>lead+4)for(let k=0;k<count;k++){
      const center=Math.round(from+lead+(last-from-lead-2)*(k+.5)/count);
      const p=points[center],q=points[Math.min(last,center+2)];
      arrows+=`<path transform="${penPosition(p,q)}" d="M-3 -4L2 0L-3 4"
        fill="none" stroke="#673212" stroke-width="2.8"/>`;
    }
    from=last;
  }
  return arrows;
}

window.addEventListener('resize',()=>document.querySelector('.sketch-pad')?.dispatchEvent(new Event('reframe')));

// The example owns no paper or scores. Its index and elapsed time are
// discarded on exit. Start on the child's next stroke, even after a pause.
function openStrokeGuide({id,strokes,width,labels,roman,sound,start},onExit){
  stopAudio();
  const modal=document.createElement('dialog');
  const name=sketchLabel(id);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>!effectsOn || media.matches;
  const parts=labels || (practiceSyllables.includes(id)
    ? [...Array(strokes.length-2).fill(syllableBases[practiceSyllables.indexOf(id)]),'ㅏ','ㅏ'] : null);
  modal.className='stroke-guide';
  modal.setAttribute('aria-labelledby','stroke-title');
  modal.innerHTML=`<div class="stroke-window">
    <div class="guide-head"><h2 id="stroke-title">쓰는 순서</h2>
      <button class="pill close-stroke" autofocus>닫기</button></div>
    <div class="stroke-picture">
      <svg class="stroke-example" viewBox="0 0 240 240" fill="none" stroke-linecap="round"
          stroke-linejoin="round" role="img" aria-label="${name} 쓰는 순서">
        <path d="${roman?'M9 42H231M9 86H231M9 177H231M9 208H231':'M12 120H228M120 12V228'}"
          stroke="#c9d8d2" stroke-width="1" stroke-dasharray="4 5"/>
        <g class="model-lines" stroke-width="${width}">${strokes.map(d=>`<path d="${d}"/>`).join('')}</g>
        <path class="model-active" stroke="#f5a327" stroke-width="${width}"/>
        <g class="model-directions"></g>
        <g class="model-origin">
          <circle r="9" fill="#007568" stroke="white" stroke-width="1.6"/>
          <path stroke="white" stroke-width="2" d="M-4 0H4M1 -3L4 0L1 3"/>
        </g>
        <g class="model-pencil">
          <g transform="rotate(42) scale(.78)" stroke="#654521" stroke-width="1.4">
            <rect x="-6.5" y="-51" width="13" height="14" rx="4" fill="#f98d90"/>
            <path d="M0 0L-6.5 -12V-41H6.5V-12Z" fill="#ffe3a8"/>
            <path d="M-6.5 -12V-41H6.5V-12L3 -15L0 -12L-3 -15Z" fill="#ffc33c"/>
            <path d="M-3 -37V-17" stroke="#fff1b6" stroke-width="2.2"/>
            <path d="M0 0L-2.2 -4H2.2Z" fill="#523748"/>
            <rect x="-7" y="-44" width="14" height="5" rx="1" fill="#7cd6c0"/>
          </g>
        </g>
      </svg>
    </div>
    <div class="model-panel">
      <div class="model-name"><strong>${name}</strong>${listen(sound,name)}</div>
      <div class="model-progress" role="status" aria-atomic="true"></div>
      <div class="model-meter" aria-hidden="true">${strokes.map(()=>'<span></span>').join('')}</div>
      <div class="model-steps">
        <button class="pill prior-stroke">${icon('next')}이전 획</button>
        <button class="pill later-stroke">다음 획${icon('next')}</button>
      </div>
      <div class="model-controls">
        <button class="pill restart-model">${icon('replay')}처음부터</button>
        <button class="pill run-model"></button>
      </div>
      <button class="primary leave-model">${icon('edit')}직접 쓰기</button>
    </div>
  </div>`;
  app.append(modal);
  const find=q=>modal.querySelector(q);
  const active=find('.model-active'),origin=find('.model-origin'),pencil=find('.model-pencil');
  const prev=find('.prior-stroke'),next=find('.later-stroke'),run=find('.run-model');
  const models=[...modal.querySelectorAll('.model-lines path')];
  const meter=[...modal.querySelectorAll('.model-meter span')];
  const hear=find('.listen');
  let index=start,track,frame=0,elapsed=0,stamp=0,duration=0,playing=false;
  const last=()=>index===strokes.length-1;
  const ended=()=>last() && elapsed>=duration;
  function controls(){
    prev.disabled=index===0;
    next.disabled=last();
    const manual=still();
    run.hidden=manual;
    find('.restart-model').hidden=manual && strokes.length===1;
    find('.model-steps').hidden=strokes.length===1;
    run.innerHTML=playing?icon('pause')+'멈춤':icon('play')+(ended()?'다시 보기':elapsed?'이어 보기':'재생');
    modal.classList.toggle('manual-model',manual);
  }
  function paint(){
    const fraction=Math.min(1,elapsed/duration);
    const fixed=still() || (!playing && elapsed===0);
    const length=track.size*(fixed?1:fraction);
    active.setAttribute('stroke-dasharray',`${length} ${track.size+1}`);
    const tip=active.getPointAtLength(length);
    pencil.setAttribute('transform',`translate(${tip.x} ${tip.y})`);
    pencil.style.visibility=fixed||fraction===1?'hidden':'visible';
    find('.model-directions').style.visibility=fixed||fraction===1?'visible':'hidden';
  }
  function draw(){
    const component=parts?.[index];
    find('.model-progress').textContent=`${component && component!==id?component+' · ':''}${index+1} / ${strokes.length} 획`;
    models.forEach((path,i)=>{
      path.setAttribute('stroke',i<index?'#08776d':i===index?'#fce1b1':'#dce5e3');
      meter[i].className=i<index?'past':i===index?'now':'';
    });
    active.setAttribute('d',strokes[index]);
    track=measureStroke(active);
    duration=Math.max(650,Math.min(3200,track.size*9));
    origin.setAttribute('transform',penPosition(track.points[0],track.points[Math.min(4,track.points.length-1)]));
    origin.querySelector('path').style.visibility=track.size<7?'hidden':'visible';
    find('.model-directions').innerHTML=strokeDirections(track);
    controls();
    paint();
  }
  function pause(){
    cancelAnimationFrame(frame);
    playing=false;
    controls();
    paint();
  }
  function tick(now){
    if(!modal.open || !playing)return;
    if(document.hidden || still())return pause();
    if(stamp)elapsed+=Math.min(80,now-stamp);
    stamp=now;
    if(elapsed>=duration+580){
      if(last())return pause();
      index++;
      elapsed=0;
      draw();
    }else paint();
    frame=requestAnimationFrame(tick);
  }
  function go(n,animate){
    cancelAnimationFrame(frame);
    index=n;
    playing=animate && !still();
    stamp=elapsed=0;
    draw();
    if(playing)frame=requestAnimationFrame(tick);
  }
  run.onclick=()=>{
    if(playing)return pause();
    if(ended())return go(0,true);
    if(still())return;
    playing=true;
    stamp=0;
    controls();
    frame=requestAnimationFrame(tick);
  };
  prev.onclick=()=>{if(index)go(index-1,false);};
  next.onclick=()=>{if(!last())go(index+1,false);};
  find('.restart-model').onclick=()=>go(0,true);
  hear.onclick=()=>speak([sound],hear);
  const leave=()=>{
    pause();
    stopAudio();
    listeners.abort();
    if(modal.open)modal.close();
    modal.remove();
    onExit();
  };
  const listeners=new AbortController(),options={signal:listeners.signal};
  modal.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const n=index+(e.key==='ArrowLeft'?-1:1);
      if(n>=0 && n<strokes.length)go(n,false);
    }
  };
  modal.oncancel=e=>{e.preventDefault();leave();};
  find('.close-stroke').onclick=find('.leave-model').onclick=leave;
  window.addEventListener('blur',pause,options);
  window.addEventListener('pagehide',pause,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},options);
  media.addEventListener('change',pause,options);
  modal.showModal();
  go(start,true);
}
