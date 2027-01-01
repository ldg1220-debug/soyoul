// Count both the choices a child sees and identical target letters separately.
const fs=require('fs'),path=require('path'),assert=require('assert').strict;
const baseline=process.argv[2]==='--baseline';
const folder=baseline?process.argv[3]:'prototype';
const code=['review','courses','advanced','games','study','option-lines'].map(name=>
  fs.readFileSync(path.join(folder,name+'.js'),'utf8')).join('\n');
const {courses,pictureWords,courseQuestions,courseDecks,decompose,space}=Function(code+
  '\nreturn {courses,pictureWords,courseQuestions,courseDecks,decompose,space:typeof spaceLetters==="function"?spaceLetters:null}')();
const minimum=answers=>Math.max(0,2*Math.max(...answers.map(x=>answers.filter(y=>x===y).length))-answers.length-1);
const repeats=answers=>answers.filter((x,i)=>i>0 && answers[i-1]===x).length;
if(!baseline){
  let cases=0;
  for(let n=1;n<=5;n++)for(let t=0;t<5**n;t++){
    const rows=Array.from({length:n},(_,i)=>({answer:Math.floor(t/(5**i))%5}));
    const result=space(rows);
    assert.equal(new Set(result).size,n);
    assert(rows.every(r=>result.includes(r)));
    assert.equal(repeats(result.map(r=>r.answer)),minimum(rows.map(r=>r.answer)));
    cases++;
  }
  console.log(cases,'answer sequences reached the theoretical minimum within each draw');
}
const item=courses.find(c=>c.id==='letters');
for(let age=0;age<3;age++)for(let level=0;level<3;level++){
  courseDecks.clear();
  let seed=4500+age*10+level;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const bank=pictureWords[age].filter(r=>[...r.word].some(c=>decompose(c)[level]));
  const used=new Map(),first=new Set();
  let previous=[],adjacent=0,same=0,minimumRounds=0,pairs=0,joins=0;
  for(let i=0;i<1000;i++){
    const batch=courseQuestions({item,age,level,target:3+level});
    assert.equal(new Set(batch.map(q=>q.label)).size,level+3);
    assert(!batch.some(q=>previous.some(p=>p.label===q.label)));
    const answers=batch.map(q=>q.answer);
    first.add(answers[0]);
    const best=minimum(answers);
    minimumRounds+=Number(best>0);
    const shared=batch.some((q,k)=>k && q.choices.some(c=>batch[k-1].choices.includes(c)));
    adjacent+=Number(shared);
    same+=Number(repeats(answers)>0);
    pairs+=repeats(answers);
    joins+=Number(previous.at(-1)?.answer===answers[0]);
    if(!baseline){
      assert.equal(repeats(answers),best);
      assert.equal(shared,best>0);
    }
    for(const q of batch) {
      const c=q.focusWord.match(/<mark>(.)<\/mark>/)[1];
      assert.equal(decompose(c)[level],q.answer);
      assert.equal(q.choices.filter(x=>x===q.answer).length,1);
      assert.equal(new Set(q.choices).size,level+2);
      assert.equal(q.choices.length,level+2);
      const set=used.get(q.label)||new Set();
      set.add(q.focusLabel);
      used.set(q.label,set);
      assert(q.choices.every(x=>q.clips[x]));
      assert.equal(q.hintAudio.length,decompose(c).filter(Boolean).length);
    }
    previous=batch;
  }
  for(const r of bank)assert.equal(used.get(r.word).size,[...r.word].filter(c=>decompose(c)[level]).length);
  console.log(JSON.stringify({age,level,bank:bank.length,rounds:1000,adjacent,same,minimumRounds,pairs,joins,first:first.size}));
}
