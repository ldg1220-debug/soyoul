// Each choice pairs the child's words or gesture with the friend's response.
const stories = [
  {
    id: 'hello',
    title: '인사해요',
    picture: '학교 앞에서 두 아이가 손을 흔들고 있어요.',
    setting: '학교 앞에서 친구를 만났어요.',
    turns: [
      {
        question: '어떻게 인사할까요?',
        cues: ['heart', 'wave'],
        choices: [
          ['안녕!', '안녕! 같이 교실에 갈까?'],
          ['손을 흔들어요.', '반가워! 같이 교실에 갈까?'],
        ],
      },
      {
        question: '같이 가고 싶나요?',
        cues: ['nod', 'wait'],
        choices: [
          ['응, 같이 가자!', '좋아! 같이 가자.'],
          ['난 조금 있다 갈게.', '알겠어. 교실에서 봐!'],
        ],
      },
    ],
  },
  {
    id: 'play',
    title: '같이 놀아요',
    picture: '놀이터에서 아이가 친구에게 축구공을 보여 줘요.',
    setting: '친구와 공놀이를 하고 싶어요.',
    turns: [
      {
        question: '어떻게 물어볼까요?',
        cues: ['soccer', 'kick'],
        choices: [
          ['같이 공놀이 할래?', '좋아! 누가 먼저 찰까?'],
          ['나랑 공 찰래?', '그래! 누가 먼저 찰까?'],
        ],
      },
      {
        question: '누가 먼저 찰까요?',
        cues: ['mine', 'yours'],
        choices: [
          ['내가 먼저 찰래.', '그래! 내가 받을게.'],
          ['네가 먼저 차.', '좋아! 살살 찰게.'],
        ],
      },
    ],
  },
  {
    id: 'pencil',
    title: '색연필을 빌려요',
    picture: '책상에서 친구가 빨간 색연필을 건네줘요.',
    setting: '빨간 색연필이 필요해요.',
    turns: [
      {
        question: '친구에게 뭐라고 할까요?',
        cues: ['red', 'ask'],
        choices: [
          ['빨간 색연필 좀 빌려줄래?', '응, 여기 있어.'],
          ['이거 써도 돼?', '그럼! 여기 있어.'],
        ],
      },
      {
        question: '색연필을 받았어요. 뭐라고 할까요?',
        cues: ['heart', 'give'],
        choices: [
          ['고마워!', '응! 멋진 그림 그려.'],
          ['다 쓰고 돌려줄게.', '그래. 천천히 써!'],
        ],
      },
    ],
  },
  {
    id: 'no',
    title: '거절해요',
    picture: '친구가 사탕을 내밀자 아이가 손바닥을 펴서 보여 줘요.',
    setting: '친구가 사탕을 줘요. 나는 먹고 싶지 않아요.',
    turns: [
      {
        question: '어떻게 마음을 전할까요?',
        cues: ['stop', 'no'],
        choices: [
          ['난 안 먹을래.', '알겠어. 그럼 같이 놀까?'],
          ['고개를 살짝 저어요.', '응, 알았어. 같이 놀까?'],
        ],
      },
      {
        question: '지금 놀고 싶나요?',
        cues: ['ball', 'rest'],
        choices: [
          ['응, 같이 놀자!', '좋아! 놀이터에 가자.'],
          ['지금은 쉬고 싶어.', '그래. 나중에 봐!'],
        ],
      },
    ],
  },
];
