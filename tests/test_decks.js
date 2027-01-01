// Run this test in Node without a DOM or audio. All data stays in memory.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = path.join(__dirname,'..','prototype');
let iterations=0;
for(let seed=1;seed<=5;seed++){
  let s=seed;
  const math=Object.create(Math);
  math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const ctx=vm.createContext({Math:math,assert});
  for(const id of ['review','courses','advanced','games','study','option-lines'])
    vm.runInContext(fs.readFileSync(path.join(root,id+'.js'),'utf8'),ctx);
  iterations+=vm.runInContext(`
    let iterations=0;
    for(const size of [3,4,5,6,7,9,10,11,12,26,81]) {
      for(let target=1;target<=Math.min(5,size);target++){
        const pool=rangeOf(size);
        let last=[],cycle=new Set();
        for(let i=0;i<50;i++){
          const batch=takeQuestions('fixture-'+size+'-'+target,pool,target);
          assert.equal(batch.length,target);
          assert.equal(new Set(batch).size,target);
          assert.equal(batch.filter(n=>last.includes(n)).length,Math.max(0,last.length+target-size));
          for(const n of batch){
            if(cycle.size===size)cycle.clear();
            assert(!cycle.has(n));
            cycle.add(n);
          }
          last=batch;
          iterations++;
        }
      }
    }
    for (const item of courses) for (const level of [0,1,2])
    for (const age of ['letters','names','train'].includes(item.id)?[0,1,2]:[level]) {
      const target=level+3;
      let last=[],earlier=[];
      const countArt=new Map(),seen=new Set(),slots=new Map();
      for(let i=0;i<24;i++){
        const rows=courseQuestions({item,level,age,target});
        const keys=rows.map(q=>{
          if(item.id==='letters'){
            const possible=[...q.label].filter(c=>decompose(c)[level]);
            if(possible.length>1) assert.notEqual(slots.get(q.label),q.focusLabel,q.label);
            slots.set(q.label,q.focusLabel);
          }
          if(item.id==='count') {
            const art=countArt.get(q.counters);
            if(art){assert.notEqual(art.icon,q.icon); assert.notEqual(art.columns,q.columns);}
            countArt.set(q.counters,q);
            return q.counters+'-'+q.icon;
          }
          if(item.id==='compare')return [...q.choices].sort().join('/');
          if(item.id==='abc')return q.sample[0];
          return q.line || q.label || q.equation;
        });
        assert.equal(new Set(keys).size,target,item.id+' in a round');
        assert(!keys.some(k=>last.includes(k)),item.id+' between rounds '+age+' '+level);
        if(reviewBank[item.id] || readingSets[item.id]){
          const size=(reviewBank[item.id]||readingSets[item.id])[level].length;
          assert.equal(size,4*target);
          assert(!keys.some(k=>earlier.includes(k)),item.id+' three rounds');
          earlier=last;
          for(const key of keys){
            if(seen.size===size)seen.clear();
            assert(!seen.has(key));
            seen.add(key);
          }
        }
        last=keys; iterations++;
      }
    }
    iterations;
  `,ctx);
}
console.log(iterations,'generated rounds passed across five seeds');
