// The book and the playground share the very same hand-picked panels.
const pondGames = [
  { id:'boats', mode:'fun', title:'종이배 띄우기', pondPage:0 },
  { id:'pondWords', mode:'hangul', subject:'한글', title:'연못 낱말', pondPage:7 },
  { id:'picnic', mode:'math', subject:'수학', title:'소풍 간식', pondPage:9 },
];

// [speaker, opening, picture, [child, friend, next picture, home activity]...]
// First speak as Turtle. Swapping roles lets the child respond as Duck.
const pondTalk = [
  [
    ['오리','거북아, 같이 놀까?',3,
      ['조금만 기다려 줘.', '응! 여기서 기다릴게.',6,'손바닥을 펴서 잠깐 기다려 달라고 해요. 어른은 손을 내릴 때까지 기다려 주세요.'],
      ['고개를 저어요.', '괜찮아. 쉬어도 돼.',11,'어른이 “같이 놀까?” 하고 물어요. 아이가 고개를 저으면 “그래, 쉬자.” 하고 대답해 주세요.'],
      ['작은 웅덩이를 가리켜요.', '좋아! 저기서 놀자.',9,'방에서 놀고 싶은 곳을 가리켜요. 어른이 그곳을 가리키며 “여기?” 하고 확인해 주세요.']],
    ['거북이','물이 깊어. 무서워.',5,
      ['기다릴게.', '고마워. 천천히 해 볼게.',4,'한 사람이 손으로 멈춤 표시를 해요. 다른 사람은 하던 동작을 멈추고 기다려요.'],
      ['우리 쉴까?', '응, 같이 쉬자.',11,'두 손을 모아 볼에 대고 쉬는 흉내를 함께 내요.'],
      ['얕은 데서 놀까?', '좋아! 발이 닿아.',9,'손으로 높은 곳과 낮은 곳을 가리켜 봐요. 어디가 편한지 함께 골라요.']],
  ],
  [
    ['오리','거북아, 나랑 헤엄칠래?',3,
      ['먼저 물에 발을 대 볼래.', '그래. 준비될 때까지 기다릴게.',4,'새 놀이를 권할 때 “먼저 살펴볼래?”라고 물어요. 시작할 때는 아이가 신호를 보내요.'],
      ['오늘은 물에 안 들어갈래.', '알겠어. 여기서 같이 쉬어도 돼.',11,'하고 싶지 않은 놀이를 한 가지 말하거나 가리켜요. 어른은 설득하지 않고 “알겠어.”라고 해 주세요.'],
      ['대신 저 웅덩이에서 놀자.', '좋아! 함께 살펴보자.',9,'한 사람이 놀이를 제안하면 다른 사람은 “대신”을 넣어 새 놀이를 제안해 봐요.']],
    ['거북이','물에 발이 안 닿아서 무서워.',5,
      ['천천히 해. 기다릴게.', '고마워. 먼저 물가를 살펴볼게.',4,'놀잇감 하나를 번갈아 써요. 친구가 기다려 달라고 하면 잠시 멈춰요.'],
      ['들어가지 않아도 괜찮아.', '그렇게 말해 주니까 마음이 놓여.',6,'한 사람이 고개를 저으면 다른 사람은 “괜찮아.” 하며 손바닥을 펴 보여요.'],
      ['저기 작은 웅덩이는 어때?', '여기는 발이 닿아. 같이 놀자!',10,'두 가지 놀이를 그려 놓고 한 가지씩 권해 봐요. 둘 다 마음에 들지 않아도 괜찮아요.']],
  ],
  [
    ['오리','누가 더 큰 물결을 만드는지 겨뤄 볼래?',3,
      ['생각할 시간이 필요해. 잠시 기다려 줄래?', '물론이지. 네가 정하면 알려 줘.',6,'제안을 받았을 때 바로 답하기 힘들면 어떤 신호를 쓸지 정해 보고 역할을 바꿔요.'],
      ['같이 있고 싶지만 시합은 하고 싶지 않아.', '알겠어. 시합은 하지 말자.',11,'“같이 있고 싶지만 …” 뒤에 원하는 말을 붙여 봐요. 다른 사람은 들은 뜻을 자신의 말로 확인해요.'],
      ['겨루는 대신 둘이 작은 물결을 만들어 볼까?', '좋아. 얕은 물에서 발을 맞춰 보자!',10,'같은 도구로 경쟁하는 놀이와 힘을 합치는 놀이를 생각해요. 둘이 원하는 방법을 골라요.']],
    ['거북이','같이 놀고 싶은데 깊은 물은 부담스러워.',5,
      ['어떤 방법이 편할지 천천히 생각해 봐.', '고마워. 주변을 먼저 둘러볼게.',6,'다른 의견을 들었을 때 대답을 재촉하지 않고 잠시 기다려 봐요.'],
      ['오늘은 그만해도 돼. 여기서 같이 쉴까?', '좋아. 옆에서 같이 노을을 보고 싶어.',11,'한 사람이 멈추고 싶다고 하면 나머지 사람은 그 뜻을 받아 주고 함께 마칠 방법을 골라요.'],
      ['발이 닿는 웅덩이를 같이 찾아볼까?', '저기 작은 웅덩이가 보여. 함께 가자!',8,'둘이 원하는 놀이가 다를 때 공통점을 하나 찾고 둘 다 괜찮은 방법을 제안해요.']],
  ],
];

// Different clues and pictures for each age. The final picture is always new.
const pondWords = [
  [['오리',2,'풍덩! 노란 친구는 누구일까요?'],['거북이',4,'초록 등딱지가 있는 친구는 누구일까요?'],
   ['나무',0,'꽃이 핀 커다란 줄기와 가지가 보여요.'],['노을',11,'저녁 하늘이 붉게 물들었어요.']],
  [['연못',0,'풀과 꽃이 둘러싼 넓은 물이에요.'],['웅덩이',8,'비가 온 뒤 땅에 물이 조금 고였어요.'],
   ['꽃잎',7,'풀잎 옆에 분홍빛으로 떨어져 있어요.'],['물결',3,'오리가 움직이면 물 위에 둥글게 퍼져요.']],
  [['물방울',7,'풀잎 끝에 투명하게 맺힌 작은 물 한 알이에요.'],['등딱지',4,'거북이의 등을 단단하게 감싸고 있어요.'],
   ['저녁놀',11,'해가 질 무렵 하늘에 번지는 붉은빛이에요.'],['물보라',2,'오리가 뛰어들자 잘게 부서진 물이 튀어 올라요.']],
];

const pondLines = {
  'pond-open':'연못 놀이터. 오리와 거북이랑 뭘 해 볼까?',
  'pond-invite':'동화 속 친구와 이야기해 볼까?',
  'pond-switch':'역할을 바꿔 볼까?',
  'pond-family':'화면을 끄고 함께 해 봐요.',
  'boats':'종이배 띄우기',
  'boats-ask':'색종이를 고르고, 물결을 톡 눌러 배를 띄워요.',
  'boats-fill':'빈 물결에 배를 띄워요. 다른 색종이를 고르고 배를 누르면 색이 바뀌어요.',
  'pondWords':'연못 낱말',
  'picnic':'소풍 간식',
  'pond-join':'두 친구가 가져온 간식을 합쳐 봐요.',
  'pond-give':'줄을 그은 간식은 친구에게 줬어요. 남은 건 몇 개일까요?',
  'pond-count':'소풍에 가져온 간식은 모두 몇 개일까요?',
  'pond-guess':'그림과 이야기에 맞는 낱말을 찾아요.',
  'pond-new':'새 그림을 보고 빈칸에 들어갈 글자를 골라요.',
};
pondTalk.forEach((roles,age)=>roles.forEach(([,question,,...choices],role)=>{
  const key = 'pond-talk-'+age+'-'+role;
  pondLines[key]=question;
  choices.forEach(([line,reply,,tip],i)=>{
    pondLines[key+'-'+i]=line;
    pondLines[key+'-'+i+'-reply']=reply;
    pondLines[key+'-'+i+'-tip']=tip;
  });
}));
pondWords.forEach((rows,age)=>rows.forEach(([word,,clue],i)=>{
  pondLines['pond-word-'+age+'-'+i]=word;
  pondLines['pond-clue-'+age+'-'+i]=clue;
}));

function pondPicture(page) {
  const cell = artCell(book,page,true);
  return `<span class="picture ${cell.className}" style="${cell.style}" aria-hidden="true"></span>`;
}

function pondEntry(age,mode,support) {
  if (age==='little' || mode==='tale') return '';
  const subject = mode==='learn' && ['hangul','math'].includes(support);
  if (mode==='learn' && !subject) return '';
  const talk = mode==='chat';
  const subjectGame = subject && pondGames.find(g=>g.mode===support);
  const label = talk ? ['같이 놀까?', '기다려 줄래?', '함께 정해요'][age] :
    subject ? subjectGame.title : '연못 놀이터';
  const tag = talk ? '동화 속 역할놀이' : subject ? '동화 속 '+subjectGame.subject : ['오리랑 놀아요','동화랑 놀아요','이야기 속 탐험'][age];
  return `<button class="pond-entry" data-route="${talk?'talk':subject?subjectGame.id:'hub'}">
    ${pondPicture(talk?6:subject?subjectGame.pondPage:[1,10,11][age])}
    <span class="pond-title"><small>${tag}</small>${label}</span>
    <span class="entry-go">${icon('next')}</span>
  </button>`;
}

function openPondRoute(route,age) {
  if (route==='hub') return openPond(age);
  if (route==='book') return readBook(age,book,true);
  if (route==='talk') return pondConversation(age);
  startActivity(pondGames.find(item=>item.id===route),age,age);
}

function openPond(age) {
  setScreen(false);
  const items = [
    { id:'talk', title:'같이 놀까?', pondPage:[3,6,5][age], kind:'역할놀이' },
    ...pondGames,
  ];
  render(`<section class="pond-hub">
    <h1 tabindex="-1">연못 놀이터</h1>
    <button class="pond-book">${pondPicture(1)}
      <span><small>${icon('tale')}동화 읽기</small>${book.title}</span>${icon('next')}
    </button>
    <div class="shore-pair">${shoreLink("story")}${shoreLink("draw")}</div>
    <div class="pond-grid">${items.map(item=>`<button class="pond-tile" data-route="${item.id}">
      ${item.id==='boats' ? boatCover() : pondPicture(item.pondPage)}
      <span class="pond-label"><small>${item.kind||item.subject||'놀이'}</small>
      ${item.title}</span>${starCount(item)?`<span class="card-stars">${icon('star')}${starCount(item)} / 3</span>`:''}
    </button>`).join('')}</div>
    <button class="pill read" data-label="제목 듣기" data-listen="연못 놀이터 제목 듣기"
      data-play="pond shore-title draw-title pond-invite boats pondWords picnic">${icon('sound')}제목 듣기</button>
  </section>`);
  attachTutorial('pond-hub');
  bindShoreLinks(()=>openPond(age));
  app.querySelector('.pond-book').onclick=()=>openPondRoute('book',age);
  app.querySelectorAll('.pond-tile').forEach(b=>b.onclick=()=>openPondRoute(b.dataset.route,age));
  speak(['pond-open']);
}

// Each answer leads to a different response. Neither a spoken answer nor a
// second turn is required. The youngest readers see only two illustrated choices.
function pondConversation(age, role = 0, picked = null, guard = replacementTapGuard()) {
  setScreen(false);
  if (picked===null) opened('오리와 거북이 역할놀이',talkIdea);
  const little = age==='little';
  const group = little ? 0 : age;
  const [friend, question, page, ...choices] = pondTalk[group][role];
  const key = 'pond-talk-'+group+'-'+role;
  const me = role ? '오리' : '거북이';
  const response = choices[picked];
  const answer = key+'-'+picked;
  const ready = !!response;
  render(`<section class="pond-dialogue ${little?'young':''}">
    <h1 tabindex="-1">${me}가 되어 봐요</h1>
    <div class="pond-turn">
      <div class="pond-scene">${pondPicture(ready ? response[2] : page)}
        ${ready ? `<div class="pond-bubble my-line"><b>나</b>${lineRow(answer,response[0],'me')}</div>` : ''}
        <div class="pond-bubble"><b>${friend}</b>${ready ?
          lineRow(answer+'-reply',response[1],'friend') : lineRow(key,question,'prompt')}</div>
      </div>
      <div class="pond-actions">
        ${ready ? `
          ${little?'':`<button class="pill end-talk">${icon('home')}여기까지</button>`}
          <div class="home-idea" data-line="${answer}-tip">
            <h2>같이 해 봐요 ${listen('pond-family '+answer+'-tip','집에서 해 볼 놀이')}</h2>${response[3]}
          </div>
          ${little?'':`<button class="primary swap">${icon('chat')}이번엔 ${friend} 역할</button>`}
          <button class="secondary retry-talk">${icon('replay')}다시 해 보기</button>
        ` : `
          <h2>${little?'어떻게 할까?':'어떻게 답할까요?'}</h2>
          ${choices.slice(0,little?2:3).map(([text],i)=>`
            <div class="option" data-line="${key}-${i}">
              <button class="choice">${pondCue(group,role,i)}<span>${text}</span></button>
              ${listen(key+'-'+i,text)}
            </div>`).join('')}`}
        <button class="pill leave-pond">${icon(ready?'home':'pause')}${little?'여기까지':ready?'연못 놀이터':'다음에 할래요'}</button>
      </div>
    </div>
  </section>`);
  attachTutorial('roleplay',{age,role});
  app.querySelector('.pond-dialogue').addEventListener('click',guard,true);
  const again = app.querySelector('.retry-talk');
  if (again) again.onclick=()=>pondConversation(age,role,null,guard);
  const exit=app.querySelector('.end-talk');
  if (exit) exit.onclick=()=>showHome();
  const swap = app.querySelector('.swap');
  if (swap) swap.onclick=()=>pondConversation(age,1-role,null,guard);
  app.querySelectorAll('.choice').forEach((b,i)=>b.onclick=()=>pondConversation(age,role,i,guard));
  app.querySelector('.leave-pond').onclick=()=>little?showHome():openPond(age);
  speak(ready ? [answer,answer+'-reply'] : [key]);
}

function pondCue(group,role,i) {
  const cues=[
    [['wait','no','water'],['wait','rest','water']],
    [['water','no','bubble'],['wait','heart','water']],
    [['wait','no','water'],['wait','rest','water']],
  ];
  return forestCue(cues[group][role][i]);
}

function pondLesson({item,age,level}) {
  const size = level+2;
  if (item.id==='picnic') {
    const [low,high] = [[2,5],[3,10],[6,20]][level];
    const [a]=takeQuestions('picnic-base-'+level,rangeOf(high-low,low),1);
    const [extra]=takeQuestions('picnic-plus-'+level+'-'+a,rangeOf(high-a,1),1);
    const total = a + extra;
    const [other]=takeQuestions('picnic-other-'+[level,a,total].join('-'),
      rangeOf(high-low+1,low).filter(n=>n!==total && n!==a),1);
    const [give]=takeQuestions('picnic-give-'+level+'-'+other,rangeOf(other-1,1),1);
    const [fruit]=takeQuestions('picnic-fruit-'+level+'-'+a,[0,9],1);
    const second=9-fruit;
    const clips = Object.fromEntries(rangeOf(high+1).map(n=>[n,'num-'+n]));
    function task(ask,icon,counters,divide,crossed,answer) {
      const equation = ask==='count' ? '' : ask==='plus' ?
        a+' + '+extra : other+' − '+give;
      return { ask, line:'pond-'+({count:'count',plus:'join',minus:'give'})[ask],
        prompt:pondLines['pond-'+({count:'count',plus:'join',minus:'give'})[ask]],
        step:{count:'하나씩 세기',plus:'함께 담기',minus:'다른 간식 나누기'}[ask],
        icon, counters, divide, crossed, clips, answer, sample:[clips[answer]],
        intro:!equation?[]:[clips[ask==='plus'?a:other],'op-'+ask,clips[ask==='plus'?extra:give]],
        choices:optionsFor(answer,rangeOf(high+1),size), hint:courseLines['hint-'+ask],
        equation:equation && equation+' = ?', explain:equation ? equation+' = '+answer : '모두 '+answer+'개예요.' };
    }
    return [task('count',fruit,a,a,0,a), task('plus',fruit,total,a,0,total),
      task('minus',second,other,other,give,other-give)];
  }
  const rows=pondWords[age];
  const indices=rangeOf(rows.length);
  const [i,j]=takeQuestions('pond-words-'+age,indices,2);
  const others=indices.filter(n=>n!==i && n!==j);
  const [word,scene,clue]=rows[i];
  const [fresh,newScene,newClue]=rows[j];
  const sound=n=>'pond-word-'+age+'-'+n;
  const describe=n=>'pond-clue-'+age+'-'+n;
  // Other words are distractors. Keep the new example out of the initial choices.
  const candidates=[word,...others.map(n=>rows[n][0])];
  const letters=[...word];
  const chars=[...rows.map(r=>r[0]).join('')];
  const spare=shuffled(chars.filter(c=>!word.includes(c)))[0];
  const pieces=shuffled(level===2?[...letters,spare]:letters);
  const gap=level===0?0:Math.floor(Math.random()*fresh.length);
  return [
    { step:'그림과 낱말', ask:'names', pondPage:scene, line:'pond-guess', prompt:clue,
      intro:[describe(i)], answer:word, choices:optionsFor(word,candidates,Math.min(size,candidates.length)),
      clips:Object.fromEntries(rows.map(([w],n)=>[w,sound(n)])),
      hint:word[0]+' □'.repeat(word.length-1), hintAudio:[sound(i)], sample:[sound(i)], explain:word },
    { step:'낱말 만들기', ask:'train', pondPage:scene, train:true, model:word, intro:[sound(i)],
      choices:pieces, clips:syllableClips(pieces), hint:letters.join(' → '), hintAudio:[sound(i)], sample:[sound(i)], explain:word+' 완성!' },
    { step:'새 그림으로 해 보기', ask:'train', pondPage:newScene, line:'pond-new',
      prompt:newClue+'\n빈칸에 들어갈 글자는?', intro:[describe(j)], answer:fresh[gap],
      focusWord:[...fresh].map((c,n)=>n===gap?'<mark>□</mark>':c).join(''),
      choices:optionsFor(fresh[gap],chars,size), clips:syllableClips(chars),
      hint:[...fresh].join(' → '), hintAudio:[sound(j)], sample:[sound(j)], explain:fresh },
  ];
}

// Folded paper boats. Each paper has a different flag motif as well as a colour.
const papers = [
  ['빨간 하트', '#fa6555','#c33b39','M0 7C-17 -5 -5 -11 0 -5C5 -11 17 -5 0 7Z'],
  ['노란 별', '#ffbe20','#d97d00','M0-9 2.8-3 9-2 4 2 6 9 0 5-6 9-4 2-9-2-2.8-3Z'],
  ['초록 나뭇잎', '#17b582','#087766','M-7 7Q-11-7 8-8Q11 9-7 7L3-4Z'],
  ['파란 달', '#498ff7','#2557ad','M4-8A9 9 0 1 0 9 4Q-4 5 4-8Z'],
  ['보라 꽃', '#aa73e2','#7d44ad','M0-4C-6-15-15-5-5 0C-15 6-5 15 0 5C7 15 15 5 5 0C15-5 5-15 0-4Z'],
];

function paperBoat(index) {
  const [,light,dark,mark] = papers[index];
  return `<svg class="paper-boat" viewBox="0 0 116 94" aria-hidden="true" stroke-linejoin="round">
    <ellipse cx="58" cy="80" rx="41" ry="7" fill="#1a7a83" opacity=".22"/>
    <path d="M58 56V7" stroke="#92531e" stroke-width="3" stroke-linecap="round"/>
    <path d="M59 6l25 4-25 7Z" fill="${dark}"/>
    <path d="M15 52l40-38v41Z" fill="#fffbea" stroke="#efdfc4" stroke-width="1.5"/>
    <path d="M61 23l30 27-30 4Z" fill="${light}"/>
    <path transform="translate(42 41) scale(.82)" d="${mark}" fill="${dark}"/>
    <path d="M5 49l53 11 53-11-22 31H27Z" fill="${light}" stroke="${dark}" stroke-width="2"/>
    <path d="M58 60 27 80h62Z" fill="${dark}"/>
    <path d="M10 51l48 9 48-9" stroke="#fff" opacity=".65" fill="none" stroke-width="3"/>
    <path d="M9 79q5 4 11 3m78-2 8-2m-67 9h32" stroke="#fff" fill="none" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

function boatCover() {
  return `<span class="boat-cover" aria-hidden="true">${paperBoat(0)}${paperBoat(1)}</span>`;
}

function playBoats(run) {
  const {item,age,level,target}=run;
  const places=[[22,29],[76,20],[51,54],[22,76],[49,17],[80,69]];
  render(`<section class="play-room boats-room">
    ${levelHeading(run)}
    ${lineRow('boats-ask',pondLines['boats-ask'],'prompt')}
    <div class="palette" role="group" aria-label="색종이 고르기">${papers.map(([label],i)=>
      `<button aria-label="${label}" aria-pressed="${i===0}">${paperBoat(i)}</button>`).join('')}</div>
    <div class="playfield" role="group" aria-label="배를 띄울 연못">
      ${places.slice(0,target).map(([x,y],i)=>
        `<button class="mooring" style="left:${x}%;top:${y}%;--offset:${-i*.63}s"></button>`).join('')}
    </div>
    <div class="play-message" role="status"></div>
    <div class="play-actions">
      <button class="pill reset">${icon('replay')}다시</button>
      <button class="pill undo" disabled>되돌리기</button>
      <button class="pill done" disabled>놀이 마치기 ${icon('next')}</button>
    </div>
  </section>`);
  attachTutorial('boats');
  bindLevels(run);
  const palette=app.querySelectorAll('.palette button');
  const slots=[...app.querySelectorAll('.mooring')];
  const done=app.querySelector('.done');
  const undo=app.querySelector('.undo');
  const status=app.querySelector('.play-message');
  const history=[];
  let selected=0;
  palette.forEach((button,i)=>button.onclick=()=>{
    palette[selected].setAttribute('aria-pressed','false');
    selected=i;
    button.setAttribute('aria-pressed','true');
  });
  function paint(i,paper) {
    const slot=slots[i];
    if (paper===undefined) {
      delete slot.dataset.paper;
      slot.innerHTML='<span class="ripple">+</span>';
    } else {
      slot.dataset.paper=paper;
      slot.innerHTML=paperBoat(paper);
    }
    slot.setAttribute('aria-label',(i+1)+'번 '+(paper===undefined?'빈 물결':papers[paper][0]+' 배'));
  }
  function update() {
    const count=slots.filter(b=>b.hasAttribute('data-paper')).length;
    const earned=showProgress(run,count);
    done.disabled=!run.won && !count;
    undo.disabled=!history.length;
    status.textContent=count===target?'배를 다 띄웠어요! 색도 바꿔 봐요.':count?'다른 색으로도 꾸며 봐요.':'';
    if (earned) speak([earned]);
  }
  slots.forEach((button,i)=>{
    paint(i);
    button.onclick=()=>{
      const previous=button.dataset.paper;
      if (previous===String(selected)) return;
      history.push([i,previous]);
      paint(i,selected);
      popSound();
      update();
    };
  });
  undo.onclick=()=>{paint(...history.pop()); update();};
  done.onclick=()=>finishActivity(run);
  app.querySelector('.reset').onclick=()=>startActivity(item,age,level);
  speak(['level-'+level,'boats-ask','boats-fill']);
}
