// A shared-play space for ages 2–4. Kept separate from the school age/level
// indices so young children never enter a timed game or a scored lesson.
const littleMenu = {
  fun: [
    {id:'peek', title:'누구게? 까꿍!', cover:[23,5], pool:[23,5,4,8,11,35,2,41,47,55], prompt:'누가 숨었을까? 톡 눌러 봐.'},
    {id:'fruit', title:'과일 쏙쏙', cover:[9,0], pool:[0,9,37,42,50,62,63], prompt:'과일을 톡! 바구니에 쏙!'},
  ],
  tale: [
    {id:'puddle', title:'오리랑 풍덩', story:'pond', pages:[
      [1,'뒤뚱뒤뚱, 오리야!'], [8,'작은 웅덩이가 있네.'], [10,'친구랑 같이 풍덩!'],
    ]},
    {id:'hop', title:'깡충 엉금', story:'race', pages:[
      [0,'토끼가 깡충!'], [1,'거북이가 엉금엉금.'], [11,'우리 같이 가자!'],
    ]},
  ],
  chat: [
    {id:'taste', title:'뭐 먹을까?', cover:[0,9], prompt:'어떤 과일이 좋아? 가리켜도 돼.',
      options:[[0,'사과','사과가 좋구나!'],[9,'딸기','딸기가 좋구나!']]},
    {id:'join', title:'같이 놀까?', cover:[10,1], prompt:'기차 놀이 할까? 쉬어도 돼.',
      options:[[10,'같이 놀자','좋아. 같이 놀자!'],[1,'쉴래','그래. 편하게 쉬어.']]},
  ],
  learn: [
    {id:'meet', title:'동물 친구', cover:[11,4], pool:[11,4,5,23,35,8,2,41,47,55], prompt:'동물 친구를 톡 눌러 봐.'},
    {id:'few', title:'하나 둘 셋', cover:[7,7,7], prompt:'별을 하나씩 눌러 봐.'},
  ],
};

const littleLines = {
  'little-where':'어디 있지?',
  'little-here':'여기 있구나!',
  'little-again':'또 숨자!',
  'little-carry':'과일을 눌러 봐. 끌어도 돼.',
  'little-back':'담은 과일을 누르면 다시 나와!',
  'little-door':'문을 톡톡! 누가 나올까?',
  'little-return':'쏙! 다시 나왔네!',
  'little-welcome':'어른과 함께 그림을 골라 봐.',
  'little-found':'까꿍! 다 찾았네!',
  'little-basket':'바구니에 쏙! 다 담았네!',
  'little-together':'바구니에 쏙! 같이 먹을까?',
  'little-offer':'친구를 톡 눌러 봐.',
  'little-pick':'누구한테 줄까?',
  'little-refill':'접시에 다시 놓았어.',
  'little-thanks-tori':'와, 고마워!',
  'little-thanks-bori':'냠냠, 맛있다!',
  'little-yum-tori':'한 입에 쏙!',
  'little-yum-bori':'나눠 줘서 고마워!',
  'little-pass':'괜찮아. 나중에 골라도 돼.',
  'little-done':'여기까지! 함께해서 즐거웠어.',
};
for (const item of Object.values(littleMenu).flat()) {
  littleLines[item.id] = item.title;
  if (item.prompt) littleLines[item.id+'-ask'] = item.prompt;
  item.pages?.forEach(([,text],i)=>littleLines[item.id+'-page-'+i]=text);
  item.options?.forEach(([,label,reply],i)=>{
    littleLines[item.id+'-pick-'+i]=label;
    littleLines[item.id+'-reply-'+i]=reply;
  });
}

function littlePage(item, index) {
  const source = item.story === 'pond' ? book : classics.find(s=>s.id===item.story);
  const cell = artCell(source,item.pages[index][0],true);
  return `<span class="picture ${cell.className}" style="${cell.style}" aria-hidden="true"></span>`;
}

function littleCover(item) {
  if (item.id==='peek'||item.id==='fruit') return picnicCover(item);
  return item.story ? littlePage(item,0) :
    `<span class="little-cover art-${item.id}" aria-hidden="true">${item.cover.map(studyImage).join('')}</span>`;
}

function playLittle(item, size = 1, page = 0) {
  setScreen(false);
  const {id, title, pages, options, pool} = item;
  const ideas = {
    peek:'문을 열고 동물을 다시 누르면 이름이 들려요. 둘이나 셋을 고르고 모두 찾으면 ‘또 숨자’로 같은 자리에 숨은 친구를 찾을 수 있어요.',
    fruit:'과일을 누르거나 바구니로 끌어 보세요. 담은 과일은 다시 꺼낼 수 있어요. 다 담고 ‘같이 먹자’를 누르면 친구를 눌러 나눠 줄 수 있어요. 빈 접시를 누르면 과일이 돌아와요.',
    meet:'좋아하는 동물의 소리를 내 보세요. 몸짓으로 따라 해도 좋아요.',
    few:'손가락을 하나씩 펴며 하나, 둘, 셋 하고 천천히 세어 보세요.',
    taste:'눈앞에 과일 두 가지를 두고 아이가 눈길이나 손으로 고를 때까지 기다려 주세요.',
  };
  opened(title,pages ? bookIdea : ideas[id] || talkIdea);
  const number = id === 'few';
  const hide = id === 'peek';
  const collect = id === 'fruit';
  const names = id === 'meet';
  const scaled = hide || collect;
  const key = pages ? id+'-page-'+page : hide?'little-door':collect?'little-carry':id+'-ask';
  const tokens = number ? [7,7,7] : pool ? takeQuestions('little-'+id,pool,names?2:size,undefined,0,3) : [];
  const last = pages && page === pages.length-1;
  const restart = () => playLittle(item, size);
  const pageButtons = pages ? `<nav>
      <button class="pill previous" ${page===0?'disabled':''}>이전</button>
      <span>${page+1} / ${pages.length}</span>
      <button class="pill forward">${last?'처음부터':'다음'}${icon(last?'replay':'next')}</button>
    </nav>` : '';
  render(`<section class="little-room${scaled?' picnic-room':''}">
    <h1 tabindex="-1">${title}</h1>
    ${scaled ? `<div class="little-size" role="group" aria-label="한 번에 몇 개로 놀까요?">${['하나','둘','셋'].map((label,i)=>
      `<button class="pill" aria-pressed="${i+1===size}">${label}</button>`).join('')}</div>`:''}
    ${pages ? littlePage(item,page) : ''}
    <div class="little-line" aria-live="polite">${lineRow(key,littleLines[key],'prompt')}</div>
    ${pageButtons}
    ${id==='puddle' ? shoreLink('story'):''}
    ${last && id==='puddle' ? '<button class="secondary pond-talk">'+icon('chat')+'오리와 이야기하기</button>' : ''}
    ${options ? `<div class="little-grid">${options.map(([art,label],i)=>
      `<div class="little-option"><button class="little-choice">${studyImage(art)}${label}</button>${listen(id+'-pick-'+i,label)}</div>`).join('')}</div>
      <button class="pill skip">다음에 할래</button>` : ''}
    ${scaled ? picnicField(collect,tokens) : tokens.length ? `<div class="little-grid size-${tokens.length}">
      ${tokens.map((art,i)=>`<button class="little-token" aria-label="${number?'별 '+(i+1):picnicWord(art).word}">
        ${studyImage(art)}</button>`).join('')}
    </div>` : ''}
    ${scaled?'<div class="picnic-actions">':''}
    ${hide && size>1?`<button class="secondary seek" hidden>${icon('tap')}또 숨자</button>`:''}
    ${collect?`<button class="secondary share-snack" hidden>${icon('tap')}같이 먹자</button>`:''}
    ${!pages ? `<button class="secondary again" ${names?'':'hidden'}>${icon('replay')}${names?'다른 동물':'한 번 더'}</button>` : ''}
    <button class="primary more">${icon('home')}여기까지</button>
    ${scaled?'</div>':''}
  </section>`);
  attachTutorial(id,item);
  bindShoreLinks(()=>playLittle(item,size,page));
  const room = app.querySelector('.little-room');
  const again = room.querySelector('.again');
  if (again) again.onclick = restart;
  room.querySelector('.more').onclick = () => { showHome(); speak(['little-done']); };
  const sayLine = (clip,text = littleLines[clip],first) => {
    const line = room.querySelector('.little-line');
    line.innerHTML = lineRow(clip,text,'prompt');
    const clips = first ? [first,clip].flat() : [clip];
    const replay = line.querySelector('.listen');
    replay.onclick = () => speak(clips,replay);
    speak(clips);
  };
  if (last && id==='puddle') room.querySelector('.pond-talk').onclick=()=>pondConversation('little');
  if (pages) {
    room.querySelector('.previous').onclick = () => playLittle(item,size,page-1);
    room.querySelector('.forward').onclick = () => playLittle(item,size,last?0:page+1);
  }
  if (options) {
    const choose = i => {
      room.querySelectorAll('.little-choice').forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
      if (i < 0) sayLine('little-pass');
      else sayLine(id+'-reply-'+i, options[i][2], id+'-pick-'+i);
      again.hidden=false;
    };
    room.querySelectorAll('.little-choice').forEach((button,i)=>button.onclick=()=>choose(i));
    room.querySelector('.skip').onclick=()=>choose(-1);
  }
  room.querySelectorAll('.little-size button').forEach((b,i)=>{
    b.onclick=()=>{ if (size !== i+1) playLittle(item,i+1); };
  });
  if(scaled) {
    playPicnic(room,collect,tokens,sayLine);
    speak([key]);
    return;
  }
  let tapped = 0;
  room.querySelectorAll('.little-token').forEach((button,i)=>{
    const art=tokens[i];
    const {word,sound}=picnicWord(art);
    button.onclick=()=>{
      if (names) {
        room.querySelectorAll('.little-token').forEach(b=>b.setAttribute('aria-pressed',button===b));
        sayLine(sound,word);
        return;
      }
      button.disabled=true;
      tapped++;
      button.insertAdjacentHTML('beforeend','<span class="numbered">'+tapped+'</span>');
      button.setAttribute('aria-label','별 '+tapped+'개');
      again.hidden=tapped!==tokens.length;
      sayLine('count-'+tapped,['하나','둘','셋!'][tapped-1]);
    };
  });
  speak([key]);
}
