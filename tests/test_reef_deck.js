// Run the real draws before inserting the markup. Practice must skip the deck.
const fs=require('node:fs'), assert=require('node:assert/strict');
const code=['review','courses','advanced','games','study','ocean-art','ocean','reef']
  .map(name=>fs.readFileSync('prototype/'+name+'.js','utf8')).join('\n');
const draw=Function(code+`
  const done={}, board={insertAdjacentHTML(){throw done;}};
  return (age,level,practice)=>{
    const n=practice?2:reefGames[age].count[level];
    try{[reefCrown,reefPairs,reefChart][age]({board,n,practice,help:{insertAdjacentHTML(){}}});}
    catch(e){if(e!==done)throw e;}
    const deck=courseDecks.get(['reef-jewels','reef-friends','reef-voyage'][age]);
    return {last:deck?.last,remaining:deck?.remaining.slice()};
  };`)();
for(let age=0;age<3;age++){
  let prev={last:undefined,remaining:undefined};
  const pool=age===1?20:6;
  for(let r=0;r<1200;r++){
    const level=(r>>2)%3;
    assert.deepEqual(draw(age,level,true),prev);
    const cur=draw(age,level,false);
    const n=(age===1?2:3)+level;
    assert.equal(new Set(cur.last).size,n);
    assert.equal(cur.last.length,n);
    assert.ok(cur.last.every(i=>Number.isInteger(i)&&i>=0&&i<pool));
    if(prev.last){
      assert.notDeepEqual(cur.last,prev.last);
      if(age===1)assert.ok(cur.last.every(i=>!prev.last.includes(i)));
    }
    prev=cur;
  }
}
console.log('3600 draws with practice interleaved, all levels, no identical consecutive draws');
