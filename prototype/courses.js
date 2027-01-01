// Each topic uses the age tab for vocabulary and the level for the task.
const courses = [
  ['names', '한글', '그림과 낱말', ['동물과 과일', '우리 교실', '우리 동네']],
  ['train', '한글', '글자 기차', ['나비 · 오리', '가방 · 우산', '자전거 · 무지개']],
  ['letters', '한글', '글자 탐정', ['첫 자음', '모음', '받침']],
  ['count', '수학', '하나씩 세기', ['5까지', '10까지', '20까지']],
  ['compare', '수학', '수 비교하기', ['한 자리 수', '20까지', '두 자리 수']],
  ['sums', '수학', '더하고 빼기', ['5까지', '10까지', '20까지']],
  ['usage', '한글', '낱말과 문장', ['이름 찾기', '반대말과 분류', '표현과 맞춤법']],
  ['quiz', '수학', '수학 퀴즈', ['수와 모양', '규칙과 연산', '단위와 분수']],
  ['problem', '수학', '이야기 수학', ['그림 이야기', '생활 속 계산', '시간과 돈']],
  ['abc', '영어', '알파벳 친구', ['대문자와 소문자', '첫 글자', '낱말 뜻']],
  ['times', '수학', '곱셈 놀이터', ['묶어 세기','구구단','두 자리 수 곱셈']],
  ['shareMath', '수학', '나눗셈 가게', ['똑같이 나누기','몫 구하기','나머지 찾기']],
  ['reading', '한글', '글 속 단서 찾기', ['한 문장 읽기','순서와 까닭','중심 생각과 추론']],
  ['talkEn', '영어', '영어 한 장면', ['인사와 대답','생활 속 대화','짧은 글 읽기']],
].map(([id, subject, title, detail], cover) => ({
  id, mode: subject === '한글' ? 'hangul' : subject === '영어' ? 'english' : 'math', title, detail, cover, subject
}));

const vocabulary = [
  ['사과', '달', '고래', '튤립', '고양이', '거북이', '나비', '별', '판다', '딸기', '기차', '오리'],
  ['가방', '연필', '모자', '우산', '신발', '책상', '시계', '안경', '풍선', '공책', '칫솔', '토끼'],
  ['책장', '축구장', '신호등', '자전거', '비행기', '소방차', '우체통', '병아리', '눈사람', '무지개', '해바라기', '강아지'],
];

// Keep the original 12-cell sheet IDs stable for early play and arithmetic.
// Use six further illustrations per class from the alphabet chart.
// Append-only. Saved word and syllable positions refer to this order.
const wordThemes = [
  ['수박','레몬','버섯','당근','군밤','식빵'],
  ['색연필','물감','붓','자석','돋보기','단추'],
  ['로켓','나침반','잠수함','우주선','열기구','헬리콥터'],
];
const pictureWords = vocabulary.map((words,age) => [
  ...words.map((word,i)=>({word,image:age*12+i,sound:'word-'+age+'-'+i})),
  ...[...['BFGLOT','EIJKNP','QSVXYZ'][age]].map(upper=>{
    const index=alphabet.findIndex(row=>row[0]===upper);
    return {word:alphabet[index][3],image:36+index,sound:'picture-ko-'+upper};
  }),
  ...wordThemes[age].map((word,i)=>({word,image:62+age*6+i,sound:'picture-theme-'+age+'-'+i})),
]);

const courseLines = {
  'ask-upper': '같은 알파벳의 작은 글자를 찾아요.',
  'ask-abc': '빈칸에 들어갈 첫 글자를 찾아요.',
  'ask-meaning': '영어 낱말의 뜻을 찾아요.',
  'hint-abc': '큰 글자와 작은 글자, 낱말을 함께 봐요.',
  'hint-bank': '풀이를 함께 보고 다시 골라 봐요.',
  'ask-names': '그림에 맞는 낱말을 찾아요.',
  'ask-load': '글자를 차례로 눌러요. 기차 칸에 끌어 놓아도 돼요.',
  'ask-train': '글자를 차례로 눌러 낱말을 만들어요.',
  'ask-start': '네모 안 글자의 첫 자음을 찾아요.',
  'ask-middle': '네모 안 글자의 모음을 찾아요.',
  'ask-end': '네모 안 글자의 받침을 찾아요.',
  'ask-count': '그림이 모두 몇 개인가요?',
  'ask-more': '더 큰 수를 골라요.',
  'ask-less': '더 작은 수를 골라요.',
  'ask-plus': '더하면 모두 몇 개일까요?',
  'ask-minus': '빼면 몇 개가 남을까요?',
  'hint-names': '그림의 이름을 듣고 첫 글자를 살펴봐요.',
  'hint-train': '왼쪽부터 한 글자씩 찾아봐요.',
  'hint-start': '글자를 나눴을 때 맨 앞에 오는 자음이에요.',
  'hint-middle': '첫 자음 다음에 오는 모음을 찾아봐요.',
  'hint-end': '글자 아래에 붙은 마지막 자음이에요.',
  'hint-count': '그림을 하나씩 눌러 세어 봐요.',
  'hint-compare': '열 개씩 묶은 수를 먼저 보고, 같으면 낱개를 봐요.',
  'hint-one': '두 줄을 나란히 놓고 하나씩 짝지어 봐요.',
  'hint-plus': '두 묶음을 함께 세어 봐요.',
  'hint-minus': '줄을 그은 그림을 빼고 세어 봐요.',
  'op-plus': '더하기', 'op-minus': '빼기',
};
const consonants = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const vowels = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const finals = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
function decompose(syllable) {
  const n = syllable.charCodeAt(0) - 0xAC00;
  return [consonants[Math.floor(n / 588)], vowels[Math.floor(n / 28) % 21], finals[n % 28].trim()];
}
