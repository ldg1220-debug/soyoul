// Exercise the real story, playback and reader handlers with deterministic
// contacts, a virtual frame clock and a player that resets on source change.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {test}=require('node:test');
function source(name,from='',to){
  const js=fs.readFileSync((process.argv[2]||'prototype')+'/'+name+'.js','utf8');
  const i=js.indexOf(from),j=to?js.indexOf(to,i):js.length;
  assert(i>=0&&j>i,name);
  return js.slice(i,j);
}
const load=Function('env',`
  const {app,document,player,requestAnimationFrame,cancelAnimationFrame}=env;
  function render(html){
    pauseReader=syncReaderSound=syncReaderEffects=noop;
    stopAudio();env.render(html);render.session=env.render.session;
  }
  function restoreControl(button){button.focus();}
  const noop=()=>'',setScreen=noop,opened=noop,bookIdea='',attachTutorial=noop,icon=noop,
    lineRow=noop,pondPicture=noop,artCell=()=>({}),readAlong=()=>({set:noop,follow:noop}),
    endTitlePreview=noop,followTitle=noop,followReply=noop,notice={},restPanel={},tutorial={},
    restSample={},voiceRate=1,messagePlayer={pause:noop,hasAttribute:()=>false},
    matchMedia=()=>({matches:true}),tapsOn=false,recent=[];
  let soundOn=env.sound,playback=0,activeSpeech,pendingVoice,endExcerpt,currentControl;
  ${source('catalog','const book =')}
  ${source('editions')}
  ${source('talk','','// The follow-up')}
  ${source('app','function stopAudio()', '// The old scroll position')}
  ${source('shore')}
  ${source('reader','let pauseReader')}
  return {startShore,readBook,setSound(on){soundOn=on;syncReaderSound();}};
`);

function fixture(sound=false){
  let nodes,choices,screen,scene,focus,frame,now=100,docClick;
  const plays=[];
  const player={paused:true,ended:false,currentTime:0,
    set src(value){this.url=value;this.currentTime=0;this.ended=false;},
    getAttribute(){return this.url;},pause(){this.paused=true;},
    play(){this.paused=false;plays.push([this.url,this.currentTime]);return Promise.resolve();}};
  const el=s=>nodes[s]??=button(s);
  function button(s){
    return {dataset:{},isConnected:true,style:{setProperty(){}},parentElement:{style:{}},
      classList:{toggle(){},add(){},remove(){},contains(){return false;}},
      getContext:()=>({clearRect(){}}),setAttribute(k,v){this[k]=v;},
      querySelector:el,querySelectorAll:()=>[],focus(){focus=s;},
      closest(q){return q==='button'||q.includes('.reader')||(s==='.trail-return'&&q==='.journey')?this:null;},
      addEventListener(k,fn){this[k+'Listener']=fn;},
      click(){this.onclick({detail:0,target:this});}};
  }
  function render(html){
    for(const b of [...Object.values(nodes||{}),...choices||[]])b.isConnected=false;
    nodes={};docClick=null;render.session=new AbortController();
    scene=Number(html.match(/data-scene="(\d+)"/)?.[1])||0;
    screen=el(scene?'.journey':'.reader');
    choices=Array.from(html.matchAll(/data-dest="(\d+)"/g),([,dest])=>{
      const b=button('choice');b.dataset.dest=dest;return b;
    });
    el('h1').focus();
  }
  const app={querySelector:s=>s==='.reader'?(scene?null:screen):s.startsWith('.')&&!s.includes(',')?el(s):null,
    querySelectorAll:s=>s==='.trail-go'?choices:[],addEventListener(){}};
  const document={querySelector:()=>null,addEventListener(k,fn){if(k==='click')docClick=fn;}};
  const api=load({app,document,render,player,sound,
    requestAnimationFrame(fn){frame=fn;return 1;},cancelAnimationFrame(){frame=null;}});
  function press(name,time,x=120){
    const target=typeof name==='number'?choices.find(b=>+b.dataset.dest===name):el(name);
    assert(target?.onclick,'missing button '+name);
    target.focus();
    let blocked=false;
    const e={target,detail:time===undefined?0:1,timeStamp:time,clientX:x,clientY:240,
      stopPropagation(){blocked=true;}};
    docClick?.(e);
    if(!blocked)screen.clickListener?.(e);
    if(!blocked)target.onclick(e);
  }
  return {api,el,press,plays,player,scene:()=>scene,focus:()=>focus,
    tick(n){for(let i=0;i<n;i++){const fn=frame;frame=null;now+=100;fn?.(now);}}};
}

const ages=['little',0,1,2];
const paths=[[5,6,11],[5,9,10],[7,6,11],[7,8,10]];
test('each fork needs a fresh choice, including after going back and restarting',()=>{
  for(const age of ages)for(const [a,b,end] of paths){
    const f=fixture();
    f.api.startShore(age);
    f.press(a,100);
    for(const t of [200,500,849]){
      f.press(b,t);
      assert.equal(f.scene(),a);
      assert.equal(f.focus(),'h1');
    }
    f.press(b,1199);
    assert.equal(f.scene(),b);
    f.press(end,1250);
    assert.equal(f.scene(),b);
    f.press(end); // deliberate keyboard input
    f.press('.new-path',1700);
    f.press(a,1750);
    assert.equal(f.scene(),1);
    f.press(a,2100);
    f.press(b,2150,200);
    assert.equal(f.scene(),b);
    f.press('.step-back',2600);
    f.press('.step-back',2800);
    assert.equal(f.scene(),a);
    assert.deepEqual(f.plays,[]);
  }
});

test('one burst cannot choose on entry or turn the page on return',()=>{
  for(const age of [0,1,2])for(const full of [true,false]){
    const f=fixture();
    f.api.readBook(age,undefined,full);
    f.press('.forward');
    const page=f.el('.count').textContent;
    f.press('.enter-journey',100);
    f.press(5,240);
    assert.equal(f.scene(),1);
    f.press('.trail-return',900);
    f.press('.forward',1050);
    assert.equal(f.el('.count').textContent,page);
    assert.equal(f.focus(),'.enter-journey');
    f.press('.forward',1400);
    assert.notEqual(f.el('.count').textContent,page);
  }
});

test('both editions resume the interrupted line only after an explicit request',()=>{
  for(const age of [0,1,2])for(const full of [true,false])for(const mode of ['manual','running','paused']){
    const f=fixture(true);
    f.api.readBook(age,undefined,full);
    f.press('.forward');
    const line=f.player.url;
    if(mode!=='manual')f.press('.continuous');
    f.player.currentTime=1.25;
    if(mode==='paused')f.press('.continuous');
    for(let i=0;i<2;i++){
      f.press('.enter-journey');f.press(7);
      const n=f.plays.length;
      f.player.currentTime=.42;
      f.player.ended=!!i;
      f.press('.trail-return');
      assert(f.player.paused);
      assert.equal(f.focus(),'.enter-journey');
      assert.equal(f.el('.listen')['aria-label'],'이 장 이어 듣기');
      f.tick(100);
      assert.equal(f.plays.length,n);
    }
    f.press(mode==='manual'?'.listen':'.continuous');
    assert.deepEqual(f.plays.at(-1),[line,1.25]);
    f.press('.forward');
    assert.equal(f.player.currentTime,0);
  }
});

test('muting in a side story or changing pages drops the old seek position',()=>{
  for(const mute of [false,true]){
    const f=fixture(true);
    f.api.readBook(1);
    f.player.currentTime=1.25;
    f.press('.enter-journey');
    if(mute)f.api.setSound(false);
    const n=f.plays.length;
    f.press('.trail-return');
    f.press('.forward');
    assert.equal(f.el('.listen')['aria-label'],'이 장 다시 듣기');
    if(mute)assert.equal(f.plays.length,n);
    else assert.equal(f.plays.at(-1)[1],0);
  }
});

test('silent reading retains elapsed time without advancing while away',()=>{
  const f=fixture();
  f.api.readBook(0,undefined,false);
  f.press('.continuous');f.tick(32);
  f.press('.enter-journey');f.tick(100);f.press('.trail-return');f.tick(100);
  assert.equal(f.el('.count').textContent,'1 / 4');
  f.press('.continuous');f.tick(22);
  assert.equal(f.el('.count').textContent,'2 / 4');
  assert.deepEqual(f.plays,[]);
});
