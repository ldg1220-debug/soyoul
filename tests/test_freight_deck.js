// A "family" is the same three numbers, e.g. 8+5, 5+8, 13-5 and 13-8.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','prototype');
const reload=process.argv[2]==='--reload';
const baseline=reload?null:process.argv[2];
const code=['review','courses','advanced','games','study','option-lines'].map(id=>
  fs.readFileSync(path.join(id==='study'&&baseline?baseline:root,id+'.js'),'utf8')).join('\n');
let saved=JSON.stringify({enabled:true,decks:[]});
const storage={
  getItem(key){assert.equal(key,'soyoul.deck-order.v1');return saved;},
  setItem(key,data){
    assert.equal(key,'soyoul.deck-order.v1');
    saved=data;
    const parsed=JSON.parse(data);
    assert.deepEqual(Object.keys(parsed),['enabled','decks']);
    for(const deck of parsed.decks){
      assert.equal(deck.length,4);
      assert(/^(first-op-sums[012]|sums[012](true|false))$/.test(deck[0]),deck[0]);
      assert(deck.slice(1).flat().every(Number.isInteger));
    }
  }
};
const cursor=fs.readFileSync(path.join(root,'order.js'),'utf8');
const {courses,draw}=Function('localStorage','document','window',code+'\n'+cursor+
  '\nreturn {courses,draw:'+(reload?'run=>{courseDecks.clear();return questionOrder.next(run)}':'courseQuestions')+'}')(
  storage,{querySelector:()=>({})},{addEventListener(){}});

const item=courses.find(c=>c.id==='sums');
let state=Number(process.env.SEED || 9175);
Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
for(let level=0;level<3;level++){
  const cycle={plus:new Set(),minus:new Set()};
  let same=0,adjacent=0,inside=0,near=0,flips=0,last=[],forms=[],end=-1,count=0;
  for(let i=0;i<1000;i++){
    const rows=draw({item,age:level,level,target:3+level});
    const keys=rows.map(q=>{
      const a=q.divide,b=q.ask==='plus'?q.answer-a:q.crossed;
      const set=cycle[q.ask];
      if(set.size===[15,55,155][level])set.clear();
      assert(!set.has(q.equation));
      set.add(q.equation);
      assert.equal(q.equation,a+(q.ask==='plus'?' + ':' − ')+b+' = ?');
      assert.equal(q.answer,q.ask==='plus'?a+b:a-b);
      count++;
      return [a,b,q.answer].sort((x,y)=>x-y).join('/');
    });
    const expr=keys.map((key,j)=>rows[j].ask==='plus'?'+'+key:rows[j].equation);
    inside+=new Set(keys).size<keys.length;
    near+=keys.some(k=>last.includes(k));
    flips+=expr.some(k=>forms.includes(k)) || new Set(expr).size!==expr.length;
    const s=rows.map(q=>q.answer);
    same+=new Set(s).size<s.length;
    adjacent+=s.some((n,j)=>n===(j?s[j-1]:end));
    end=s.at(-1);last=keys;forms=expr;
  }
  console.log({level,count,same,adjacent,inside,near,flips});
  if(!baseline){
    assert.equal(flips,0);
    assert(same<=60 && adjacent<=60 && inside<=45 && near<=140);
  }
}

if(reload){
  assert.equal(JSON.parse(saved).decks.length,9);
  console.log('3,000 rounds clearing memory between draws. Only nine opt-in deck positions stored.');
}
