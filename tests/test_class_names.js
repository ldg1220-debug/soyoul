// Two editors see the same simulated store, without automatic storage events.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {test}=require('node:test');
const source=fs.readFileSync(process.argv[2]||'prototype/classrooms.js','utf8');
const init=Function('localStorage','document','guide','setTimeout',`
  const levelNames=['a','b','c'],stopAudio=()=>{},home={hidden:true},showHome=()=>{};
  ${source}
  initClassSettings();
  return {open:editClassNames,names:()=>classrooms.map(room=>room.name)};
`);
const defaults=['앵두반','자두반','사과반','포도반'];
const custom=['별반','달반','해반','구름반'];
function fixture(initial=custom){
  let raw=JSON.stringify(initial),blocked=false,full=false;
  const key='soyoul.class-names.v1',writes=[];
  const storage={
    getItem(k){assert.equal(k,key);if(blocked)throw Error('denied');return raw;},
    setItem(k,v){assert.equal(k,key);if(full)throw Error('quota');writes.push(v);raw=v;},
    removeItem(k){assert.equal(k,key);writes.push(null);raw=null;}
  };
  function editor(){
    const fields=defaults.map(()=>({removeAttribute(){},setAttribute(){},focus(){}}));
    const nodes={};
    const querySelector=s=>nodes[s]??={querySelector,querySelectorAll:()=>fields,
      showModal(){this.open=true;},close(){this.open=false;}};
    const api=init(storage,{querySelector},{open:true,querySelector},()=>{});
    const dialog=querySelector('#class-settings');
    return {...api,fields,values:()=>fields.map(f=>f.value),dialog,
      save:()=>querySelector('form').onsubmit({preventDefault(){}}),
      reset:()=>querySelector('.defaults').onclick(),
      note:()=>querySelector('.name-status').textContent};
  }
  return {editor,writes,read:()=>JSON.parse(raw),block:b=>{blocked=b;},quota:b=>{full=b;}};
}

test('a reset in a second tab cannot be undone by an older editor',()=>{
  const f=fixture(),a=f.editor(),b=f.editor();
  a.open();b.open();
  b.reset();b.save();
  a.save();
  assert.equal(f.read(),null);
  assert(a.dialog.open);
  assert.deepEqual(a.values(),defaults);
  assert.match(a.note(),/다른 창/);
  assert.deepEqual(f.writes,[null]);
});

test('edits to separate names survive review in all four rooms',()=>{
  for(let i=0;i<4;i++){
    const f=fixture(),a=f.editor(),b=f.editor();
    const j=(i+1)%4;
    a.open();b.open();
    a.fields[i].value='새싹반';
    b.fields[j].value='나무반';
    b.save();a.save();
    assert.equal(f.writes.length,1);
    const expected=custom.slice();
    expected[i]='새싹반';expected[j]='나무반';
    assert.deepEqual(a.values(),expected);
    a.save();
    assert.deepEqual(f.read(),expected);
    assert.deepEqual(a.names(),expected);
  }
});

test('opening an old tab loads the latest valid names even after cancelling',()=>{
  const f=fixture(),a=f.editor(),b=f.editor();
  b.open();b.reset();b.save();
  a.open();assert.deepEqual(a.values(),defaults);
  a.dialog.close();a.open();
  assert.deepEqual(a.values(),defaults);
});

test('inaccessible reads never overwrite the store and allow temporary edits',()=>{
  const f=fixture(),a=f.editor();
  a.open();f.block(true);
  a.fields[1].value='기차반';a.save();
  assert.equal(a.names()[1],'기차반');
  assert.deepEqual(f.writes,[]);
  a.open();assert.equal(a.values()[1],'기차반');
  f.block(false);a.save();
  assert.deepEqual(f.read(),custom);
});

test('a fresh conflict still needs unique valid names before saving',()=>{
  const f=fixture(),a=f.editor(),b=f.editor();
  a.open();b.open();
  a.fields[0].value=b.fields[3].value='바람반';
  b.save();a.save();a.save();
  assert.equal(f.writes.length,1);
  assert.match(a.note(),/서로 다른/);
  a.fields[0].value='꽃반';a.save();
  assert.equal(f.read()[3],'바람반');
  assert.equal(f.read()[0],'꽃반');
});

test('a quota failure preserves local edits without masking a later reset',()=>{
  const f=fixture(),a=f.editor(),b=f.editor();
  f.quota(true);
  a.open();a.fields[2].value='햇살반';a.save();
  assert.deepEqual(f.read(),custom);
  a.open();assert.equal(a.values()[2],'햇살반');
  a.dialog.close();
  b.open();b.reset();b.save();
  a.open();assert.deepEqual(a.values(),defaults);
});

test('untrusted and duplicate labels cannot enter the form on refresh',()=>{
  for(const name of ['<img>',' ','달 반',15]){
    const f=fixture([name,...custom.slice(1)]),a=f.editor();
    a.open();
    assert.deepEqual(a.names(),defaults);
    assert.deepEqual(a.values(),defaults);
    assert.deepEqual(f.writes,[]);
  }
});
