// Reload the actual award queue into a fresh document with a separate view of
// localStorage. Only sessionStorage survives while another tab's write lags.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {test}=require('node:test');
function part(file,start,end){
  const s=fs.readFileSync('prototype/'+file+'.js','utf8');
  const first=s.indexOf(start),last=s.indexOf(end,first);
  assert(first>=0 && last>first,file);
  return s.slice(first,last);
}
const levels=fs.readFileSync(process.argv[2]||'prototype/levels.js','utf8');
const shared=`
  ${part('library','const playSets','// Each illustrated strip')}
  ${part('courses','const courses','const vocabulary')}
  ${part('catalog','const modes','const instructions')}
  ${part('pond','const pondGames','const pondTalk')}
  ${part('app','const stickerNames','function sticker(')}
  ${fs.readFileSync('prototype/album-rule.js','utf8')}
`;
const load=Function('env',`
  const {window,performance,localStorage,sessionStorage,navigator,BroadcastChannel,WebAssembly}=env;
  const app={querySelector:()=>null},document=app,collection={open:false};
  const album={setAttribute(){},removeAttribute(){}},updateAlbum=()=>{};
  const setTimeout=setImmediate,clearTimeout=clearImmediate;
  ${shared}
  ${levels.slice(0,levels.indexOf('function showAwardRetry'))}
  resumeAwardWrites();
  return {retryAwards,done:()=>awardTask,stars,earned,
    finish(star='bubbles-0',picture=0){
      stars.add(star);earned.add(picture);
      queueAward(levelKey,star);
      return queueAward(storageKey,picture);
    },
    all:activities.flatMap(a=>levelNames.map((_,i)=>starId(a,i))),
    failed:()=>[temporaryStars,temporaryStickers]};
`);
const star='soyoul.stars.v1',sticker='soyoul.stickers.v1',handoff='soyoul.pending-awards.v1';
function fixture(){
  const disk=new Map(),tab=new Map(),writes=[];
  function open({blocked,wasm=true,type='reload',channel=true}={}){
    const listeners=new Map();
    let counts;
    const window={
      addEventListener(name,fn){
        if(!listeners.has(name))listeners.set(name,new Set());
        listeners.get(name).add(fn);
      },
      removeEventListener(name,fn){listeners.get(name).delete(fn);}
    };
    const emit=(name,e)=>listeners.get(name)?.forEach(fn=>fn(e));
    const localStorage={
      getItem:k=>disk.get(k)??null,
      setItem(k,v){
        if(blocked===k||blocked===true)throw Error('quota');
        writes.push(k);disk.set(k,v);
      }
    };
    const api=load({window,localStorage,WebAssembly:wasm?WebAssembly:undefined,
      sessionStorage:{getItem:k=>tab.get(k)??null,setItem:(k,v)=>tab.set(k,v),removeItem:k=>tab.delete(k)},
      performance:{getEntriesByType:()=>[{type}]},
      navigator:{locks:{request:(_,options,fn)=>Promise.resolve().then(fn)}},
      BroadcastChannel:class {
        constructor(){if(!channel)throw Error('denied');counts=this;}
        postMessage(){} close(){}
      }});
    return {...api,hide:(persisted=false,isTrusted=true)=>emit('pagehide',{persisted,isTrusted}),
      notify:(key,count)=>counts.onmessage({data:{key,count}}),
      storage:(key,newValue,isTrusted=true)=>emit('storage',{key,newValue,isTrusted,storageArea:localStorage})};
  }
  return {open,writes,disk,tab,read:k=>JSON.parse(disk.get(k)??'null')};
}

test('reload before lock grant must not overwrite a notified but still invisible album',async()=>{
  for(const draw of [0,1]){
    const f=fixture(),a=f.open();
    const pending=a.finish('bubbles-0',draw);
    a.notify(star,1);a.notify(sticker,1);
    a.hide();
    await pending;
    assert.equal(f.writes.length,0);
    const b=f.open();
    await b.done();
    assert.deepEqual(f.writes,[]);
    assert.deepEqual(b.failed(),[true,true]);
    assert.equal(f.tab.size,0);
    b.hide();
    const c=f.open();
    await c.done();
    assert.deepEqual(f.writes,[]);
    f.disk.set(star,'["bubbles-1"]');f.disk.set(sticker,'[0]');
    await c.retryAwards();
    assert.deepEqual(f.read(star).sort(),['bubbles-0','bubbles-1']);
    assert.deepEqual(f.read(sticker),[0,1]);
    c.hide();
    assert.equal(f.tab.size,0);
  }
});

test('quota or blocked Blood on reload retries only the failed kind, exactly once',async()=>{
  for(const options of [{blocked:star},{blocked:sticker},{blocked:true},{wasm:false}]){
    const f=fixture(),a=f.open(options);
    await a.finish();
    a.hide(true);a.hide(false,false);
    assert.equal(f.tab.size,0);
    a.hide();
    assert.equal(f.tab.size,1);
    const b=f.open();
    await b.done();
    assert.deepEqual(f.read(star),['bubbles-0']);
    assert.deepEqual(f.read(sticker),[0]);
    b.hide();
    await f.open().done();
    assert.deepEqual(f.writes.sort(),[star,sticker].sort());
    assert.equal(f.tab.size,0);
  }
});

test('validated peer storage events protect pending draws when messaging is unavailable',async()=>{
  const f=fixture(),a=f.open({channel:false});
  const pending=a.finish();
  a.storage(star,'["bubbles-1","bubbles-1","unknown-1"]');
  a.storage(sticker,'[0,0,999]');
  await pending;
  assert.deepEqual(f.writes,[]);
  f.disk.set(star,'["bubbles-1"]');f.disk.set(sticker,'[0]');
  await a.retryAwards();
  assert.deepEqual(f.read(star).sort(),['bubbles-0','bubbles-1']);
  assert.deepEqual(f.read(sticker),[0,1]);
});

test('ignore untrusted events and invalid peer records',async()=>{
  const f=fixture(),a=f.open();
  const pending=a.finish();
  a.storage(star,'["bubbles-1"]',false);
  for(const bad of ['{','[]','["0",12,-1]','{}'])a.storage(sticker,bad);
  await pending;
  assert.equal(f.writes.length,2);
});

test('a late notification survives only for the failed key, with no peer IDs',async()=>{
  const f=fixture(),a=f.open({wasm:false});
  await a.finish();
  a.storage(star,'["bubbles-0","bubbles-1"]');
  a.storage(sticker,'[5,6,6,-1]');
  a.hide();
  assert(f.tab.has(handoff));
  assert.deepEqual(JSON.parse(f.tab.get(handoff)),{levels:[],pictures:[0],minimum:[0,2]});
  const b=f.open();
  await b.done();
  assert.deepEqual(b.failed(),[false,true]);
  assert.deepEqual(f.writes,[star]);
  f.disk.set(sticker,'[5,6]');
  await b.retryAwards();
  assert.deepEqual(f.read(sticker),[0,5,6]);
  assert.deepEqual(f.writes,[star,sticker]);
});

test('legacy handoff without counts is consumed once, even for duplicate IDs',async()=>{
  const f=fixture();
  f.tab.set(handoff,JSON.stringify({levels:['bubbles-0','bubbles-0'],pictures:[0,0]}));
  f.disk.set(sticker,'[0]');
  await f.open().done();
  assert.equal(f.tab.size,0);
  await f.open().done();
  assert.deepEqual(f.read(star),['bubbles-0']);
  assert.deepEqual(f.read(sticker),[0,1]);
  assert.deepEqual(f.writes,[star,sticker]);
});

test('discard corrupt handoffs and never transfer a draw to a normal navigation',async()=>{
  for(const minimum of [[88,0],[0,13],[-1,0],[1.2,1],[0,'1'],[0],{},null]){
    const f=fixture();
    f.tab.set(handoff,JSON.stringify({levels:['bubbles-0'],pictures:[0],minimum}));
    await f.open().done();
    assert.equal(f.tab.size,0);
    assert.deepEqual(f.writes,[]);
  }
  const f=fixture(),a=f.open({blocked:true});
  await a.finish();a.hide();
  await f.open({type:'navigate'}).done();
  assert.equal(f.tab.size,0);
  assert.deepEqual(f.writes,[]);
});

test('all 87 star IDs survive retry with malformed or overlapping saved awards',async()=>{
  const ids=fixture().open().all;
  assert.equal(new Set(ids).size,87);
  for(const id of ids){
    const f=fixture(),a=f.open({blocked:star});
    await a.finish(id);a.hide();
    const prior=ids.filter((_,i)=>i%2);
    f.disk.set(star,JSON.stringify([...prior,...prior,'unknown-1',7,null]));
    const b=f.open();
    await b.done();
    assert.deepEqual(new Set(f.read(star)),new Set([...prior,id]));
    assert.equal(f.read(star).length,b.stars.size);
    assert.deepEqual(f.writes,[sticker,star]);
  }
});
