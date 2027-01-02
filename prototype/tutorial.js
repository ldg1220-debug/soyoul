// Rehearse one action at a time in a separate dialog. Only an explicit start
// from a menu tutorial or cover rehearsal can enter a real activity. No scores or answer history.
const tutorial = document.querySelector('#tutorial');

function tutorialButton() {
  return `<button class="pill try-how" aria-haspopup="dialog">${icon('tap')}따라 해 보기</button>`;
}

function attachTutorial(kind, details) {
  const title = app.querySelector('h1');
  const bar = document.createElement('div');
  bar.className = 'how-heading';
  title.before(bar);
  // Moving the heading with append() clears the focus set by render().
  if(bar.moveBefore)bar.moveBefore(title,null);
  else {
    const focused=document.activeElement===title;
    bar.append(title);
    if(focused)title.focus({preventScroll:true});
  }
  bar.insertAdjacentHTML('beforeend',tutorialButton());
  bar.querySelector('button').onclick = ()=>openTutorial(kind,details);
}

function openTutorial(kind, details) {
  pauseReader();
  stopAudio();
  pauseArcade();
  document.body.classList.add('resting');
  const board = tutorial.querySelector('.demo-board');
  const actions = tutorial.querySelector('.demo-actions');
  const topic = tutorial.querySelector('.demo-topic');
  const prompt = tutorial.querySelector('.demo-line p');
  const replay = tutorial.querySelector('.listen');
  const {age} = filters;
  const little = age==='little';
  let start;
  const source=kind==='cover'?details.button.parentElement.querySelector('.rehearse'):app.querySelector('.try-how');
  function leave() {
    stopAudio();
    board.querySelector('.reef-demo')?.dispatchEvent(new Event('interrupt'));
    tutorial.close();
    prompt.replaceChildren();
    document.body.classList.remove('resting');
    board.replaceChildren();
    actions.replaceChildren();
    syncReaderEffects();
    restoreControl(source);
  }
  tutorial.oncancel = event=>{ event.preventDefault(); leave(); };
  tutorial.querySelector('.close-how').onclick = leave;
  tutorial.showModal();

  // Each outlined target is usable with tap, Enter or Space. No timers.
  function target(html, value=0, label='') {
    return `<button data-pick="${value}" ${label?`aria-label="${label}"`:''}>${html}</button>`;
  }
  function stage(line, content, next, clips=[], description="") {
    stopAudio();
    const how = 'how-'+line;
    prompt.textContent = line.startsWith('reef-') ? reefLines[line] : line.startsWith('juice-') ? juiceLines[line] : tutorialLines[line] ?? littleLines[line] ?? courseLines[line] ?? shoreLines[line] ?? arcadeLines[line] ?? boardLines[line] ?? forestLines[line] ?? notebookLines[line] ?? leafLines[line] ?? walletLines[line] ?? expressLines[line];
    if(description){
      const detail=document.createElement('span');
      detail.className='reef-announcement';
      detail.textContent=' '+description;
      prompt.append(detail);
    }
    const lines = [tutorialLines[line]?how:line,...clips];
    replay.innerHTML = icon('sound');
    replay.onclick = ()=>speak(lines,replay);
    board.innerHTML = content;
    actions.replaceChildren();
    board.querySelectorAll('[data-pick]').forEach(button=>{
      button.onclick = ()=>next(button.dataset.pick);
    });
    tutorial.scrollTop = 0;
    prompt.focus({preventScroll:true});
    speak(lines);
  }
  function done(content, line='done', clips=[], description='') {
    stage(line,content,null,clips,description);
    actions.innerHTML = `<button class="pill repeat-demo">${icon('replay')}한 번 더</button>
      <button class="primary use-demo">${start?'직접 해 보기':'돌아가기'}${icon('next')}</button>`;
    actions.querySelector('.repeat-demo').onclick = restart;
    actions.querySelector('.use-demo').onclick = ()=>{ leave(); if (start) start(); };
  }
  function restart() {
    start = null;
    topic.textContent = kind==='menu' ? '메뉴 고르기' : app.querySelector('h1').textContent;
    if (kind==='cover') {
      const {entry,button}=details;
      topic.textContent=entry.title;
      start=()=>entry.launch(button);
      sample(...entry.demo());
    } else if (kind==='menu') {
      stage('menu',`<div class="demo-modes">${Object.entries(modes).map(([id,label])=>
        target(icon(id)+label,id)).join('')}</div>`, menuExample);
    } else sample(kind,details);
  }
  function menuExample(mode) {
    let item, cover, run, type, data;
    if (little) {
      item = littleMenu[mode][mode==='chat'?1:0];
      cover = littleCover(item);
      type = item.id;
      data = item;
      run = ()=>playLittle(item);
    } else if (mode==='tale') {
      item = book;
      cover = pondPicture(0);
      type = 'reader';
      data = {story:book,expanded:true};
      run = ()=>readBook(age);
    } else if (mode==='chat') {
      item = {title:'오리와 거북이'};
      cover = pondPicture(3);
      type = 'roleplay';
      data = {age,role:0};
      run = ()=>pondConversation(age);
    } else {
      item = mode==='fun' ? playground[age][0] :
        games.find(game=>filters.support==='both' || game.mode===filters.support);
      type = item.id;
      cover = item.subject || mode==='fun' ? artwork(item) : picture(item);
      run = ()=>startActivity(item,age,age);
    }
    topic.textContent = modes[mode]+' · '+item.title;
    start = ()=>{
      filters.mode = mode;
      if (mode==='tale') filters.shelf = 'picks';
      run();
    };
    stage('card',target(cover+item.title),()=>sample(type,data));
  }

  const pair = (a,b)=>`<div class="demo-row">${a}${b}</div>`;
  const image = id=>`<span class="demo-image">${studyImage(id)}</span>`;
  const symbol = value=>`<span class="demo-symbol">${value}</span>`;
  const chip = text=>`<span class="demo-chip">${text}</span>`;
  function sample(id, data) {
    if(id==='clouds'){
      const scene=(face,n)=>`<div class="cloud-demo">${face}${cloudPlant(0,n)}</div>`;
      return stage('clouds-ask',scene(target(cloudFace(0),0,'하트 구름'),0),()=>
        done(scene(cloudFace(0),1),'clouds-bloom'));
    }
    if(id==='reef')return reefDemo(data,stage,done,target,board);
    if(id==='juice')return juiceDemo(stage,done);
    if(id==='messages'){
      const cards=messageCards.slice(0,4);
      const list=cards.map(([cue,label],i)=>target(forestCue(cue)+label,i)).join('');
      // Choosing a message never speaks on the child's behalf.
      return stage('express-how',`<div class="demo-answers">${list}</div>`,i=>{
        const [cue,label]=cards[i];
        done(`<div class="message-sample">${forestCue(cue)}${label}</div>`);
      });
    }
    if(id==='wallet'){
      const change=data===2;
      const intro=change?'wallet-change':data?'wallet-shop':'wallet-coins';
      const price=change?'물건값 900원 · 낸 돈 1,000원':'물건값 200원';
      const coin=target('<span class="sample-coin">100원</span>');
      const total=n=>image(9)+price+`<b>${change?'거스름돈':'모은 돈'} ${n}원</b>`;
      const finish=()=>done(total(change?100:200),'wallet-enough');
      return stage(intro,total(0)+coin,change?finish:()=>stage(intro,total(100)+coin,finish,['wallet-100']),
        change?['wallet-price',priceClip(900),'wallet-paid',priceClip(1000)]:['wallet-price',priceClip(200)]);
    }
    if(id==='table') return stage('table-pick',target('2단'),()=>stage('choose',target('2 × 3'),()=>done('2 × 3 = 6','done',['fact-2-3'])));
    if(id==='post')return postExample(data,stage,done);
    if(id==='abcBoard') return stage('abc-pick',target('A a'),()=>done(image(0)+'apple','done',['alphabet-0','english-0']));
    if (id==='journey') {
      return stage('shore-spot',pondPicture(1)+target('＋',0,'동그라미'),()=>{
        stage('shore-pick',pair(target(pondPicture(5)+'연못',5),target(pondPicture(7)+'꽃밭',7)),
          page=>done(pondPicture(Number(page))),['spot-duck']);
      },['shore-skip']);
    }
    if (id==='sketch') {
      if(data?.stars) return rehearseStars(data,stage,target,done);
      if (data==='free') return stage('draw-color',pair(target(symbol('🟠'),0,'주황'),target(symbol('🔵'),1,'파랑')),
        i=>stage('draw-demo',target('빈 종이'),()=>done(symbol(i==='0'?'🟠':'🔵'))));
      return stage('paper-look',target(demoStroke(data,false),0,sketchLabel(data.id)+' 한 획 그리기'),
        ()=>done(demoStroke(data,true),'paper-try'));
    }
    if (id==='reader' || data?.pages) {
      const panel = index=>data.pages ? littlePage(data,index) : chapterPicture(data.story,index,data.expanded);
      return stage('next',panel(0)+target('다음'+icon('next')),()=>{
        done(panel(1),'page');
        if (data.pages) return;
        const extra = document.createElement('button');
        extra.className='demo-chapters';
        extra.innerHTML=icon('all')+'그림 목차 연습';
        extra.onclick=()=>stage('leaf-find',panel(1)+target(icon('all')+'그림 목차'),()=>{
          const {pages}=storyContent(data.story,age,data.expanded);
          const choices=[0,1,2].map(i=>target(panel(i)+(i+1),i,`${i+1}장. ${pages[i]}`));
          stage('leaf-pick',`<div class="practice-pages">${choices.join('')}</div>`,i=>done(panel(Number(i)),'page'));
        });
        board.append(extra);
      });
    }
    if (id==='pond-hub') return stage('card',target(boatCover()+'종이배 띄우기'),()=>sample('boats'));
    if (id==='order-picker') return stage('card',target(pondPicture(0)+book.title),()=>sample('sequence'));
    if(id==='forest') {
      const {story,step,before}=data;
      const [question,options]=story[step];
      const key='forest-'+story.id+'-'+step;
      const choices=options.map(([cue,text],i)=>target(forestCue(cue)+text,i)).join('');
      return stage('forest-guide',forestPicture(story,before,true)+question+'<div class="demo-answers">'+choices+'</div>',i=>{
        const [,me,reply,pose]=options[i];
        done(forestPicture(story,pose,true)+`<div class="demo-me"><b>토리</b>${me}</div>
          <div class="demo-friend"><b>보리</b>${reply}</div>`,'reply',[key+'-'+i,key+'-'+i+'-bear']);
      },[key+'-bear']);
    }
    if (id==='roleplay' || id==='conversation' || data?.options) return talk(id,data);
    if (id==='bloom' || id==='cake') return decorationExample(id,stage,done);
    if (id==='pixels' || id==='boats') return decorate(id);
    if (id==='bubbles') return stage('bubble',target(`<span class="demo-bubble">${oceanArt(0)}</span>`,0,'고래 방울'),
      ()=>done(oceanArt(0),'whale'));
    if (id==='rocket') {
      const star = i=>target(icon('star'),i,i?'오른쪽 별':'왼쪽 별');
      const stars = pair(star(0),star(1));
      stage('star',stars,side=>{
        const ship = skyShip();
        stage('link',side==='0'?pair(ship,star(1)):pair(star(0),ship),
          ()=>done(pair(icon('star')+' ━ ',icon('star')),'path'));
      });
      return;
    }
    if (id==='voyage') {
      return stage('arc-launch',target('출발'),()=>stage('voyage-walk',target('▶',0,'오른쪽'),
        ()=>stage('voyage-jump',target('점프'),()=>done(image(7)))));
    }
    if (id==='bounce') {
      const field = step=>`<div class="demo-bricks step-${step}">
        <span></span><span></span><span></span><i></i><b></b>
        ${step===1?target('↓',0,'공 아래'):''}</div>`;
      return stage('launch',field(0)+target('출발'),
        ()=>stage('move',field(1),()=>done(field(2),'hit')));
    }
    if (id==='fruit'||id==='peek') return picnicDemo(id==='fruit',board,stage,done);
    if (id==='meet') return stage('duck',target(image(11)),()=>done(image(11)+'오리','done',['word-0-11']));
    if (id==='pairs') {
      const back = i=>target(symbol('?'),i,i?'오른쪽 카드 뒤집기':'왼쪽 카드 뒤집기');
      const cat = image(4);
      return stage('flip',pair(back(0),back(1)),side=>
        stage('match',side==='0'?pair(cat,back(1)):pair(back(0),cat),()=>done(pair(cat,cat),'pair')));
    }
    if (id==='sequence') {
      const seed = symbol('🌱')+'새싹';
      const flower = image(3)+'꽃';
      return stage('first',pair(target(seed),chip(flower)),
        ()=>stage('after',pair(chip(seed),target(flower)),()=>done(pair(chip(seed),chip(flower)),'grow')));
    }
    if (id==='scene') return stage('greet',target(picture(stories[0])),()=>done(picture(stories[0])));
    if (id==='phrase') return stage('hello',picture(stories[0])+target('안녕!'),()=>done(picture(stories[0])+'안녕!','done',['hello-0-0']));
    if (id==='letters') {
      const room=Number.isInteger(age)?age:0;
      const level=Number(app.querySelector('.game-letters .level[aria-pressed=true]')?.dataset.level??room);
      const entry=pictureWords[room].find(r=>r.word===['군밤','자석','로켓'][room]);
      const char=entry.word[1], part=decompose(char)[level];
      const audio='letter-'+(consonants+vowels).indexOf(part);
      const model=pair(image(entry.image),`<div class="focus-word">${entry.word[0]}<mark>${char}</mark></div>`);
      const detail=`<div class="sample-lens">${letterDiagram(char,level)}</div>`;
      const answer=['첫 자음','모음','받침'][level]+' '+part;
      const row={label:entry.word,focusIndex:1,focusLabel:entry.word+' 중 두 번째 글자 '+char,intro:[entry.sound]};
      const example=pair(image(entry.image),syllableStrip(row));
      stage('hint',example+soundWordButton()+target(icon('help')+'힌트 보기'),()=>
        stage('choose',model+pair(detail,target(answer)),()=>
          done(model+pair(detail,chip(part)),'done',[audio,entry.sound]),[audio]),[entry.sound]);
      return bindSyllableStrip(board,row);
    }
    if (id==='train') {
      const model=image(6);
      function load(index) {
        const word='나비';
        const seats=[...word].map((c,i)=>`<span class="${i<index?'filled':''}">${c}</span>`);
        const train=`<div class="carriages" role="group" aria-label="낱말 기차">${seats.join('')}</div>`;
        if(index===word.length)return done(model+train,'done',['word-0-6']);
        const next=word[index];
        stage(index?'last':'ask-load',model+train+pair(index?target('비'):chip('비'),index?chip('나'):target('나')),
          ()=>load(index+1),[syllableClips([next])[next]]);
        bindCarriages(board,board.querySelectorAll('[data-pick]'));
      }
      return load(0);
    }
    if (id==='build') {
      const model=picture(stories[1]);
      return stage('piece',model+pair(target('같이'),chip('놀자!')),()=>
        stage('last',model+pair(chip('같이'),target('놀자!')),()=>done(model+'같이 놀자!')));
    }
    if (id==='count' || id==='few' || id==='picnic') {
      const fruit=id==='picnic';
      const object=image(fruit?0:7);
      const pick=i=>target(object,i,(i?'오른쪽 ':'왼쪽 ')+(fruit?'사과':'별'));
      return stage('count',pair(pick(0),pick(1)),side=>
        stage('count',side==='0'?pair(chip('1'),pick(1)):pair(pick(0),chip('1')),()=>{
          if (id==='few') done(side==='0'?pair(chip('1'),chip('2')):pair(chip('2'),chip('1')),'done',['count-2']);
          else stage('two',pair(object,object)+target('2'),()=>done(pair(object,object)+'2'));
        },['count-1']));
    }
    if(id==='compare'){
      const room=Number.isInteger(age)?age:0;
      const level=Number(app.querySelector('.game-compare .level[aria-pressed=true]')?.dataset.level??room);
      const values=[[2,3],[12,13],[32,31]][level];
      const trays=comparisonTrays(values,room,level);
      const ask=level===2?'ask-less':'ask-more';
      const [a,b]=values;
      const mark=n=>{
        if(level && n)markCompared(board,'tens',Math.floor(a/10),false);
        if(!level || n===2)markCompared(board,'ones',level?Math.min(a,b)%10:n,n===2);
      };
      function practice(n){
        if(n===2){
          stage(ask,trays+pair(chip(a),target(b)),()=>{
            done(trays+chip(b),'done',['num-'+b]);
            mark(2);
          },values.map(v=>'num-'+v));
        }else{
          const label=level?(n?'낱개 비교':'묶음 비교'):'하나씩 짝짓기';
          stage(level?'hint-compare':'hint-one',trays+target(icon('tap')+label),()=>practice(n+1));
        }
        mark(n);
      }
      return practice(0);
    }
    // Short worked examples. Inactive examples are never scored as mistakes.
    const [model,answer] = {
      times:[pair('<span class="apple-set">'+image(0)+image(0)+'</span>','<span class="apple-set">'+image(0)+image(0)+'</span>')+'2 × 2','4'],
      shareMath:['사과 6개를 두 접시에 똑같이 나누면?','3개씩'],
      reading:['토끼가 당근을 먹어요. 누가 먹나요?','토끼'],
      talkEn:['Hello!','Hi!'],
      names:[image(0),'사과'],
      usage:[image(4)+'고양이는 어떤 친구일까요?','동물'],
      pondWords:[pondPicture(2)+'노란 친구는 누구일까요?','오리'],
      sums:[pair(image(0),image(0))+'1 + 1','2'],
      quiz:[symbol('🔺')+'어떤 모양일까요?','삼각형'],
      problem:['사과 한 개에 한 개를 더하면?', '2개'], abc:[symbol('A')+'작은 글자 찾기','a'],
    }[id];
    const why = !!reviewBank[id] || !!readingSets[id];
    stage(why?'explain':'hint',model+target(icon('help')+(why?'풀이 보기':'힌트 보기')),()=>
      stage('choose',model+target(answer),()=>done(model+chip(answer))));
  }
  function decorate(id) {
    const boat = id==='boats';
    const choices = boat ? papers.slice(0,3).map((_,i)=>paperBoat(i)) :
      drawingInks.slice(0,3).map(v=>`<span class="demo-color" style="background:${v}">${inkSigns[drawingInks.indexOf(v)]}</span>`);
    const names = boat ? papers.map(p=>p[0]) : ['빨강','주황','노랑'];
    const field = inside=>`<div class="demo-place demo-${id}">${inside}</div>`;
    const line = boat?'paper':'color';
    stage(line,`<div class="demo-row">${choices.map((item,i)=>target(item,i,names[i])).join('')}</div>`,index=>{
      const selected = choices[index];
      stage(boat?'water':'space',selected+field(target('+',0,boat?'빈 물결':'빈칸')),
        ()=>done(field(selected),boat?'sail':'done'));
    });
  }
  function talk(id,data) {
    const roleplay = id==='roleplay';
    const role = roleplay ? data.role : 0;
    const child = data.options;
    const young = roleplay && data.age==='little';
    const group = roleplay && !young ? data.age : 0;
    const [friend,question,page,...answers] = pondTalk[group][role];
    let voice, intro, choices;
    if (roleplay) {
      voice = 'pond-talk-'+group+'-'+role;
      intro = pondPicture(page)+question;
      choices = answers.slice(0,young?2:3).map(([label,reply,frame],i)=>({
        label:pondCue(group,role,i)+label, me:label, reply, art:pondPicture(frame),
        lines:[voice+'-'+i,voice+'-'+i+'-reply'],
      }));
    } else if (child) {
      voice = id+'-ask';
      intro = data.prompt;
      choices = child.map(([art,label,reply],i)=>({label:image(art)+label, me:label, reply,
        art:image(art),lines:[id+'-pick-'+i,id+'-reply-'+i]}));
    } else {
      const {story,step,art}=data;
      const turn=story.turns[step];
      voice = story.id+'-'+step;
      intro = art+turn.question;
      choices = turn.choices.map(([label,reply],i)=>({
        label:forestCue(turn.cues[i])+label,me:label,reply,art:talkPicture(story,step,i),
        lines:[voice+'-'+i,voice+'-'+i+'-friend']}));
    }
    stage('say',intro+`<div class="demo-answers">${choices.map((answer,i)=>target(answer.label,i)).join('')}</div>`,index=>{
      const {art,me,reply,lines} = choices[index];
      const result = art+`<div class="demo-me"><b>나</b>${me}</div>
        <div class="demo-friend"><b>${roleplay?friend:'친구'}</b>${reply}</div>`;
      done(result,'reply',lines);
      if (roleplay && !young && role===0) {
        board.insertAdjacentHTML('beforeend',target(icon('chat')+'이번엔 오리 역할'));
        board.querySelector('[data-pick]').onclick=()=>
          done(pondPicture(5)+'내가 오리, 친구는 거북이','switch');
      }
    },[voice]);
  }
  restart();
}
