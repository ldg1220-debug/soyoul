// Drive the actual order-settings handlers with independently delayed storage events.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {test}=require('node:test');
const source=fs.readFileSync(process.argv[2]||'prototype/order.js','utf8');
const init=Function('localStorage','document','window','courseDecks',
  source+'\nreturn questionOrder');
const key='soyoul.deck-order.v1';
const enabled=JSON.stringify({enabled:true,decks:[['quiz0',12,[1,3],[4]]]});
function fixture(initial){
  let value=initial,blocked=false;
  const writes=[],button={},panel={open:true},status={},listeners={};
  const nodes={'#remember-order':button,'#order-settings':panel,'#order-status':status};
  const decks=new Map([['quiz0',{}],['unrelated',{}]]);
  const store={
    getItem(k){assert.equal(k,key);if(blocked)throw Error('denied');return value;},
    setItem(k,v){assert.equal(k,key);writes.push(v);value=v;},
    removeItem(k){assert.equal(k,key);writes.push(null);value=null;}
  };
  const api=init(store,{querySelector:s=>nodes[s]},{addEventListener:(name,f)=>listeners[name]=f},decks);
  panel.ontoggle();
  return {button,status,api,writes,decks,value:()=>value,deny:()=>{blocked=true;},
    external(v,notify=false){
      value=v;
      if(notify)listeners.storage({key,newValue:v,storageArea:store});
    },
    tap(timeStamp){button.onpointerdown?.({button:0});button.onclick({timeStamp,detail:1});},
    enter(repeat=false){
      let cancelled=false;
      button.onkeydown?.({key:'Enter',repeat,preventDefault(){cancelled=true;}});
      if(!cancelled)button.onclick({detail:0});
    }};
}

test('a burst on erase never opts back in, including damaged records',()=>{
  for(const initial of [enabled,'{']){
    const f=fixture(initial);
    for(const t of [100,230,420,610])f.tap(t);
    assert.deepEqual(f.writes,[null]);
    assert.equal(f.value(),null);
    assert(!f.decks.has('quiz0') && f.decks.has('unrelated'));
    assert.match(f.status.textContent,/꺼짐/);
    f.tap(1000);
    assert.deepEqual(JSON.parse(f.value()),{enabled:true,decks:[]});
  }
});

test('a second tap on enable cannot delete newly saved order',()=>{
  const f=fixture(null);
  f.tap(10);
  f.external(enabled,true);
  f.tap(110);
  assert.equal(f.value(),enabled);
  assert.equal(f.writes.length,1);
});

test('a delayed storage event cannot turn an old label into a different action',()=>{
  for(const [before,after] of [[enabled,null],[null,enabled],['{',enabled],[enabled,'{'],['{',null]]){
    const f=fixture(before);
    f.external(after);
    f.tap(30);
    assert.deepEqual(f.writes,[]);
    assert.equal(f.value(),after);
    assert.match(f.status.textContent,/바뀌/);
  }
});

test('a change while holding a pointer or Space consumes only that activation',()=>{
  for(const pointer of [true,false]){
    const f=fixture(enabled);
    if(pointer)f.button.onpointerdown?.({button:0});
    else f.button.onkeydown?.({key:' ',repeat:false});
    f.external(null,true);
    f.button.onclick({timeStamp:20,detail:pointer?1:0});
    assert.deepEqual(f.writes,[]);
    f.enter();
    assert.equal(JSON.parse(f.value()).enabled,true);
  }
});

test('holding Enter cannot reverse erasure, fresh keyboard activation works',()=>{
  const f=fixture(enabled);
  f.enter();
  f.enter(true);
  assert.deepEqual(f.writes,[null]);
  f.enter();
  assert.equal(JSON.parse(f.value()).enabled,true);
});

test('denied reads never write and a changed cursor alone does not block erasure',()=>{
  const f=fixture(enabled);
  f.deny();
  f.tap(10);
  assert(f.button.disabled);
  assert.deepEqual(f.writes,[]);
  const g=fixture(enabled);
  g.external(JSON.stringify({enabled:true,decks:[]}));
  g.tap(10);
  assert.deepEqual(g.writes,[null]);
});
