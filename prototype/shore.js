// A short, optional story in the world of 우리만의 수영장. Page numbers
// refer to the original picture book, so the friends keep the same appearance.
const shoreWords = {
  duck:['오리','꽥꽥! 노란 오리예요.','flap'],
  turtle:['거북이','엉금엉금, 거북이예요.','step'],
  leaf:['풀잎','사각사각, 초록 풀잎이에요.','leaf'],
  drop:['물방울','똑! 맑은 물방울이에요.','drop'],
  petal:['꽃잎','팔랑팔랑, 분홍 꽃잎이에요.','leaf'],
  flower:['꽃','활짝 핀 꽃이에요.','leaf'],
  shell:['등딱지','단단한 거북이 등딱지예요.','step'],
  pond:['연못','찰랑찰랑, 넓은 연못이에요.','drop'],
  pool:['웅덩이','찰박찰박, 작은 웅덩이예요.','drop'],
  wave:['물결','동글동글, 물결이 퍼져요.','drop'],
  splash:['물보라','첨벙! 물보라가 튀어요.','flap'],
  feet:['발자국','콩콩! 두 친구의 발자국이에요.','step'],
  sun:['해','반짝! 해가 지고 있어요.','leaf'],
};
// One line per group, then two or three positions on that particular panel.
// A pair of page IDs means a free choice. A single ID is a continuation.
const shoreScenes = {
  1: {
    lines:['어디 갈까?', '오리와 거북이예요. 어디로 갈까요?',
      '비가 그쳤어요. 오리와 거북이는 어디로 놀러 갈까요?',
      '둘이 소풍을 나왔어요. 물소리와 꽃향기 중 무엇을 따라갈까요?'],
    spots:[['duck',58,58],['turtle',21,57],['flower',87,80]],
    next:[5,7],
  },
  5: {
    lines:['물이 깊어. 어떡하지?', '“깊은 물은 무서워.” 어떻게 할까요?',
      '“나는 물이 깊어서 무서워.” 거북이에게 뭐라고 말할까요?',
      '거북이는 같이 놀고 싶지만 깊은 물이 걱정된대요. 오리가 어떤 제안을 하면 좋을까요?'],
    spots:[['turtle',16,59],['duck',79,65],['pond',53,84]],
    next:[6,9],
  },
  7: {
    lines:['물방울이 똑! 어디 볼까?', '꽃잎 옆에 물방울이 반짝! 어디로 갈까요?',
      '풀잎 위로 물방울이 굴러요. 꽃향기를 맡을까요? 물방울을 따라갈까요?',
      '꽃향기가 바람을 타고 퍼져요. 풀잎 위에 맺힌 물방울은 어디로 굴러갈까요?'],
    spots:[['petal',26,61],['drop',52,33],['flower',73,84]],
    next:[6,8],
  },
  6: {
    lines:['풀밭에서 쉬자.', '풀밭에 앉아 도란도란 이야기해요.',
      '오리가 풀밭에 앉았어요. “우리 여기서 꽃을 보며 쉬자.”',
      '두 친구는 나란히 앉아 꽃 이름을 지어 줬어요. “이 노란 꽃은 네 발을 닮았어!”'],
    spots:[['shell',19,62],['duck',77,59],['flower',50,84]], next:[11],
  },
  8: {
    lines:['작은 웅덩이네!', '저기 작은 웅덩이가 반짝여요.',
      '물방울이 떨어진 곳에 작은 웅덩이가 있어요. “거북아, 여길 봐!”',
      '물방울이 작은 웅덩이에 떨어졌어요. “발이 닿는 곳을 찾았어. 같이 볼래?”'],
    spots:[['pool',33,74],['duck',75,47],['leaf',46,27]], next:[10],
  },
  9: {
    lines:['발이 닿네!', '얕은 곳에 발을 쏙! “여긴 괜찮아.”',
      '“발이 닿는 곳을 찾았어.” 거북이는 스스로 한 발을 내디뎠어요.',
      '오리는 거북이가 살펴볼 때까지 기다렸어요. “여긴 바닥이 느껴져. 나도 놀래!”'],
    spots:[['wave',38,75],['duck',78,42],['shell',17,42]], next:[10],
  },
  10: {
    lines:['같이 첨벙!', '둘이 함께 첨벙첨벙! 신나는 물놀이예요.',
      '작은 웅덩이가 둘만의 수영장이 됐어요. “같이 놀아서 더 좋아!”',
      '거북이가 발을 구르자 오리도 따라 했어요. 작은 물보라 두 개가 햇빛 속에서 만났어요.'],
    spots:[['splash',14,38],['duck',76,49],['turtle',34,52]], next:[],
  },
  11: {
    lines:['해님, 잘 자!', '노을이 참 예뻐요. “내일 또 만나!”',
      '함께 쉬다 보니 하늘이 분홍빛이에요. “내일도 꽃을 보러 오자.”',
      '풀밭에서 나눈 이야기가 노을만큼 길어졌어요. “오늘은 가만히 같이 있어 줘서 고마워.”'],
    spots:[['sun',51,26],['feet',49,84],['petal',24,67]], next:[],
  },
};
const shoreLines = {
  'shore-title':'오리랑 어디 갈까?',
  'shore-spot':'그림에서 동그라미를 눌러 봐요.',
  'shore-pick':'가고 싶은 그림을 골라요.',
  'shore-skip':'동그라미를 누르지 않고 다음으로 가도 돼요.',
  'shore-next':'다음 장면을 볼까요?',
  'shore-5':'연못으로', 'shore-7':'꽃밭으로',
  'shore-rest':'풀밭에서 쉬자', 'shore-9':'얕은 곳을 찾자',
  'shore-flowers':'꽃을 보자', 'shore-8':'물방울을 따라가자',
  'shore-another':'다른 길로 가 볼까요?',
  'draw-title':'연못 그림판',
  'draw-free':'색을 고르고 마음대로 그려 봐요.',
  'draw-start':'동그라미부터 선을 따라가요. 톡 눌러도 돼요.',
  'draw-dot':'시작점을 톡 눌러요.',
  'draw-touch':'시작점부터 손가락으로 그려요.',
  'draw-done':'완성했어요! 다음 그림도 그려 볼까요?',
  'draw-next':'다음 점에서 이어요.',
  'draw-clear':'종이를 깨끗하게 비웠어요.',
  'draw-line':'곧은 길', 'draw-hill':'언덕', 'draw-water':'물결',
  'draw-zig':'지그재그', 'draw-ring':'동그라미', 'draw-heart':'하트',
  'draw-color':'색을 골라요.', 'draw-demo':'종이를 톡 눌러 봐요.',
};
for (const [word,[name,sentence]] of Object.entries(shoreWords)) shoreLines['spot-'+word]=sentence;
for (const [page,scene] of Object.entries(shoreScenes)) {
  scene.lines.forEach((line,i)=>{shoreLines['shore-line-'+page+'-'+i]=line;});
}

function shoreLink(kind) {
  const story = kind==='story';
  const picture = story ? pondPicture(10) : pondPicture(7);
  const name = story ? '오리랑 어디 갈까?' : filters.support==='hangul' && filters.age!=='little'?'한글 따라 쓰기':'연못 그림판';
  const note = story ? '내가 고르는 동화' : filters.age==='little' ? '쓱쓱 · 선 그리기' : '한글 · ABC · 숫자';
  return `<button class="shore-link ${kind}-link" data-shore="${kind}">${picture}
    <span><small>${note}</small>${name}</span>${icon('next')}</button>`;
}

function bindShoreLinks(back) {
  const {age, support, mode} = filters;
  const tab = mode==='learn' && support==='math' ? 'digits' :
    mode==='learn' && support==='hangul' ? 'letters' : 'lines';
  app.querySelectorAll('[data-shore]').forEach(button=>{
    button.onclick = e=>button.dataset.shore==='story' ? startShore(age,back,e) : openSketch(age,tab,back);
  });
}

// Short, quiet rustles and splashes are separate from the spoken word.
// Generate only on demand. Repeated taps never layer the same sound.
let shoreNoise;
function shoreSound(sound) {
  if (!tapsOn || !window.AudioContext) return;
  popContext ||= new AudioContext();
  const ctx = popContext;
  shoreNoise?.stop();
  const count = Math.ceil(ctx.sampleRate*.32);
  const buffer = ctx.createBuffer(1,count,ctx.sampleRate);
  const wave = buffer.getChannelData(0);
  const [softness,gap] = {leaf:[.45,0],step:[.065,.16],flap:[.18,.105],drop:[.13,0]}[sound];
  let last=0;
  for (let i=0; i<count; i++) {
    const t=i/ctx.sampleRate;
    const phase = gap && t>gap ? t-gap : t;
    last += (Math.random()*2-1-last)*softness;
    const env = Math.min(1,phase*130)*Math.exp(-phase*(gap?25:13));
    wave[i] = env*(sound==='drop' ? .08*Math.sin(t*(2400+16500*t))+.14*last : .32*last);
  }
  shoreNoise=ctx.createBufferSource();
  shoreNoise.buffer=buffer;
  shoreNoise.connect(ctx.destination);
  shoreNoise.start();
}

function startShore(age, back, entryEvent) {
  setScreen(false);
  opened(shoreLines['shore-title'],'친구와 각자 가고 싶은 곳을 짚고, 둘 다 편한 곳을 함께 찾아보세요.');
  const group = age==='little' ? 0 : age+1;
  const visited = [];
  // Successive forks reuse the same two positions. Only guard a replaced
  // screen so the current scene's words and audio controls stay responsive.
  const guardTap=replacementTapGuard(previous=>!previous.isConnected);
  if(entryEvent?.detail)guardTap(entryEvent);
  function show(page) {
    const {lines,spots,next} = shoreScenes[page];
    const clip = 'shore-line-'+page+'-'+group;
    const choices = next.length===2;
    const done = next.length===0;
    const cue = choices ? 'shore-pick' : done ? 'shore-another' : 'shore-next';
    const label = dest=>dest!==6 ? 'shore-'+dest : page===5 ? 'shore-rest' : 'shore-flowers';
    const stops = spots.slice(0,group<2?2:3);
    const path = [...visited,page];
    render(`<section class="journey ${group===0?'tiny':''}" data-scene="${page}">
      <h1 tabindex="-1">${shoreLines['shore-title']}</h1>
      <div class="journey-layout">
        <div class="explore-panel">
          <div class="spot-map" role="group" aria-label="그림 속 낱말 찾기">
            ${pondPicture(page)}
            ${stops.map(([word,x,y])=>`<button class="spot" data-word="${word}"
              aria-label="${shoreWords[word][0]}" aria-pressed="false" style="left:${x}%;top:${y}%">
              <span aria-hidden="true">＋</span></button>`).join('')}
          </div>
          <div class="found-word" role="status">${icon('tap')}그림 속 동그라미를 눌러 봐요.</div>
        </div>
        <div class="journey-text">
          <div class="trail-progress" aria-label="네 장 중 ${path.length}번째" role="img">
            ${[1,2,3,4].map(n=>`<i class="${n<=path.length?'seen':''}"></i>`).join('')}
          </div>
          ${lineRow(clip,lines[group],'scene-line')}
          ${choices?`<div class="fork" role="group" aria-label="가고 싶은 곳">
            ${next.map(dest=>`<div>
              <button class="trail-go" data-dest="${dest}">${pondPicture(dest)}
                <span>${shoreLines[label(dest)]}</span></button>
              ${listen(label(dest),shoreLines[label(dest)])}
            </div>`).join('')}
          </div>`:done ? `<div class="trail-end">
            <div>${path.map(pondPicture).join('')}</div>
            <button class="primary new-path">${icon('replay')}다른 길로 가기</button>
          </div>`:`<button class="primary trail-go" data-dest="${next[0]}">다음 장면${icon('next')}</button>`}
          <div class="journey-nav">
            ${visited.length?'<button class="pill step-back">이전 장면</button>':''}
            <button class="pill trail-return">${back ? '돌아가기' : '여기까지'}</button>
          </div>
        </div>
      </div>
    </section>`);
    const journey=app.querySelector('.journey');
    journey.addEventListener('click',e=>{
      if(guardTap(e))journey.querySelector('h1').focus({preventScroll:true});
    },true);
    attachTutorial('journey');
    const found = app.querySelector('.found-word');
    for (const button of app.querySelectorAll('.spot')) {
      button.onclick = ()=>{
        const key=button.dataset.word;
        const [name,meaning,sound]=shoreWords[key];
        for (const spot of app.querySelectorAll('.spot')) {
          spot.setAttribute('aria-pressed',String(spot===button));
        }
        found.innerHTML=`<strong>${name}</strong><span>${meaning}</span>`;
        speak(['spot-'+key]);
        shoreSound(sound);
      };
    }
    for (const button of app.querySelectorAll('.trail-go')) {
      button.onclick = ()=>{
        visited.push(page);
        show(Number(button.dataset.dest));
      };
    }
    if (visited.length) app.querySelector('.step-back').onclick=()=>show(visited.pop());
    if (done) app.querySelector('.new-path').onclick=()=>{ visited.length=0; show(1); };
    app.querySelector('.trail-return').onclick=back || (()=>showHome());
    speak([clip,...(page===1?['shore-spot']:[]),cue]);
  }
  show(1);
}
