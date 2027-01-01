// Use a previous prototype directory as the argument to measure the same
// sequence of activity starts with the old generator.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const baseline=process.argv[2];
const dir=baseline||path.join(__dirname,'..','prototype');
const code=['review','courses','advanced','games','study','option-lines','order'].map(x=>
  fs.readFileSync(path.join(dir,x+'.js'),'utf8')).join('\n');
let seed,saved;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const storageKey='soyoul.deck-order.v1';
const storage={
  getItem(k){assert.equal(k,storageKey);return saved;},
  setItem(k,s){assert.equal(k,storageKey);assert(saved);saved=s;}
};
const {courses,courseDecks,questionOrder,numberBank,decompose,pictureWords}=Function(
  'localStorage','document','window',code+
  '\nreturn {courses,courseDecks,questionOrder,numberBank,decompose,pictureWords}')(
  storage,{querySelector:()=>({})},{addEventListener(){}});
function run(id,level,reopen,turns,initial) {
  const item=courses.find(c=>c.id===id),target=level+3;
  const math=id==='compare',size=math?numberBank(id,level).length:0;
  let shared=0,consecutive=0,repeated=0,constant=0,boundary=0,total=0;
  seed=initial;
  for(const age of [0,1,2]){
    courseDecks.clear();
    let previous,prior=[];
    const cycle=new Set();
    saved=reopen?JSON.stringify({enabled:true,decks:[]}):null;
    for(let turn=0;turn<turns;turn++){
      if(reopen)courseDecks.clear();
      const rows=questionOrder.next({age,level,target,item});
      assert.equal(rows.length,target);
      const answers=rows.map(q=>q.answer);
      const keys=rows.map(q=>{
        if(math){
          const [a,b]=q.choices;
          assert.notEqual(a,b);
          assert.equal(q.answer,q.ask==='more'?Math.max(a,b):Math.min(a,b));
          assert.deepEqual(q.intro,q.choices.map(n=>'num-'+n));
          assert.deepEqual(q.hint.split('\n').map(s=>parseInt(s,10)),q.choices);
          const pair=[a,b].sort((x,y)=>x-y).join('/');
          if(cycle.size===size)cycle.clear();
          assert(!cycle.has(pair),pair+' used twice before the end of the cycle');
          cycle.add(pair);
          return pair;
        }
        assert.equal(q.answer,decompose(q.label[q.focusIndex])[level]);
        return q.label;
      });
      assert.equal(new Set(keys).size,target);
      assert(!keys.some(k=>prior.includes(k)));
      if(math)shared+=Number(rows.some((row,i)=>i && row.choices.some(x=>rows[i-1].choices.includes(x))));
      consecutive+=Number(answers.some((x,i)=>i>0 && answers[i-1]===x));
      repeated+=Number(new Set(answers).size!==answers.length);
      constant+=Number(new Set(answers).size===1);
      boundary+=Number(answers[0]===previous);
      total++;
      prior=keys;
      previous=answers.at(-1);
      if(!reopen){assert.equal(saved,null);continue;}
      const {decks}=JSON.parse(saved);
      for(const [k,n,pending,last,...extra] of decks){
        assert.equal(extra.length,0);
        assert([...pending,...last].every(i=>Number.isInteger(i)&&i>=0&&i<n));
        if(math && k==='compare'+level)
          assert.deepEqual(last.map(i=>numberBank(id,level)[i].join('/')),keys);
      }
      if(!math && !baseline){
        const bank=pictureWords[age].filter(({word})=>[...word].some(c=>decompose(c)[level]));
        const key=level===2?'letters'+age+level:'letters-bank-'+age;
        assert.deepEqual(decks.find(([k])=>k===key)[3].map(i=>bank[i].word),keys);
      }
    }
  }
  console.log(id,level,reopen?'restore':'memory',JSON.stringify({total,consecutive,boundary,constant,repeated,shared}));
  if(!baseline){
    assert.equal(constant,0);
    if(initial===927){
      assert.equal(consecutive+boundary,0);
      if(math){
        assert.equal(repeated,0);
        assert(shared<total*.1);
      }
    }else assert(consecutive+boundary<=total*.01);
  }
}
for(const id of ['letters','compare'])for(const level of [0,1,2]){
  for(const reopen of [false,true])run(id,level,reopen,150,927);
}
if(!baseline)for(const level of [0,1,2]){
  // Draw through two complete cycles, including the 1590 two-digit pairs.
  const turns=Math.ceil(numberBank('compare',level).length*2/(3+level));
  run('compare',level,true,turns,344);
}
