// Run the same seeded sequence against the old or the current question generator.
const fs=require('fs'),path=require('path'),assert=require('assert').strict;
const baseline=process.argv[2]==='--baseline';
const dir=baseline?process.argv[3]:'prototype';
const code=['review','courses','advanced','games','study','option-lines'].map(id=>
  fs.readFileSync(path.join(dir,id+'.js'),'utf8')).join('\n');
let seed=91;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {courses,courseQuestions,pictureWords,alphabet}=Function(code+'\n;return {courses,courseQuestions,pictureWords,alphabet}')();
function sample(id,age,level,rounds) {
  const item=courses.find(c=>c.id===id);
  const stats={id,age,level,rounds,pairs:0,reverse:0,cross:0,adjacent:0};
  for(let i=0;i<rounds;i++) {
    const batch=courseQuestions({item,age,level,target:level+3});
    assert.equal(batch.length,level+3);
    const extras=new Set();
    for(const q of batch) {
      if(id==='train'){
        const bag=q.choices.slice();
        for(const c of q.model){
          const idx=bag.indexOf(c);
          assert(idx>=0);
          bag.splice(idx,1);
        }
        if(q.choices.length===2){
          stats.pairs++;
          if(q.model===[...q.choices].reverse().join(''))stats.reverse++;
        }
        if(!baseline) {
          assert.equal(bag.length,Math.max(0,level+2-Math.min(q.model.length,3)));
          assert.equal(new Set(bag).size,bag.length);
          assert(bag.every(c=>!extras.has(c) && !batch.some(r=>r.model.includes(c))));
          bag.forEach(c=>extras.add(c));
          for(const c of q.choices)assert.equal(q.clips[c],'syllable-'+c.charCodeAt(0));
        }
      } else {
        assert(q.choices.includes(q.answer));
        assert.equal(new Set(q.choices).size,level+2);
        if(!baseline){
          for(const option of q.choices)assert(q.clips[option],String(option));
          if(['sums','count'].includes(id)) {
            assert(q.choices.some(n=>n!==q.answer && Math.abs(n-q.answer)<=2));
            assert.equal(q.answer,q.counters-q.crossed);
          } else if(id==='abc'){
            const row=alphabet[Number(q.sample[0].split('-')[1])];
            assert.equal(q.answer,level===2?row[3]:row[0].toLowerCase());
            if(level===1)assert.equal(pictureWords.flat().find(w=>w.image===q.image).word,row[3]);
            for(const option of q.choices)assert.equal(q.clips[option],level===2?
              pictureWords.flat().find(w=>w.word===option).sound:'alphabet-'+(option.charCodeAt(0)-97));
          }
        }
      }
    }
    if(batch.some(q=>batch.some(r=>r!==q && r.choices.includes(q.answer))))stats.cross++;
    if(batch.some((q,j)=>j && batch[j-1].choices.some(k=>q.choices.includes(k))))stats.adjacent++;
  }
  if(!baseline){
    if(id==='train' && level)assert.equal(stats.pairs,0);
    if(id==='train' && stats.pairs>20)assert(stats.reverse>0 && stats.reverse<stats.pairs);
    if(['names','abc'].includes(id))assert.equal(stats.cross,0);
  }
  return stats;
}
const activities=['train','names','abc','sums','count','letters'];
for(const id of activities)for(let age=0;age<3;age++)console.log(JSON.stringify(sample(id,age,age,100)));
if(!baseline){
  for(seed of [123,324,981])for(const id of activities)for(let age=0;age<3;age++)for(let level=0;level<3;level++)sample(id,age,level,100);
  console.log('16,200 additional rounds across 3 seeds, all classes and levels passed');
  // Even the five words with the least overlap must leave enough unique
  // spare syllables for a whole challenge round. Order does not matter.
  let sets=0,smallest=Infinity;
  for(const group of pictureWords) {
    const words=group.map(r=>r.word).filter(w=>w.length>1);
    const total=new Set(words.join('')).size;
    function check(chosen,start) {
      if(chosen.length===5){
        const needed=chosen.reduce((sum,w)=>sum+(w.length===2?2:1),0);
        const left=total-new Set(chosen.join('')).size-needed;
        assert(left>=0,chosen.join('/'));
        smallest=Math.min(smallest,left);
        sets++;
        return;
      }
      for(let i=start;i<words.length;i++)check([...chosen,words[i]],i+1);
    }
    check([],0);
  }
  console.log(sets,'possible challenge sets passed, minimum spare margin',smallest);
}
