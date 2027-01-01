// Exercise the actual draw from playLittle, stopping before any DOM updates.
// Pass the previous little.js for before/after counts with the same seed.
const fs=require('fs'),assert=require('assert').strict;
const baseline=process.argv[2];
const src=file=>fs.readFileSync(file,'utf8');
const code=['review','courses','advanced','games','study'].map(name=>src('prototype/'+name+'.js')).join('\n')
  +'\n'+src(baseline||'prototype/little.js');
const play=Function(code+`
  const setScreen=()=>{},opened=()=>{},lineRow=()=>'',icon=()=>'',end={};
  const render=()=>{throw end};
  const picnicWord=id=>pictureWords.flat().find(r=>r.image===id);
  const picnicField=(_,ids)=>ids.forEach(studyImage);
  let seen=[];
  studyImage=id=>seen.push(id);
  return (game,n)=>{
    seen=[];
    try{playLittle(littleMenu.fun[game],n);}catch(e){if(e!==end)throw e;}
    return seen;
  };
`)();
for(const n of [1,2,3]){
  let seed=1246;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const items=new Set();
  let before=[],same=0,repeats=0;
  for(let trial=0;trial<1000;trial++){
    const ids=play(1,n);
    assert.equal(ids.length,n);
    ids.forEach(id=>items.add(id));
    if(new Set(ids).size<n)same++;
    if(ids.some(id=>before.includes(id)))repeats++;
    before=ids;
  }
  console.log(n,'pieces; fruits',items.size,'rounds with duplicate',same,'/ 1000, overlapping adjacent rounds',repeats,'/ 999');
  if(!baseline)assert.deepEqual([items.size,same,repeats],[7,0,0]);
}
