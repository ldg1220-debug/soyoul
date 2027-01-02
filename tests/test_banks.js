// Run from the project root. --baseline accepts an older prototype directory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const baseline = process.argv[2] === '--baseline';
const dir = baseline ? process.argv[3] : path.join(__dirname, '../prototype');
let seed = 781;
const math = Object.create(Math);
math.random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const env = vm.createContext({Math:math});
for (const name of ['review','courses','advanced','games','study','option-lines']) {
  const file=path.join(dir,name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:file});
}
const {courses,courseDecks,courseQuestions,reviewBank,readingSets}=vm.runInContext(
  '({courses,courseDecks,courseQuestions,reviewBank,readingSets})',env);

// Expected values in authoring order. Check the units as well as the amounts.
const keys = {
  quiz:[
    [2,'오른쪽',3,5,3,'●●',5,'●','4개','3개','넷','0개'],
    [3+4,9-5,6+2,10-3,8/2+'개',9,10-7,5,200*2+'원',6,3*2+'개',16,23,6-3,100*5+'원',18-10],
    [35+47,3*7,100,75-48,(500+300)+'원','7시',9+3,(1000-650)+'원',354%100-354%10,'2/4','60초',4*5+'cm',63/7,29%5,'3/4',24*3,80-36,(500+300)+'원',60+25,40/4+'cm']
  ],
  problem:[
    [(2+1)+'마리',(4-1)+'개',(2+2)+'개',(5-2)+'마리',(1+3)+'개',(3-1)+'마리',(1+1)+'개',(1+4)+'마리',(4-3)+'마리',(2-1)+'송이',(5-4)+'마리',(2+3)+'마리'],
    [(8-3)+'자루',(6+4)+'명',(7+2-1)+'장',(5-3)+'마리',(9-3*2)+'개',(4+3)+'대',(10-4)+'명',(6-2)+'개',3*2+'송이',(10-5)+'개',9/3+'개','오전 9시',12/4+'개',(500-300)+'원',(4+6-3)+'명','오전 9시'],
    [(800*3+500)+'원',24/6+'개','오전 11시 30분',(8+5+8+5)+'m',Math.floor(5000/1200)+'개',36/3,2400/2+'원',45*3+'번',12*6+'개',50%8+'cm','오후 3시 10분',35/5+'개','낮 12시 30분',(1000-2*300)+'원',26%8+'개',(50-20)+'분',8*9+'개',(1000+400-500)+'원',5*4+'cm',(45-3*10)+'쪽']
  ]
};
let questions=0, windows=0, repeats=0;
for(const level of [0,1,2]){
  const target=level+3;
  for(const id of ['usage','reading','talkEn','quiz','problem']){
    const item=courses.find(c=>c.id===id);
    const bank=(reviewBank[id] || readingSets[id])[level];
    if (!baseline) {
      assert.equal(bank.length,4*target);
      const prompts=new Set();
      bank.forEach((q,i)=>{
        const passage=Array.isArray(q);
        const options=passage ? q.slice(3) : q.choices;
        const answer=passage ? q[3] : q.answer;
        prompts.add(passage ? q[0]+'\n'+q[1] : q.question);
        assert.equal(new Set(options).size,options.length);
        assert.ok(options.includes(answer));
        if (keys[id]) assert.equal(answer,String(keys[id][level][i]),[id,level,i].join('-'));
        questions++;
      });
      assert.equal(prompts.size,bank.length);
    }
    let hits=0;
    for (let start=0;start<100;start++){
      courseDecks.clear();
      const recent=[], first=new Set();
      for (let round=0; round<12; round++){
        const rows=courseQuestions({item,age:level,level,target});
        const ids=rows.map(q=>q.line);
        assert.equal(new Set(ids).size,target);
        for (const q of rows) {
          assert.equal(q.choices.filter(choice=>choice===q.answer).length,1);
          if(round<4) first.add(q.line);
        }
        if(round>=2){
          windows++;
          if(ids.some(k=>recent.some(batch=>batch.includes(k)))) hits++;
        }
        recent.push(ids);
        if(recent.length>2)recent.shift();
      }
      if(!baseline)assert.equal(first.size,bank.length);
    }
    console.log(id,level,hits,'/ 1000');
    repeats+=hits;
  }
}
console.log('Repeated a question from either preceding round:',repeats,'/',windows);
assert.equal(windows,15000);
if(!baseline){
  // Exercise the actual mapping even when a browser isn't installed.
  const audio=vm.runInContext('choiceAudio',env);
  const options=new Set(Object.values(reviewBank).flat(2).flatMap(q=>q.choices));
  for(const option of options){
    const clip=audio.get(option);
    assert.ok(clip,'missing audio mapping: '+option);
    assert.ok(fs.statSync(path.join(dir,'assets','voice',clip+'.mp3')).size>0,option);
  }
  console.log(options.size,'distinct bank choices have local recordings');
  assert.equal(questions,240);
  assert.equal(repeats,0);
  console.log('240 questions, 96 math keys, 1,500 fresh starts and 18,000 rounds passed');
}
