// Run with an earlier prototype directory for comparison, without pass limits.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const baseline=process.argv[2];
const folder=baseline||path.join(__dirname,'..','prototype');
const source=['review','courses','advanced','games','study','option-lines','post','order']
  .map(name=>fs.readFileSync(path.join(folder,name+'.js'),'utf8')).join('\n');
let seed,saved;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const storage={
  getItem:k=>{assert.equal(k,'soyoul.deck-order.v1');return saved;},
  setItem(k,data){assert.equal(k,'soyoul.deck-order.v1');saved=data;}
};
const {courses,courseDecks,questionOrder,alphabet,postBatch,courseQuestions}=Function(
  'localStorage','document','window',source+
  '\nreturn {courses,courseDecks,questionOrder,alphabet,postBatch,courseQuestions}')(
  storage,{querySelector:()=>({})},{addEventListener(){}});
const words=new Set(alphabet.map(r=>r[2]));
function family(q) {
  if(q.label)return q.label;
  if(q.word)return q.word;
  if(q.english)return alphabet[q.alphabetIndex??Number(q.sample[0].split('-')[1])][2];
  if(q.ask==='count')return q.answer;
  if(q.ask==='minus'||q.ask==='plus'){
    const add=q.ask==='plus';
    const a=add?q.divide:q.counters,b=add?q.answer-a:q.crossed;
    assert.equal(q.answer,add?a+b:a-b);
    return [a,b,q.answer].sort().join('+');
  }
  if(q.a){
    assert.equal(q.answer,q.divide?q.left/q.b:q.a*q.b);
    return [q.a,q.b].sort().join('×');
  }
  assert.equal(q.answer,(q.ask==='more'?Math.max:Math.min)(...q.choices));
  return [...q.choices].sort().join('/');
}
let total=0;
function measure(age,name,pattern,limit,restore=false){
  seed=7;
  saved=restore?JSON.stringify({enabled:true,decks:[]}):null;
  courseDecks.clear();
  let prev=[],over=0,first=0,inside=0,wrongWord=0;
  const last=new Map();
  for(let n=0;n<500;n++){
    if(restore)courseDecks.clear();
    const [id,level]=pattern[n%pattern.length];
    const run={item:courses.find(item=>item.id===id),age,level,target:level+3};
    const rows=id==='post'?postBatch(level):restore?questionOrder.next(run):courseQuestions(run);
    const keys=rows.map(family);
    assert.equal(keys.length,id==='post'?3:run.target);
    over+=Number(keys.some(x=>prev.includes(x)));
    first+=Number(prev.includes(keys[0]));
    inside+=Number(new Set(keys).size!==keys.length);
    const deck=id+level;
    if(['names','train','post','abc'].includes(id) && (!baseline || !restore))
      assert(!keys.some(k=>last.get(deck)?.includes(k)),deck+' repeated on return');
    last.set(deck,keys);
    if(id==='abc' && level===1){
      for(const q of rows) {
        const possible=q.choices.filter(c=>words.has(c+q.english.slice(1)));
        if(!baseline)assert.deepEqual(possible,[q.answer]);
        wrongWord+=Number(possible.length!==1);
      }
    }
    prev=keys;
    total++;
  }
  console.log(name,age,restore?'restored':'memory',JSON.stringify({over,inside,first,wrongWord}));
  if(!baseline){
    assert(over<=limit,name+' '+over);
    if(name==='inverse')assert(inside<15);
    if(name==='hangul'||name==='english'||name==='post'||name==='letters')assert(!inside);
  }
  if(!restore)assert.equal(saved,null);
  else for(const [key,size,queued,recent,...extra] of JSON.parse(saved).decks){
    assert.equal(extra.length,0);
    assert(/^[a-zA-Z0-9-]+$/.test(key));
    assert([...queued,...recent].every(i=>Number.isInteger(i)&&i>=0&&i<size));
    if(key.startsWith('post-'))assert.equal(recent.length,3);
  }
}
for(const reload of [false,true]){
  for(const age of [0,1,2]){
    measure(age,'hangul',['names','train','letters'].map(id=>[id,age]),100,reload);
    measure(age,'letters',[['letters',0],['letters',1],['letters',2]],48,reload);
  }
  measure(1,'english',[['abc',1],['post',1]],70,reload);
  measure(1,'post',[['post',0],['post',1],['post',2]],75,reload);
}
for(const [id,limit] of Object.entries({count:375,compare:15,sums:70,times:125,shareMath:50}))
  measure(1,id,[[id,0],[id,1]],limit);
for(const level of [0,1])measure(level,'inverse',[['times',level],['shareMath',level]],level?55:305);
console.log(total,'switching rounds');
