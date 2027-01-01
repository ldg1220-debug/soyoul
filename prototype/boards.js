// No assessment, timer or persistent progress on either exploration board.
const boardLines = {
  'table-start':'단을 고르고 식을 눌러요. 같은 수를 몇 번 더하는지 살펴봐요.',
  'table-pick':'다른 단도 골라 봐요.',
  'abc-start':'글자를 누르면 이름과 낱말을 들을 수 있어요.',
  'abc-pick':'글자를 눌러 봐요.',
  'post-start':'그림에 맞는 글자를 골라 편지를 보내요.',
  'post-pair':'큰 글자와 짝이 되는 작은 글자를 찾아요.',
  'post-copy':'위에 있는 낱말을 보고, 차례로 글자를 골라요.',
  'post-find':'낱말을 듣고, 빈칸에 들어갈 글자를 찾아요.',
  'post-stamp':'편지가 도착했어요!',
  'post-done':'편지 세 통을 모두 보냈어요!',
  'post-spell':'한 글자씩 들어 볼까요?',
  'post-help':'밑줄 친 곳에 들어갈 글자를 눌러 봐요.',
  'post-next':'다음 편지도 보내 볼까요?',
  'table-hide':'답을 가렸어요. 식을 누르면 답을 볼 수 있어요.',
};
function readNumber(n) {
  const digits='영일이삼사오육칠팔구';
  return n<10?digits[n]:(n>=20?digits[Math.floor(n/10)]:'')+'십'+(n%10?digits[n%10]:'');
}
for(let i=2;i<=9;i++) for(let j=1;j<=9;j++){
  boardLines['fact-'+i+'-'+j]=readNumber(i)+' 곱하기 '+readNumber(j)+', '+readNumber(i*j)+'.';
}

function boardLinks(age,support){
  if(age==='little' || !['both','math','english'].includes(support))return '';
  const ids=support==='both'?(age===0?['english','math']:['math','english']):[support];
  return `<div class="board-links">${ids.map(id=>id==='math'?
    `<button data-learn="table"><b>${[2,5,7][age]}×</b><span>구구단 판<small>${['묶어 보기','곱셈 익히기','가리고 확인하기'][age]}</small></span></button>`:
    `<button data-learn="abcBoard"><b lang="en">Aa</b><span>알파벳 판<small>${['그림과 소리','대문자와 소문자','첫 글자 찾기'][age]}</small></span></button>`).join('')}
    ${support==='english'?postEntry():''}
    ${support==='math'?`<button class="shop-entry" aria-haspopup="dialog">${purseArt()}<span>가게 놀이<small>${stalls[age].name}</small></span></button>`:''}
  </div>`;
}

function openLearningBoard(id,age,restore){
  const math=id==='table';
  setScreen(false);
  const title=math?'구구단 판':'알파벳 판';
  const intro=math?'table-start':'abc-start';
  opened(title,math?'접시마다 두 개씩 담아 보고 몇 개가 되는지 함께 세어 보세요.':'주변에서 영어 글자를 찾고 판에서 같은 글자를 짚어 보세요.');
  render(`<section class="explore-board ${math?'table-board':'abc-board'}">
    <h1 tabindex="-1">${title}</h1>
    ${lineRow(intro,boardLines[intro],'prompt')}
    <div class="board-work"></div>
    <div class="board-nav">
      <button class="pill back-learn">배움으로</button>
      <button class="primary begin-quiz">${math?'여러 단 섞어 풀기':'알파벳 문제 풀기'}${icon('next')}</button>
    </div>
  </section>`);
  attachTutorial(id);
  app.querySelector('.back-learn').onclick=()=>showHome();
  app.querySelector('.begin-quiz').onclick=()=>{
    const quiz=courses.find(c=>c.id===(math?'times':'abc'));
    startActivity(quiz,age,math?Math.min(age,1):age);
  };
  const panel=app.querySelector('.board-work');
  if (math) timesTable(panel,age,restore);
  else {
    quietPrompt(app.querySelector('.abc-board .prompt span'),'글자와 그림을 살펴봐요.');
    letterChart(panel,age);
  }
  if (!restore) speak([intro]);
}

function timesTable(panel,age,restore) {
  let {a,b,hide,revealed}=restore || {a:[2,5,7][age],b:1,hide:age===2,revealed:false};
  panel.innerHTML=`<div class="factor-tabs" role="group" aria-label="단 선택">
    ${rangeOf(8,2).map(n=>`<button class="pill">${n}단</button>`).join('')}
    </div>
    <div class="fact-view">
      <div class="fact-dots"></div>
      <div><div class="large-fact" role="status"></div><div class="addition"></div>
      <button class="pill reveal-fact"></button></div>
    </div>
    <div class="hide-row"><button class="pill practice-table"></button>
      <button class="pill hide-answers">답 가리기</button></div>
    <div class="fact-grid">${rangeOf(9).map(()=>'<button></button>').join('')}</div>`;
  const buttons=[...panel.querySelectorAll('.factor-tabs button')];
  const expressions=[...panel.querySelectorAll('.fact-grid button')];
  const sound=panel.querySelector('.reveal-fact');
  const mask=panel.querySelector('.hide-answers');
  const practice=panel.querySelector('.practice-table');
  practice.onclick=()=>tablePractice(age,{a,b,hide,revealed});
  function draw(){
    practice.innerHTML=`${a}단만 연습 ${icon('next')}`;
    mask.textContent=hide?'답 모두 보기':'답 가리기';
    const covered=hide && !revealed;
    buttons.forEach((el,i)=>el.setAttribute('aria-pressed',i+2===a));
    mask.setAttribute('aria-pressed',hide);
    panel.querySelector('.large-fact').textContent=`${a} × ${b} = ${covered?'?':a*b}`;
    panel.querySelector('.fact-dots').innerHTML=`<div role="img" aria-label="${a}개씩 ${b}묶음">
      ${rangeOf(b).map(()=>`<div>${'<i></i>'.repeat(a)}</div>`).join('')}</div>`;
    panel.querySelector('.addition').textContent=b===1?a+'개씩 한 묶음':Array(b).fill(a).join(' + ');
    sound.innerHTML=covered?'답 확인하기':icon('sound')+'식 읽기';
    expressions.forEach((el,i)=>{
      const n=i+1;
      el.setAttribute('aria-pressed',n===b);
      el.innerHTML=`<span>${a} × ${n}</span><b>= ${hide && (n!==b || covered)?'?':a*n}</b>`;
    });
  }
  function show() {
    revealed=true;
    draw();
    speak(['fact-'+a+'-'+b]);
  }
  buttons.forEach((el,i)=>el.onclick=()=>{
    a=i+2;b=1;revealed=false;draw();
    speak(hide?['num-'+a,'op-times','num-1']:['fact-'+a+'-1']);
  });
  expressions.forEach((el,i)=>el.onclick=()=>{
    if(hide && b!==i+1){
      b=i+1;revealed=false;draw();
      speak(['num-'+a,'op-times','num-'+b]);
    } else {b=i+1;show();}
  });
  sound.onclick=show;
  mask.onclick=()=>{
    hide=!hide;revealed=false;
    draw();
    if(hide)speak(['table-hide']);else stopAudio();
  };
  draw();
}

function letterImage(i) {
  const upper=alphabet[i][0];
  const known={A:0,C:4,D:35,H:14,M:1,R:23,U:15,W:2};
  if (upper in known) return studyImage(known[upper]);
  const cell='BEFGIJKLNOPQSTVXYZ'.indexOf(upper);
  // The fish reaches its grid line. The violin and xylophone share a
  // boundary left of the grid line. Fit their actual square viewports.
  const frame={F:[582,0,305],V:[562,579,308],X:[870,579,308]}[upper];
  let layout=`background-position:${cell%6*20}% ${Math.floor(cell/6)*50}%`;
  if(frame) {
    const [x,y,side]=frame;
    layout=`background-size:${1774*100/side}% ${887*100/side}%;background-position:${x*100/(1774-side)}% ${y*100/(887-side)}%`;
  }
  return `<span class="abc-picture" role="img" aria-label="${alphabet[i][3]}" style="${layout}"></span>`;
}

function letterChart(panel,age){
  let index=[0,1,17][age],mode=age,revealed=false;
  panel.innerHTML=`<div class="letter-modes">
    ${['그림과 소리','짝꿍 글자','첫 글자 찾기'].map(t=>`<button class="pill">${t}</button>`).join('')}</div>
    <div class="letter-view" role="status"></div>
    <div class="letter-nav"><button class="pill prev-letter" aria-label="이전 글자">${icon('next')}</button>
    <button class="pill hear-letter">글자 듣기</button><button class="pill hear-word">낱말 듣기</button>
    <button class="pill next-letter" aria-label="다음 글자">${icon('next')}</button></div>
    <div class="writing-links"><button class="pill trace-letter">${icon('edit')}따라 쓰기</button>
      <button class="pill trace-word">${icon('edit')}낱말 쓰기</button></div>
    ${postEntry()}
    <div class="letter-grid" lang="en">${alphabet.map(()=>'<button></button>').join('')}</div>`;
  panel.querySelector('.open-post').onclick=e=>openPost(age,writingReturn(e.currentTarget));
  const card=panel.querySelector('.letter-view');
  const modes=panel.querySelectorAll('.letter-modes button');
  const keys=panel.querySelectorAll('.letter-grid button');
  const hear=panel.querySelector('.hear-letter');
  const write=panel.querySelector('.trace-letter');
  write.onclick=()=>practiceWriting(age,alphabet[index][0],write);
  const wordButton=panel.querySelector('.trace-word');
  wordButton.onclick=()=>openNotebook(age,'en',alphabet[index][2],wordButton);
  const covered=()=>mode===2 && !revealed;
  function draw(){
    const [big,name,word,meaning]=alphabet[index];
    const small=big.toLowerCase();
    modes.forEach((el,i)=>el.setAttribute('aria-pressed',mode===i));
    card.innerHTML=`${letterImage(index)}<div>
      ${covered()?'':`<div class="letter-pair"><b lang="en">${big} ${small}</b>${name}</div>`}
      <div class="english-example" lang="en">${[...word].map((c,i)=>
        i?'<span>'+c+'</span>':'<strong>'+(covered()?'□':small)+'</strong>').join('')}</div>
      <span>${meaning}</span><small class="letter-clue"></small>
      ${covered()?'':spellControl()}</div>`;
    const spell=card.querySelector('.spell-it');
    if(spell)spell.onclick=()=>saySpelling(index,spell,[...card.querySelectorAll('.english-example>*')],card.querySelector('[role=img]'));
    hear.classList.toggle('reveal',covered());
    write.innerHTML=icon('edit')+(covered()?'정답 보고 따라 쓰기':big+' '+small+' 따라 쓰기');
    wordButton.hidden=covered();
    hear.textContent=covered()?'글자 확인':'글자 듣기';
    keys.forEach((el,i)=>{
      const upper=alphabet[i][0];
      el.setAttribute('aria-pressed',i===index&&!covered());
      el.textContent=mode===0?upper:mode===1?upper+upper.toLowerCase():upper.toLowerCase();
    });
  }
  function go(i) {
    index=(i+26)%26;
    revealed=false;draw();
    speak(covered()?['english-'+index]:['alphabet-'+index,'english-'+index]);
  }
  modes.forEach((el,n)=>el.onclick=()=>{ mode=n;go(index); });
  keys.forEach((el,i)=>el.onclick=()=>{
    if (!covered()) return go(i);
    if (index!==i) {
      speak(['alphabet-'+i,'english-'+index]);
      card.querySelector('strong').textContent='□';
      card.querySelector('.letter-clue').textContent=alphabet[i][0].toLowerCase()+' 대신 다른 글자를 골라 봐요.';
      return;
    }
    revealed=true;draw();
    speak(['alphabet-'+index,'english-'+index]);
  });
  hear.onclick=()=>{
    if(covered()){revealed=true;draw();}
    speak(['alphabet-'+index]);
  };
  panel.querySelector('.hear-word').onclick=()=>speak(['english-'+index]);
  panel.querySelector('.prev-letter').onclick=()=>go(index-1);
  panel.querySelector('.next-letter').onclick=()=>go(index+1);
  draw();
}

// The quiz only reveals the whole picture and the spelling once solved.
// Keep two copies of the same letter independently addressable (banana).
function solvedEnglish(note,index) {
  const [upper,name,word,meaning]=alphabet[index];
  // Keep the unbroken model above the keys when they wrap on small phones.
  const cut=word.length>5?Math.floor(word.length/2):word.length;
  const buttons=[...word].map((c,i)=>`<button type="button" class="word-key"
    aria-label="${i+1}번째 알파벳 ${c}" ${soundOn?'':'disabled'}><span lang="en">${c}</span></button>`);
  const strips=[buttons.slice(0,cut),buttons.slice(cut)].filter(part=>part.length)
    .map(part=>'<span>'+part.join('')+'</span>').join('');
  note.classList.add('abc-recall');
  note.innerHTML=`<div class="recall-caption">
    <div class="recall-art">${letterImage(index)}</div>
    <div><b lang="en">${upper} ${upper.toLowerCase()}</b> · ${name}<div><span lang="en">${word}</span> · ${meaning}</div></div>
    <button class="listen" aria-label="낱말 듣기" data-listen="낱말 듣기">${icon('sound')}</button></div>
    <div class="recall-letters" role="group" aria-label="${word} 철자">${strips}</div>
    ${spellControl()}`;
  const keys=[...note.querySelectorAll('.word-key')];
  const picture=note.querySelector('.recall-art');
  const listenWord=note.querySelector('.listen'),spell=note.querySelector('.spell-it');
  keys.forEach((button,i)=>button.onclick=()=>speak([abcSound(word[i])],null,false,[button]));
  listenWord.onclick=()=>speak(['english-'+index],listenWord,false,[picture]);
  spell.onclick=()=>saySpelling(index,spell,keys,picture);
}
