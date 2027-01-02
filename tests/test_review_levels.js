// Exercise the production lesson, review and difficulty handlers without
// audio or persistence. Real form submission and focus are in test_study.py.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
function part(file,from,to){
  const text=fs.readFileSync((process.argv[2]||'prototype')+'/'+file+'.js','utf8');
  const a=text.indexOf(from), b=to?text.indexOf(to,a):text.length;
  assert(a>=0 && b>a,from);
  return text.slice(a,b);
}
const load=Function('env',`
  const {app,changeLevel,document,openLessonPage,playGame,playCourse,render}=env;
  const noop=()=>'',icon=noop,speak=noop,stopAudio=noop,lineRow=noop,subjectIdea=noop,
    opened=noop,setScreen=noop,reward=noop,familyNote=noop,showHome=noop,
    utterance=()=>({text:'봄이 와요',audio:'spring'}),filters={},courses=[{id:'count'}],stars=new Set(),
    playIdeas={},talkIdea='',voyage={},rangeOf=n=>Array.from({length:n},(_,i)=>i);
  ${part('talk','function replacementTapGuard','// The follow-up')}
  ${part('games','function shuffled','function utterance')}
  ${part('games','function buildSentence','function playPairs')}
  ${part('levels','const levelNames','const voyage')}
  ${part('levels','const starId','const changeLevel')}
  ${part('levels','const missions','function openCollection')}
  ${part('study','function spreadChoices','function courseQuestions')}
  ${part('story-lessons','function bindLessonPage')}
  function firstClue(run,row,board){
    const gameBoard=()=>board,questionOrder={next:()=>[row]},reviewBank={};
    ${part('study','function playCourse','function subjectIdea')}
    playCourse(run);
  }
  return {bindLevels,finishActivity,buildSentence,bindLessonPage,firstClue};
`);

function fixture(id,age,level){
  const controls={},starts=[];
  let focus,practice;
  const el=key=>controls[key]??=button();
  function button(){
    return {isConnected:true,dataset:{},classList:{add(){},remove(){}},setAttribute(){},
      scrollIntoView(){},focus(){focus=this;},closest(q){if(q==='button'||q==='.game')return this;},
      before(b){controls.reveal=b;},insertBefore(b){controls.hint=b;},querySelector:el,
      querySelectorAll:()=>[]};
  }
  const levels=[button(),button(),button()];
  const app={querySelector:el,querySelectorAll:q=>q==='.level'?levels:[]};
  const modal=button();
  modal.showModal=()=>{assert(!modal.open);modal.open=true;el('.secondary').focus();};
  function close(value='stay'){
    assert(modal.open);
    modal.returnValue=value;
    modal.open=false;
    levels[other].focus();
    modal.onclose();
  }
  function press(b,timeStamp,x=60){
    let cancelled=false;
    const e={target:b,detail:timeStamp===undefined?0:1,clientX:x,clientY:120,timeStamp,
      preventDefault(){cancelled=true;},stopPropagation(){}};
    b.focus();
    if(modal.open){
      modal.onclick?.(e);
      if(!cancelled)close(b===el('.primary')?'change':'stay');
    }else b.onclick(e);
  }
  function play(next,rows){
    if(rows){practice=rows;api.bindLevels(next);}
    else starts.push(next);
  }
  const api=load({app,changeLevel:modal,document:{createElement:button},render(){},
    playGame:play,playCourse:play,openLessonPage(){}});
  const run={item:{id,subject:id==='count'},age,level,mission:{result:()=>''},
    review:new Set(),count:0,target:3,started:false};
  const board={next:{hidden:true,parentElement:button()},area:button()};
  const other=(level+1)%3;
  api.bindLevels(run);
  return {api,run,board,modal,el,levels,starts,other,press,close,
    practice:()=>practice,focus:()=>focus};
}

test('first hint survives changing difficulty and cancelling, even after hiding it',()=>{
  for(const age of [0,1,2])for(const level of [0,1,2])for(const id of ['count','scene','phrase','build']){
    const {api,run,board,levels,other,press,el,modal,starts,close}=fixture(id,age,level);
    const row={answer:1,choices:[1,2],ask:'count',prompt:'몇 개일까요?',hint:'하나씩 세어요.'};
    if(id==='count'){
      el('.explain').hidden=true;
      api.firstClue(run,row,board);
      press(el('.clue'));
      assert(!el('.explain').hidden);
      press(el('.clue'));
      assert(el('.explain').hidden);
    }
    else {api.bindLessonPage(board,row,run);press(el('hint'));}
    press(levels[other]);
    assert.equal(starts.length,0);
    assert(modal.open);
    close();
    assert.deepEqual([...run.review],[row]);
    assert.equal(run.count,0);
    press(levels[other]);press(el('.primary'));
    assert.deepEqual(starts.map(r=>[r.item.id,r.age,r.level]),[[id,age,other]]);
  }
});

test('a selected review is protected before its first answer',()=>{
  for(const id of ['count','scene','phrase','build']){
    const f=fixture(id,1,0);
    const row={answer:1,choices:[1,2]};
    f.run.review.add(row);
    f.api.finishActivity(f.run);
    f.press(f.el('.revisit'));
    f.press(f.levels[2]);
    assert(f.modal.open);
    f.close();
    assert.equal(f.starts.length,0);
    assert.equal(f.practice().length,1);
    assert.equal(f.practice()[0].answer,1);
  }
});

test('only looking at a hidden model before solving adds this sentence, once',()=>{
  for(const solved of [false,true]){
    const f=fixture('build',1,2);
    const row={pieces:['봄이','와요']};
    f.board.next.hidden=!solved;
    f.api.buildSentence(row,f.board,f.run,[]);
    assert.equal(f.run.review.size,0);
    for(let i=0;i<3;i++)f.press(f.el('reveal'));
    assert.deepEqual([...f.run.review],solved?[]:[row]);
  }
});

test('a tap burst cannot approve a reset, but a fresh press can',()=>{
  const f=fixture('count',0,0);
  f.run.started=true;
  f.press(f.levels[2],100);
  for(const t of [240,500,849]){
    f.press(f.el('.primary'),t);
    assert(f.modal.open);
    assert.equal(f.focus(),f.el('.secondary'));
    assert.equal(f.starts.length,0);
  }
  f.press(f.el('.primary'),1199);
  assert.equal(f.starts.length,1);
  const g=fixture('count',1,1);
  g.run.started=true;
  g.press(g.levels[2],100);
  g.press(g.el('.primary'),150,110);
  assert.equal(g.starts.length,1);
});

test('held Enter does not cycle the dialog and untouched levels stay immediate',()=>{
  const f=fixture('phrase',2,1);
  f.press(f.levels[1]);
  assert.equal(f.starts.length,0);
  f.press(f.levels[2]);
  assert.equal(f.starts.length,1);
  f.run.started=true;
  f.press(f.levels[2]);
  for(const target of [f.modal,f.levels[2]])for(const repeat of [true,false]){
    let prevented=false;
    target.onkeydown?.({key:'Enter',repeat,preventDefault(){prevented=true;}});
    assert.equal(prevented,repeat);
  }
  f.press(f.el('.secondary'));
  assert.equal(f.starts.length,1);
});
