()=>{
  // Offer choices, including pointing or acting without speaking. Keep all
  // prompts outside the cards so the pictures can be used in a new order.
  const prompts={
    tiger:'아기는 방긋, 호랑이는 깜짝! 두 표정을 얼굴로 보여 줄까요?',
    race:'거북이가 천천히 걸어가요. 옆에서 어떤 말을 해 주고 싶어요?',
    axe:'“이게 네 도끼냐?” 나무꾼이라면 언제 고개를 끄덕일까요?',
    pigs:'똑똑똑! 동생에게 문을 열어 달라고 어떻게 부탁할까요?',
    swallow:'마당을 함께 치우는 형제는 어떤 소리를 들었을까요?',
    sun:'바람이 불 때와 햇볕이 따뜻할 때, 어깨를 어떻게 움직일까요?',
    grain:'밤길에 만난 형제는 어떤 얼굴이었을까요? 두 사람이 되어 봐요.',
    porridge:'팥죽을 한 그릇 더 먹고 싶어요. 할머니께 어떻게 말할까요?',
    pear:'배가 아삭아삭! 내 배를 누구와 나누어 먹고 싶어요?',
    song:'노래가 들리면 도깨비들은 어떻게 춤을 출까요?',
    ox:'내가 키운 무를 건넬 때 어떤 말을 하고 싶어요?',
    judge:'토끼가 처음부터 다시 보자고 했어요. 어떤 그림을 먼저 보여 줄까요?',
    siblings:'낮과 밤 중에 언제 하늘을 비추고 싶어요? 그 그림을 찾아볼까요?',
    kong:'두꺼비가 물을 담도록 도와줬어요. 어떻게 고마움을 전할까요?',
    palace:'토끼와 자라가 처음 만났을 때 자라는 어떤 말을 해 주면 좋았을까요?',
    duckling:'“같이 가자!” 친구를 부를 때 날개를 어떻게 움직일까요?',
    ants:'한 명은 노래하고 한 명은 춤을 춰요. 어느 쪽을 해 보고 싶어요?',
    thumb:'연잎 배를 타고 어디로 가고 싶어요? 손가락으로 길을 그려 봐요.',
    jack:'아주 큰 발이 쿵, 쿵! 손가락으로 작은 발소리도 내 볼까요?',
    red:'할머니와 빵을 나누고 싶어요. 어떻게 말을 건넬까요?',
    band:'음악대에 들어간다면 어떤 동물의 소리를 내고 싶어요?',
    slipper:'친구가 춤을 추자고 해요. 지금은 쉬고 싶다면 어떻게 전할까요?',
    snow:'다시 만난 친구들에게 어떤 인사를 해 주고 싶어요?',
    king:'내 눈에는 어떻게 보이나요? 그림 하나를 골라 보이는 것을 찾아봐요.',
    pond:'오리와 거북이가 함께 놀아요. 어떤 놀이에 같이 끼고 싶어요?',
  };
  const books=['우리 전래','세계 명작'].flatMap(group=>classics.filter(s=>s.origin===group)).concat(book);
  const group=s=>s.origin||'소율이랑 창작';
  const section=s=>s===book?'pond-paper':s.origin==='세계 명작'?'world':'korea';
  function banner(label,right){
    return `<div class="row-title"><span>소율이랑　·　${label}</span><span>${right}</span></div>`;
  }
  function tile(s,n){
    return `<a href="#paper-${s.id}" class="${section(s)}">${chapterPicture(s,0,true)}
        <span>${s.title}</span><small>${n+2}쪽</small></a>`;
  }
  function paper(s,n){
    const scenes=pictureBooks[s.id].map((_,i)=>`<div class="piece">${chapterPicture(s,i,true)}</div>`);
    if(!prompts[s.id]||scenes.length!==12)throw Error(s.id);
    return `<section class="story-paper ${section(s)}" id="paper-${s.id}">
      ${banner(group(s),`<a href="#paper-home">전체 목차로　↗</a>`)}
      <h1>${s.title}</h1>
      <div class="question">${prompts[s.id]}</div>
      <div class="scene-cards">${scenes.join('')}</div>
      <div class="how-row"><span>그림 두 장을 골라요</span><b>›</b><span>앞뒤로 놓아 봐요</span><b>›</b><span>다음 일을 상상해요</span></div>
      <footer><span>그대로 짚어도 좋아요. 카드를 자를 때는 어른이 점선을 따라 잘라 주세요.</span>${n+2} / 26</footer>
    </section>`;
  }
  document.title='소율이랑 · 동화 그림 놀이';
  document.body.className='';
  document.body.innerHTML=`<section class="story-paper" id="paper-home">
    ${banner('동화 그림 놀이','25편　·　그림 카드 300장')}
    <h1>어떤 이야기를 펼칠까요?</h1>
    <p>그림을 누르면 그 동화로 가요. 마음에 드는 한 쪽만 인쇄해도 돼요.</p>
    <div class="covers">${books.map(tile).join('')}</div>
    <div class="question">말하거나 몸으로 따라 하거나 그림을 가리켜도 좋아요. 쉬고 싶으면 언제든 쉬어요.</div>
    <footer><span>앱에서 같은 그림을 볼 때는 ‘그림책 12장’의 ‘그림 목차’를 눌러 보세요.</span>1 / 26</footer>
  </section>`+books.map(paper).join('');
  return books.map(s=>s.title);
}
