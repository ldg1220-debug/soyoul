// A child chooses when to turn a page. Nothing is written to the device.
const chooserLines={
  'choose-pair':'그림을 두 개씩 볼 수 있어요. 소리 버튼으로 제목을 듣고, 하고 싶은 그림을 눌러요.',
  'choose-all':'한꺼번에 볼 수 있어요.',
  'choose-post':'알파벳 우체국.',
  'choose-grid':'그림을 골라 봐요. 한 번 더 누르면 시작해요.',
  'choose-cards':'내 마음 카드.',
  'choose-forest':'숲속 친구 극장.',
  'choose-pond':'연못 놀이터.',
  'choose-talk':'오리와 거북이의 역할놀이.',
  'choose-table':'구구단 판.',
  'choose-abc':'알파벳 판.',
  'choose-market':'가게 놀이.',
  'choose-write':'그림 낱말 쓰기.',
  'choose-korean':'한글 따라 쓰기.',
  'choose-numbers':'숫자 따라 쓰기.',
};
const chooser = {paired:false, page:0, context:'', returnTo:null};

function chooserSwitch(){
  const name=chooser.paired?'한꺼번에':'두 개씩';
  const two='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="2"><rect x="1.5" y="4" width="9" height="16" rx="2"/><rect x="13.5" y="4" width="9" height="16" rx="2"/></svg>';
  return `<button class="pill change-shelf" aria-controls="choices" aria-label="${name} 보기">
    ${chooser.paired?icon('all'):two}${name}<span>보기</span></button>`;
}

function bindCardGroups(groups){
  app.querySelectorAll('.group').forEach((group,i)=>{
    const trigger=group.querySelector('.find-grid');
    if(trigger){
      const entries=groups[i].map(item=>({title:item.title,art:()=>itemCover(item)}));
      const buttons=group.querySelectorAll('.card');
      trigger.onclick=()=>openGrid(trigger,entries,j=>locateChoice(buttons[j]));
    }
    pinLabel(group);
  });
}

function bindChooser(collections){
  bindCardGroups(collections.map(([items])=>items));
  app.querySelector('.change-shelf').onclick=()=>{
    chooser.paired=!chooser.paired;
    chooser.page=0;
    showHome(false);
    window.scrollTo(0,0);
    app.querySelector('.change-shelf').focus({preventScroll:true});
    speak([chooser.paired?'choose-pair':'choose-all']);
  };
}

function launchChoice(item){
  const {age,shelf}=filters;
  if(age==='little') playLittle(item);
  else if(item.origin || item===book) readBook(age,item,shelf!=='short' && !!pictureBooks[item.id]);
  else if(item.id==='sequence') chooseSequenceBook(age);
  else if(item.mode) startActivity(item,age,age);
  else practice(item);
}

function itemCover(item){
  if(filters.age==='little')return littleCover(item);
  return item.mode==='fun' || item.subject || item.origin ? artwork(item) : picture(item);
}

// Map the cover to the same practice used within the activity. Starting a
// sample must not draw questions, advance the forest story or mark a visit.
function choiceDemo(item){
  if(filters.age==='little')return [item.id,item];
  if(item.origin || item===book)return ['reader',{story:item,expanded:filters.shelf!=='short' && !!pictureBooks[item.id]}];
  if(!item.mode)return ['conversation',{story:item,step:0,art:picture(item)}];
  return [item.id==='sequence'?'order-picker':item.id];
}

function paperDemo(id,word=false){
  const strokes=word?letterPlan(id).flatMap(part=>part.paths):sketchPaths[id];
  return ['sketch',{id,strokes,sheet:{marks:[],progress:0},width:word&&/[가-힣]/.test(id)?8:12}];
}

function pairedItems(items){
  const {mode,age,support,shelf}=filters;
  const little=age==='little';
  const regular=items.map(item=>({
    id:item.id,title:item.title,art:()=>itemCover(item),
    hint:item.origin||item===book?(shelf==='short'?'짧게 · 4장':'그림책 · 12장'):item.detail?.[age]||item.action,
    launch:()=>launchChoice(item), demo:()=>choiceDemo(item)
  }));
  const more=[];
  function add(id,title,art,launch,demo,hint='',line=id){
    more.push({id,title,art,launch,demo,hint,line});
  }
  const badge=(content,tone='mint')=>`<span class="cover-badge ${tone}">${content}</span>`;
  if(mode==='fun'){
    if(little)add('clouds','구름 톡톡',()=>badge(cloudFace(0),'cloud-cover'),playClouds,()=>['clouds'],'꽃을 피워요');
    const theme=little?0:age+1;
    add('juice','별빛 주스 가게',()=>juiceCover(theme),()=>openJuice(age),()=>['juice'],
      ['함께 만들기','과일 섞기','친구의 주문','기억 놀이'][theme]);
  }
  if(mode==='fun' && !little){
    const sea=reefGames[age];
    add(sea.intro,sea.title,()=>badge(reefCover(age),'reef-cover reef-tone-'+age),
      ()=>startActivity(activities.find(item=>item.id==='bubbles'),age,age,true),
      ()=>['reef',age],sea.short);
    add('voyage',voyage.title,()=>`<img alt="" class="island-cover" src="${coverCache[age] ||= arcadeCover(age)}">`,
      ()=>startActivity(voyage,age,age),()=>['voyage'],'모험 놀이');
    add('choose-pond','연못 놀이터',()=>pondPicture([1,10,11][age]),()=>openPond(age),()=>['pond-hub']);
  }
  if(mode==='tale' && (little||shelf==='picks')){
    add('shore-title',shoreLines['shore-title'],()=>pondPicture(10),(_,e)=>startShore(age,undefined,e),()=>['journey'],'내가 고르는 동화');
  }
  if(mode==='chat'){
    add('choose-cards','내 마음 카드',()=>badge(forestCue('heart'),'rose'),openMessages,()=>['messages'],'그림으로 말해요');
    const index=nextForestScene.get(age)||0;
    const story=forestStories[age][index];
    add('choose-forest','숲속 친구 극장',()=>forestPicture(story,'',true),()=>visitForest(age,index),
      ()=>['forest',{story,step:'start',before:''}],story.title,'choose-forest forest-'+story.id);
    if(!little)add('choose-talk','오리와 거북이',()=>pondPicture([3,6,5][age]),()=>pondConversation(age),
      ()=>['roleplay',{age,role:0}],'역할놀이');
  }
  if(mode==='learn'){
    const subject=id=>!little && (support==='both'||support===id);
    if(subject('math')){
      add('choose-table','구구단 판',()=>badge([2,5,7][age]+' × 3','sky'),()=>openLearningBoard('table',age),()=>['table']);
      add('choose-market','가게 놀이',()=>badge(purseArt(),'gold'),button=>openWallet(button,age),()=>['wallet',age],stalls[age].name);
    }
    if(subject('english')){
      add('choose-abc','알파벳 판',()=>badge('A a','lilac'),()=>openLearningBoard('abcBoard',age),()=>['abcBoard']);
      add('choose-post','알파벳 우체국',()=>badge(mailBox(),'sky'),()=>{
        setScreen(false);
        openPost(age,()=>showHome());
      },()=>['post',{level:age}],postTypes[age]);
    }
    if(subject('hangul')||subject('english')){
      const lang=support==='english'?'en':'ko';
      const entry=firstNotebookWord(age,lang);
      add('choose-write','그림 낱말 쓰기',()=>badge(studyImage(entry.image),'gold'),()=>openNotebook(age,lang),
        ()=>paperDemo(entry.word[0],true),entry.word);
    }
    if(little||subject('hangul')||subject('math')){
      const tab=little?'lines':support==='math'?'digits':support==='hangul'?'letters':'lines';
      const key={lines:'draw-title',letters:'choose-korean',digits:'choose-numbers'}[tab];
      const title={lines:'연못 그림판',letters:'한글 따라 쓰기',digits:'숫자 따라 쓰기'}[tab];
      const first=sketchGroups[tab][1][firstSketchIndex(age,tab)];
      add(key,title,()=>tab==='lines'?pondPicture(7):badge(first,'sky'),()=>openSketch(age,tab),()=>paperDemo(first));
    }
    if(!little)for(const game of pondGames.filter(item=>item.mode===support)){
      add(game.id,game.title,()=>pondPicture(game.pondPage),()=>openPondRoute(game.id,age),()=>[game.id]);
    }
  }
  // Leave the first two recommendations together, including shared play.
  if(!little && mode==='chat')return [...more.slice(0,2),...regular,...more.slice(2)];
  if(mode==='tale')return [...regular,...more];
  return [...regular.slice(0,2),...more,...regular.slice(2)];
}

function drawPairs(items){
  const {age,mode}=filters;
  const context=menuContext();
  if(chooser.context!==context)chooser.page=0;
  chooser.context=context;
  const options=pairedItems(items);
  const count=Math.ceil(options.length/2);
  const choices=app.querySelector('#choices');
  choices.innerHTML=`<div class="two-covers"></div>
    <div class="turn-pair" ${count<=1?'hidden':''}>
      <button class="pill earlier">${icon('next')}이전</button>
      <button class="pair-number find-grid" aria-haspopup="dialog">
        <span>${icon('all')}찾기</span><span class="pair-count"></span>
      </button>
      <span class="say-pair" aria-live="polite" aria-atomic="true"></span>
      <button class="pill later">다음${icon('next')}</button>
    </div>${readingLink(age,mode)}`;
  const row=choices.querySelector('.two-covers');
  const prev=choices.querySelector('.earlier'),next=choices.querySelector('.later');
  function draw(){
    const index=chooser.page;
    const shown=options.slice(index*2,index*2+2);
    row.innerHTML=shown.map(({id,title,art,hint,line=id})=>`<div class="cover-pick">
      <button class="start-pick" data-line="${id}" aria-label="${title}${hint?', '+hint:''} 열기">
        <span class="cover-drawing" aria-hidden="true">${art()}</span>
        <span class="pick-title">${hint?`<small>${hint}</small>`:''}${title}</span>
      </button>
      <div class="pick-tools">
        ${listen(line,title+(id.startsWith('reef-')?' 놀이 방법':' 제목'))}
        <button class="rehearse" aria-haspopup="dialog" aria-label="${title} 연습">${icon('tap')}연습</button>
      </div>
    </div>`).join('');
    row.querySelectorAll('.cover-pick').forEach((box,i)=>{
      const entry=shown[i];
      const button=box.querySelector('.start-pick');
      const start=e=>{
        if(!['choose-cards','choose-market'].includes(entry.id))rememberChoice(button);
        entry.launch(button,e);
      };
      button.onclick=start;
      const sound=box.querySelector('.listen');
      sound.onclick=()=>speak(sound.dataset.play.split(' '),sound);
      box.querySelector('.rehearse').onclick=()=>openTutorial('cover',{entry:{...entry,launch:start},button});
    });
    const pos=`${index+1} / ${count}`;
    choices.querySelector('.pair-count').textContent=pos;
    choices.querySelector('.pair-number').setAttribute('aria-label','그림 찾기, '+pos);
    choices.querySelector('.say-pair').textContent=pos+', '+shown.map(entry=>entry.title).join(', ');
    // Keep the focused arrow reachable even on the first and last page.
    prev.setAttribute('aria-disabled',String(index===0));
    next.setAttribute('aria-disabled',String(index===count-1));
  }
  function turn(delta){
    const page=chooser.page+delta;
    if(page<0||page>=count)return;
    stopAudio();
    chooser.page=page;
    draw();
  }
  const find=choices.querySelector('.find-grid');
  find.onclick=()=>openGrid(find,options,j=>{
    chooser.page=Math.floor(j/2);
    draw();
    locateChoice(row.querySelectorAll('.start-pick')[j%2]);
  });
  prev.onclick=()=>turn(-1);
  next.onclick=()=>turn(1);
  draw();
  const resume=choices.querySelector('.book-return .listen');
  if(resume)resume.onclick=()=>speak(resume.dataset.play.split(' '),resume);
}

// When a long row is being read, keep a stop button and the current
// illustration in reach. Never move the page until the child requests it.
let titleObserver;
function endTitlePreview(){
  titleObserver?.disconnect();
  titleObserver=null;
  document.querySelector('.title-preview')?.remove();
}
function followTitle(card,control){
  if(!card?.matches('.menu-choice .card') || !control?.matches('.group .read') ||
      typeof IntersectionObserver==='undefined')return;
  let strip=document.querySelector('.title-preview');
  if(!strip){
    strip=document.createElement('div');
    strip.className='title-preview';
    strip.hidden=true;
    strip.innerHTML=`<button class="show-title"><span class="current-cover" aria-hidden="true"></span>
      <span class="current-name"></span></button>
      <button class="stop-title">${icon('stop')}멈추기</button>`;
    app.append(strip);
    strip.querySelector('.stop-title').onclick=()=>{
      stopAudio();
      control.focus({preventScroll:true});
    };
    strip.querySelector('.show-title').onclick=()=>{
      const current=app.querySelector('.menu-choice .card.speaking');
      if(!current)return;
      stopAudio();
      current.focus({preventScroll:true});
      current.scrollIntoView({block:'center'});
    };
  }
  const title=card.parentElement.dataset.title;
  strip.querySelector('.current-name').textContent=title;
  strip.querySelector('.show-title').setAttribute('aria-label',title+' 위치 보기');
  strip.querySelector('.current-cover').replaceChildren(card.firstElementChild.cloneNode(true));
  titleObserver?.disconnect();
  titleObserver=new IntersectionObserver(entries=>{
    if(!card.classList.contains('speaking'))return;
    strip.hidden=entries[entries.length-1].intersectionRatio>=.92 && !strip.contains(document.activeElement);
  },{threshold:.92});
  titleObserver.observe(card);
}

// Locate the cover, never start a game or consume a question from the index.
function menuContext(){
  const {age,mode,support,shelf}=filters;
  return [age,mode,support,shelf].join('-');
}

function rememberChoice(button){
  chooser.returnTo={context:menuContext(),paired:chooser.paired,id:button.dataset.line,
    top:button.closest('.cover-pick,.menu-choice,.reef-link').getBoundingClientRect().top};
}

function restoreChoice(focus){
  const spot=chooser.returnTo;
  chooser.returnTo=null;
  if(!focus || !spot || spot.context!==menuContext() || spot.paired!==chooser.paired)return;
  const button=[...app.querySelectorAll('.card,.start-pick,.reef-entry,.cloud-entry')].find(b=>b.dataset.line===spot.id);
  if(button)locateChoice(button,spot.top);
}

function locateChoice(button,top){
  app.querySelector('.located')?.classList.remove('located');
  button.classList.add('located');
  button.focus({preventScroll:true});
  // A resume banner may have appeared, or the screen may have rotated.
  // Keep the card and its tools visible below the sticky heading.
  const box=button.closest('.cover-pick,.menu-choice,.reef-link').getBoundingClientRect();
  const label=button.closest('.group')?.querySelector('.group-label');
  const min=(label?.offsetHeight||0)+10;
  const max=innerHeight-box.height-10;
  const target=Math.max(min,Math.min(top??(min+max)/2,max));
  if(label || box.top<0 || box.bottom>innerHeight)window.scrollBy(0,box.top-target);
}

let pinnedLabels;
function releaseShelf(){
  pinnedLabels?.disconnect();
  pinnedLabels=null;
}
function pinLabel(group){
  if(typeof IntersectionObserver==='undefined')return;
  const bar=group.querySelector('.group-label');
  const up=document.createElement('button');
  up.className='pill shelf-top';
  up.innerHTML=icon('next')+'맨 위로';
  up.onclick=()=>{
    stopAudio();
    app.querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  };
  bar.prepend(up);
  bar.classList.add('pinnable');
  // The sticky edge sits one pixel above the viewport when pinned.
  pinnedLabels??=new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.classList.toggle('pinned',entry.boundingClientRect.top<0);
    }
  },{threshold:1});
  pinnedLabels.observe(bar);
}

function gridButton(label){
  return `<button class="pill find-grid" aria-label="${label} 그림 찾기" aria-haspopup="dialog">${icon('all')}<span>그림</span>찾기</button>`;
}

function openGrid(trigger,entries,select){
  stopAudio();
  const panel=document.createElement('dialog');
  panel.className='picture-grid';
  panel.setAttribute('aria-labelledby','find-title');
  panel.setAttribute('aria-describedby','find-instruction');
  panel.innerHTML=`<div class="grid-heading">
    <h2 id="find-title">${icon('all')}그림 찾기</h2>
    ${listen('choose-grid','그림 찾기 방법')}
    <button class="pill exit-grid" autofocus>닫기</button>
    </div>
    <p id="find-instruction">${chooserLines['choose-grid']}</p>
    <div class="grid-items">${entries.map(item=>`<button>
      <span class="cover-drawing" aria-hidden="true">${item.art()}</span>${item.title}
    </button>`).join('')}</div>
    <div class="grid-scroll" hidden>
      <button class="pill grid-up" aria-label="위쪽 그림 보기">${icon('next')}위로</button>
      <span></span>
      <button class="pill grid-down" aria-label="아래쪽 그림 보기">아래로${icon('next')}</button>
    </div>`;
  app.append(panel);
  const sound=panel.querySelector('.listen');
  sound.onclick=()=>speak(['choose-grid'],sound);
  function close(){
    stopAudio();
    window.removeEventListener('resize',layout);
    panel.close();
    panel.remove();
    trigger.focus({preventScroll:true});
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.querySelector('.exit-grid').onclick=close;
  const list=panel.querySelector('.grid-items');
  const tiles=[...list.children];
  tiles.forEach((b,i)=>{
    b.onclick=()=>{close();select(i);};
    b.onkeydown=e=>{
      const columns=getComputedStyle(list).gridTemplateColumns.split(' ').length;
      const to={Home:0,End:tiles.length-1,ArrowRight:i+1,ArrowLeft:i-1,
        ArrowDown:i+columns,ArrowUp:i-columns}[e.key];
      if(to===undefined)return;
      e.preventDefault();
      tiles[to]?.focus();
    };
  });
  // Support children who can tap reliably but find a swipe difficult.
  const scroll=panel.querySelector('.grid-scroll');
  const prev=scroll.querySelector('.grid-up'),next=scroll.querySelector('.grid-down');
  function position(){
    if(scroll.hidden)return;
    const {top,bottom}=list.getBoundingClientRect();
    const covers=tiles.map(b=>b.getBoundingClientRect());
    const visible=covers.map((r,i)=>r.top>=top-1 && r.bottom<=bottom+1?i+1:0).filter(Boolean);
    scroll.querySelector('span').textContent=visible.length?
      `${visible[0]} – ${visible.at(-1)} / ${tiles.length}`:`총 ${tiles.length}개`;
    prev.setAttribute('aria-disabled',String(list.scrollTop<=1));
    next.setAttribute('aria-disabled',String(list.scrollTop+list.clientHeight>=list.scrollHeight-1));
  }
  function step(down){
    const {top,bottom}=list.getBoundingClientRect();
    const rows=tiles.map(b=>b.getBoundingClientRect());
    const target=down?rows.find(r=>r.bottom>bottom+1):rows.reverse().find(r=>r.top<top-1);
    if(!target)return;
    const delta=down?target.top-top-7:target.bottom-bottom+7;
    // If a single row is taller than the viewport, move within the row.
    list.scrollTop+=delta*(down?1:-1)>1?delta:(down?1:-1)*list.clientHeight*.75;
    position();
  }
  function layout(){
    scroll.hidden=true;
    scroll.hidden=list.scrollHeight<=list.clientHeight+1;
    position();
  }
  list.onscroll=position;
  prev.onclick=()=>step(false);
  next.onclick=()=>step(true);
  panel.showModal();
  layout();
  window.addEventListener('resize',layout);
}
