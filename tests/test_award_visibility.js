// Drive the real save and queue callbacks with two isolated storage views.
// This models delayed cross-process visibility, not actual browser timings.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync(process.argv[2]||'prototype/levels.js','utf8');
const init=Function('localStorage','navigator','indexedDB','performance','setTimeout','clearTimeout','window',`
  const levelKey='stars',storageKey='stickers',levelNames=['easy','medium'],
    activities=[{id:'bubbles'}],starId=(item,i)=>item.id+'-'+i,
    stickerIds=Array.from({length:12},(_,i)=>i),stars=new Set(),earned=new Set();
  let temporaryStars=false,temporaryStickers=false;
  const album={setAttribute(){},removeAttribute(){}},app={querySelector(){return null}},
    collection={open:false},updateAlbum=()=>{};
  ${src.slice(src.indexOf('const pendingStickerIds'),src.indexOf('function showAwardRetry'))}
  return {finish(level,draw){
    const star='bubbles-'+level;
    stars.add(star); earned.add(draw);
    queueAward(levelKey,star);
    return queueAward(storageKey,draw);
  }, retryAwards, failed:()=>temporaryStars||temporaryStickers};
`);

async function race(fallback,lag,draw,{blocked=false,tick=1}={}){
  let clock=0,reads=0,locked=false;
  const disk=new Map(), history=[], timers=new Map(), requests=[];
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
        history.push({key,value,tab:i,visible:clock+lag});
        disk.set(key,JSON.parse(value));
      }
    };
    return init(storage,navigator,indexedDB,{now:()=>clock},timer,id=>timers.delete(id),new EventTarget());
  }
  async function drain(){
    for(let steps=0;steps<1000;steps++){
      // Let promises run before admitting the next writer.
      await new Promise(resolve=>setImmediate(resolve));
      const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(requests.length && !locked)requests.shift()();
      else if(next){
        timers.delete(next[0]);
        clock=next[1].at;
        next[1].fn();
      }else return;
    }
    assert.fail('unbounded lock or transaction');
  }
  const a=tab(0), b=tab(1);
  const pending=[a.finish(0,0),b.finish(1,draw)];
  await drain();
  await Promise.all(pending);
  if(blocked){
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
    const delays=Number.isFinite(extraLag)?[extraLag]:[0,5,20,50];
    for(const lag of delays)for(const draw of [0,1])await race(fallback,lag,draw,{tick});
  });
  test(name+' partial or denied writes retry only missing awards',async()=>{
    for(const blocked of [true,'stars','stickers'])await race(fallback,20,0,{blocked});
  });
}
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
