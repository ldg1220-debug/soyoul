// Check the positions the child sees, including words with repeated letters.
const assert=require('node:assert/strict'),fs=require('node:fs');
const files=['review','games','study','post'].map(name=>fs.readFileSync('prototype/'+name+'.js','utf8'));
const {alphabet,postBatch,abcSound,courseDecks}=Function(files.join('\n')+'\nreturn {alphabet,postBatch,abcSound,courseDecks}')();
for(let level=0;level<3;level++){
  const words=new Set(),holes=new Map();
  let picks=0;
  for(const start of [31,116,902,3157,12740]){
    let seed=start,prev=[];
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    courseDecks.clear();
    const usage=Array(26).fill(0);
    for(let n=0;n<1000;n++){
      const draw=postBatch(level),locations=[];
      assert.equal(new Set(draw.map(s=>s.word)).size,3);
      for(const {word,steps,index} of draw){
        assert(!prev.includes(word));
        assert.equal(alphabet[index][2],word);
        assert.equal(abcSound(word[0]),'alphabet-'+index);
        usage[index]++;
        words.add(word);
        assert(level!==1 || word.length<=5);
        assert(level!==2 || word.length>=5);
        const positions=steps.map(s=>s.pos);
        assert.deepEqual(positions,[...new Set(positions)].sort((a,b)=>a-b));
        assert.equal(steps.length,[1,word.length,word.length<7?2:3][level]);
        if(level===2)assert(positions[0]>0);
        if(!holes.has(word))holes.set(word,new Set());
        const blanks=[...word].map((c,i)=>positions.includes(i)?'':c);
        for(const {pos,answer,choices} of steps){
          assert.equal(answer,word[pos]);
          assert.equal(blanks[pos],'');
          blanks[pos]=answer;
          assert.equal(choices.length,level+2);
          assert.equal(new Set(choices).size,choices.length);
          assert(choices.every(c=>/^[a-z]$/.test(c)));
          assert(choices.includes(answer));
          const pick=choices.indexOf(answer);
          assert(!(pick===locations.at(-1) && pick===locations.at(-2)));
          locations.push(pick);
          holes.get(word).add(pos);
          picks++;
        }
        assert.equal(blanks.join(''),word);
      }
      prev=draw.map(s=>s.word);
    }
    const freq=usage.filter(n=>n>0);
    assert(Math.max(...freq)-Math.min(...freq)<=1);
  }
  assert.equal(words.size,alphabet.filter(([,,w])=>level===0||(level===1?w.length<=5:w.length>=5)).length);
  for(const [word,set] of holes)assert.equal(set.size,[1,word.length,word.length-1][level]);
  console.log({level,words:words.size,rounds:5000,letters:picks});
}
