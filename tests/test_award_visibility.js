// Drive the real save and queue callbacks with two isolated storage views.
// This models delayed cross-process visibility, not actual browser timings.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync(process.argv[2]||'prototype/levels.js','utf8');
const rule=fs.readFileSync('prototype/album-rule.js','utf8');
const init=Function('localStorage','navigator','indexedDB','performance','setTimeout','clearTimeout','window','BroadcastChannel',`
  const levelKey='stars',storageKey='stickers',levelNames=['easy','medium'],
    activities=[{id:'bubbles'}],starId=(item,i)=>item.id+'-'+i,
    stickerIds=Array.from({length:12},(_,i)=>i),stars=new Set(),earned=new Set();
  let temporaryStars=false,temporaryStickers=false;
  const album={setAttribute(){},removeAttribute(){}},app={querySelector(){return null}},
    collection={open:false},updateAlbum=()=>{};
  ${rule}
  ${src.slice(src.indexOf('const pendingStickerIds'),src.indexOf('function showAwardRetry'))}
  return {finish(level,draw){
    const star='bubbles-'+level;
    stars.add(star); earned.add(draw);
    queueAward(levelKey,star);
    return queueAward(storageKey,draw);
  }, retryAwards, failed:()=>temporaryStars||temporaryStickers};
`);

async function race(fallback,lag,draw,{blocked=false,tick=1,channel='open',timeout=false,slowKey}={}){
  let clock=0,reads=0,locked=false;
  const disk=new Map(), history=[], timers=new Map(), requests=[];
  const channels=new Set(), messages=[];
  class Counts {
    constructor(name){
      if(channel==='denied')throw Error('blocked');
      this.name=name;
      channels.add(this);
    }
    postMessage(data){
      if(channel==='broken')throw Error('closed');
      messages.push(data);
      for(const peer of channels){
        if(peer===this || peer.name!==this.name)continue;
        queueMicrotask(()=>{if(channels.has(peer))peer.onmessage({data});});
      }
    }
    close(){channels.delete(this);}
  }
  // Both writes are already queued behind an external lock. Drain the
  // callbacks in order. Only the previous write's visibility is delayed.
  const navigator=fallback?{}:{locks:{request(name,options,callback){
    return new Promise((resolve,reject)=>requests.push(()=>{
      locked=true;
      Promise.resolve(callback()).then(resolve,reject).finally(()=>{locked=false;});
    }));
  }}};
  const store={count(){
    const request={};
    requests.unshift(()=>{clock+=tick;reads++;request.onsuccess?.();});
    return request;
  }};
  const indexedDB={open(){
    const open={result:{transaction:()=>({objectStore:()=>store}),close(){}}};
    requests.push(()=>open.onsuccess());
    return open;
  }};
  function timer(fn,delay){
    const id=Symbol();
    timers.set(id,{at:clock+delay,fn});
    return id;
  }
  function tab(i){
    const storage={
      getItem(k){
        return history.findLast(e=>e.key===k && (e.tab===i || e.visible<=clock))?.value??null;
      },
      setItem(key,value){
        if(i===1 && (blocked===true || blocked===key))throw Error('quota');
        history.push({key,value,tab:i,visible:clock+(slowKey && slowKey!==key?0:lag)});
        disk.set(key,JSON.parse(value));
      }
    };
    return init(storage,navigator,indexedDB,{now:()=>clock},timer,id=>timers.delete(id),new EventTarget(),Counts);
  }
  async function drain(){
    for(let steps=0;steps<1000;steps++){
      // Let promises run before admitting the next writer.
      await new Promise(resolve=>setImmediate(resolve));
      const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(requests.length && !locked)requests.shift()();
      else if(next){
        timers.delete(next[0]);
        clock=Math.max(clock,next[1].at);
        next[1].fn();
      }else return;
    }
    assert.fail('unbounded lock or transaction');
  }
  const a=tab(0), b=tab(1);
  const pending=[a.finish(0,0),b.finish(1,draw)];
  await drain();
  await Promise.all(pending);
  if(timeout){
    // No stale overwrite even if a child immediately taps retry. A key
    // that was already visible should be committed exactly once.
    for(let attempt=0;attempt<2;attempt++){
      assert(b.failed());
      assert.equal(channels.size,0);
      assert.equal(history.length,slowKey?3:2);
      for(const key of ['stars','stickers'])
        assert.equal(disk.get(key).length,slowKey && slowKey!==key?2:1);
      if(attempt===1)clock+=lag;
      const retry=b.retryAwards();
      await drain();
      await retry;
    }
  }else if(blocked){
    assert(b.failed());
    if(blocked!==true){
      const other=blocked==='stars'?'stickers':'stars';
      assert.equal(disk.get(other).length,2);
    }
    if(blocked!=='stars')assert.deepEqual(disk.get('stickers'),[0]);
    blocked=false;
    clock+=lag;
    const retry=b.retryAwards();
    await drain();
    await retry;
  }
  assert(!a.failed() && !b.failed());
  assert.deepEqual(disk.get('stars').sort(),['bubbles-0','bubbles-1']);
  assert.deepEqual(disk.get('stickers').sort(),[0,1]);
  assert.equal(history.length,4,'each tab commits each award once');
  assert.equal(timers.size,0);
  assert.equal(channels.size,0);
  assert.deepEqual(messages,channel==='open'?history.map(({key,value})=>({key,count:JSON.parse(value).length})):[]);
  return reads;
}

// Optional stress probe, e.g. AWARD_LAG_MS=10 IDB_TICK_MS=0.1 node
// tests/test_award_visibility.js. A failure here is a real limit of the
// mitigation, not a measurement of the browser's propagation time.
const extraLag=Number(process.env.AWARD_LAG_MS);
const tick=Number(process.env.IDB_TICK_MS??1);
for(const fallback of [false,true]){
  const name=fallback?'IndexedDB':'Web Locks';
  test(name+' queued tabs retain both stars and both draws',async()=>{
    const delays=Number.isFinite(extraLag)?[extraLag]:[0,5,20,50,160,350];
    for(const lag of delays)for(const draw of [0,1])await race(fallback,lag,draw,{tick});
  });
  test(name+' partial or denied writes retry only missing awards',async()=>{
    for(const blocked of [true,'stars','stickers'])await race(fallback,20,0,{blocked});
  });
  test(name+' stale reads stop safely, then retry without replay',async()=>{
    for(const slowKey of [undefined,'stars','stickers'])
      await race(fallback,5000,0,{slowKey,timeout:true});
  });
  test(name+' blocked or broken channel preserves ordinary local saves',async()=>{
    for(const channel of ['denied','broken'])await race(fallback,5,0,{channel});
  });
}
test('fast empty IndexedDB requests cannot outrun notified writes',async()=>{
  await race(true,10,0,{tick:0.1});
});
test('a coarse or frozen clock cannot keep an empty transaction open',async()=>{
  assert(await race(true,0,1,{tick:0})<=130);
});

test('leaving the page releases the post-write wait and cancels its timer',async()=>{
  const win=new EventTarget(), timers=new Map();
  const api=init({getItem:()=>null,setItem(){}},
    {locks:{request:(_,options,write)=>Promise.resolve().then(write)}},null,null,
    (fn,ms)=>{timers.set(fn,ms);return fn;},fn=>timers.delete(fn),win);
  const saved=api.finish(0,0);
  await new Promise(resolve=>setImmediate(resolve));
  assert([...timers.values()].includes(150));
  win.dispatchEvent(new Event('pagehide'));
  await saved;
  assert.equal(timers.size,0);
  assert(!api.failed());
});

test('invalid counts cannot block a save and deleting a record releases its minimum',async()=>{
  const events={}, store=new Map(), writes=[];
  const storage={
    getItem:key=>store.get(key)??null,
    setItem(key,value){writes.push(key);store.set(key,value);}
  };
  let channel;
  class Counts {
    constructor(){channel=this;}
    postMessage(){}
    close(){channel=null;}
  }
  const api=init(storage,{locks:{request:(_,options,fn)=>Promise.resolve().then(fn)}},null,null,
    fn=>{queueMicrotask(fn);return fn;},()=>{},
    {addEventListener(type,fn){events[type]=fn;},removeEventListener(type){delete events[type];}},Counts);
  const pending=api.finish(1,1);
  for(const count of [-1,0,'1',0.5,NaN,3,Infinity])
    channel.onmessage({data:{key:'stars',count}});
  channel.onmessage({data:{key:'stickers',count:2}});
  channel.onmessage({data:{key:'stickers',count:1}});
  // Invalid and repeated IDs must not satisfy the count of two.
  store.set('stickers','[0,0,99]');
  await pending;
  assert(api.failed());
  assert.deepEqual(writes,['stars']);
  const removal={key:'stickers',newValue:null,storageArea:storage,isTrusted:true};
  store.delete('stickers');
  events.storage({...removal,isTrusted:false});
  events.storage({...removal,storageArea:{}});
  events.storage({...removal,key:'stars'});
  await api.retryAwards();
  assert(api.failed());
  assert.deepEqual(writes,['stars']);
  events.storage(removal);
  await api.retryAwards();
  assert(!api.failed());
  assert.deepEqual(writes,['stars','stickers']);
  assert.deepEqual(JSON.parse(store.get('stickers')),[1]);
  assert.equal(channel,null);
});
