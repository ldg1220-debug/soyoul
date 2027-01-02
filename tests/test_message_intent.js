// Use the actual card, shelf and playback handlers. Model browser activation
// (an unhandled repeated Enter clicks the currently focused button).
const fs=require('node:fs'),assert=require('node:assert/strict');
const {test}=require('node:test');
const extension=process.argv[3]||'mp3';
const clip=n=>'prototype/assets/voice/express-'+n+'.'+extension;
function part(name,start='',end){
  const code=fs.readFileSync((process.argv[2]||'prototype')+'/'+name+'.js','utf8');
  const a=code.indexOf(start),b=end?code.indexOf(end,a):code.length;
  assert(a>=0 && b>a,name);
  return code.slice(a,b);
}
const load=Function('document','filters','messagePlayer','soundOn','clips',`
  const player={pause(){}},endTitlePreview=()=>{},app={querySelector:()=>null,append(){}},notice={},
    trackSheetFocus=()=>()=>{},restoreControl=b=>b.focus(),forestPicture=()=>'',forestCue=()=>'',icon=()=>'',
    followTitle=()=>{},followReply=()=>{},restPanel={},restSample={},voiceRate=1;
  let currentControl,playback=0,activeSpeech,pendingVoice,shoreNoise,endExcerpt;
  ${part('talk','','// The follow-up')}
  ${part('app','function stopAudio()', '// The old scroll position')}
  ${part('express')}
  ${part('forest','function pickForestStory')}
  return {openMessages,pickForestStory,deliver(){
    clips['express-0']='first';
    pendingVoice?.resume();
  }};
`);

function fixture(age,{muted=false,stream=false,shelf=false}={}){
  let focus,buttons,targets;
  const plays=[];
  const media={
    play(){plays.push(this.src);return Promise.resolve();},
    pause(){},load(){},hasAttribute(){return !!this.src;},removeAttribute(){delete this.src;}
  };
  function node(parent){
    const events={};
    return {parent,dataset:{},classList:{add(){},remove(){}},setAttribute(){},remove(){},
      focus(){focus=this;},closest(s){return s==='button'?this:s==='.express-body'?body:null;},
      addEventListener(k,fn){(events[k]??=new Set()).add(fn);},
      removeEventListener(k,fn){events[k].delete(fn);},
      emit(k,event){this.parent?.emit(k,event);for(const fn of events[k]||[])fn(event);}
    };
  }
  const trigger=node(),panel=node(),body=node(panel),close=node(panel);
  const control=selector=>buttons[selector]??=node(body);
  Object.assign(panel,{querySelector:s=>s==='.express-body'?body:close,querySelectorAll:()=>[],
    showModal(){this.open=true;close.focus();},close(){this.open=false;}});
  Object.defineProperty(body,'innerHTML',{set(html){
    buttons={};
    targets=Array.from(html.matchAll(/class="big-message"/g),()=>node(body));
    for(const [,id] of html.matchAll(/data-message="(\d+)"/g))control('card'+id).dataset.message=id;
  }});
  body.replaceChildren=()=>{buttons={};targets=[];};
  body.querySelector=control;
  body.querySelectorAll=s=>s==='[data-message]'?Object.values(buttons).filter(b=>b.dataset.message!=null):targets;
  const doc={readyState:'loading',querySelector:s=>s==='#express'?panel:null,createElement:()=>panel};
  const api=load(doc,{age},media,!muted,stream?{}:undefined);
  function click(b,detail=0,timeStamp=0){
    let stopped=false;
    const e={target:b,currentTarget:b,clientX:80,clientY:100,timeStamp,detail,
      stopPropagation(){stopped=true;}};
    b.emit('click',e);
    if(!stopped)b.onclick(e);
  }
  function enter(b,repeat=false){
    b.focus();
    let blocked=false;
    b.emit('keydown',{key:'Enter',repeat,target:b,preventDefault(){blocked=true;}});
    if(!blocked)click(b);
  }
  trigger.onclick=shelf?()=>api.pickForestStory([{id:'scene',title:'숲'}],0,assert.fail,trigger,()=>{}):api.openMessages;
  enter(trigger);
  function card(i){
    for(let n=0;n<2 && !buttons['card'+i];n++)click(control('.more-messages'));
    assert(buttons['card'+i]);
    click(buttons['card'+i]);
  }
  return {plays,media,api,panel,trigger,close,control,enter,focus:()=>focus,
    pick(pair=false,first=0,second=1){
      card(first);
      if(pair){click(control('.add-message'));card(second);}
      return control('.read');
    },
    tap:(b,t)=>click(b,1,t)};
}

const rooms=['little',0,1,2];
test('every ordered pair stays silent until requested and stops before a queued second line',()=>{
  for(const age of rooms)for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    if(i===j)continue;
    const f=fixture(age),read=f.pick(true,i,j);
    assert.deepEqual(f.plays,[]);
    f.tap(read,100);
    const late=f.media.onended;
    f.tap(read,150);
    f.tap(read,160);
    late();
    assert.deepEqual(f.plays,[clip(i)]);
    f.tap(read,510);
    f.media.onended();
    assert.deepEqual(f.plays,[clip(i),clip(i),clip(j)]);
  }
});

for(const shelf of [false,true])test((shelf?'shelf':'cards')+' held Enter cannot undo opening or closing',()=>{
  for(const age of rooms){
    const f=fixture(age,{shelf});
    assert.equal(f.focus(),f.close);
    f.enter(f.focus(),true);
    assert(f.panel.open);
    f.enter(f.close);
    assert.equal(f.focus(),f.trigger);
    f.enter(f.focus(),true);
    assert(!f.panel.open);
    f.enter(f.trigger);
    assert(f.panel.open);
    assert.deepEqual(f.plays,[]);
  }
});

test('one key press can start or stop the pair, never restart it by repeating',()=>{
  for(const age of rooms){
    const f=fixture(age),read=f.pick(true);
    assert.deepEqual(f.plays,[]);
    f.enter(read);
    f.enter(read,true);
    assert.equal(typeof f.media.onended,'function');
    f.media.onended();
    const late=f.media.onended;
    f.enter(read);
    f.enter(read,true);
    late();
    assert.equal(f.media.src,undefined);
    assert.equal(f.plays.length,2);
    f.enter(read);
    assert.equal(f.plays.length,3);
  }
});

test('stop is immediate and a burst cannot restart either private message',()=>{
  for(const age of rooms)for(const pair of [false,true]){
    const f=fixture(age),read=f.pick(pair);
    f.tap(read,1000);
    f.tap(read,1020);
    assert.equal(f.media.src,undefined);
    for(const time of [1200,1400,1749]){
      f.tap(read,time);
      assert.equal(f.plays.length,1);
    }
    f.tap(read,2099);
    assert.equal(f.plays.length,2);
    f.tap(read,2100);
    f.enter(read);
    assert.equal(f.plays.length,3);
  }
});

test('cancelling before streamed speech arrives cannot queue it again by repeated contact',()=>{
  const f=fixture('little',{stream:true}),read=f.pick();
  f.tap(read,500);f.tap(read,550);f.tap(read,600);
  f.api.deliver();
  assert.deepEqual(f.plays,[]);
  f.enter(read);
  assert.deepEqual(f.plays,['first']);
});

test('mute keeps single and paired cards silent in all four rooms',()=>{
  for(const age of rooms)for(const pair of [false,true]){
    const f=fixture(age,{muted:true});
    f.enter(f.pick(pair));
    assert.deepEqual(f.plays,[]);
  }
});
