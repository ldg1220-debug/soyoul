// Routes use percentages of a 5:4 board. Order is a suggestion, never a grade.
const skyRoutes = {
  4: [
    [[14,63],[37,19],[66,68],[87,27]],
    [[50,16],[85,43],[50,76],[15,43]],
    [[14,27],[40,68],[64,68],[86,27]],
    [[15,70],[17,24],[81,24],[84,70]],
    [[26,18],[65,26],[34,54],[76,77]],
    [[15,69],[35,42],[59,16],[85,55]]
  ],
  6: [
    [[13,68],[14,33],[42,16],[76,32],[86,65],[50,76]],
    [[12,22],[33,58],[50,16],[69,58],[88,22],[53,81]],
    [[15,30],[33,73],[51,43],[70,17],[87,65],[57,76]],
    [[18,65],[39,40],[18,15],[72,15],[84,50],[63,74]],
    [[14,47],[34,15],[66,15],[86,47],[65,77],[35,77]],
    [[18,78],[14,42],[36,17],[61,34],[83,16],[84,73]]
  ],
  8: [
    [[13,68],[15,39],[30,15],[52,35],[72,15],[87,44],[79,76],[48,71]],
    [[12,49],[28,17],[50,49],[72,17],[88,49],[71,76],[50,76],[28,76]],
    [[15,16],[36,41],[12,72],[49,76],[74,75],[88,47],[61,40],[75,15]],
    [[15,74],[15,25],[45,17],[72,16],[87,45],[79,78],[56,61],[36,45]],
    [[13,17],[34,16],[55,44],[80,19],[86,70],[61,76],[33,68],[14,47]],
    [[17,23],[35,55],[15,78],[58,78],[85,59],[83,20],[60,19],[39,18]]
  ]
};

function skyShip() {
  return `<svg class="sky-craft" viewBox="-41 -41 82 82" aria-hidden="true">${pilotRocket()}</svg>`;
}

function skyBackdrop(age,n) {
  const [top,bottom,glow,rock]=[
    ['#102e61','#328bb6','#a0ffe1','#194577'],
    ['#21194a','#494da0','#f8bcee','#3f306a'],
    ['#071b3b','#63417d','#ffc08f','#392c5a']
  ][age];
  const starfield=rangeOf(100).map(i=>`<circle cx="${(i*237+n*69)%640}" cy="${(i*i*13+i*41+n*111)%447}"
    r="${.7+i%4*.36}" opacity="${.25+(i%5)*.12}"/>`).join('');
  const planetX=[96,507,187,526,300,448][n];
  return `<svg class="space-art" viewBox="0 0 640 512" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky-space" x2=".4" y2="1">
        <stop stop-color="${top}"/><stop offset=".82" stop-color="${bottom}"/><stop offset="1" stop-color="${glow}"/>
      </linearGradient>
      <radialGradient id="sky-planet" cx=".35" cy=".24" r=".82">
        <stop stop-color="#fff6bb"/><stop offset=".42" stop-color="#ffb974"/><stop offset=".8" stop-color="#c56685"/><stop offset="1" stop-color="#7d4077"/>
      </radialGradient>
      <linearGradient id="sky-glow" x2=".8" y2=".1">
        <stop stop-color="${glow}" stop-opacity="0"/><stop offset=".6" stop-color="${glow}" stop-opacity=".55"/>
        <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="640" height="512" fill="url(#sky-space)"/>
    <path d="M-24 120C203 50 209 397 661 145Q585 320 232 270Z" fill="url(#sky-glow)" opacity=".32"/>
    <path d="M-75 394Q160 404 332 170T680 40Q520 121 373 253T-75 394" fill="url(#sky-glow)" opacity=".28"/>
    <g fill="#e4faff">${starfield}</g>
    <g transform="translate(${planetX} 62) rotate(-25)" opacity=".77">
      <circle r="44" fill="url(#sky-planet)"/>
      <path d="M-37-21Q-9-11 32-29M-29 30Q4 35 33 19" stroke="#ffe0a2" stroke-width="6" fill="none" opacity=".5"/>
      <path d="M-42-9C-130-4-45 26 43 12Q111-2 44-9" fill="none" stroke="#ffd69c" stroke-width="6"/>
    </g>
    <g stroke="url(#sky-glow)" stroke-width="3" stroke-linecap="round">
      <path d="M12 315l130-65M392 103l134-68M393 168l65-33"/>
    </g>
    <path d="M0 415 57 439 138 392 201 442 241 424 320 485 467 407 498 427 574 385 640 427V512H0" fill="${rock}" opacity=".68"/>
    <path d="M0 422Q126 465 237 469T462 450L640 411V512H0" fill="${top}"/>
    <path d="M0 443Q185 530 418 479L640 456V512H0" fill="#101632" opacity=".7"/>
    <g transform="translate(532 440)">
      <path d="M-38-10A38 38 0 0 1 38-10V9H-38Z" fill="#7aa0c1"/>
      <path d="M-39-10A38 38 0 0 1 38-10Z" fill="#bfd5df"/>
      <path d="M-25-32L-8-10H6L-17-42" fill="#334568"/>
      <g transform="translate(-12 -32) rotate(-41)">
        <rect x="-9" y="-31" width="18" height="41" rx="3" fill="#496c94"/>
        <rect x="-12" y="-34" width="24" height="9" rx="3" fill="#c1e3ff"/>
      </g>
      <path d="M-53 10H53M-45-10H44" stroke="#39557d" stroke-width="6"/>
      <path d="M-25 0h12m11 0h12m10 0h8" stroke="#ffe19a" stroke-width="7"/>
    </g>
  </svg>`;
}

const skyStar=`<svg viewBox="-30 -30 60 60" aria-hidden="true">
  <path fill="#ffda62" stroke="#fff5ad" stroke-width="3" stroke-linejoin="round"
    d="M-3-23Q0-30 4-23L10-11 23-9Q30-8 24-2L14 7 17 21Q18 28 11 24L0 18-13 24Q-19 27-17 20L-15 7-25-3Q-30-9-22-10L-10-11Z"/>
  <path d="M-18-5L-7-7-2-16" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M-8-1v3M7-1v3M-4 7q4 4 8 0" fill="none" stroke="#683e33" stroke-width="3.4" stroke-linecap="round"/>
</svg>`;

// Every point is reachable without dragging. Follow the suggested route or
// invent one. A missed stroke, pausing or choosing a different star has no cost.
function starPlay(area,update,run) {
  const {target,age}=run;
  const maps=skyRoutes[target];
  const map=takeQuestions('sky-'+target,rangeOf(maps.length),1)[0];
  const points=maps[map];
  const clearance=x=>Math.min(...points.map(([sx,sy])=>Math.hypot(x-sx,(88-sy)*.8)));
  const launch=[50,40,60,30,70,20,80,12,88];
  const start=[launch.find(x=>clearance(x)>18)??launch.sort((a,b)=>clearance(b)-clearance(a))[0],88];
  const path=[];
  area.dataset.sky=map;
  area.innerHTML=skyBackdrop(age,map)+`<svg class="sky-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline class="sky-suggested"/><polyline class="sky-lit"/><line class="sky-drawing"/>
    </svg>
    <span class="star-ship">${skyShip()}</span>
    ${points.map(([x,y],i)=>`<button class="sky-star" style="left:${x}%;top:${y}%" aria-label="${i+1}번 별">${skyStar}<b></b></button>`).join('')}`;
  const ship=area.querySelector('.star-ship');
  const buttons=[...area.querySelectorAll('button')];
  const trail=area.querySelector('.sky-lit');
  const suggestion=area.querySelector('.sky-suggested');
  const pencil=area.querySelector('.sky-drawing');
  const tools=app.querySelector('.rocket-room .palette');
  tools.innerHTML=`<button class="pill direction" aria-pressed="false">${icon('star')}길 안내</button>
    <button class="pill step-back" disabled>${icon('replay')}한 칸 뒤로</button>
    <button class="pill fly-again" disabled></button>`;
  const guide=tools.querySelector('.direction');
  const undo=tools.querySelector('.step-back');
  const replay=tools.querySelector('.fly-again');
  let guided=false,flight=null,drag=null,raf=0;
  render.session?.signal.addEventListener('abort',()=>{
    cancelAnimationFrame(raf);
    flight=drag=null;
  },{once:true});
  const point=i=>i===undefined?start:points[i];
  const motion=()=>effectsOn;
  function locate([x,y]) {
    ship.style.left=x+'%';
    ship.style.top=y+'%';
  }
  function controls() {
    undo.disabled=!path.length;
    replay.disabled=path.length<2;
    const flying=!!flight?.repeat;
    replay.innerHTML=icon(flying?'stop':'play')+
      (flying?'멈추기':'<span class="moving-label">다시 날기</span><span class="still-label">순서 보기</span>');
    replay.setAttribute('aria-pressed',flying || area.classList.contains('sky-numbers'));
  }
  function draw() {
    const left=buttons.map((_,i)=>i).filter(i=>!path.includes(i));
    const route=path.length?[path.at(-1),...left]:left;
    suggestion.setAttribute('points',guided ? route.map(i=>points[i].join(',')).join(' ') : '');
    trail.setAttribute('points',path.map(i=>points[i].join(',')).join(' '));
    buttons.forEach((b,i)=>{
      const next=guided&&i===left[0];
      const order=path.indexOf(i);
      b.disabled=order!==-1;
      b.classList.toggle('next-star',next);
      b.setAttribute('aria-label',`${i+1}번 별${next?', 다음 별':order===-1?'':', '+(order+1)+'번째로 이은 별'}`);
      b.querySelector('b').textContent=order===-1?'':String(order+1);
    });
    area.classList.toggle('all-lit',path.length===target);
    controls();
  }
  function settle() {
    cancelAnimationFrame(raf);
    flight=null;
    area.classList.remove('flying','touring');
    locate(point(path.at(-1)));
    controls();
  }
  function aim(from,to) {
    const degrees=Math.atan2((to[1]-from[1])*.8,to[0]-from[0])*180/Math.PI;
    ship.style.transform=`translate(-50%,-50%) rotate(${degrees}deg)`;
    ship.querySelector('.sky-craft').style.transform=Math.abs(degrees)>90?'scaleY(-1)':'';
  }
  function tick(now) {
    if(!area.isConnected || !flight)return;
    if(!motion())return settle();
    const f=flight;
    const delta=Math.max(0,Math.min(now-f.time,50));
    f.time=now;
    if(!document.body.classList.contains('resting')&&!document.hidden) {
      const from=f.points[f.leg],to=f.points[f.leg+1];
      f.elapsed+=delta;
      const t=Math.min(1,f.elapsed/(f.repeat?570:360));
      const s=t*t*(3-2*t);
      aim(from,to);
      locate(from.map((v,i)=>v+(to[i]-v)*s));
      if(t===1) {
        if(++f.leg===f.points.length-1)return settle();
        f.elapsed=0;
      }
    }
    raf=requestAnimationFrame(tick);
  }
  function fly(route,repeat=false) {
    cancelAnimationFrame(raf);
    aim(route[0],route[1]);
    if(!motion())return settle();
    locate(route[0]);
    flight={points:route,leg:0,elapsed:0,time:performance.now(),repeat};
    area.classList.add('flying');
    area.classList.toggle('touring',repeat);
    controls();
    raf=requestAnimationFrame(tick);
  }
  function visit(i) {
    if(i<0 || buttons[i].disabled)return;
    const from=point(path.at(-1));
    path.push(i);
    area.classList.remove('sky-numbers');
    draw();
    fly([from,points[i]]);
    popSound();
    const done=path.length===target;
    const alreadyWon=run.won;
    update(path.length,done?'나만의 별자리가 완성됐어요!':'');
    if(done && alreadyWon)speak(['sky-end']);
  }
  guide.onclick=()=>{
    guided=!guided;
    guide.setAttribute('aria-pressed',guided);
    draw();
    if(guided && path.length<target)speak(['sky-next']);
    else stopAudio();
  };
  undo.onclick=()=>{
    if(!path.length)return;
    path.pop();
    area.classList.remove('sky-numbers');
    draw();
    settle();
    update(path.length);
    speak(['sky-back']);
  };
  replay.onclick=()=>{
    if(flight?.repeat)return settle();
    if(!motion()){
      area.classList.toggle('sky-numbers');
      return settle();
    }
    area.classList.remove('sky-numbers');
    fly([start,...path.map(point)],true);
  };
  area.addEventListener('effectschange',()=>{
    area.classList.remove('sky-numbers');
    settle();
  });
  const bounds=()=>area.querySelector('.sky-route').getBoundingClientRect();
  const local=(e,r)=>[(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height];
  function nearest(x,y) {
    return buttons.findIndex(b=>{
      const r=b.getBoundingClientRect();
      return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
    });
  }
  let cancelled=false;
  area.addEventListener('interrupt',()=>{
    if(!drag)return;
    cancelled=true;
    release({pointerId:drag.id});
  });
  buttons.forEach((b,i)=>b.onclick=e=>{if(!e.detail || !cancelled)visit(i);});
  area.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || drag || path.length===target)return;
    cancelled=false;
    // Native taps start on a button. A stroke can also resume at the
    // rocket, which sits on a disabled, already visited star.
    const index=buttons.indexOf(e.target);
    if(index===-1 && nearest(e.clientX,e.clientY)!==path.at(-1))return;
    drag={id:e.pointerId,index,x:e.clientX,y:e.clientY,started:false};
    e.target.setPointerCapture(e.pointerId);
  };
  function move(e) {
    if(!drag || e.pointerId!==drag.id)return;
    if(!drag.started) {
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
      drag.started=true;
      area.setPointerCapture(e.pointerId);
      visit(drag.index);
    }
    const index=nearest(e.clientX,e.clientY);
    if(index!==-1)visit(index);
    const [x,y]=local(e,bounds());
    const [a,b]=point(path.at(-1));
    pencil.setAttribute('x1',a);pencil.setAttribute('y1',b);
    pencil.setAttribute('x2',x);pencil.setAttribute('y2',y);
    pencil.classList.toggle('drawing',path.length<target);
  }
  function release(e) {
    if(drag?.id!==e.pointerId)return;
    drag=null;
    pencil.classList.remove('drawing');
  }
  area.onpointermove=move;
  area.onpointerup=e=>{if(drag?.started)move(e);release(e);};
  area.onpointercancel=release;
  area.onlostpointercapture=e=>{if(e.target===area||!drag?.started)release(e);};
  locate(start);
  aim(start,points[0]);
  draw();
}
