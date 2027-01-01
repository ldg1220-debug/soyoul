// The first choice in each source row is the supported answer. Shuffle at play time.
// Passage, listening prompt, evidence in the passage, then the choices.
const readingSets = {
  reading:[
    [
      ['연못가에 노란 우산이 있어요.','우산은 무슨 색인가요?','글에서 우산 앞에 노란이라고 했어요.','노란색','보라색'],
      ['민아가 책을 가방에 넣었어요.','가방에 넣은 것은 무엇인가요?','민아가 넣은 물건은 책이에요.','책','모자'],
      ['고양이는 나무 아래에서 자요.','고양이는 어디에 있나요?','나무 아래에서 잔다고 했어요.','나무 아래','지붕 위'],
      ['오리는 연못으로 걸어가요.','오리는 어디로 가나요?','오리가 가는 곳은 연못이에요.','연못','교실'],
      ['지우가 수박을 먹어요.','누가 수박을 먹나요?','지우가 먹는다고 했어요.','지우','하늘이'],
      ['하늘에서 하얀 눈이 내려요.','하늘에서 무엇이 내리나요?','하얀 눈이 내린다고 했어요.','눈','비'],
    ],[
      ['지안이는 손을 씻었어요. 그다음 빵을 먹고 이를 닦았어요.','빵을 먹기 바로 전에 한 일은 무엇인가요?','손을 씻고 빵을 먹은 다음 이를 닦았어요.','손 씻기','이 닦기','빵 사기'],
      ['다람쥐는 도토리를 묻었어요. 토끼는 그 옆에 당근을 놓았어요.','토끼가 놓은 것은 무엇인가요?','도토리는 다람쥐가 묻었고 토끼는 당근을 놓았어요.','당근','도토리','사과'],
      ['비가 와서 운동장이 젖었어요. 우리는 교실에서 종이배를 접었어요.','교실에서 논 까닭은 무엇인가요?','비가 내려 운동장이 젖었기 때문이에요.','운동장이 젖어서','날이 더워서','공이 없어서'],
      ['도서관은 월요일에 쉬어요. 오늘은 월요일이에요.','오늘 도서관에 가면 어떻게 될까요?','오늘은 도서관이 쉬는 월요일이에요.','문이 닫혀 있어요','새 책을 빌려요','공연을 봐요'],
      ['구름이가 물을 마셨어요. 그러고는 꼬리를 흔들며 산책 줄을 물고 왔어요.','구름이가 물을 마신 뒤 가져온 것은 무엇인가요?','물을 마신 다음 산책 줄을 물고 왔어요.','산책 줄','물그릇','공'],
      ['유나는 편지를 쓰고 봉투에 넣었어요. 마지막으로 우표를 붙였어요.','맨 마지막에 한 일은 무엇인가요?','마지막으로라는 말 다음에 우표를 붙였다고 했어요.','우표 붙이기','편지 쓰기','봉투에 넣기'],
    ],[
      ['학교 텃밭에 작은 표지판이 생겼다. 아이들은 지나가다가도 걸음을 멈추고 땅을 살펴본다. 작은 싹을 밟지 말아 달라는 글이 적혀 있기 때문이다.','아이들이 땅을 살피는 가장 큰 이유는 무엇인가요?','표지판의 부탁을 읽고 발밑에 있는 싹을 보호하려는 거예요.','어린 싹을 지키려고','잃어버린 돈을 찾으려고','새 표지판을 세우려고','운동장을 청소하려고'],
      ['가을에는 해가 짧아진다. 나뭇잎은 초록빛을 잃고 노랗거나 붉게 변한다. 찬 바람이 불면 두꺼운 옷을 찾는 사람도 늘어난다.','이 글의 제목으로 가장 어울리는 것은 무엇인가요?','해의 길이와 나뭇잎, 사람들의 옷차림은 모두 가을의 변화를 보여 줘요.','가을이 오면 달라지는 것','옷을 만드는 순서','여름 방학의 추억','나무를 심는 방법'],
      ['우리가 만든 종이배에 물이 스며들었다. 나는 두꺼운 종이로 다시 접자고 했다. 수아는 그 대신 배 바닥에 테이프를 붙여 보자고 했다.','두 사람의 생각에서 같은 점은 무엇인가요?','방법은 달라도 배에 물이 스며드는 문제를 해결하고 싶어 해요.','배에 물이 덜 스며들길 바란다','둘 다 테이프를 쓰려 한다','배를 더 작게 만들려 한다','둘 다 배를 다시 접으려 한다'],
      ['준호는 책을 빌릴 때마다 그날 읽은 쪽을 작은 종이에 적는다. 이튿날 책을 펼치면 그 종이부터 찾는다. 덕분에 읽던 곳을 금방 찾을 수 있다.','이 글에서 이튿날은 언제인가요?','읽은 곳을 기록한 날의 바로 다음 날을 뜻해요.','바로 다음 날','바로 전날','같은 날 아침','일주일 뒤'],
      ['운동회 안내문에는 비가 오면 달리기를 강당에서 한다고 적혀 있다. 날이 맑으면 운동장에 모인다. 운동회 날 아침, 빗방울이 굵어졌다.','달리기에 참가하려면 어디로 가야 할까요?','비가 오는 날에는 강당에서 한다는 조건과 아침 날씨를 함께 봐요.','강당','운동장','도서관','급식실'],
      ['꿀벌은 꽃에서 꿀을 모은다. 이때 다리에 붙은 꽃가루를 다른 꽃으로 옮기기도 한다. 이 과정은 식물이 열매를 맺는 데 도움을 준다.','이 과정이 가리키는 일은 무엇인가요?','앞 문장에서 꽃가루를 다른 꽃으로 옮기는 일을 설명했어요.','꽃가루를 다른 꽃에 옮기기','벌집 안에서 잠자기','열매에서 씨를 꺼내기','뿌리로 물을 흡수하기'],
    ],
  ],
  talkEn:[
    [
      ['Hello!','만났을 때 인사로 답해요.','만나서 인사할 때 하이라고 할 수 있어요.','Hi!','Good night!'],
      ['Thank you!','고맙다는 말에 답해요.','고맙다는 인사에 천만에요라고 답했어요.',"You're welcome!",'Good morning!'],
      ["What's your name?",'이름을 묻는 말에 답해요.','이름을 물었으니 자기 이름을 말해요.',"I'm Mina.",'It is blue.'],
      ['How are you?','어떻게 지내는지 말해요.','잘 지내는지 묻는 말이라서 좋아요라고 답했어요.',"I'm good.",'It is a cat.'],
      ['Goodbye!','헤어질 때 어울리는 말을 찾아요.','또 만나자는 인사는 헤어질 때 해요.','See you!','A red hat.'],
      ['What color is it?','색깔을 묻는 말에 답해요.','색깔을 물어서 초록색이라고 답했어요.','It is green.','It is a pen.'],
    ],[
      ['I like apples. I do not like pears.','말하는 친구가 좋아하는 것은 무엇인가요?','사과를 좋아하고 배는 좋아하지 않는다고 했어요.','Apples','Pears','Grapes'],
      ['Where is my ball? It is under the chair.','공의 위치를 찾아요.','공은 의자 아래에 있어요.','Under the chair','On the chair','In the box'],
      ['Can I borrow your pencil?','연필을 빌려주고 싶어요. 뭐라고 할까요?','좋아, 여기 있어라는 말로 연필을 건넬 수 있어요.','Sure. Here you are.','No, thank you.',"It's sunny."],
      ['I have two cats and one dog.','고양이는 몇 마리인가요?','고양이는 두 마리, 개는 한 마리예요.','Two','One','Three'],
      ['I am hungry. Can I have some bread?','친구가 부탁하는 것을 찾아요.','배가 고파서 빵을 달라고 부탁했어요.','Bread','Water','Milk'],
      ["Do you want to play? I'm tired. I need a break.",'두 번째 친구가 지금 원하는 것은 무엇인가요?','피곤해서 쉬고 싶다고 했어요.','A break','A race','A game'],
    ],[
      ['It is raining. I have my boots, but I cannot find my umbrella.','아이가 찾고 있는 물건은 무엇인가요?','장화는 있고 우산을 찾을 수 없다고 했어요.','An umbrella','Some boots','A hat','A coat'],
      ['We have lunch at twelve. After lunch, we read books. Then we play outside.','점심을 먹고 바로 무엇을 하나요?','점심을 먹은 바로 뒤에는 책을 읽고 그다음에 밖에서 놀아요.','We read books.','We play outside.','We eat breakfast.','We go to bed.'],
      ["Let's meet at the park at four. Sorry, I have a class at four. How about five?",'두 번째 친구가 새로 제안한 시간을 찾아요.','네 시에는 수업이 있어서 다섯 시를 제안했어요.',"Five o'clock","Four o'clock","Two o'clock","Six o'clock"],
      ['My bag is blue. The red bag is not mine. It is my sister’s bag.','빨간 가방은 누구의 것인가요?','내 가방은 파란색이고 빨간 가방은 자매의 것이라고 했어요.',"My sister's","My brother's",'Mine',"My friend's"],
      ['Please be quiet. My baby brother is sleeping in the next room.','조용히 해 달라고 한 까닭을 찾아요.','옆방에서 어린 남동생이 자고 있기 때문이에요.','The baby is sleeping.','The baby is hungry.','The dog is running.','It is cold.'],
      ['Today is Friday. We will visit the zoo tomorrow. Please bring your lunch.','동물원에 가는 날은 언제인가요?','오늘이 금요일이고 동물원은 내일 가니까 토요일이에요.','Saturday','Friday','Sunday','Monday'],
    ],
  ],
};
[
  [
    ['밤하늘에 별이 반짝여요.','무엇이 반짝이나요?','밤하늘에 반짝이는 것은 별이에요.','별','우산'],
    ['토끼가 긴 당근을 먹어요.','토끼가 먹는 것은 무엇인가요?','토끼가 긴 당근을 먹는다고 했어요.','당근','포도'],
    ['엄마가 문을 살짝 열어요.','누가 문을 열었나요?','문을 연 사람은 엄마예요.','엄마','선생님'],
    ['파란 컵 옆에 숟가락이 있어요.','숟가락은 어디에 있나요?','숟가락은 컵 옆에 있어요.','컵 옆','컵 안'],
    ['새가 하늘 높이 날아요.','새는 무엇을 하나요?','하늘 높이 난다고 했어요.','날아요','헤엄쳐요'],
    ['아침에 민호가 이를 닦아요.','민호는 언제 이를 닦나요?','글 첫머리에 아침이라고 했어요.','아침','저녁'],
  ],[
    ['바람이 세게 불었어요. 하린이는 모자가 날아갈까 봐 손으로 꼭 잡았어요.','하린이는 왜 모자를 잡았나요?','바람이 불어 모자가 날아갈까 걱정했어요.','날아갈까 봐','눈이 부셔서','비가 와서'],
    ['도윤이는 빨간 물감과 노란 물감을 섞었어요. 주황색으로 해를 그렸어요.','해는 무슨 색으로 그렸나요?','빨간색과 노란색을 섞은 주황색으로 그렸어요.','주황색','노란색','빨간색'],
    ['운동장에 종이 한 장이 떨어져 있었어요. 나는 종이를 주워 분리수거함에 넣었어요.','내가 종이를 넣은 곳은 어디인가요?','주운 종이를 분리수거함에 넣었다고 했어요.','분리수거함','책상 서랍','필통'],
    ['소라가 씨앗을 심었어요. 물을 주고 사흘을 기다리자 작은 싹이 났어요.','씨앗을 심고 나서 싹이 나기 전에 한 일은 무엇인가요?','씨앗을 심은 뒤에 물을 주고 기다렸어요.','물 주기','열매 따기','꽃 꺾기'],
    ['오늘은 도서관에 가는 날이에요. 은호는 빌린 책을 돌려주려고 가방에 챙겼어요.','은호가 책을 챙긴 까닭은 무엇인가요?','도서관에서 빌린 책을 돌려주려고 챙겼어요.','책을 돌려주려고','친구에게 선물하려고','책을 팔려고'],
    ['소리와 누리는 놀이터에서 만났어요. 소리는 그네를 탔고 누리는 모래성을 쌓았어요.','모래성을 쌓은 사람은 누구인가요?','그네는 소리가 탔고 누리가 모래성을 쌓았어요.','누리','소리','두 사람 모두'],
  ],[
    ['바닷가에서 주운 조개껍데기를 귀에 대 보았다. 파도가 치는 듯한 소리가 났다. 눈을 감으니 여름에 갔던 바다가 떠올랐다.','여름 바다를 떠올리게 한 것은 무엇인가요?','조개껍데기에서 들려온 파도 같은 소리가 바다의 기억을 불러왔어요.','파도와 비슷한 소리','모래에 남은 발자국','뜨거운 햇볕','친구가 보낸 편지'],
    ['우리 반은 쓰지 않는 전등을 끈다. 양치할 때 컵에 물을 받아 쓰고, 한쪽만 쓴 종이는 연습장으로 쓴다.','여러 행동에서 공통으로 나타나는 생각은 무엇인가요?','전기와 물과 종이를 필요한 만큼만 써서 자원을 아껴요.','자원을 아껴 쓰자','운동을 자주 하자','친구와 책을 읽자','물건을 새로 사자'],
    ['소연이는 말없이 귀를 막고 복도 끝 의자를 가리켰다. “저기서 잠깐 쉴까?” 내가 묻자 소연이는 고개를 끄덕였다.','친구가 쉬자는 제안에 동의했음을 보여 주는 행동은 무엇인가요?','쉬자는 질문을 들은 뒤 고개를 끄덕여 뜻을 전했어요.','고개를 끄덕였다','귀를 막았다','의자를 가리켰다','문을 열었다'],
    ['모둠 발표는 목요일이었다. 그런데 그날 체험 학습을 가게 되었다. 선생님은 발표를 하루 앞당기겠다고 하셨다.','새로 정한 발표 요일은 언제인가요?','목요일보다 하루 앞선 날은 수요일이에요.','수요일','금요일','월요일','토요일'],
    ['얼음 두 개를 같은 크기로 잘랐다. 하나는 햇볕에, 다른 하나는 그늘에 두었다. 얼마 뒤 햇볕에 둔 얼음이 먼저 녹았다.','얼음을 처음에 같은 크기로 준비한 이유는 무엇일까요?','크기 차이의 영향을 줄여 두 장소에서 녹는 빠르기를 비교할 수 있어요.','장소에 따른 차이를 살피려고','두 얼음을 모두 더 크게 만들려고','그늘을 없애려고','얼음의 색을 바꾸려고'],
    ['수영이는 친구가 권한 놀이를 잠시 생각해 보겠다고 했다. 친구는 기다리겠다며 옆에서 그림을 그렸다. 잠시 뒤 수영이가 같이 하자고 말했다.','이야기의 흐름에 가장 잘 어울리는 제목을 골라요.','친구는 수영이가 스스로 생각하고 답할 시간을 주었어요.','대답을 기다려 준 친구','그림 대회에서 받은 상','잃어버린 놀이 도구','서둘러 정한 약속'],
  ],
].forEach((more,i)=>readingSets.reading[i].push(...more));
[
  [
    ['Good morning!','아침에 만난 친구에게 답해요.','아침 인사에는 같은 아침 인사로 답할 수 있어요.','Good morning!','Good night!'],
    ['Is this your bag?','내 가방이 맞다고 대답해요.','내 가방이 맞을 때 그렇다고 대답해요.','Yes, it is.','No, it is not.'],
    ['How many dogs do you have?','강아지가 몇 마리인지 말하는 답을 골라요.','몇 마리인지 물어서 세 마리라고 답해요.','Three dogs.','It is brown.'],
    ['Do you like milk?','우유를 좋아한다고 답해요.','좋아한다는 뜻으로 그렇다고 대답해요.','Yes, I do.',"No, I don't."],
    ['What is this?','책이라고 알려 주고 싶어요.','책이라는 뜻의 낱말이 들어간 문장이에요.','It is a book.','It is a ball.'],
    ['Can you swim?','수영할 수 있다고 대답해요.','할 수 있는 일을 물어봐서 할 수 있다고 답해요.','Yes, I can.',"No, I can't."],
  ],[
    ['My sister likes blue. I like yellow.','말하는 친구가 좋아하는 색은 무엇인가요?','자매가 좋아하는 파란색과 달리 말하는 친구는 노란색을 좋아해요.','Yellow','Blue','Red'],
    ['Please close the window. It is cold.','무엇을 닫아 달라는 말인가요?','추워서 창문을 닫아 달라고 했어요.','The window','The door','The book'],
    ['I ride my bike to school.','학교에 어떻게 가나요?','자전거를 타고 학교에 간다고 했어요.','By bike','By bus','On foot'],
    ['I see a rabbit. It has long ears.','긴 귀를 가진 동물을 찾아요.','긴 귀를 가진 토끼를 보았다고 했어요.','A rabbit','A bear','A frog'],
    ['Let us draw a tree. I need a green pencil.','그림을 그리려면 무엇이 필요한가요?','나무를 그릴 초록색 연필이 필요하다고 했어요.','A green pencil','A blue pen','A red pencil'],
    ['Can we play outside? Yes, after lunch.','언제 밖에서 놀기로 했나요?','점심을 먹은 다음에 밖에서 놀기로 했어요.','After lunch','Before lunch','Before breakfast'],
  ],[
    ['I have a red kite and a green ball. It is windy today. I will fly my kite in the park.','오늘 공원에서 쓸 물건은 무엇인가요?','바람이 부는 날이라 빨간 연을 날리겠다고 했어요.','A red kite','A green kite','A red ball','A green ball'],
    ['Our bus leaves at nine. It is eight now. We have time for breakfast.','버스가 출발할 때까지 얼마나 남았나요?','지금은 여덟 시이고 버스는 아홉 시에 출발하니까 한 시간 남았어요.','One hour','Two hours','Three hours','Nine hours'],
    ['I want to play with you, but the music is too loud. Can we go to a quiet room?','친구가 다른 방으로 가고 싶은 까닭은 무엇인가요?','함께 놀고 싶지만 음악 소리가 너무 크다고 했어요.','The music is loud.','It is too dark.','The room is cold.','It is time to eat.'],
    ['Put the seeds in a pot. Give them water. Then put the pot by the window.','마지막에 화분을 어디에 두나요?','씨앗을 심고 물을 준 다음 창가에 화분을 놓으라고 했어요.','By the window','Under the bed','On the chair','In the bag'],
    ['My friend likes animals. I got her a book about whales for her birthday.','친구에게 줄 선물은 무엇인가요?','동물을 좋아하는 친구에게 고래에 관한 책을 준비했어요.','A book about whales','A book about cars','A toy whale','A birthday cake'],
    ['Sam is at the library. He wants to read, but he cannot find his glasses. They are on his desk at home.','안경은 어디에 있나요?','마지막 문장에서 안경이 집에 있는 책상 위에 있다고 했어요.','On his desk at home','At the library','In his school bag','Under a chair'],
  ],
].forEach((more,i)=>readingSets.talkEn[i].push(...more));
// Add rows at the end of each pool to keep the spoken keys stable.
readingSets.reading[1].push(
  ['동아리에서 먼저 천을 잘랐어요. 그 위에 단추를 달고 마지막으로 끈을 묶었어요.','천을 자른 바로 다음에 한 일은 무엇인가요?','천을 자른 뒤 단추를 달고 나서 끈을 묶었어요.','단추 달기','끈 묶기','천 자르기'],
  ['바닥에 물이 쏟아졌어요. 서진이가 친구들이 미끄러질까 봐 수건으로 닦았어요.','서진이는 왜 바닥을 닦았나요?','친구들이 미끄러질까 걱정했기 때문이에요.','미끄러질까 봐','수건을 빨려고','물이 부족해서'],
  ['유리는 그림으로, 지훈이는 글로 주말에 한 일을 소개했어요.','그림으로 소개한 사람은 누구인가요?','유리는 그림을, 지훈이는 글을 사용했어요.','유리','지훈이','두 사람 모두'],
  ['공원에는 작은 문과 큰 문이 있어요. 오늘은 큰 문을 고쳐서 작은 문만 열려 있어요.','오늘 공원에 들어갈 수 있는 문은 어느 문인가요?','큰 문은 고치는 중이고 작은 문만 열려 있어요.','작은 문','큰 문','두 문 모두']
);
readingSets.reading[2].push(
  ['학교 축제에서 지도를 나누어 주었다. 공연장에는 음표를, 쉴 수 있는 곳에는 잎사귀를 그렸다. 하늘이는 잠시 앉아서 쉬고 싶었다.','하늘이가 지도에서 찾아야 할 표시는 무엇인가요?','쉴 수 있는 곳에 잎사귀를 그렸다고 했어요.','잎사귀','음표','별','화살표'],
  ['윤서는 장난감 자동차를 매끈한 판에서 굴렸다. 다음에는 같은 판 위에 수건을 깔았다. 같은 자리에서 똑같이 밀었는데 이번에는 자동차가 일찍 멈췄다.','두 번째 실험에서 바꾼 조건은 무엇인가요?','판에 수건을 깔아 자동차가 달리는 바닥을 바꿨어요.','바닥의 상태','자동차의 크기','출발한 자리','미는 힘'],
  ['작년에는 모두 똑같은 종이컵을 썼다. 자기 컵을 구별하기 어려워 새 컵을 또 쓰곤 했다. 올해는 컵에 저마다 다른 그림을 그렸다.','올해 컵에 그림을 그린 까닭으로 알맞은 것은 무엇인가요?','컵마다 그림이 다르면 자기 컵을 다시 찾기 쉬워요.','자기 컵을 구별하려고','컵을 크게 만들려고','물을 차갑게 하려고','종이를 접으려고'],
  ['우리 반은 금요일마다 책을 바꿔 읽는다. 이번 금요일에는 학교가 쉬어서 하루 먼저 책을 바꾸기로 했다.','이번 주에 책을 바꾸는 날은 언제인가요?','금요일보다 하루 앞선 날은 목요일이에요.','목요일','화요일','금요일','토요일'],
  ['공연이 끝나자 관객들이 박수를 쳤다. 수지는 두 손을 들어 흔들었다. 옆자리 친구는 그 모습을 보고 같은 방법으로 공연을 축하했다.','친구가 수지를 따라 한 행동은 무엇인가요?','수지가 두 손을 들어 흔들었고 친구도 같은 방법을 썼어요.','두 손을 들어 흔들기','무대 위로 올라가기','자리에 가만히 앉기','큰 소리로 노래하기'],
  ['해가 떠 있는 동안 태양광 등을 햇볕이 잘 드는 곳에 놓아 두었다. 낮에 모은 에너지로 밤에 길을 밝힐 수 있었다.','이 글은 무엇을 설명하나요?','낮에 햇빛으로 얻은 에너지를 밤에 빛을 내는 데 써요.','햇빛으로 밤길을 밝히는 방법','밤에 해를 찾는 방법','길에 나무를 심는 방법','비가 오는 까닭'],
  ['다온이는 그림책을 읽다 모르는 말에 작은 쪽지를 붙였다. 책을 다 읽은 뒤 사전을 가져와 쪽지가 붙은 쪽을 차례로 펼쳤다.','다온이가 다음에 할 일로 가장 알맞은 것은 무엇인가요?','모르는 말을 표시하고 사전을 가져왔으니 낱말의 뜻을 찾을 거예요.','낱말의 뜻 찾기','새 표지 그리기','사전의 무게 재기','책장 조립하기'],
  ['아침에 화분 두 개를 살펴보았다. 창가의 흙은 바싹 말랐고 그늘의 흙은 아직 축축했다. 나는 흙이 마른 화분에만 물을 주었다.','물을 준 화분은 어느 것인가요?','흙이 마른 화분에만 물을 주었고 창가의 흙이 말라 있었어요.','창가의 화분','그늘의 화분','두 화분 모두','어느 쪽도 아님']
);
readingSets.talkEn[1].push(
  ['My shoes are wet. I need dry socks.','지금 필요한 물건은 무엇인가요?','신발이 젖어서 마른 양말이 필요하다고 했어요.','Dry socks','A wet towel','New shoes'],
  ['Would you like some juice? No, thank you. Water, please.','두 번째 친구가 마시고 싶은 것은 무엇인가요?','주스는 사양하고 물을 부탁했어요.','Water','Juice','Milk'],
  ['I have a red pen and a blue ruler.','자의 색깔은 무엇인가요?','펜은 빨간색이고 자는 파란색이에요.','Blue','Red','Green'],
  ['Please wait for me. I need to tie my shoes.','기다려 달라고 한 까닭은 무엇인가요?','신발 끈을 매야 해서 기다려 달라고 했어요.','To tie my shoes','To eat lunch','To find my bag']
);
readingSets.talkEn[2].push(
  ['We can sit inside or outside. I want to sit outside, under the big tree.','이 친구가 고른 자리는 어디인가요?','밖에 있는 큰 나무 아래에 앉고 싶다고 했어요.','Under the tree','Inside the house','By the door','On the bus'],
  ['I have art on Monday and music on Tuesday. I need my paint for art.','물감을 가져갈 요일은 언제인가요?','물감은 미술 시간에 쓰고 미술은 월요일이에요.','Monday','Tuesday','Thursday','Friday'],
  ['I want to tell you a story. Can I draw it first? It helps me find the words.','먼저 그림을 그리려는 까닭은 무엇인가요?','그림을 그리면 할 말이 잘 떠오른다고 했어요.','To find the words','To buy a picture','To write a song','To choose a game'],
  ['Dad made four sandwiches. We ate two at home and took the rest to the park.','공원에 가져간 샌드위치는 몇 개인가요?','네 개 중 집에서 두 개를 먹어서 나머지 두 개를 가져갔어요.','Two','Four','Three','One'],
  ['The pool is closed in the morning. It opens at two in the afternoon. We are here at three.','수영장 문을 여는 시각은 언제인가요?','문을 여는 시각은 오후 두 시이고 도착한 시각은 세 시예요.','Two in the afternoon','Three in the afternoon','Two in the morning','Three in the morning'],
  ['My little cat was cold. I put a blanket in a box. Now she is asleep in the box.','마지막에 상자 안에서 자고 있는 동물은 무엇인가요?','처음에 나온 고양이가 담요가 있는 상자 안에서 자고 있어요.','A cat','A dog','A bird','A rabbit'],
  ['I can carry the books. Can you carry the empty bag? Then we can walk together.','상대에게 들어 달라고 부탁한 것은 무엇인가요?','책은 말하는 사람이 들고 빈 가방은 상대에게 부탁했어요.','The empty bag','The books','A full bag','A small box'],
  ['We wanted to ride our bikes, but it started to snow. We stayed inside and made paper boats instead.','계획을 바꾸어 실제로 한 일은 무엇인가요?','눈이 와서 자전거를 타는 대신 안에서 종이배를 만들었어요.','We made paper boats.','We rode our bikes.','We went swimming.','We played in the snow.']
);

const advancedLines = {
  times:'곱셈 놀이터', shareMath:'나눗셈 가게', reading:'글 속 단서 찾기', talkEn:'영어 한 장면',
  'ask-times':'모두 몇 개일까요?', 'ask-share':'똑같이 나누면 한 곳에 몇 개씩 담나요?',
  'ask-product':'곱한 값을 찾아요.', 'ask-quotient':'나눗셈의 몫을 찾아요.',
  'ask-remainder':'똑같이 최대한 나눈 뒤 남는 수를 찾아요.',
  'hint-groups':'묶음을 하나씩 누르며 모아 세어 봐요.',
  'hint-share':'한 곳에 하나씩 돌아가며 나눠 담아 봐요.',
  'hint-times':'곱하는 수만큼 같은 수를 여러 번 더해 봐요.',
  'hint-tens':'십의 자리와 일의 자리를 따로 곱한 다음 더해요.',
  'hint-inverse':'나누는 수에 몇을 곱해야 처음 수가 될까요?',
  'hint-remainder':'나누는 수의 배수 중에서, 처음 수를 넘지 않는 가장 큰 수를 빼요.',
  'op-times':'곱하기','op-share':'나누기',
};
for (const [id,sets] of Object.entries(readingSets)) {
  sets.forEach((rows,level)=>rows.forEach(([passage,question,why,...options],i)=>{
    const key=`${id}-${level}-${i}`;
    advancedLines[key]=question;
    advancedLines[key+'-text']=passage;
    advancedLines[key+'-why']=why;
    options.forEach((option,n)=>advancedLines[key+'-a'+n]=option);
  }));
}

function passageQuestions({item,level,target}) {
  const id=item.id;
  const pool=readingSets[id][level];
  return bankDraw(id,level,pool,target).map(i=>{
    const [passage,prompt,explain,...options]=pool[i];
    const line=`${id}-${level}-${i}`;
    const clips=Object.fromEntries(options.map((s,n)=>[s,line+'-a'+n]));
    return {line,prompt,passage,lang:id==='talkEn'?'en':'ko',answer:options[0],clips,
      choices:shuffled(options),intro:[line+'-text'],help:'bank',hint:explain,explain,
      hintAudio:[line+'-why'],sample:[clips[options[0]],line+'-why']};
  });
}

// Limit all spoken operands and answers to the recorded number range (0–99).
function factPool(divide,level) {
  const pool=[];
  for(let b=2;b<=[4,9,9][level];b++) {
    const remainder=divide && level===2;
    if (remainder && b<4) continue;
    const max=level===0?5:divide || level===1?9:Math.floor(99/b);
    for(let a=(!divide && level===2?11:2);a<=max;a++){
      if (!divide && level===2 && a%10===0) continue;
      for (let r=remainder?1:0;r<(remainder?b:1);r++) pool.push([a,b,r]);
    }
  }
  return pool;
}
function factQuestions({item,level,age,target}) {
  const divide=item.id==='shareMath';
  const pool=factPool(divide,level);
  const group=i=>{
    const [a,b,r]=pool[i];
    return divide?r||a:a*b;
  };
  // Keep products apart across the current and previous set. When a
  // division bank has few possible answers, spread them over one set.
  const key=item.id+level;
  const defer=new Set();
  const family=([a,b])=>Math.min(a,b)+'-'+Math.max(a,b);
  if(level<2){
    // 3 × 4, 4 × 3, 12 ÷ 3 and 12 ÷ 4 use the same three numbers.
    const recent=new Set();
    for(const other of ['times','shareMath'])for(const n of [0,1]) {
      if(other+n===key)continue;
      const bank=factPool(other==='shareMath',n);
      for(const i of lastDraw(other+n,rangeOf(bank.length)))recent.add(family(bank[i]));
    }
    pool.forEach((row,i)=>{if(recent.has(family(row)))defer.add(i);});
  }
  const related=divide && level<2 ? i=>family(pool[i]) : null;
  return drawQuestions(key,rangeOf(pool.length),target,{group,span:divide?target:2*target,defer,related}).map(i=>{
    const [a,b,r]=pool[i];
    const total=a*b+r;
    const number=n=>'num-'+n;
    const left=divide?total:a;
    const answer=divide?(r?r:a):total;
    const operation=divide?'op-share':'op-times';
    const ask=(divide?['share','quotient','remainder']:['times','product','product'])[level];
    const help=(divide?['share','inverse','remainder']:['groups','times','tens'])[level];
    const prompt=advancedLines['ask-'+ask];
    const sum=Array(b).fill(a).join(' + ');
    const tens=a-a%10;
    const equation=left+(divide?' ÷ ':' × ')+b;
    const result=equation+' = '+(divide?a:total)+(r?' … '+r:'');
    const reason=divide?b+' × '+a+' = '+(total-r)+(r?'\n'+total+' − '+(total-r)+' = '+r:''):
      level===2?`${tens} × ${b} + ${a%10} × ${b} = ${tens*b} + ${a%10*b}`:sum;
    const hint=level===0?advancedLines['hint-'+help]:level===2&&!divide?
      `${a} = ${tens} + ${a%10}\n${tens} × ${b} + ${a%10} × ${b}`:
      divide?(r?`${b}의 배수 중 ${total} 이하인 가장 큰 수를 찾아요.`:`${b} × □ = ${total}`):sum;
    const poolValues=r?rangeOf(b):rangeOf(9,Math.max(1,Math.min(91,answer-4)));
    const choices=optionsFor(answer,poolValues,level+2);
    const clips=Object.fromEntries(choices.map(n=>[n,number(n)]));
    return {ask,prompt,help,hint,answer,choices,clips,left,a,b,r,divide,age,
      equation:equation+(r?' = □ … ?':' = ?'),groups:!level,
      intro:[number(left),operation,number(b)],sample:[number(answer)],
      explain:reason+'\n'+result+(r?'   (나머지 '+r+')':'')};
  });
}

function factTools(row) {
  const icon=row.icon ?? [0,7,9][row.age];
  const bundle=(icon==='candy'?candyPicture():studyImage(icon)).repeat(row.a);
  if(row.divide) return `<div class="sorting">
    <div class="pieces">${bundle.repeat(row.b)}</div>
    <div class="platters">${rangeOf(row.b).map(()=>'<div></div>').join('')}</div>
    <button class="pill deal">하나씩 나누기</button>
    <span class="running-sum" role="status"></span></div>`;
  return `<div class="sorting"><div class="platters">${rangeOf(row.b).map((_,n)=>
    `<button aria-pressed="false" aria-label="${n+1}번째 묶음">${bundle}</button>`).join('')}</div>
    <span class="running-sum" role="status">묶음을 하나씩 눌러 봐요.</span></div>`;
}
function bindFactTools(area,row,run,next) {
  const label=area.querySelector('.running-sum');
  let count=0;
  function report() {
    run.started=true;
    const n=count*row.a;
    label.textContent=(row.divide?'한 곳에 '+count+'개씩 담았어요.':Array(count).fill(row.a).join(' + ')+' = '+n);
    speak(['num-'+(row.divide?count:n)]);
  }
  if (row.divide) {
    const deal=area.querySelector('.deal');
    const pieces=area.querySelector('.pieces');
    deal.onclick=()=>{
      if (!next.hidden || count===row.a) return;
      area.querySelectorAll('.platters div').forEach(b=>b.append(pieces.firstElementChild));
      deal.disabled=++count===row.a;
      report();
    };
  } else {
    for (const b of area.querySelectorAll('.platters button')) b.onclick=()=>{
      if (!next.hidden || b.ariaPressed==='true')return;
      b.setAttribute('aria-pressed','true');
      count++;
      report();
    };
  }
}
