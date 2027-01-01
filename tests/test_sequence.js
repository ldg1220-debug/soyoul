// A draw means a new question, not the child's explicit "same problem" button.
// Pass a previous sequence.js to reproduce the twelve-draw comparison.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const old=process.argv[2];
const sources=['prototype/games.js','prototype/study.js',old||'prototype/sequence.js'];
const {draw,reset}=Function(sources.map(f=>fs.readFileSync(f,'utf8')).join('\n')+
  '\nreturn {draw:sequenceChoices,reset:typeof clearSequenceRounds==="function"?clearSequenceRounds:()=>{}}')();
let seed=813;
Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
for(const t of [2,3,4]){
  reset();
  const sets=new Set(),pages=new Set();
  for(let i=0;i<12;i++){
    const {order}=draw(12,t,'race');
    sets.add(order.join());
    order.forEach(n=>pages.add(n));
  }
  console.log(t,'pictures, 12 rounds:',sets.size,'different sets,',pages.size,'pages seen');
  if(!old)assert.deepEqual([sets.size,pages.size],[12,12]);
}
if(old)process.exit(0);

let draws=0;
for(let test=0;test<64;test++){
  seed=test;
  for(const length of [4,12]){
    for(const t of [2,3,4]){
      reset();
      const combinations=length===12?(length/t)**t:t===4?1:4;
      const layouts=t===3?5:23;
      let sets,pages,priorChoices,last=[],positions=new Set(),starts=[];
      for(let i=0;i<Math.max(combinations*3,69);i++){
        draws++;
        if(i%combinations===0)sets=new Set();
        if((i*t)%length===0)pages=new Set();
        const {order,choices}=draw(length,t,'race-'+length);
        assert.deepEqual([...choices].sort((a,b)=>a-b),order);
        assert.equal(new Set(order).size,t);
        assert(order[0]>=0 && order.at(-1)<length);
        if(!i)assert(order[0]===0 && order.at(-1)===length-1);
        assert(!sets.has(order.join()));
        sets.add(order.join());
        if(length%t===0){
          order.forEach((n,j)=>{
            assert.equal(Math.floor(n*t/length),j);
            assert(!pages.has(n));
            pages.add(n);
          });
          if((i+1)*t%length===0)assert.equal(pages.size,length);
          // Crossing the two disjoint pairs in a four-page book
          // must keep one page. Twelve-page decks never need this.
          if(length===12)assert(!last.some(n=>order.includes(n)));
          else if(t===2 && i)assert.notDeepEqual(order,last);
        }else if(i)assert.notDeepEqual(order,last);
        const ranks=choices.map(n=>order.indexOf(n));
        if(t===2){
          starts.push(ranks[0]);
          if(starts.length===3){
            assert.equal(new Set(starts).size,2);
            starts.shift();
          }
        }else{
          if(i%layouts===0)positions.clear();
          assert.notDeepEqual(choices,order);
          assert(!positions.has(ranks.join()));
          positions.add(ranks.join());
          if(i)assert.notDeepEqual(choices,priorChoices);
        }
        last=order;
        priorChoices=choices;
      }
    }
  }
}
reset();
const initial=draw(12,2,'race');
draw(12,4,'race');
assert(!draw(12,2,'race').order.some(x=>initial.order.includes(x)));
assert.deepEqual(draw(12,2,'axe').order,[0,11]);
console.log('Passed',draws,'new questions over 64 seeds, including full refills, 4/12 pages, level and story changes.');
