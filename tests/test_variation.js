// In addition to exact prompt IDs, check commutative forms and tap positions.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../prototype');
const math=Object.create(Math);
let state=9175;
math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const env=vm.createContext({Math:math,assert,console});
for(const src of ['review','courses','advanced','games','study','option-lines'])
  vm.runInContext(fs.readFileSync(path.join(root,src+'.js'),'utf8'),env);
vm.runInContext(`
  let cases=0,checked=0;
  for(const id of ['times','shareMath','sums','quiz','problem','names','abc','compare','reading','talkEn','letters','usage','count']){
    for(const level of [0,1,2]){
      const item=courses.find(c=>c.id===id);
      const first=new Set(),slots=new Set();
      let previous=[],flips=0,near=0,same=0;
      const size=level+3;
      const pool=id==='times'||id==='shareMath'?factPool(id==='shareMath',level):null;
      const cycle=new Set();
      for(let turn=0;turn<500;turn++){
        const rows=courseQuestions({item,age:level,level,target:size});
        const keys=rows.map(q=>{
          if(pool) {
            if(cycle.size===pool.length)cycle.clear();
            assert(!cycle.has(q.equation),'skipped a cycle '+q.equation);
            cycle.add(q.equation);
            if(!q.divide)return [q.a,q.b].sort().join('×');
          }
          if(q.ask==='more'||q.ask==='less'){
            q.choices.forEach((n,i)=>{
              assert.equal(q.intro[i],'num-'+n);
              assert.equal(parseInt(q.hint.split('\\n')[i]),n);
            });
          }
          if(q.ask==='plus')return q.equation.split(' =')[0].split(' + ').sort().join('+');
          if(id==='abc')return q.english;
          return q.line||q.equation||q.label;
        });
        if(['times','sums','abc'].includes(id)){
          flips+=Number(new Set(keys).size!==keys.length);
          near+=Number(keys.some(k=>previous.includes(k)));
        }
        const pos=rows.map(q=>q.choices.indexOf(q.answer));
        assert(!pos.includes(-1));
        assert(new Set(pos).size>1,id+' set solved with one button');
        for(let j=2;j<pos.length;j++)
          assert(pos[j]!==pos[j-1] || pos[j]!==pos[j-2],id+' button streak');
        if(new Set(rows.map(q=>q.answer)).size!==size)same++;
        slots.add(pos[0]);
        first.add(rows[0].answer);
        previous=keys;
        checked+=size;
        cases++;
      }
      assert(first.size>=3,id+level+' predictable start');
      assert.equal(slots.size,id==='compare'?2:level+2);
      if(id==='times'||id==='sums'||id==='abc'){
        console.log(id,level,'same forms in / between rounds',flips,near,'first answers',first.size);
        assert.equal(flips,0);
        assert.equal(near,0);
      }
      if(pool)assert.equal(same,0,id+level+' repeated result');
    }
  }
  console.log(cases,'rounds',checked,'questions passed');
  let mixed=0;
  for(const id of ['names','train','abc','letters'])for(let age=0;age<3;age++){
    const item=courses.find(c=>c.id===id);
    let last=[];
    for(let i=0;i<500;i++){
      const level=i%(id==='letters'?2:3);
      const rows=courseQuestions({item,age,level,target:3+level});
      const current=rows.map(q=>id==='abc'?q.sample[0]:q.label);
      assert(!current.some(k=>last.includes(k)),id+' level switch');
      last=current;
      mixed++;
    }
  }
  console.log(mixed,'rounds switching task levels without duplicate words passed');
`,env);
