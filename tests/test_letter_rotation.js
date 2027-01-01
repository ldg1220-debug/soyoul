// Run with --baseline <earlier source directory> for a paired measurement.
// The same starting seeds sample a fixed level and a shared deck with level
// changes. A sound may be revisited later. Consecutive answers are counted.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const baseline=process.argv[2]==='--baseline';
const src=baseline?process.argv[3]:'prototype';
const code=['review','courses','advanced','games','study','option-lines'].map(x=>
  fs.readFileSync(path.join(src,x+'.js'),'utf8')).join('\n');
const {courses,courseDecks,courseQuestions,decompose,pictureWords}=Function(code+
  '\nreturn {courses,courseDecks,courseQuestions,decompose,pictureWords}')();
const item=courses.find(c=>c.id==='letters');
let seed;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let age=0;age<3;age++)for(const pattern of [[0],[1],[2],[0,1]]) {
  let inside=0,between=0,any=0,rounds=0,joins=0;
  for(const start of [17,421,1532,3240,17521]){
    seed=start;
    courseDecks.clear();
    const positions=new Map();
    const pool=pictureWords[age].filter(({word})=>[...word].some(c=>decompose(c)[pattern[0]]));
    let previous=[];
    for(let n=0;n<1000;n++) {
      const level=pattern[n%pattern.length];
      const rows=courseQuestions({age,level,target:level+3,item});
      assert.equal(new Set(rows.map(r=>r.label)).size,level+3);
      assert(!rows.some(r=>previous.some(p=>p.label===r.label)));
      for(const row of rows){
        const index=Number(row.focusLabel.match(/(\d+)번째/)[1])-1;
        assert.equal(row.label[index],row.focusChar);
        assert.equal(decompose(row.focusChar)[level],row.answer);
        assert.equal(row.choices.filter(c=>c===row.answer).length,1);
        if(!baseline)assert.equal(row.focusIndex,index);
        const key=level+row.label;
        const slots=[...row.label].filter(c=>decompose(c)[level]).length;
        if(!positions.has(key))positions.set(key,{seen:new Set(),count:0});
        const state=positions.get(key);
        if(slots>1)assert.notEqual(state.last,index);
        assert(!state.seen.has(index));
        state.seen.add(index);
        if(state.seen.size===slots)state.seen.clear();
        state.last=index;
        state.count++;
      }
      inside+=Number(rows.some((r,i)=>rows[i-1]?.answer===r.answer));
      between+=Number(previous.at(-1)?.answer===rows[0].answer);
      any+=Number(new Set(rows.map(r=>r.answer)).size<rows.length);
      rounds++;
      if(n)joins++;
      previous=rows;
    }
    assert.equal(positions.size,pool.length*pattern.length);
    if(pattern.length===1){
      const counts=[...positions.values()].map(s=>s.count);
      assert(Math.max(...counts)-Math.min(...counts)<=1);
    }
  }
  console.log(JSON.stringify({age,pattern,rounds,inside,joins,between,any}));
  if(!baseline){
    assert.equal(inside,0);
    assert.equal(between,0);
  }
}
