// Pictures for word problems are optional tools. They never choose an answer.
function candyPicture() {
  return `<svg class="sweet" role="img" aria-label="사탕" viewBox="0 0 50 50">
    <g stroke="#934467" stroke-width="2.1" stroke-linejoin="round" transform="rotate(-28 25 25)">
      <path fill="#ffbbcb" d="m15 23-12-8 2 10-2 10 12-8m20-4 12-8-2 10 2 10-12-8"/>
      <circle cx="25" cy="25" r="13" fill="#fb7199"/>
      <path fill="#fff3c8" stroke="none" d="M14 21q10 2 15-7l4 3q-8 10-19 9zm1 9q15 0 21-10l.5 5Q31 34 18 34z"/>
    </g></svg>`;
}

function clockDial() {
  const marks=rangeOf(60).map(i=>`<path transform="rotate(${6*i} 100 100)"
    d="M100 14v${i%5?3:6}" stroke="${i%5?'#b6cec9':'#48786e'}" stroke-width="${i%5?1.5:3}"/>`);
  const hours=rangeOf(12,1).map(i=>`<text x="${100+68*Math.sin(i*Math.PI/6)}" y="${106-68*Math.cos(i*Math.PI/6)}">${i}</text>`);
  return `<svg class="clock-face" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="102" r="96" fill="#257367"/>
    <circle cx="100" cy="99" r="95" fill="#92dbc5"/>
    <circle cx="100" cy="100" r="89" fill="#fffdf4"/>
    ${marks.join('')}<g fill="#364861" text-anchor="middle" font-size="18">${hours.join('')}</g>
    <g stroke-linecap="round">
      <path class="hand-hour" d="M100 105V55" stroke="#335585" stroke-width="9"/>
      <path class="hand-minute" d="M100 110V25" stroke="#c64535" stroke-width="5"/>
    </g>
    <circle cx="100" cy="100" r="7" fill="#915129"/><circle cx="100" cy="100" r="4" fill="#ffdb78"/>
  </svg>`;
}

function quarter(n,i) {
  return `<button aria-label="피자 ${['왼쪽 위','오른쪽 위','왼쪽 아래','오른쪽 아래'][i]} 조각" aria-pressed="false" style="--turn:${n*90}deg">
    <svg aria-hidden="true" viewBox="0 0 82 82">
      <path d="M3 79V3A76 76 0 0 1 79 79Z" stroke="#bc6225" stroke-width="3" fill="#ed983f"/>
      <path d="M5 77V13A64 64 0 0 1 69 77Z" fill="#ffdc6d" stroke="#f9b449" stroke-width="2"/>
      <g fill="#e45135" stroke="#bb492a" stroke-width="1.8">
        <circle cx="22" cy="35" r="10"/><circle cx="49" cy="62" r="9"/>
      </g>
      <path fill="#438744" d="M16 63q0-17 15-13q0 13-15 13m22-16q-7-10 1-15q11 7-1 15"/>
      <circle cx="22" cy="69" r="3" fill="#fff8da"/>
    </svg></button>`;
}

function mathPicture(p) {
  if(p.share) return factTools({divide:true,a:p.share[0]/p.share[1],b:p.share[1],icon:p.icon});
  if(p.clock) return `<div class="time-tool">
    <div class="dial" role="img">${clockDial()}</div><div class="clock-actions">
    <span>짧은 바늘은 시<br>긴 바늘은 분</span>
    ${p.elapsed?`<button class="pill turn-clock">${p.step}분 이동</button>
      <button class="pill reset-clock">처음 시각</button>
      <span class="time-status" role="status"></span>`:''}</div></div>`;
  if(p.quarters) return `<div class="pizza-tool ${p.remaining?'remaining':''}">
    <div class="quarters" role="group" aria-label="${p.remaining?'먹은 조각 표시':'피자 조각 고르기'}">${[3,0,2,1].map(quarter).join('')}</div>
    <div class="pizza-read"><span role="status" aria-atomic="true">${p.remaining?'먹은 조각을':'피자 조각을'}<br>눌러 봐요.</span>
      <button class="pill pizza-step">한 조각 ${p.remaining?'먹기':'고르기'}</button>
      <button class="pill pizza-back" disabled>되돌리기</button></div></div>`;
  if(p.triangles) return `<div class="shapes">${rangeOf(p.triangles).map((_,i)=>`<div class="shape">
    <svg viewBox="0 0 130 120" aria-hidden="true"><path d="M65 24L106 96H24Z"
      fill="${i?'#cbebf4':'#ffe29d'}" stroke="${i?'#3177a5':'#b5731c'}" stroke-width="5"/></svg>
    ${['위','왼쪽','오른쪽'].map((dir,j)=>`<button class="corner" aria-pressed="false"
      aria-label="${i+1}번째 세모 ${dir} 꼭짓점"></button>`).join('')}</div>`).join('')}</div>`;
  if(p.groups) return `<div class="count-sides" role="group" aria-label="${vocabulary.flat()[p.icon]} 묶음 세기">${p.groups.map((n,i)=>`<button class="side" aria-pressed="false">
    <span>${p.groups.length===2?['왼쪽','오른쪽'][i]:(i+1)+'번 화분'}</span>
    <span class="side-art" aria-hidden="true">${studyImage(p.icon).repeat(n)}</span><b>?</b></button>`).join('')}</div>`;
}

function bindMathPicture(area,p,run,next) {
  if(p.share) return bindFactTools(area,{divide:true,a:p.share[0]/p.share[1]},run,next);
  function bind(el,action) {
    el.onclick=()=>{
      if(!next.hidden)return;
      run.started=true;
      action();
    };
  }
  if(p.clock) {
    let moved=0;
    const move=area.querySelector('.turn-clock');
    const reset=area.querySelector('.reset-clock');
    function update() {
      const t=p.clock+moved, hours=Math.floor(t/60)%12 || 12, minutes=t%60;
      const time=(t<720?'오전 ':t<780?'낮 ':'오후 ')+hours+'시'+(minutes?' '+minutes+'분':'');
      area.querySelector('.hand-hour').setAttribute('transform',`rotate(${t%720/2} 100 100)`);
      area.querySelector('.hand-minute').setAttribute('transform',`rotate(${minutes*6} 100 100)`);
      area.querySelector('.dial').setAttribute('aria-label',move?time:'짧은 바늘은 7, 긴 바늘은 12');
      if(!move)return;
      move.disabled=moved===p.elapsed;
      reset.disabled=!moved;
      area.querySelector('.time-status').textContent=moved?moved+'분 뒤 · '+time:'시작 · '+time;
    }
    update();
    if(move) {
      bind(move,()=>{moved+=p.step;update();});
      bind(reset,()=>{moved=0;update();});
    }
    return;
  }
  if(p.quarters){
    const slices=[...area.querySelectorAll('.quarters button')];
    const step=area.querySelector('.pizza-step'),undo=area.querySelector('.pizza-back');
    const marked=[];
    function toggle(b){
      if(marked.includes(b))marked.splice(marked.indexOf(b),1);
      else marked.push(b);
      b.setAttribute('aria-pressed',String(marked.includes(b)));
      const count=marked.length;
      const amount=p.remaining?slices.length-count:count;
      const note=p.remaining?'먹은 '+count+'조각\n남은 '+amount+'조각':'네 조각 중\n고른 '+count+'조각';
      area.querySelector('.pizza-read span').textContent=note;
      step.disabled=count===slices.length;
      undo.disabled=!count;
      speak([amount?choiceAudio.get(amount+'/4'):'num-0']);
    }
    slices.forEach(b=>bind(b,()=>toggle(b)));
    bind(step,()=>toggle(slices.find(b=>!marked.includes(b))));
    bind(undo,()=>toggle(marked.at(-1)));
    return;
  }
  let counted=0;
  area.querySelectorAll('.side,.corner').forEach((el,i)=>bind(el,()=>{
    const on=el.getAttribute('aria-pressed')!=='true';
    if(p.triangles && !on)return;
    el.setAttribute('aria-pressed',String(on));
    if(p.triangles) {
      el.textContent=++counted;
      speak(['count-'+counted]);
    } else {
      el.querySelector('b').textContent=on?p.groups[i]+(p.icon===11?'마리':'송이'):'?';
      if(on)speak(['count-'+p.groups[i]]);
      else stopAudio();
    }
  }));
}
