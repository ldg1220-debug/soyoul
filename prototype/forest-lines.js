// Each choice is [picture cue, my message or gesture, friend's reply,
// scene change, optional next turn]. Nothing in a conversation is scored.
const forestStories = {
  little:[
    {id:'roll', title:'공놀이', place:'field', prop:'ball', idea:'말 대신 공을 가리키거나 고개를 저어도 그대로 받아 주세요.',
      start:['공 굴릴까?',[
        ['ball','공 줘!','또르르, 공이 간다!','roll'],
        ['rest','쉴래.','응. 편하게 쉬어.','rest']
      ]]},
    {id:'soap', title:'비눗방울', place:'lake', prop:'soap', idea:'놀이를 계속할지 물어본 뒤 멈춤 신호가 보이면 바로 멈춰요.',
      start:['비눗방울 더 불까?',[
        ['bubble','더!','방울이 둥실둥실!','bubbles'],
        ['stop','그만.','응, 그만할게.','still']
      ]]},
    {id:'bye', title:'잘 가', place:'dusk', prop:'flowers', idea:'서로 편한 방식으로 인사해요. 눈을 맞추거나 말하지 않아도 괜찮아요.',
      start:['내일 또 보자!',[
        ['wave','손을 흔들어요.','잘 가!','wave'],
        ['nod','고개를 끄덕여요.','내일 만나!','nod']
      ]]},
    {id:'train',title:'칙칙폭폭',place:'room',prop:'train',idea:'손을 들거나 기차를 가리키는 것도 신호예요. 멈춤 신호가 보이면 기차를 바로 세워요.',
      start:['기차 출발할까?',[
        ['train','출발!','칙칙폭폭, 간다!','ride'],
        ['stop','멈춰!','응, 멈췄어.','park']
      ]]},
    {id:'lamp',title:'별빛 등',place:'dusk',prop:'lamp',idea:'밝거나 어두운 것을 고를 수 있게 기다려요. 실제 불빛을 깜빡이지 않아요.',
      start:['별빛 등은 어떻게 할까?',[
        ['glow','켜 줘.','별이 환해졌어.','glow'],
        ['rest','꺼 줘.','응, 껐어.','dark']
      ]]},
    {id:'pages',title:'그림책',place:'sunroom',prop:'pages',idea:'아이가 좋아하는 그림을 손이나 눈으로 가리키면 그림 이름을 함께 말해요.',
      start:['뭐 볼까?',[
        ['flower','꽃!','분홍 꽃이네!','gardenBook'],
        ['ball','공!','통통, 공이네!','ballBook']
      ]]}
  ],
  0:[
    {id:'high', title:'손 인사', place:'garden', prop:'flowers', idea:'손을 마주치기 전 먼저 물어봐요. 손을 내밀지 않으면 기다려요.',
      start:['우리 손바닥을 마주칠까?',[
        ['wave','좋아!','짝! 반가워!','five'],
        ['no','고개를 저어요.','알겠어. 그냥 인사할게.','no']
      ]]},
    {id:'drum', title:'큰 소리', place:'room', prop:'drum', idea:'소리가 불편할 때 쓸 신호를 정하고 어른이 먼저 멈추는 모습을 보여 주세요.',
      start:['북소리가 너무 커?',[
        ['quiet','두 귀를 가려요.','바로 멈출게.','cover'],
        ['stop','북은 그만 치자.','응. 북을 내려놓을게.','still']
      ]]},
    {id:'tower', title:'블록 탑', place:'sunroom', prop:'blocks', idea:'속상한 일이 있을 때 같이 해결할지, 곁에 있어 줄지 물어봐요.',
      start:['내가 쌓은 탑이 무너졌어.',[
        ['blocks','다시 같이 쌓자.','와, 우리 탑이 더 높아졌어!','build'],
        ['heart','옆에 있어 줄게.','고마워. 마음이 좀 나아졌어.','close']
      ]]},
    {id:'wind',title:'바람개비',place:'field',prop:'wind',idea:'도와주기 전에 허락을 구해요. 혼자 해 보겠다고 하면 기다려 주세요.',
      start:['바람개비가 안 도네. 도와줄까?',[
        ['wind','응. 같이 불자.','후우, 같이 부니까 돈다!','spin'],
        ['wait','내가 해 볼래.','그래. 기다릴게.','wait']
      ]]},
    {id:'cap',title:'주운 모자',place:'garden',prop:'cap',idea:'물건을 주우면 주인을 확인해요. 누구 것인지 모르면 가까운 어른에게 전해요.',
      start:['모자가 떨어져 있어.',[
        ['ask','보리야, 네 모자야?','응, 내 거야. 찾아 줘서 고마워!','wear'],
        ['cap','여기 모자가 있어!','내 모자네! 알려 줘서 고마워.','shown']
      ]]},
    {id:'seed',title:'꽃 돌보기',place:'garden',prop:'seed',idea:'같은 일에도 여러 역할이 있어요. 놀이에 참여하거나 지켜보는 방법을 존중해요.',
      start:['우리 꽃이 목마른가 봐.',[
        ['water','내가 물을 줄게.','고마워. 물방울이 반짝여.','pour'],
        ['flower','네가 줄래? 나는 볼래.','좋아. 내가 물을 줄게.','sprinkle']
      ]]}
  ],
  1:[
    {id:'kite', title:'연 빌리기', place:'field', prop:'kite', idea:'물건을 빌릴 때 기다리거나 다른 놀이를 고르는 연습을 해요.',
      start:['내가 만든 연이야. 잘 날지?',[
        ['ask','나도 잠깐 날려 봐도 돼?','내가 조금 더 날리고 싶어.','fly','later'],
        ['heart','멋지다! 날아가는 걸 볼래.','저 구름까지 날려 볼게!','soar']
      ]],
      later:['내가 다 쓰고 줄까?',[
        ['wait','응. 다 쓰면 알려 줘.','그래. 그때 네게 물어볼게.','wait'],
        ['ball','괜찮아. 나는 공놀이 할래.','응, 재미있게 놀아!','solo']
      ]]},
    {id:'drawing', title:'그림 시간', place:'sunroom', prop:'canvas', idea:'아이가 가리킨 것부터 그려 주세요. 말을 덧붙이거나 그대로 두는 것도 선택이에요.',
      start:['같이 그림 그릴래?',[
        ['pencil','응. 내가 고른 걸 그려 줘.','좋아! 종이를 꺼낼게.','ready','draw'],
        ['rest','지금은 쉬고 싶어.','알겠어. 여기서 편히 쉬어.','rest']
      ]],
      draw:['어떤 그림을 그릴까?',[
        ['sun','해를 가리켜요.','해님이 활짝 웃고 있어!','sun'],
        ['flower','꽃을 그려 줘.','여기, 분홍 꽃이 피었어!','flower']
      ]]},
    {id:'space', title:'친구의 마음', place:'lake', prop:'ball', idea:'누군가 혼자 있고 싶다고 하면 권유를 멈추고 서로에게 공간을 줘요.',
      start:['지금은 공놀이를 하고 싶지 않아.',[
        ['nod','알겠어. 혼자 놀고 올게.','응, 내 말을 들어 줘서 고마워.','solo'],
        ['ask','옆에 있어도 될까?','나는 잠깐 혼자 있고 싶어.','wait','alone']
      ]],
      alone:['조금 떨어져 있어 줄래?',[
        ['wave','응. 저쪽에 있을게.','고마워. 나중에 보자.','apart'],
        ['nod','끄덕이고 자리를 옮겨요.','고마워. 편하게 쉴 수 있겠어.','apart']
      ]]},
    {id:'puzzle',title:'빠진 조각',place:'room',prop:'puzzle',idea:'막혔을 때 힌트만 받을지 함께 해결할지 골라요. 아이가 부탁한 만큼만 도와줘요.',
      start:['퍼즐 조각 하나가 안 보이네.',[
        ['ask','어디 있는지 힌트만 줄래?','노란 별 옆을 봐.','clue','piece'],
        ['help','나랑 같이 찾아 줄래?','여기 있다! 같이 끼우자.','fitted']
      ]],
      piece:['파란 조각이 보이니?',[
        ['puzzle','응! 내가 끼워 볼게.','딱 맞네! 그림이 완성됐어.','fitted'],
        ['help','아직 못 찾았어. 짚어 줄래?','여기야. 별 오른쪽이야.','point']
      ]]},
    {id:'raincoat',title:'우산 거리',place:'lake',prop:'umbrella',idea:'함께 걸어도 서로 편한 거리는 달라요. 불편함을 들으면 먼저 멈추고 방법을 물어요.',
      start:['잠깐만. 우산 끝이 내 귀에 닿을 것 같아.',[
        ['stop','멈출게. 얼마나 떨어질까?','한 걸음 더 떨어져 줘.','gap','walk'],
        ['rest','여기서 우산을 접을게.','이제 귀에 안 닿겠어. 고마워.','shut']
      ]],
      walk:['이제 어떻게 갈까?',[
        ['umbrella','이만큼 떨어져서 같이 걷자.','좋아. 이 정도면 편해.','spaced'],
        ['wave','네가 먼저 가. 나는 천천히 갈게.','그래. 저 나무 앞에서 만나자.','lead']
      ]]},
    {id:'fruit',title:'과일 가게',place:'sunroom',prop:'fruit',idea:'친구의 말을 잘못 들었을 때 한 번 더 물어보거나 그림을 짚어 확인해요.',
      start:['과일 가게 놀이하자. 배 주세요!',[
        ['ask','배를 달라고 했어?','응, 노란 배를 사고 싶어.','pear','amount'],
        ['fruit','사과랑 배 중에 짚어 줄래?','여기 노란 배야.','pear']
      ]],
      amount:['배 두 개 있나요?',[
        ['twice','네. 두 개 담아 드릴게요.','두 개 다 있네요. 고맙습니다!','packed'],
        ['wait','잠깐만요. 하나 더 가져올게요.','네, 여기서 기다릴게요.','more']
      ]]}
  ],
  2:[
    {id:'photo', title:'사진과 허락', place:'garden', prop:'photo', idea:'다른 사람과 사진을 공유하려면 먼저 물어보고 망설이거나 거절하면 올리지 않아요.',
      start:['우리 사진을 모둠 대화방에 올려도 돼?',[
        ['stop','내 사진은 올리지 말아 줘.','알겠어. 사진은 올리지 않을게.','hide'],
        ['pencil','사진 대신 그림을 올리면 어때?','좋아. 사진은 넣어 둘게.','hide','instead'],
        ['wait','생각할 시간이 필요해.','네가 허락하기 전에는 올리지 않을게.','wait']
      ]],
      instead:['우리 둘을 그린 그림은 어때?',[
        ['flower','사람은 빼고 꽃만 그려 줘.','좋아. 꽃만 그릴게.','flower'],
        ['stop','아무것도 올리지 않는 게 좋겠어.','알겠어. 우리끼리만 보자.','hide']
      ]]},
    {id:'rain', title:'달라진 계획', place:'rain', prop:'boat', idea:'계획이 바뀌어 속상한 마음을 먼저 들어요. 서로 할 수 있는 일부터 골라요.',
      start:['비가 와서 소풍이 취소됐어. 아쉽다.',[
        ['boat','나도 아쉬워. 실내에서 종이배를 접을까?','좋아. 색종이는 한 장 남았어.','paper','fold'],
        ['heart','잠깐 같이 빗소리를 들을까?','좋아. 창가에서 같이 쉬자.','close'],
        ['rest','혼자 마음을 가라앉히고 싶어.','응. 천천히 쉬어.','apart']
      ]],
      fold:['한 장으로 어떻게 같이 만들까?',[
        ['boats','반으로 나눠서 한 척씩 접자.','작은 배 두 척이 나란히 있네!','boats'],
        ['boat','한 번씩 번갈아 접어서 큰 배를 만들자.','둘이서 멋진 배를 완성했네!','boat']
      ]]},
    {id:'help', title:'도움 요청', place:'room', prop:'books', idea:'싫다고 말하기 어렵거나 안전하지 않으면 바로 믿을 수 있는 어른에게 도움을 청해도 돼요.',
      start:['다른 친구들이 자꾸 네가 싫어하는 별명을 부르네.',[
        ['help','선생님께 같이 가 줄래?','물론이지. 같이 가자.','together','tell'],
        ['stop','그만 불러 달라고 말할래.','네 곁에 있을게. 도움이 필요하면 어른께 같이 가자.','close'],
        ['pencil','말하기 어려워. 쪽지로 도움을 청할래.','좋아. 선생님께 전할 종이를 줄게.','note']
      ]],
      tell:['선생님께 어떻게 알리고 싶어?',[
        ['help','내가 직접 말씀드릴게. 옆에 있어 줘.','알겠어. 곁에 있을게.','close'],
        ['pencil','별명 때문에 힘들다고 써서 보여 드릴래.','응. 같이 전달하자.','note']
      ]]},
    {id:'relay',title:'응원 방법',place:'field',prop:'flags',idea:'함께하는 방법은 여러 가지예요. 소리 내지 않고도 응원하거나 잠시 쉬어도 돼요.',
      start:['이어달리기 응원을 맡았어. 어떻게 할까?',[
        ['flags','목소리 대신 깃발을 흔들고 싶어.','좋아. 나도 깃발을 만들래.','flag','colors'],
        ['pencil','나는 응원 그림을 그릴게.','좋아. 별 그림이 멀리서도 잘 보이네!','poster'],
        ['rest','지금은 좀 쉬고 싶어.','알겠어. 여기 그늘에서 쉬어.','rest']
      ]],
      colors:['같은 색으로 맞출까?',[
        ['sun','나는 노란색이 좋아. 너도 괜찮아?','응, 나도 좋아. 둘 다 노란색으로 하자.','yellow'],
        ['colorsFlag','각자 좋아하는 색으로 하면 어때?','좋아! 나는 초록색으로 할게.','colorsFlag']
      ]]},
    {id:'letter',title:'비밀 편지',place:'room',prop:'letter',idea:'친구의 편지에는 허락이 필요해요. 위험한 일이 있으면 비밀을 지키느라 혼자 고민하지 말고 믿을 수 있는 어른에게 알려요.',
      start:['친구 책상에 편지가 있네. 열어 볼까?',[
        ['stop','아니. 친구 허락 없이 열지 말자.','그래. 그대로 둘게.','sealed'],
        ['ask','친구에게 먼저 물어보자.','친구가 혼자 읽고 싶대.','sealed','reply'],
        ['letter','우리도 고마운 사람에게 편지를 쓸까?','좋아. 새 편지지를 가져왔어.','fresh']
      ]],
      reply:['그럼 우리끼리 뭘 할까?',[
        ['pencil','우리만의 우표를 그려 보자.','꽃 모양 우표가 완성됐어.','stamp'],
        ['wave','나는 먼저 갈게. 다음에 보자.','응. 다음에 만나!','wave']
      ]]},
    {id:'timer',title:'발표 차례',place:'sunroom',prop:'timer',idea:'한 번에 다 말하지 않아도 돼요. 말할 순서와 시간이 더 필요할 때 쓸 신호를 함께 정해요.',
      start:['모둠 발표 연습할 시간이야. 누가 먼저 할까?',[
        ['wait','생각을 정리하고 싶어. 먼저 해 줄래?','그래. 내가 먼저 해 볼게.','turn','signal'],
        ['help','처음 한 문장은 같이 말해 줄래?','물론이지. 시작은 같이 하자.','duet'],
        ['pencil','잠깐만. 할 말을 먼저 적을게.','응. 준비되면 알려 줘.','memo']
      ]],
      signal:['준비되면 어떻게 알려 줄래?',[
        ['green','초록색 카드를 보여 줄게.','응. 카드가 보이면 네 차례야.','green'],
        ['wave','손을 들면 내게 차례를 넘겨 줘.','알겠어. 손을 들면 멈출게.','hand']
      ]]}
  ]
};
const forestLines = {
  'forest-guide':'토리가 전하고 싶은 마음을 골라요. 손짓으로 답해도 돼요.',
  'forest-end':'여기까지',
  'forest-back':'다르게 해 보기',
  'forest-next':'다른 장면',
  'forest-more':'이야기 잇기',
};
for(const story of Object.values(forestStories).flat()) {
  forestLines['forest-'+story.id]=story.title;
  for(const [step,turn] of Object.entries(story)) if(Array.isArray(turn)) {
    const key='forest-'+story.id+'-'+step;
    forestLines[key+'-bear']=turn[0];
    turn[1].forEach(([,me,friend],i)=>{
      forestLines[key+'-'+i]=me;
      forestLines[key+'-'+i+'-bear']=friend;
    });
  }
}
