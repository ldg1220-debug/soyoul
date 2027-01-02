// Compares the Blood album rule with saveAwards before the Blood port.
// Usage: node tests/test_album_rule.js [path/to/pre-port/levels.js]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2] || __dirname+'/fixtures/levels-before-blood.js','utf8');
const start=src.indexOf('const pendingStickerIds'),end=src.indexOf('const awardWrites');
assert.ok(start>=0 && end>start,'saveAwards not found');
const init=Function('localStorage','levelKey','storageKey','stickerIds',
  src.slice(start,end)+';return {saveAwards,pendingStickerIds};');
const rule=fs.readFileSync(path.join(__dirname,'../prototype/album-rule.js'),'utf8');
const mergeAlbum=Function(rule+';return mergeAlbum;')();
const ids=Array.from({length:12},(_,i)=>i);

function check(mine,saved,pending){
  let stored=JSON.stringify(saved);
  const {saveAwards,pendingStickerIds}=init({getItem:()=>stored,setItem:(k,v)=>{stored=v}},'stars','stickers',ids);
  pending.forEach(id=>pendingStickerIds.add(id));
  assert.equal(saveAwards('stickers',new Set(mine)),true);
  assert.deepEqual(mergeAlbum(mine,saved,pending),JSON.parse(stored).sort((a,b)=>a-b),JSON.stringify({mine,saved,pending}));
}

const pick=mask=>ids.filter(id=>mask>>id&1);
let n=0;
// Every combination of the last four pictures, with the other eight owned or not.
for(const rest of [0,255])for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++){
  if(c&~a)continue;
  check(pick(rest|a<<8),pick(rest|b<<8),pick(c<<8));n++;
}
let seed=1;
const random=()=>{seed=Math.imul(seed,1103515245)+12345>>>0;return seed>>>16&4095;};
for(let i=0;i<50000;i++){
  const mine=random();
  check(pick(mine),pick(random()),pick(random()&mine));n++;
}
console.log(n,'album merges match pre-port saveAwards');
