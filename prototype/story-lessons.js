// Use a real page of the selected book. The spoken line is a reading exercise,
// not a prescribed reaction to a real social situation. Pages are zero-based.
// [book, page, visual description, picture clue, speech goal, phrase chunks]
const storyLessons = [
  [
    ['tiger',5,'엄마가 줄에 매달린 곶감을 잡아요.','주황색 곶감을 찾아요.','곶감을 달라는 말을 찾아요.',['곶감','주세요.']],
    ['race',5,'토끼가 나무 그늘에서 눈을 감고 누워요.','잠든 토끼를 찾아요.','토끼에게 잘 자라고 인사해요.',['토끼야,','잘 자.']],
    ['grain',10,'갈림길 양쪽에 발자국이 남았어요.','길 위에 찍힌 발자국을 찾아요.','발자국이 보인다고 말해요.',['발자국이','보여!']],
    ['porridge',2,'빨간 팥이 솥에 쏟아져요.','솥에 넣는 빨간 팥을 찾아요.','팥을 넣자고 말해요.',['팥을','넣자.']],
    ['pear',0,'한 사람이 흰 천을 널고 있어요.','빨랫줄에 널린 흰 천을 찾아요.','빨래를 널겠다고 말해요.',['빨래를','널래.']],
    ['duckling',0,'둥지에 크고 작은 알이 있어요.','둥지 속 알을 찾아요.','알이 크다고 말해요.',['알이','커요.']],
    ['ants',8,'개미가 베짱이에게 빨간 목도리를 건네요.','빨간 목도리를 찾아요.','목도리를 주며 말해요.',['목도리','받아.']],
    ['thumb',2,'분홍색 꽃 안에 작은 아이가 있어요.','꽃 속에 있는 아이를 찾아요.','작은 아이가 어디 있는지 알려 줘요.',['꽃 속에','있어요.']],
    ['pond',2,'노란 오리가 물을 튀겨요.','물을 튀기는 노란 오리를 찾아요.','오리가 물에 뛰어든 소리를 흉내 내요.',['오리가','풍덩!']],
    ['race',10,'거북이가 빨간 결승선을 통과해요.','빨간 띠를 지나가는 거북이를 찾아요.','거북이에게 축하한다고 말해요.',['거북아,','축하해!']],
    ['duckling',11,'하얀 백조들이 하늘을 날아요.','하늘을 나는 하얀 새들을 찾아요.','백조가 날고 있다고 말해요.',['백조가','날아요.']],
    ['pond',7,'초록 풀잎 위에 커다란 물방울이 맺혔어요.','풀잎 위의 물방울을 찾아요.','물방울이 반짝인다고 말해요.',['물방울이','반짝여.']]
  ],
  [
    ['axe',3,'물속으로 도끼가 가라앉아요.','도끼가 연못에 빠지는 장면을 찾아요.','물에 빠진 도끼를 찾아 달라고 부탁해요.',['도끼를','찾아','주세요.']],
    ['pigs',2,'아기 돼지가 빨간 벽돌을 쌓아요.','아기 돼지가 벽돌로 집을 짓고 있어요.','함께 벽돌을 쌓자고 제안해요.',['우리','벽돌을','쌓자.']],
    ['song',4,'도깨비 세 명이 어깨를 들썩여요.','도깨비들이 신나게 춤추는 장면을 찾아요.','친구에게 같이 춤추자고 말해요.',['같이','춤을','추자!']],
    ['ox',6,'소가 밭에서 쟁기를 끌고 있어요.','소가 쟁기를 끌며 밭을 가는 장면을 찾아요.','밭을 가는 소에게 힘을 북돋아 줘요.',['황소야,','힘을','내!']],
    ['judge',2,'남자가 긴 나뭇가지를 들고 있어요.','남자가 기다란 나뭇가지를 들어 올려요.','긴 가지를 잡아 달라고 부탁해요.',['긴','가지를','잡아 줘.']],
    ['jack',4,'아이가 굵은 콩나무 줄기를 타고 올라가요.','아이가 콩나무를 타고 올라가는 장면을 찾아요.','콩나무가 얼마나 높은지 물어요.',['콩나무는','얼마나','높을까?']],
    ['red',3,'빨간 두건을 쓴 아이가 꽃을 따요.','빨간 모자가 꽃을 따는 장면을 찾아요.','꽃향기를 함께 맡아 보자고 말해요.',['꽃향기를','같이','맡아 볼래?']],
    ['band',11,'당나귀와 개, 고양이와 닭이 난롯가에서 쉬어요.','동물들이 따뜻한 난롯가에 모여 잠을 자요.','동물들이 깰까 봐 조용히 걷자고 말해요.',['우리','살금살금','걷자.']],
    ['pond',10,'오리와 거북이가 물을 찰방찰방 튀겨요.','거북이와 오리가 함께 물장구를 쳐요.','물장구를 치자고 친구에게 제안해요.',['함께','물장구를','치자!']],
    ['judge',9,'호랑이가 구덩이로 뛰어들어요.','호랑이가 구덩이로 뛰어드는 그림을 찾아요.','구덩이를 조심하라고 알려 줘요.',['저기','구덩이를','조심해!']],
    ['jack',7,'암탉 옆에 금빛 알이 빛나요.','암탉이 황금 알을 낳았어요.','반짝이는 알을 보고 감탄해요.',['와,','황금 알이','빛나!']],
    ['ox',11,'두 사람이 바구니에 담긴 무를 함께 들어요.','두 사람이 무가 담긴 바구니를 주고받아요.','바구니를 들어 주겠다고 말해요.',['내가','바구니를','들어 줄게.']]
  ],
  [
    ['swallow',1,'흥부가 작은 제비를 두 손에 받쳐 들고 있어요.','다친 새를 돌보려 해요. 어느 장면일까요?','다친 제비를 보살피자고 제안해요.',['우리가','다친','제비를','돌보자.']],
    ['sun',4,'나그네가 바람을 맞으며 빨간 겉옷을 여며요.','바람이 세질수록 옷을 더 꼭 잡았어요. 어떤 모습일까요?','바람 때문에 겉옷을 여민 까닭을 말해요.',['바람이','세서','옷을','여몄어요.']],
    ['siblings',9,'두 아이가 하늘에서 내려온 줄을 함께 잡아요.','오누이가 하늘로 올라갈 방법을 찾았어요. 무엇을 잡았을까요?','오누이가 무엇을 붙잡았는지 설명해요.',['오누이가','함께','동아줄을','잡았어요.']],
    ['kong',3,'항아리 아래 틈으로 물이 새어 나와요.','물을 아무리 부어도 그릇이 차지 않아요. 까닭이 보이는 그림을 골라요.','물이 새는 까닭을 설명해요.',['항아리가','깨져서','물이','새요.']],
    ['palace',9,'토끼가 자라 등에 타고 물을 건너요.','육지로 돌아가려는 토끼를 누가 태워 주었을까요?','토끼가 어떻게 물을 건넜는지 말해요.',['토끼는','자라','등에','탔어요.']],
    ['slipper',7,'시계의 두 바늘이 모두 열두 시를 가리켜요.','마법이 풀릴 시간이 되었어요. 자정을 알려 주는 그림을 찾아요.','열두 시가 되어 돌아가야 한다고 말해요.',['열두 시가','되어서','이제','돌아가야 해.']],
    ['snow',7,'바구니 옆 바닥에 빨간 사과가 놓여 있어요.','공주가 한입 베어 문 열매가 손에서 떨어졌어요. 어떤 열매일까요?','사과가 바닥으로 굴러간 일을 말해요.',['빨간','사과가','바닥에','굴렀어요.']],
    ['king',5,'남자가 손수건을 얼굴에 대고 눈을 크게 떠요.','옷이 보이지 않아 당황했어요. 궁궐에서 손수건을 꺼낸 사람을 찾아요.','보이지 않는다고 솔직하게 말해요.',['제','눈에는','옷이','안 보여요.']],
    ['swallow',4,'흥부가 집 앞에 쪼그려 앉아 새싹을 살펴봐요.','가을에 박을 거두려면 먼저 무엇을 해야 할까요?','씨를 심은 뒤 물을 주자고 제안해요.',['씨를','심고','물을','주자.']],
    ['sun',9,'맑은 하늘 아래 나그네가 손을 이마에 올려요.','햇볕이 뜨거워지자 나그네가 이마에 손을 댔어요. 어느 장면일까요?','너무 더워서 그늘에서 쉬자고 말해요.',['더우니까','나무','그늘에서','쉬자.']],
    ['kong',9,'한 사람이 냇가의 돌 사이에서 꽃신을 발견해요.','시냇물에 빠뜨린 꽃신을 발견했어요. 어떤 장면일까요?','찾은 신발의 주인을 함께 찾자고 말해요.',['꽃신의','주인을','함께','찾아보자.']],
    ['king',3,'금빛 실타래와 베틀이 방에 있어요.','실을 엮어 옷감을 만들려면 어떤 도구가 필요할까요?','베틀로 무엇을 할 수 있는지 알려 줘요.',['베틀로','옷감을','짤 수','있어요.']]
  ]
];
storyLessons.forEach((group,age) => {
  for (const [storyId,page,description,clue,goal,pieces] of group) {
    const sample=['panel',age,lessons[age].length];
    lessons[age].push({scene:sample.join('-'),storyId,page,description,clue,goal,pieces,sample});
  }
});

// Changing difficulty changes the number of options, not the pool. Continue
// through the same class deck, including when an easier level follows a harder one.
function lessonBatch({item,age,target}) {
  const pool=lessons[age].filter(row=>item.id!=='build'||row.pieces);
  return takeQuestions('cards-'+item.id+'-'+age,pool,target);
}

// Do not give away the next question by using its answer as a distractor.
// Cycle through the remaining pictures before showing any of them twice.
function lessonChoices(rows,quiz,level) {
  const pool=shuffled(rows.filter(row=>!quiz.includes(row)));
  // At most 15 distractors from 11 available. Reuse the earliest entries
  // first to leave at least two intervening questions on the challenge level.
  const count=level+1;
  return quiz.map((answer,i)=>{
    const others=rangeOf(count).map(j=>pool[(i*count+j)%pool.length]);
    return shuffled([answer,...others]);
  });
}

function lessonStory(row) {
  if(!row.storyId) return stories.find(s=>s.id===row.scene);
  return row.storyId===book.id ? book : classics.find(s=>s.id===row.storyId);
}

function lessonImage(row) {
  const story=lessonStory(row);
  if (!row.storyId) return picture(story);
  const cell=artCell(story,row.page,true);
  return `<span class="picture ${row.scene} ${cell.className}" style="${cell.style}"
    role="img" aria-label="${row.description}"></span>`;
}

// The example is requested explicitly. Reading a page must leave the lesson,
// chosen level, placed words and position in the question deck intact.
function openLessonPage(row,run,solved) {
  const story=lessonStory(row);
  let title,text,audio;
  if (!solved) {
    title='그림 힌트';
    if(run.item.id==='scene'){
      text=row.clue;
      audio=`scene-${run.age}-${lessons[run.age].indexOf(row)}`;
    } else {
      const sample=utterance(run.item.id==='build' ? row.buildSample || row.sample : row.sample);
      text=sample.text;
      audio=sample.audio;
    }
  } else if (row.storyId) {
    const content=storyContent(story,run.age,true);
    title=story.title+' · '+(row.page+1)+'장';
    text=content.pages[row.page];
    audio=content.audioKey+'-'+row.page;
  } else {
    title=story.title;
    text=story.setting;
    audio=story.id+'-setting';
  }
  const panel=document.createElement('dialog');
  panel.setAttribute('aria-labelledby','lesson-page-title');
  panel.className='lesson-page';
  panel.innerHTML=`<div class="peek-heading"><h2 id="lesson-page-title">${title}</h2>
      <button class="pill" autofocus>닫기</button></div>
    ${lessonImage(row)}
    ${lineRow(audio,text,'excerpt')}
    <button class="primary">문제로 돌아가기</button>`;
  document.body.append(panel);
  const voice=panel.querySelector('.listen');
  voice.onclick=()=>speak([audio],voice);
  panel.oncancel=e=>{e.preventDefault();close();};
  function close() {
    stopAudio();
    panel.close();
    panel.remove();
  }
  panel.querySelector('.pill').onclick=panel.querySelector('.primary').onclick=close;
  panel.showModal();
  speak([audio],voice);
}

function bindLessonPage(board,row,run) {
  const tool=document.createElement('button');
  tool.className='pill see-panel';
  tool.setAttribute('aria-haspopup','dialog');
  tool.innerHTML=icon('picture')+'그림 힌트';
  const result=board.next.parentElement;
  result.classList.add('lesson-tools');
  result.insertBefore(tool,board.next);
  let misses=0;
  tool.onclick=()=>{
    if(board.next.hidden)run.review.add(row);
    tool.classList.remove('suggest-help');
    openLessonPage(row,run,!board.next.hidden);
  };
  board.onResult=success=>{
    if(success) {
      tool.innerHTML=icon('tale')+(row.storyId?'동화 한 장':'상황 보기');
      tool.classList.remove('suggest-help');
    } else {
      run.review.add(row);
      if(++misses>=2)tool.classList.add('suggest-help');
    }
  };
}
