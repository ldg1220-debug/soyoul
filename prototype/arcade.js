// Both games share the same original sprite sheet and three island palettes.
const arcadeLines = {
  voyage:'별섬 탐험대',
  'voyage-hint':'화살표로 걷고, 점프로 구름을 건너요. 별을 모아 등대에 도착해요.',
  'voyage-start':'오리와 함께 세 섬을 탐험해요. 출발을 눌러요.',
  'voyage-jump':'점프를 눌러 별을 잡아요.',
  'voyage-walk':'오른쪽 화살표를 눌러요.',
  'voyage-auto':'자동 걷기를 켰어요. 뛰어 볼까요?',
  'voyage-help':'여기서 다시 해요. 어려우면 도움을 켜도 좋아요.',
  'voyage-goal':'등대에 불이 켜졌어요!',
  'voyage-won':'세 섬에 모두 불이 켜졌어요!',
  'arc-0':'첫 번째 섬, 구름 바다.',
  'arc-1':'두 번째 섬, 노을 정원.',
  'arc-2':'세 번째 섬, 별빛 항구.',
  'arc-continue':'다음 섬으로 갈까요?',
  'arc-launch':'출발을 눌러요.',
  'arc-paddle':'막대로 공을 받아요. 떨어지는 선물도 잡아 봐요.',
  'arc-power':'별 벽돌을 깨면 옆 벽돌도 깨져요.',
};

function pauseArcade() {
  const button=app.querySelector('.arcade .launch.running');
  if (button) button.click();
}

// Engine art is drawn on a 320 × 208 pixel grid. Keep the logic in the same
// space on a small phone and on a high resolution tablet.
const islandNames=['구름 바다','노을 정원','별빛 항구'];
const islandColors=[
  ['#5398f5','#91e6fe','#fff9cd','#fbffff','#ccedfc','#70bdcb','#4bacc0','#2a9d89','#34706e','#42bdc9','#176aae','#cefa57','#60c43d','#268951'],
  ['#946bc8','#ff9d8a','#ffe9a0','#fff2c7','#ffceb0','#e48a9f','#b56591','#905782','#6f4570','#ed8a91','#97539b','#ffe881','#f99a4f','#c9505b'],
  ['#171d60','#4647a8','#cd98e9','#fef0ac','#9288d5','#7764c1','#584aa8','#413784','#282459','#594fd2','#2e287d','#89f7f9','#23bcd8','#32679d'],
];
const pixelColors={
  '#':'#432142',a:'#ff9a22',y:'#ffd52d',s:'#fff46c',w:'#fffde0',p:'#ff775a',b:'#301e38',
  r:'#ce3549',o:'#ff7429',c:'#7de6fa',m:'#4682c4',g:'#22ba83',l:'#a4eb46',
};
const duckPixels=[
  '........######......',
  '......##sssssy#.....',
  '.....#sswwsyyyy#....',
  '.....#swsyyyyyyy#...',
  '....#ssyyyyyybby#...',
  '....#syyyyyyywby#...',
  '....#yyyyyyyybby####',
  '....#yyyyyppyyy#aaaa#',
  '.....#yyyyppyy#oooo#',
  '##....#yyyyyyyy####.',
  '#s####yyyyyyyyyy#...',
  '#ysysssyyyyyyyyy#...',
  '.#yyyyyyyyyyyyyy#...',
  '.#ayyyyyyyyyyyya#...',
  '..#aayyyyyyyyya#....',
  '...##aaaaaaaa##.....',
  '.....########.......',
];
const starPixels=[
  '.....##.....','....#ss#....','....#wy#....','####syyy####','#wsYYYYYYyy#',
  '.#syyyyyya#.','..#yyyyya#..','..#yyyyya#..','..#yyssya#..','.#ys#..#ya#.','.###....###.',
].map(row=>row.replaceAll('Y','y'));
const gemPixels=['...##...','..#wc#..','.#wccc#.','#wccccm#','#cccmmm#','.#cmmm#.','..#mm#..','...##...'];
const wingPixels=['..####..','.#sssy#.','#syyyyy#','#yyyyya#','.##aaa#.','...###..'];
function box(c,x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function dot(c,x,y,r,color) {
  for(let i=-r;i<=r;i++){
    const w=Math.round(Math.sqrt(r*r-i*i));
    box(c,x-w,y+i,2*w+1,1,color);
  }
}
function pixels(c,rows,x,y,s=1) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      const color=pixelColors[row[i]];
      if(color) box(c,x+i*s,y+j*s,s,s,color);
    }
  });
}
function pilot(c,x,y,phase=0,facing=1,air=false,s=1) {
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(s*facing,s);
  const step=Math.sin(phase*15);
  for(const side of [-1,1]) {
    const foot=side*4+(air?1:Math.round(step*side*2));
    const lift=air?1:Number(step*side>.4);
    box(c,foot-2,-4-lift,6,4,'#56304a');
    box(c,foot-1,-3-lift,4,2,'#ff8526');
  }
  const top=-20-Number(!air&&Math.abs(step)>.7);
  pixels(c,duckPixels,-10,top);
  pixels(c,wingPixels,-7,top+(air?7+Math.round(step*2):10));
  c.restore();
}
function gleam(c,x,y,r=2,tint='#fffacd') {
  box(c,x-r,y,r*2+1,1,tint);box(c,x,y-r,1,r*2+1,tint);
}
function lighthouse(c,x,y,on=false) {
  x=Math.round(x);
  if(on) {
    c.save();c.globalAlpha=.2;
    for(const r of [27,19,13]) dot(c,x,y-45,r,'#ffea5e');
    c.restore();
  }
  for(let n=0;n<33;n++){
    const w=8+Math.floor(n/8);
    box(c,x-w-1,y-33+n,w*2+3,1,'#422956');
    box(c,x-w,y-33+n,w*2+1,1,n>7&&n<18?'#ee534a':'#fffbda');
    box(c,x+w-4,y-33+n,5,1,n>7&&n<18?'#b33359':'#dcbcbc');
  }
  box(c,x-4,y-13,9,13,'#423052');box(c,x-2,y-11,6,10,'#855475');
  box(c,x-10,y-50,21,17,'#402e56');box(c,x-8,y-48,17,12,on?'#ffe223':'#7be8ff');
  for(const n of [-5,3])box(c,x+n,y-48,3,12,on?'#fffbd3':'#e5ffff');
  box(c,x-13,y-36,27,4,'#453157');
  for(let n=0;n<11;n++){
    box(c,x-n-1,y-62+n,n*2+3,2,'#492646');
    box(c,x-n,y-62+n,n*2+1,1,n<8?'#ff6848':'#cb324d');
  }
  box(c,x,y-73,2,12,'#41264a');box(c,x+2,y-73,11,6,'#ff455e');box(c,x+2,y-73,8,2,'#ff9684');
}
function pixelCloud(c,x,y,s,colors) {
  for(const [ox,oy,r] of [[0,0,5],[8,-3,8],[17,-8,11],[27,-4,8],[36,0,6]]){
    dot(c,x+ox*s,y+oy*s,Math.round(r*s),colors[4]);
    dot(c,x+ox*s,y+oy*s-3,Math.round(r*s)-1,colors[3]);
  }
  box(c,x-2*s,y+3*s,40*s,3,colors[4]);
}
const skies=[];
function islandSky(num) {
  if(skies[num]) return skies[num];
  const a=islandColors[num];
  const sky=document.createElement('canvas');
  sky.width=320;sky.height=208;
  const c=sky.getContext('2d');
  const gradient=c.createLinearGradient(0,0,0,147);
  gradient.addColorStop(0,a[0]);gradient.addColorStop(.53,a[1]);gradient.addColorStop(1,a[2]);
  box(c,0,0,320,170,gradient);
  if(num===2) for(let i=0;i<73;i++) {
    const x=i*127%320,y=i*i*71%97;
    if(i%5===0) gleam(c,x,y,1); else box(c,x,y,1,1,'#d9f4ff');
  }
  c.globalAlpha=.16;
  dot(c,252,45,36,'#fff9a5');dot(c,252,45,27,'#fff9a5');c.globalAlpha=1;
  dot(c,252,45,19,'#fff8bf');
  if(num===2){dot(c,257,39,5,'#ffe5a4');dot(c,242,49,3,'#ffe5a4');}
  for(const [x,y,s] of [[6,47,.8],[65,31,1.12],[199,69,.9],[146,23,.54],[279,45,.9]])pixelCloud(c,x,y,s,a);
  // Layered distant headlands and a waterfall.
  for(let k=0;k<2;k++){
    for(let x=0;x<320;x+=2){
      const height=Math.floor(9+Math.pow(Math.sin(x*.023+num+1),2)*32+
        Math.sin(x*.073+2*k)*8+Math.cos(x*.1+k)*4-15*k);
      const y=132-height;
      box(c,x,y,2,159-y,a[5+k]);
      if(k===0) box(c,x,y,2,3,'#ffffff44');
    }
  }
  for(let i=0;i<32;i++){
    const x=i*11,h=4+(i*i*13%14);
    dot(c,x,145-h,h,a[7]);
    dot(c,x-4,147-h,h-4,a[8]);
  }
  box(c,191,126,12,34,'#b5f2ff');
  box(c,195,128,3,25,'#59c6ea');
  box(c,0,151,320,57,a[10]);box(c,0,151,320,12,a[9]);box(c,0,151,320,2,a[3]);
  for(let i=0;i<100;i++)box(c,(i*77)%320,154+(i*i*79)%52,3+i%17,1,i%5?'#ffffff39':a[9]);
  return skies[num]=sky;
}
function scenery(c,n,camera,time) {
  const a=islandColors[n];
  c.drawImage(islandSky(n),0,0);
  for(let i=0;i<6;i++){
    const x=((i*81+Math.round(time*3)-Math.round(camera*.2))%460+460)%460-72;
    const y=72+i*31%56;
    pixelCloud(c,x,y,.45,a);
  }
  for(let i=0;i<16;i++){
    const x=(i*73+Math.round(time*6))%320;
    if((i+Math.floor(time*3))%4===0)gleam(c,x,159+i*19%44,1);
  }
}
function land(c,x,y,w,n,floating=false) {
  const a=islandColors[n];
  const h=floating?12:208-y;
  box(c,x,y,w,h,'#472f55');
  box(c,x+2,y+4,w-4,h-5,'#8d4860');
  for(let row=0;row<(h-10)/9;row++){
    for(let j=0;j<w-10;j+=13) {
      const dx=(row%2)*4;
      const tint=(j+row)%3?'#bd6953':'#a55450';
      box(c,x+2+j+dx,y+10+row*9,Math.min(11,w-5-j-dx),7,tint);
      box(c,x+2+j+dx,y+10+row*9,6,1,'#e39860');
    }
  }
  box(c,x-1,y,w+2,9,a[13]);box(c,x,y,w,6,a[12]);box(c,x,y,w,2,a[11]);
  for(let j=3;j<w-6;j+=9) {
    box(c,x+j,y+4,5,3+j%4,a[12]);box(c,x+j+2,y+2,3,2,a[11]);
    if (j%3===0) box(c,x+j,y+9,3,3,a[13]);
  }
}
function shrub(c,x,y,n) {
  const a=islandColors[n];
  for(const [ox,r] of [[-8,6],[0,10],[8,7]]){
    dot(c,x+ox,y-4,r,a[13]);dot(c,x+ox,y-6,r-2,a[12]);box(c,x+ox-3,y-r-2,4,2,a[11]);
  }
  for(const ox of [-6,5]){dot(c,x+ox,y-8,3,'#fff9e5');dot(c,x+ox,y-8,1,'#ff903f');}
}
function arcadeCover(n) {
  const canvas=document.createElement('canvas');
  canvas.width=320;canvas.height=116;
  const c=canvas.getContext('2d');
  c.translate(0,-70);
  scenery(c,n,0,0);
  shrub(c,176,160,n);
  land(c,122,159,109,n);lighthouse(c,286,147,true);land(c,259,147,83,n);
  pilot(c,204,158,.1,1,false,2);
  pixels(c,starPixels,221,95,2);pixels(c,starPixels,249,86);
  return canvas.toDataURL();
}
const coverCache=[];
function voyagePortal() {
  const cover=coverCache[filters.age] ||= arcadeCover(filters.age);
  return `<button class="voyage-entry">
    <img src="${cover}" alt=""><span><small>모험 놀이　★ ${starCount(voyage)} / 3</small>별섬 탐험대</span>
    <b>시작 ${icon('next')}</b></button>`;
}

// Short individual impact, pickup and jump sounds. No backing track.
function arcadeSound(kind) {
  if (!tapsOn || !window.AudioContext) return;
  popContext ||= new AudioContext();
  const ctx=popContext;
  const [from,to,length]={
    hop:[180,650,.14],star:[710,1500,.11],hit:[440,185,.07],
    spring:[210,910,.18],power:[980,90,.24],win:[380,1390,.34],
  }[kind];
  const source=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
  source.type=kind==='hit'?'triangle':'sine';
  source.frequency.setValueAtTime(from,t);
  source.frequency.exponentialRampToValueAtTime(to,t+length);
  gain.gain.setValueAtTime(.045,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  source.connect(gain).connect(ctx.destination);
  source.start(t);source.stop(t+length+.01);
}

function startArcade(run) {
  const {item,age,level,target}=run;
  const walk=item.id==='voyage';
  const instruction=walk?'voyage-hint':'arc-paddle';
  const title=walk?'voyage-start':'arc-launch';
  render(`<section class="play-room arcade ${item.id}-room">
    ${levelHeading(run)}
    <div class="arc-layout">
      <div class="arc-screen">
        <div class="arc-hud"><span class="island"></span><span class="score"></span></div>
        <div class="playfield">
          <canvas width="320" height="208" tabindex="0"
            aria-label="${walk?'좌우 방향키로 걷기, 스페이스 키로 점프':'화면을 누르거나 좌우 방향키로 막대 움직이기'}"></canvas>
          <div class="arc-banner" role="status" hidden></div>
        </div>
      </div>
      <div class="arc-inputs">
        <div class="joy">
          <button class="pad-left" aria-label="왼쪽">${icon('next')}</button>
          <button class="pad-right" aria-label="오른쪽">${icon('next')}</button>
          ${walk?'<button class="jump">점프</button>':''}
          <button class="launch">출발</button>
        </div>
        <div class="arc-note" role="status"></div>
        ${lineRow(instruction,arcadeLines[instruction],'prompt')}
        <div class="arc-assist">
          ${walk?'<button class="pill autorun" aria-pressed="false">자동 걷기</button>':''}
          <button class="pill assist" aria-pressed="false">${walk?'점프 도움':'받기 도움'}</button>
        </div>
        <div class="play-actions">
          <button class="pill reset">${icon('replay')}다시</button>
          <button class="pill done" disabled>놀이 마치기 ${icon('next')}</button>
        </div>
      </div>
    </div>
  </section>`);
  attachTutorial(item.id);
  bindLevels(run);
  const find=q=>app.querySelector(q);
  const canvas=find('canvas');
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const banner=find('.arc-banner');
  const launch=find('.launch');
  const done=find('.done');
  const score=find('.score');
  const note=find('.arc-note');
  const assist=find('.assist');
  const auto=find('.autorun');
  const held=new Set();
  let stage=0,points=0,state='ready',frame=0,last=0,time=0;
  render.session?.signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);
    held.clear();
    state='closed';
  },{once:true});
  const sparks=[];
  const api={
    ctx,canvas,level,
    get time(){return time;}, get stage(){return stage;},
    get playing(){return state==='playing';},
    get help(){return assist.ariaPressed==='true';},
    get auto(){return auto?.ariaPressed==='true';},
    get direction(){return Number(held.has(1))-Number(held.has(-1));},
    tell(text){if (note.textContent!==text) note.textContent=text;},
    add(n) {
      points+=n;
      run.arcScore=points;
      score.textContent=walk?'★ '+points+'개':points+'점';
    },
    burst(x,y,tint) {
      if (!effectsOn) return;
      for(let j=0;j<10;j++) sparks.push({x,y,vx:Math.cos(j*2.4)*42,vy:Math.sin(j*2.4)*55-16,life:.45,tint});
    },
    progress(n) {
      done.disabled=false;
      const success=showProgress(run,n);
      if (success) done.classList.add('won');
    },
    clear() {
      const won=stage===2;
      if (walk) api.progress(stage+1);
      const result=won ? (walk?'등대 세 곳을 밝혔어요!':'세 섬의 벽돌을 다 깼어요!') : islandNames[stage]+' 완성!';
      halt(won?'won':'between',result);
      launch.disabled=won;
      api.tell(won?'해냈어요! 놀이 마치기로 별을 확인해요.':'다음 섬은 '+islandNames[stage+1]+'예요.');
      arcadeSound('win');
      speak(won?[...(walk?['voyage-won']:[]),run.fresh?'star-new':'star-again']:
        [walk?'voyage-goal':'say-correct','arc-continue']);
    },
    retry(text) {halt('ready',text);},
    paint,
  };
  const game=walk?islandWalk(api):islandBlocks(api);
  function resetStage() {
    sparks.length=0;
    time=0;
    find('.island').textContent=`${stage+1} / 3　${islandNames[stage]}`;
    game.reset();
    paint();
  }
  function paint() {
    game.draw();
    if (effectsOn) for(const p of sparks) gleam(ctx,Math.round(p.x),Math.round(p.y),p.life>.25?2:1,p.tint);
  }
  function tick(now) {
    if(!canvas.isConnected || state!=='playing') return;
    if(document.hidden || document.querySelector('dialog[open]')) return halt('paused','잠깐 쉬어요');
    const dt=last ? Math.max(0,Math.min(.05,(now-last)/1000)) : 0;
    last=now;
    // At most 1/120 s per collision step, even on a slow touchscreen.
    for(let remaining=dt;remaining>0 && state==='playing';remaining-=1/120) {
      const h=Math.min(remaining,1/120);
      time+=h;
      game.step(h);
    }
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=140*dt;p.life-=dt;
      if(p.life<=0)sparks.splice(i,1);
    }
    paint();
    if (state==='playing') frame=requestAnimationFrame(tick);
  }
  function halt(mode,text) {
    state=mode;
    cancelAnimationFrame(frame);last=frame=0;held.clear();
    launch.textContent={ready:'출발',between:'다음 섬',paused:'계속',won:'완성'}[mode];
    launch.classList.remove('running');
    banner.hidden=false;
    banner.textContent=text;
  }
  function begin() {
    if(state==='won' || state==='playing')return;
    stopAudio();
    if(state==='between') {stage++;resetStage();speak(['arc-'+stage]);}
    state='playing';run.started=true;banner.hidden=true;
    launch.classList.add('running');
    launch.textContent='멈춤';
    if(walk) done.disabled=false;
    frame=requestAnimationFrame(tick);
  }
  launch.onclick=()=>state==='playing'?halt('paused','잠깐 쉬어요'):begin();
  assist.setAttribute('aria-pressed',String(level===0));
  function toggle(button,on,off) {
    const value=button.ariaPressed!=='true';
    button.setAttribute('aria-pressed',String(value));
    api.tell(value?on:off);
    paint();
  }
  assist.onclick=()=>toggle(assist,walk?'빈틈 앞에서 알아서 뛰어요.':'공이 가까워지면 막대가 도와줘요.','직접 움직여 봐요.');
  if(auto) auto.onclick=()=>{
    toggle(auto,'오른쪽으로 걸어요.','화살표를 눌러 걸어요.');
    if(api.auto) speak(['voyage-auto']);
  };
  function action(direction) {
    if (state==='ready')begin();
    if (direction===0) { if(api.playing) game.jump();return; }
    if(api.playing) held.add(direction);
    game.nudge(direction);
    paint();
  }
  function bindPad(button,dir) {
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      button.setPointerCapture(e.pointerId);
      action(dir);
    };
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(dir);
    button.onclick=e=>{if(e.detail===0){ action(dir); held.delete(dir); }};
  }
  bindPad(find('.pad-left'),-1);
  bindPad(find('.pad-right'),1);
  if(walk) {
    bindPad(find('.jump'),0);
    canvas.onpointerdown=()=>action(0);
  }
  const root=find('.arcade');
  root.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      if(!e.repeat) action(e.key==='ArrowLeft'?-1:1);
    }else if(e.key===' ' && e.target===canvas){
      e.preventDefault();
      if(!e.repeat) walk?action(0):launch.click();
    }
  };
  root.onkeyup=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')held.delete(e.key==='ArrowLeft'?-1:1);
  };
  root.onfocusout=e=>{if (!root.contains(e.relatedTarget)) held.clear();};
  find('.reset').onclick=()=>startActivity(item,age,level);
  done.onclick=()=>finishActivity(run);
  api.add(0);
  resetStage();
  speak(['level-'+level,'arc-0',instruction,...(walk?[]:['arc-power']),title]);
}

// Island routes use one-way ledges. A missed jump returns the player to the
// last safe foothold and never takes away collected stars.
function islandWalk(api) {
  const {ctx:c,level}=api;
  const maps=[
    [[0,169,173],[205,149,105],[345,169,145],[527,135,109],[679,163,188]],
    [[0,164,130],[174,138,87],[302,111,93],[443,162,114],[603,134,99],[748,166,106],[892,145,138]],
    [[0,170,151],[192,128,76],[317,158,106],[469,129,92],[608,104,80],[741,138,91],[875,164,83],[1001,129,84],[1122,158,146]],
  ];
  let x,y,vx,vy,cam,facing,home,standing,coyote,buffer,flap,platforms,items,finish,lit;
  function reset() {
    platforms=maps[api.stage].map(([x,y,w],i)=>{
      const moving=api.stage===2 && i===3 && level>0;
      return {x,y,base:y,w:w+(level===0?12:0),moving,bonus:false};
    });
    finish=platforms.at(-1).x+platforms.at(-1).w-50;
    items=[];
    for(const p of platforms){
      for(let j=0;j<2;j++) items.push({x:p.x+Math.floor(p.w*(j+1)/3),y:p.y-20,plat:p});
      if (p.w>=105 && p.x<finish-125) {
        items.push({x:p.x+p.w/2,y:p.y-70,high:true});
      }
    }
    // Bonus ledges can be reached with a second tap in the air.
    if(api.stage===1) {
      platforms.push({x:484,y:66,base:66,w:62,bonus:true});
      items.push({x:515,y:46,high:true});
    }
    standing=home=platforms[0];
    x=28;y=standing.y;vx=vy=cam=buffer=0;facing=1;coyote=.12;flap=true;lit=false;
    api.tell('발판을 건너 오른쪽 등대까지 가요.');
  }
  function bounce() {
    vy=-255;
    coyote=buffer=0;
    standing=null;
    arcadeSound('hop');
  }
  function jump() {
    if (standing || coyote>0) bounce();
    else if (flap) {
      flap=false;vy=-232;arcadeSound('spring');
      api.burst(x-cam,y,'#fff');
    } else buffer=.15;
  }
  function step(dt) {
    const t=api.time;
    for(const p of platforms)if(p.moving){
      p.y=p.base+Math.sin(t*1.7)*9;
      if(standing===p)y=p.y;
    }
    const dir=api.direction || (api.auto?1:0);
    if(dir)facing=dir;
    const speed=[89,103,116][level];
    const axis=dir*speed;
    vx+=Math.max(-dt*810,Math.min(axis-vx,dt*810));
    if(api.help && standing && dir && (dir>0?standing.x+standing.w-x<11:x-standing.x<11)) bounce();
    const oldY=y;
    x=Math.max(10,Math.min(finish+25,x+vx*dt));
    vy+=524*dt;y+=vy*dt;
    coyote-=dt;buffer-=dt;
    standing=null;
    if(vy>=0) for (const p of platforms) {
      if (x>=p.x-5 && x<=p.x+p.w+5 && oldY<=p.y+1 && y>=p.y) {
        y=p.y;vy=0;
        standing=p;coyote=.13;flap=true;
        if(!p.bonus)home=p;
        if(buffer>0)bounce();
        break;
      }
    }
    if(y>214){
      x=home.x+Math.min(31,home.w/2);y=home.y;vx=vy=0;standing=home;
      api.tell('괜찮아요! 이 발판에서 다시 출발해요.');
      if(!api.help) {api.retry('한 번 더!');speak(['voyage-help']);}
    }
    const aim=Math.min(finish-222,Math.max(0,x-105));
    cam=effectsOn?cam+(aim-cam)*Math.min(1,dt*8):aim;
    for(const item of items) {
      if(item.got)continue;
      const iy=item.plat ? item.plat.y-20 : item.y;
      if(Math.abs(x-item.x)<15 && Math.abs(y-11-iy)<18) {
        item.got=true;
        api.add(item.high?3:1);api.burst(item.x-cam,iy,'#fff8a2');
        arcadeSound('star');
        if(item.high) api.tell('높은 별이에요! 반짝이 3개를 얻었어요.');
      }
    }
    if(x>=finish-7 && standing) {lit=true;api.clear();}
  }
  function draw() {
    const n=api.stage;
    const t=effectsOn?api.time:0;
    scenery(c,n,effectsOn?cam:0,t);
    for(const p of platforms) {
      const left=Math.round(p.x-cam);
      if(left+p.w<0 || left>320) continue;
      if(!p.bonus && !p.moving)shrub(c,left+16,p.y-2,n);
      if (p.x===0) {
        box(c,left+73,p.y-30,4,30,'#7d3d41');box(c,left+64,p.y-32,24,13,'#563044');
        box(c,left+65,p.y-31,22,11,'#ffbc5a');box(c,left+69,p.y-26,13,2,'#733048');
        for(let i=0;i<5;i++)box(c,left+78+i,p.y-29+i,2,10-2*i,'#733048');
      }
      if(p.x+p.w===finish+50)lighthouse(c,finish-cam,p.y,lit);
      land(c,left,p.y,p.w,n,p.bonus||p.moving);
    }
    for(const item of items) {
      if(item.got || item.x<cam-20 || item.x>cam+340)continue;
      const iy=(item.plat?item.plat.y-20:item.y)+Math.sin(item.x+t*4)*2;
      const ix=item.x-cam;
      if(item.high) {
        gleam(c,ix+9,iy-6,2);
        gleam(c,ix-8,iy+6,1);
      }
      pixels(c,starPixels,ix-6,iy-5);
    }
    pilot(c,x-cam,y,vx?t:0,facing,!standing);
  }
  return {reset,draw,step,jump,nudge:dir=>{if(api.playing) vx=dir*115;}};
}

const candy=[
  ['#ff5978','#be365f','#ffb0b1'],['#ffc03f','#d26729','#fff795'],
  ['#5ed69e','#168488','#bcffc7'],['#5ab9ff','#3163bd','#aff7ff'],
  ['#b985ec','#7745af','#ffc6ff'],
];
function tile(c,x,y,w,h,idx) {
  const [fill,base,top]=candy[idx];
  box(c,x+1,y,w-2,h,'#3e2654');box(c,x,y+1,w,h-2,'#3e2654');
  box(c,x+2,y+1,w-4,h-2,base);box(c,x+1,y+2,w-2,h-5,fill);
  box(c,x+2,y+1,w-4,2,top);box(c,x+2,y+3,2,3,top);
  box(c,x+4,y+2,5,1,'#fff');box(c,x+w-4,y+3,2,h-7,base);
}
// Breakable sweets, star chains, falling gems and a one-use safety net.
function islandBlocks(api) {
  const {level,ctx:c,canvas}=api;
  const size=[6,12,18][level];
  let bricks,remaining,x,y,dx,dy,paddle,wide,guard,drops,combo,serve;
  const speed=[121,151,185][level];
  const half=()=>[48,37,29][level]+(wide>0?15:0);
  const clamp=n=>Math.max(half()+1,Math.min(319-half(),n));
  function resetBall() {
    x=paddle;y=174;
    dx=(paddle<160?1:-1)*speed*.21;dy=-speed*.978;
    combo=0;serve=true;
  }
  function reset() {
    bricks=[];remaining=size;paddle=160;wide=0;guard=false;drops=[];
    for(let i=0;i<size;i++){
      const row=Math.floor(i/6),col=i%6;
      const h=[0,Math.abs(2.5-col)*6, (col%2)*9][api.stage];
      bricks.push({x:13+col*49,y:Math.round(30+row*18+h),col,row,
        color:(row+api.stage+Math.min(col,5-col))%5,
        special:col===(1+api.stage+row)%6?'burst':(col+row)%3===0?'bonus':''});
    }
    api.tell('별 벽돌은 옆 벽돌도 깨요. 보석을 받아 보세요.');
    resetBall();
  }
  function nudge(dir){paddle=clamp(paddle+dir*16);if(serve)x=paddle;}
  function move(e){
    const bounds=canvas.getBoundingClientRect();
    paddle=clamp((e.clientX-bounds.left)*320/bounds.width);
    if(serve)x=paddle;
    if(!api.playing)api.paint();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e);};
  canvas.onpointermove=e=>{if(e.buttons)move(e);};
  function smash(b,chain=false) {
    if(b.hit)return;
    b.hit=true;remaining--;combo++;
    api.add(10*Math.min(combo,8));api.progress(size*(api.stage+1)-remaining);
    api.burst(b.x+22,b.y+7,candy[b.color][2]);
    if(b.special==='bonus') drops.push({x:b.x+22,y:b.y+8});
    if(b.special==='burst'&&!chain) {
      for(const beside of bricks) if(Math.abs(b.col-beside.col)+Math.abs(b.row-beside.row)===1) smash(beside,true);
      api.tell('별이 터졌어요! 옆 벽돌도 쏙!');
    } else if(combo>=2)api.tell(combo+'개 연속! 보너스 점수!');
  }
  function step(dt) {
    serve=false;
    if(api.direction)paddle=clamp(paddle+api.direction*260*dt);
    if(api.help && dy>0 && y>115 && !api.direction) paddle=clamp(paddle+Math.max(-dt*230,Math.min(x-paddle,dt*230)));
    wide=Math.max(0,wide-dt);
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];d.y+=dt*73;
      if(d.y>177&&d.y<195&&Math.abs(d.x-paddle)<half()+4) {
        drops.splice(i,1);wide=11;guard=true;api.add(50);arcadeSound('power');
        api.tell('막대가 길어졌어요! 한 번 더 받아 줘요.');
      } else if(d.y>210)drops.splice(i,1);
    }
    const prevY=y,prevX=x;
    x+=dx*dt;y+=dy*dt;
    if(x<6 || x>314){x=Math.max(6,Math.min(314,x));dx=-dx;}
    if(y<6){y=6;dy=Math.abs(dy);}
    if(dy>0 && prevY<=176 && y>=176 && Math.abs(x-paddle)<=half()+5){
      const offset=(x-paddle)/half();
      dx=speed*Math.max(-.84,Math.min(.84,offset*.83));
      if(Math.abs(dx)<speed*.18)dx=Math.sign(offset||1)*speed*.18;
      dy=-Math.sqrt(speed**2-dx**2);combo=0;
      // Guide the closing shots toward isolated remaining bricks.
      if(remaining<=2 || api.help && Math.abs(offset)<.45) {
        const live=bricks.filter(b=>!b.hit);
        const goal=live.reduce((a,b)=>Math.abs(b.x+22-x)<Math.abs(a.x+22-x)?b:a);
        const vx=goal.x+22-x,vy=goal.y+7-y;
        dx=speed*vx/Math.hypot(vx,vy);dy=speed*vy/Math.hypot(vx,vy);
      }
      arcadeSound('hit');
    }
    for (const b of bricks) {
      if(b.hit || x+5<b.x || x-5>b.x+45 || y+5<b.y || y-5>b.y+15)continue;
      if(prevY+5<=b.y||prevY-5>=b.y+15) {dy=-dy;y=prevY;}
      else {dx=-dx;x=prevX;}
      smash(b);
      arcadeSound(b.special==='burst'?'power':'hit');
      if(!remaining)api.clear();
      break;
    }
    if(y>196 && guard) {guard=false;dy=-Math.abs(dy);arcadeSound('spring');}
    if(y>214){
      resetBall();api.tell('깬 벽돌은 그대로예요. 다시 튕겨요.');
      api.retry('한 번 더!');
    }
  }
  function draw() {
    scenery(c,api.stage,0,effectsOn?api.time:0);
    box(c,0,0,320,208,'#24144c36');
    for(const b of bricks) if(!b.hit){
      tile(c,b.x,b.y,45,15,b.color);
      if(b.special==='burst')pixels(c,starPixels,b.x+16,b.y+2);
      if(b.special==='bonus')pixels(c,gemPixels,b.x+18,b.y+3);
    }
    for(const d of drops)pixels(c,gemPixels,d.x-8,d.y-8,2);
    if(guard)for(let i=0;i<320;i+=6) box(c,i,201,4,2,'#b4ffff');
    tile(c,paddle-half(),181,half()*2,11,wide>0?1:3);
    for(const side of [-1,1]) tile(c,paddle+side*(half()-7)-5,180,10,13,0);
    // Dark rim and a white glint keep the pearl visible over every sky.
    dot(c,Math.round(x),Math.round(y),6,'#331f4e');
    dot(c,Math.round(x),Math.round(y),5,'#ffb339');
    c.beginPath();c.arc(x,y,3.8,0,Math.PI*2);c.fillStyle='#fff67b';c.fill();
    box(c,x-3,y-3,3,3,'#fff');
  }
  return {reset,draw,step,nudge};
}
