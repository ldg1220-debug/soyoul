const modes = { fun: '놀이', tale: '동화', chat: '대화', learn: '배움' };
const sequenceGame = {
  id: 'sequence', mode: 'picture', title: '동화 순서 놀이',
  detail: ['그림 2장', '그림 3장', '그림 4장'],
};
const games = [
  ...courses,
  { id: 'pairs', mode: 'picture', title: '그림 짝 찾기', detail: ['두 쌍', '세 쌍', '네 쌍'] },
  { id: 'scene', mode: 'picture', title: '장면 찾기', detail: ['물건 찾기', '행동 찾기', '상황 추리'] },
  sequenceGame,
  { id: 'phrase', mode: 'words', title: '한마디 고르기', detail: ['인사와 거절', '부탁과 제안', '내 의견 전하기'] },
  { id: 'build', mode: 'words', title: '말 조각 맞추기', detail: ['두 조각', '세 조각', '네 조각'] },
];

const instructions = {
  start: '하고 싶은 놀이를 골라요.',
  pairs: '같은 그림을 두 장씩 찾아요.',
  build: '보기와 똑같이 왼쪽부터 차례로 눌러요.',
  retry: '다시 한번 살펴볼까요?',
  matched: '같은 그림을 찾았어요!',
  correct: '잘 찾았어요!',
  finish: '놀이를 마쳤어요!',
};

// The scene and the exact sample to reproduce are explicit for every round.
// Utterance references are [scene, turn, choice] from the original stories.
const lessons = [
  [
    { scene: 'hello', clue: '가방을 멘 두 친구를 찾아요.', goal: '친구에게 인사하는 말을 찾아요.', sample: ['hello', 0, 0] },
    { scene: 'no', clue: '사탕이 있는 그림을 찾아요.', goal: '먹지 않겠다는 말을 찾아요.', sample: ['no', 0, 0], pieces: ['난', '안 먹을래.'] },
    { scene: 'play', clue: '축구공이 있는 그림을 찾아요.', goal: '함께 놀자는 말을 찾아요.', sample: ['no', 1, 0], pieces: ['응,', '같이 놀자!'] },
    { scene: 'pencil', clue: '색연필이 있는 그림을 찾아요.', goal: '색연필을 빌려 달라는 말을 찾아요.', sample: ['pencil', 0, 0] },
  ],
  [
    { scene: 'pencil', clue: '색연필을 건네는 친구를 찾아요.', goal: '색연필을 빌려 달라는 말을 찾아요.', sample: ['pencil', 0, 0], pieces: ['빨간 색연필', '좀', '빌려줄래?'] },
    { scene: 'play', clue: '공놀이를 하려는 친구들을 찾아요.', goal: '친구에게 공놀이를 제안해요.', sample: ['play', 0, 0], pieces: ['같이', '공놀이', '할래?'] },
    { scene: 'hello', clue: '손을 흔들며 인사하는 친구들을 찾아요.', goal: '친구와 함께 가겠다는 말을 찾아요.', sample: ['hello', 1, 0], pieces: ['응,', '같이', '가자!'] },
    { scene: 'no', clue: '손바닥을 펴서 거절하는 친구를 찾아요.', goal: '먹고 싶지 않다는 말을 찾아요.', sample: ['no', 0, 0] },
  ],
  [
    { scene: 'play', clue: '누가 먼저 찰지 정해야 해요. 어떤 장면일까요?', goal: '친구에게 먼저 차라고 말해요.', sample: ['play', 1, 1], buildSample: ['turns', 0, 1], pieces: ['이번엔', '네가', '먼저', '찰래?'] },
    { scene: 'pencil', clue: '빌린 물건을 다 쓰면 돌려줘야 해요. 어떤 장면일까요?', goal: '빌린 물건을 돌려주겠다고 약속해요.', sample: ['pencil', 1, 1], buildSample: ['wait', 1, 1], pieces: ['먼저', '다른', '색으로', '칠할게.'] },
    { scene: 'hello', clue: '교실에 같이 들어가고 싶어요. 어디에서 만났을까요?', goal: '지금은 함께 갈 수 없다고 말해요.', sample: ['hello', 1, 1], pieces: ['난', '조금', '있다', '갈게.'] },
    { scene: 'no', clue: '단 음식을 먹고 싶지 않아요. 어떤 장면일까요?', goal: '잠깐 쉬고 싶다는 말을 찾아요.', sample: ['no', 1, 1] },
  ],
];

const earlyStories = [
  {
    id: 'wave', art: 'hello', title: '반갑게 인사해요',
    setting: '친구를 만났어요.',
    turns: [{ question: '어떻게 인사할까요?', cues: ['heart', 'wave'], choices: [
      ['안녕!', '안녕! 반가워!'], ['손을 흔들어요.', '나도 손을 흔들게!'],
    ] }],
  },
  {
    id: 'pass', art: 'no', title: '안 먹을래요',
    setting: '사탕을 먹고 싶지 않아요.',
    turns: [{ question: '어떻게 말할까요?', cues: ['stop', 'no'], choices: [
      ['안 먹을래.', '응, 알겠어!'], ['고개를 살짝 저어요.', '그래. 안 먹어도 돼.'],
    ] }],
  },
];

const laterStories = [
  {
    id: 'turns', art: 'play', title: '차례를 정해요',
    setting: '둘 다 먼저 공을 차고 싶어요.',
    turns: [
      { question: '어떤 방법을 제안할까요?', cues: ['game', 'yours'], choices: [
        ['가위바위보로 정할까?', '좋아! 그다음에는 어떻게 할까?'],
        ['이번엔 네가 먼저 찰래?', '고마워! 다음엔 어떻게 할까?'],
      ] },
      { question: '차례를 어떻게 바꿀까요?', cues: ['once', 'twice'], choices: [
        ['한 번씩 번갈아 차자.', '그래! 한 번씩 차자.'],
        ['두 번씩 차고 바꾸자.', '좋아! 두 번씩 세어 보자.'],
      ] },
    ],
  },
  {
    id: 'wait', art: 'pencil', title: '다른 방법을 찾아요',
    setting: '필요한 색연필을 친구가 쓰고 있어요.',
    turns: [
      { question: '어떻게 부탁할까요?', cues: ['wait', 'red'], choices: [
        ['다 쓰면 나도 써도 될까?', '응. 조금 더 써야 해.'],
        ['빨간색 잠깐 빌릴 수 있어?', '지금은 내가 쓰는 중이야.'],
      ] },
      { question: '친구가 아직 쓰고 있어요. 어떻게 할까요?', cues: ['wait', 'colors'], choices: [
        ['알겠어. 끝나면 알려 줘.', '응! 다 쓰면 알려 줄게.'],
        ['먼저 다른 색으로 칠할게.', '좋아. 다 쓰면 건네줄게.'],
      ] },
    ],
  },
];
const conversations = [earlyStories, stories, laterStories];

const book = {
  id: 'pond', title: '우리만의 수영장', mode: 'tale',
  detail: ['그림 동화', '듣는 동화', '생각 동화'],
  pages: [
    ['오리가 연못에 풍덩!', '거북이는 물이 무서워요.', '오리가 작은 웅덩이를 찾았어요.', '둘이 함께 첨벙첨벙!'],
    ['아기 오리가 연못에 풍덩! “거북아, 같이 놀자!”',
     '거북이가 말했어요. “깊은 물은 무서워. 여기서 놀래.”',
     '오리가 풀밭을 두리번거렸어요. “저기 작은 웅덩이는 어때?”',
     '“여기는 발이 닿아!” 둘만의 작은 수영장에서 첨벙첨벙!'],
    ['오리가 물 위에 동그라미를 그리며 헤엄쳤어요. “거북아, 너도 들어올래?”',
     '“같이 놀고는 싶은데, 깊은 곳은 아직 무서워.” 오리는 거북이의 말에 귀를 기울였어요.',
     '그때 풀밭에 하늘 한 조각이 반짝였어요. “발이 닿는 저 웅덩이라면 어떨까?”',
     '“바로 여기야!” 두 친구가 발을 구르자, 작은 수영장에서 하늘 조각들이 톡톡 튀었답니다.'],
  ],
};
