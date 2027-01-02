// A scene changes only on the child's action. No answer history or evaluation.
const nextForestScene = new Map();
function forestEntry(age) {
  const stories=forestStories[age];
  const current=nextForestScene.get(age)||0;
  return `<button class="forest-entry" data-index="${current}" aria-label="숲속 친구 극장, ${stories[current].title}">
    ${forestPicture(stories[current],'',true)}
    <span><small>${['어른과 한마디','말과 몸짓','친구 마음 듣기','내 의견 전하기'][age==='little'?0:age+1]}</small>
      숲속 친구 극장<b>${stories[current].title}</b></span>${icon('next')}</button>`;
}

// Keep the same tap guard across the shelf and the scene underneath it.
// Another tap on a disappearing cover must not pick a reply in the new story.
function visitForest(age,index,guardTap=replacementTapGuard()) {
  const scenes=forestStories[age];
  const story=scenes[index];
  const nextIndex=(index+1)%scenes.length;
  nextForestScene.set(age,nextIndex);
  setScreen(false);
  opened(story.title,story.idea);
  function show(step='start',selected=null,before='') {
    const [prompt,options]=story[step];
    const key='forest-'+story.id+'-'+step;
    const answered=selected!==null;
    const [,me,reply,pose,follow]=answered?options[selected]:[];
    const speakKey=key+'-'+selected;
    const row=(who,text,clip,self=false)=>`<div class="forest-bubble ${self?'mine':'buddy'}" data-line="${clip}">
        <span><small>${who}</small>${text}</span>${listen(clip,text)}</div>`;
    const after=answered?`${row('나 · 토리',me,speakKey,true)}
      ${row('친구 · 보리',reply,speakKey+'-bear')}
      <div class="forest-actions">
        <button class="pill retry-forest">${icon('replay')}다르게 해 보기</button>
        <button class="pill forest-more">${follow?'이야기 잇기':'다른 장면'}${icon('next')}</button>
      </div>`:'';
    render(`<section class="forest ${age==='little'?'shared-forest':''}">
      <h1 tabindex="-1">숲속 친구 극장</h1>
      <div class="forest-layout">
        <div class="forest-menu">
          <button class="pill forest-switch" aria-haspopup="dialog" aria-label="장면 고르기, ${story.title}">
            ${icon('picture')}<span>${story.title}</span>${icon('next')}</button>
          <button class="pill forest-end">${icon('home')}여기까지</button>
        </div>
        <div class="stage-set">${forestPicture(story,pose||before,false,answered)}
          <div class="cast"><span>나 · 토리</span>${answered?`<button class="pill forest-replay" aria-label="그림과 대답 다시 보기">${icon('replay')}다시 보기</button>`:''}<span>친구 · 보리</span></div>
        </div>
        <div class="forest-lines">${answered?after:`
          ${row('친구 · 보리',prompt,key+'-bear')}
          <h2>${age==='little'?'내 마음은?':'어떻게 전할까요?'}</h2>
          <div class="forest-picks">${options.map(([kind,text],i)=>`<div class="option" data-line="${key}-${i}">
            <button class="choice">${forestCue(kind)}<span>${text}</span></button>
            ${listen(key+'-'+i,text)}</div>`).join('')}</div>`}
        </div>
      </div>
    </section>`);
    app.querySelector('.forest-layout').addEventListener('click',guardTap,true);
    attachTutorial('forest',{story,step,before});
    const trigger=app.querySelector('.forest-switch');
    trigger.onclick=()=>pickForestStory(scenes,index,n=>visitForest(age,n,guardTap),trigger,guardTap);
    const layout=app.querySelector('.forest-layout');
    const box=(layout.offsetWidth?layout:layout.parentElement).getBoundingClientRect();
    if(box.bottom>innerHeight-5){
      // Keep both speakers, the options and the exit together on short screens.
      window.scrollBy(0,Math.max(0,Math.min(box.top-4,box.bottom-innerHeight+6)));
    }
    app.querySelector('.forest-end').onclick=()=>showHome();
    if(answered) {
      app.querySelector('.retry-forest').onclick=()=>show(step,null,before);
      app.querySelector('.forest-more').onclick=()=>follow?show(follow,null,pose):visitForest(age,nextIndex,guardTap);
      app.querySelector('.forest-replay').onclick=()=>{
        app.querySelector('.stage-set .forest-art').outerHTML=forestPicture(story,pose,false,true);
        speak([speakKey,speakKey+'-bear']);
      };
      speak([speakKey,speakKey+'-bear']);
    } else {
      app.querySelectorAll('.forest-picks .choice').forEach((choice,i)=>{
        choice.onclick=()=>show(step,i,before);
      });
      speak([key+'-bear']);
    }
  }
  show();
}

// Listening to titles or closing the shelf must not count as another visit.
function pickForestStory(scenes,index,choose,trigger,guardTap) {
  stopAudio();
  const shelf=document.createElement('dialog');
  shelf.className='forest-shelf';
  shelf.setAttribute('aria-labelledby','scene-picker');
  shelf.innerHTML=`<div class="guide-head"><h2 id="scene-picker">장면 고르기</h2>
      <button class="pill close-shelf" autofocus>닫기</button></div>
    <nav class="forest-tabs" aria-label="이야기">${scenes.map((s,n)=>`
      <div class="forest-cover" data-line="forest-${s.id}">
        <button class="forest-story" aria-pressed="${n===index}">${forestPicture(s,'',true)}<span>${s.title}</span></button>
        ${listen('forest-'+s.id,s.title)}
      </div>`).join('')}</nav>`;
  app.append(shelf);
  trigger.addEventListener('keydown',preventTalkRepeat);
  shelf.addEventListener('keydown',preventTalkRepeat);
  shelf.addEventListener('click',guardTap,true);
  const release=trackSheetFocus(shelf,shelf.querySelector('.forest-tabs'));
  function close(next=index){
    release();
    stopAudio();
    shelf.close();
    shelf.remove();
    if(next===index)restoreControl(trigger);
    else choose(next);
  }
  shelf.oncancel=e=>{e.preventDefault();close();};
  shelf.querySelector('.close-shelf').onclick=()=>close();
  shelf.querySelectorAll('.forest-story').forEach((button,n)=>button.onclick=()=>close(n));
  shelf.querySelectorAll('.listen').forEach(b=>b.onclick=()=>speak([b.dataset.play],b));
  shelf.showModal();
}
