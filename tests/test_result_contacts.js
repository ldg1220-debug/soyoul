// Exercise the app's actual handlers with overlapping controls. No browser
// layout or audio is simulated here. See test_sequence.py for real Enter input.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
function part(file, from, to) {
  const source = fs.readFileSync('prototype/'+file+'.js','utf8');
  const start = source.indexOf(from);
  const end = to ? source.indexOf(to,start) : source.length;
  assert(start>=0 && end>start);
  return source.slice(start,end);
}
const load = Function('env', `
  const {app,document,render,readBook,playCourse,reward,showHome}=env;
  const courses=[{id:'sums'}], stars=new Set(), filters={mode:'learn'};
  const noop=()=>'', icon=noop,listen=noop,speak=noop,attachTutorial=noop,
    lineRow=noop,opened=noop,subjectIdea=noop,familyNote=noop,setScreen=noop,
    queueAward=noop,updateAlbum=noop,artCell=()=>({}),levelKey='stars';
  const storyContent=()=>({pages:Array(12).fill('scene'),audioKey:'race'});
  const playIdeas={sequence:'story'},playGame=run=>playSequence(run);
  ${part('talk','function replacementTapGuard','// The follow-up')}
  ${part('games','function shuffled','function utterance')}
  ${part('games','function bindQuestionAdvance','function findMatch')}
  ${part('levels','const levelNames','const activities')}
  ${part('levels','const starId','const changeLevel')}
  ${part('levels','const missions','function openCollection')}
  ${part('study','function spreadChoices','function courseQuestions')}
  ${part('sequence','let sequenceRounds')}
  const rangeOf=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
  return {playSequence,finishActivity,bindQuestionAdvance,missions,stars};
`);

function fixture(){
  let nodes, screen, focus, rewards=0, reads=0, exits=0, practice;
  const el=s=>nodes[s]??=control();
  function control(){
    return {
      isConnected:true, classList:{add(){},remove(){}},
      addEventListener(type,handler){this[type]=handler;},
      closest(s){return s==='button'?this:screen;},
      focus(){focus=this;},scrollIntoView(){},setAttribute(){},append(){},
      querySelector:s=>s.includes(':not([hidden])')?(el('.advance').hidden?null:el('.advance')):el(s),
      after(b){for(const name of b.className.split(' '))nodes['.'+name]=b;}
    };
  }
  function render(html){
    for(const b of Object.values(nodes||{}))b.isConnected=false;
    nodes={};
    screen=el('.game');
    nodes['.sequence-game']=nodes['.activity-result']=screen;
    nodes.cards=Array.from(html.matchAll(/data-page="(\d+)"/g),m=>Object.assign(control(),{page:+m[1]}));
    el('.advance').hidden=el('.play-scenes').hidden=true;
    el('h1').focus();
  }
  const api=load({
    app:{querySelector:el,querySelectorAll:s=>s==='.order-pick'?nodes.cards:[]},
    document:{createElement:control},render,
    readBook(){reads++;},reward(){rewards++;return '';},showHome(){exits++;},
    playCourse(run,rows){
      practice={run,rows};
      render('');
      api.bindQuestionAdvance(run,screen,el('.advance'));
      el('.answer').onclick=()=>run.count++;
    }
  });
  function tap(b,timeStamp){
    let stopped=false;
    b.focus();
    screen.click?.({target:b,timeStamp,detail:1,clientX:90,clientY:160,stopPropagation(){stopped=true;}});
    if(!stopped)b.onclick();
  }
  function enter(repeat){
    let prevented=false;
    const e={key:'Enter',repeat,target:focus,preventDefault(){prevented=true;}};
    focus.onkeydown?.(e);
    screen.keydown?.(e);
    if(!prevented)focus.onclick();
  }
  function sequence(level){
    api.playSequence({item:{id:'sequence',story:{},expanded:true},level,age:level,
      mission:api.missions.sequence,count:0,target:level+2});
    return [...nodes.cards].sort((a,b)=>a.page-b.page);
  }
  return {api,sequence,tap,enter,el,render,stats:()=>({focus,rewards,reads,exits,practice})};
}

test('holding Enter on the last picture waits for a new press to watch',()=>{
  for(const level of [0,1,2]){
    const {sequence,enter,stats,el}=fixture();
    for(const b of sequence(level)){b.focus();enter(false);}
    assert.equal(stats().focus,el('.play-scenes'));
    enter(true);
    assert.equal(stats().reads,0);
    enter(false);
    assert.equal(stats().reads,1);
  }
});

test('finish, replay and exit need separate contacts, including after a long burst',()=>{
  for(const action of ['.same-scenes','.again','.harder','.more']){
    const {sequence,tap,el,stats,api}=fixture();
    const cards=sequence(1);
    const layout=el('cards').map(b=>b.page);
    cards.forEach((b,i)=>tap(b,100*i));
    assert.equal(api.stars.size,1);
    tap(el('.advance'),300);
    assert.equal(stats().rewards,0);
    tap(el('.advance'),650);
    const heading=el('h1');
    for(const t of [740,980,1329]){
      tap(el(action),t);
      assert.equal(stats().focus,heading);
      assert.equal(stats().exits,0);
      assert.equal(stats().rewards,1);
    }
    tap(el(action),1679);
    if(action==='.more')assert.equal(stats().exits,1);
    else {
      const next=el('cards');
      assert.equal(next.length,action==='.harder'?4:3);
      if(action==='.same-scenes')assert.deepEqual(next.map(b=>b.page),layout);
      tap([...next].sort((a,b)=>a.page-b.page)[0],1720);
      assert(!next.some(b=>b.disabled));
    }
    assert.equal(stats().rewards,1);
  }
});

test('review keeps the question and cannot grade the tap that opened it',()=>{
  const {api,el,render,tap,stats}=fixture();
  const row={answer:3,choices:[2,3,4]};
  const run={item:{id:'sums',subject:true},level:0,age:0,mission:api.missions.sums,
    review:new Set([row]),target:3,count:3,won:true};
  render('');
  api.bindQuestionAdvance(run,el('.game'),el('.advance'));
  el('.advance').onclick=()=>api.finishActivity(run);
  tap(el('.advance'),100);
  tap(el('.revisit'),500);
  const {rows,run:again}=stats().practice;
  assert.equal(rows.length,1);
  assert.equal(rows[0].answer,3);
  for(const t of [550,800,1149]){
    tap(el('.answer'),t);
    assert.equal(again.count,0);
    assert.equal(stats().focus,el('h1'));
  }
  tap(el('.answer'),1499);
  assert.equal(again.count,1);
  assert.equal(stats().rewards,1);
});

test('web loader forwards the guard on replay without changing reef mode',()=>{
  const source=fs.readFileSync('tools/web_build.mjs','utf8');
  const wrapper=source.slice(source.indexOf('function startActivity(item,'),source.indexOf('\n`;',source.indexOf('function startActivity(item,')));
  const calls=[];
  const start=Function('loadGame','beginActivity',wrapper+'\nreturn startActivity;')(
    (_,go)=>go(),(...args)=>calls.push(args));
  const story={id:'sequence'}, reef={id:'bubbles'}, guard=()=>{};
  start(story,1,2,false,guard);
  start(reef,2,2,true);
  assert.deepEqual(calls,[[story,1,2,false,guard],[reef,2,2,true]]);
});
