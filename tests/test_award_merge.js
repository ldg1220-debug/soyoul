const fs=require('node:fs'), assert=require('node:assert/strict');
const src=fs.readFileSync('prototype/levels.js','utf8');
// Use the real merge code with a fresh, isolated store per case.
const rule=fs.readFileSync('prototype/album-rule.js','utf8');
const init=Function('localStorage','levelKey','storageKey','stickerIds','activities','levelNames','starId',
  rule+src.slice(src.indexOf('const pendingStickerIds'),src.indexOf('const awardWrites'))+';return {saveAwards,pendingStickerIds};');
const ids=Array.from({length:12},(_,i)=>i);
// Two draw orders cover both maximum and minimum overlap. A full album
// has no new slots, and retries must never count as new games.
let n=0;
for(let initial=0;initial<=12;initial++)
for(let pending=0;pending<=12-initial;pending++)
for(let other=0;other<=12-initial;other++)
for(const order of [ids.slice(initial),ids.slice(initial).reverse()]){
  let stored=ids.slice(0,initial), blocked=true;
  const store={getItem:()=>JSON.stringify(stored),setItem(k,v){if(blocked)throw Error('quota');stored=JSON.parse(v)}};
  const {saveAwards:save,pendingStickerIds}=init(store,'stars','stickers',ids),earned=new Set(stored);
  for(const id of ids.slice(initial,initial+pending)){
    earned.add(id);pendingStickerIds.add(id);
    assert.equal(save('stickers',earned),false);
  }
  stored.push(...order.slice(0,other));
  const required=new Set([...stored,...earned]);
  for(let i=0;i<3;i++)assert.equal(save('stickers',earned),false);
  assert.equal(earned.size,initial+pending);
  blocked=false;
  for(let i=0;i<3;i++){
    assert.equal(save('stickers',earned),true);
    assert.equal(stored.length,Math.min(12,initial+pending+other));
    assert.equal(earned.size,stored.length);
    assert.deepEqual(earned,new Set(stored));
    for(const id of required)assert.ok(earned.has(id));
  }
  n++;
}
console.log(n,'recovery cases passed');

for(const raw of ['{broken','null','{}','42','"bad"']){
  for(const [key,id] of [['stars','cake-0'],['stickers',3]]){
    let value=raw, unreadable=true;
    const store={getItem(){if(unreadable)throw Error('blocked');return value;},
      setItem(k,v){assert.equal(k,key);value=v;}};
    const {saveAwards}=init(store,'stars','stickers',ids,[{id:'cake'}],['easy'],(item,i)=>item.id+'-'+i);
    const earned=new Set([id]);
    assert.equal(saveAwards(key,earned),false);
    assert.equal(value,raw);
    unreadable=false;
    assert.equal(saveAwards(key,earned),true);
    assert.deepEqual(JSON.parse(value),[id]);
  }
}
console.log('Damaged records recovered and blocked reads preserved for stars and stickers');
