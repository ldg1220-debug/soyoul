# SOYOUL-REEF-01 추가 회신 · 2027-01-01

- **읽은 커밋** · `d4673f0` (FUN-16·17 포함). 첫 회신은 아래에 그대로 둔다.
- **변경 범위** · 이 문서만 고쳤다. 앱과 시험 코드는 고치지 않았다.

## 최신 커밋에서 다시 확인한 결과

| 번호 | `d4673f0` | 할 일 |
| --- | --- | --- |
| R1 이동 중 탭 | 해결됨 (`travel` 통과) | 없음. 아래 패치의 `reef.css` 부분은 이미 같은 내용이 있어 빼고 적용한다 |
| R2 두 번 누르기 | 남음 (`double` 실패) | 패치 반영 |
| R3 지나온 곳 | 남음 (`passed` 실패) | 패치 반영 |
| R4 Enter 길게 누르기 | 남음 (`repeat` 실패) | 패치 반영 |

`tests/test_reef_motion.py`와 `tests/test_reef_pairs.py`는 통과했다.

**요청 5번** · 세 반에서 놀이 안 연습과 두 장 목록 연습을 한 단계만 진행한 뒤 각각 ‘처음으로’와 Esc로 나가 다른 반으로 옮겼다. 이전 안내는 멈췄고 별과 저장 내용은 바뀌지 않았다. 두 장 목록 연습에서는 문제 순서도 그대로였고, 놀이 안 연습 뒤 새 반의 판에 남은 진행은 없었다. 실행 오류도 없었다.

## 문항 240개 점검

낱말과 문장 48, 글 속 단서 48, 영어 한 장면 48, 수학 퀴즈 48, 이야기 수학 48문항의 질문, 보기, 정답, 풀이를 모두 읽었다. 화면과 음성이 아니라 `review.js`, `advanced.js`의 글을 기준으로 했다.

**정답이 틀린 문항은 찾지 못했다.** 아래는 난이도와 표현에 대한 제안이다. 번호는 1부터 센다.

| 번호 | 우선순위 | 위치 | 내용 | 제안 |
| --- | --- | --- | --- | --- |
| Q1 | 중간 | 수학 퀴즈 도전 9 | 반올림은 2022 개정 교육과정 5~6학년군 내용이다 ([6수01-03]). 같은 단계의 곱셈구구는 1~2학년군이다 ([2수01-11]) | 더 높은 단계를 만들 때까지 빼거나 세 자리 수 읽기로 바꾼다 |
| Q2 | 중간 | 수학 퀴즈 도전 12·20, 이야기 수학 도전 4 | 둘레 구하기도 5~6학년군이다 ([6수03-11]). 20은 둘레에서 변을 거꾸로 구해 더 어렵다 | 그림에 변의 길이를 모두 적어 더하기로 풀게 하거나 빼고, 20은 뺀다 |
| Q3 | 중간 | 수학 퀴즈·이야기 수학의 보통과 도전 뒤쪽 문항 | 질문의 수는 한글로 쓰고 보기는 숫자로 썼다. ‘이십구를 다섯으로 나누면’처럼 읽는 법도 섞인다. 계산보다 수를 바꿔 읽는 부담이 커질 수 있다 | 화면 글만 ‘29를 5로 나누면’으로 바꾼다. 음성과 읽는 말이 달라지는 문항은 다시 녹음한다 |
| Q4 | 낮음 | 수학 퀴즈 보통 8 | 풀이 ‘둘로 나눠지지 않는 수가 홀수’는 정확하지 않다 | ‘둘씩 짝지으면 하나가 남는 수가 홀수예요.’ |
| Q5 | 낮음 | 글 속 단서 쉬움 9 | 글은 ‘열어요’인데 질문은 ‘열었나요?’이다 | ‘누가 문을 여나요?’ |
| Q6 | 낮음 | 낱말과 문장 도전 14 | ‘박물관에 가려고 해요’가 묻는 내용과 이어지지 않는다 | 앞 문장을 뺀다 |
| Q7 | 낮음 | 낱말과 문장 도전 15 | 보기 ‘손잡이’, ‘가방’은 제시한 문장에 없어 바로 지워진다 | 문장을 ‘넓은 마당에 잔디가 푸르다.’로 바꾸고 보기도 그 안에서 고른다 |
| Q8 | 낮음 | 낱말과 문장 보통 15 | ‘늘어난 고무줄을 가리켜요’가 누구의 행동인지 모호하다 | ‘고무줄을 양쪽으로 잡아당겼어요. 길이가 어떻게 되었나요?’ |
| Q9 | 낮음 | 영어 한 장면 보통 7, 도전 4 풀이 | ‘자매’는 아이가 잘 쓰지 않는 말이다 | ‘언니나 여동생’ 또는 ‘누나나 여동생’ |
| Q10 | 낮음 | 영어 한 장면 보통 11 | ‘Let us draw’는 일상 대화에서 딱딱하다 | ‘Let’s draw’ |
| Q11 | 확인 | 알파벳 Z ‘제드’ | 영국식 이름이다. 미국식은 ‘지’다 | 어느 쪽으로 가르칠지 정한다 |

- **함께 바꿀 것** · 글을 바꾸면 음성 파일과 `tests/test_banks.js`의 정답표, 오프라인 목록도 맞춰야 한다. 순서 저장에 영향을 주지 않도록 문항을 지우기보다 같은 자리에서 바꾸는 편이 안전하다.
- **보기 길이** · 영어 한 장면 보통은 16문항 중 8개에서 정답이 가장 길다. 우연이라면 5개 정도다. 새 문항을 쓸 때 보기 길이를 비슷하게 맞추면 좋다.
- **기준 자료** · 2022 개정 초등 수학과 교육과정(교과서 출판사 비상교육의 비바샘 게시본).
- **확인하지 않은 것** · 낭독의 발음, 그림과 문항의 일치, 기기에서 만드는 계산 문제, 아이가 실제로 느끼는 난이도. 국어와 영어의 학년 기준은 대조하지 않았다.

---

# SOYOUL-REEF-01 수신 · Claude 검토 회신

- **읽은 커밋** · `4cddd1f` (앱 코드 `ea92f46`, 그림 요청서 `0106c93` 포함)
- **날짜** · 2027-01-01
- **환경** · Linux 컨테이너, Chromium 159 헤드리스, Python Playwright, Node 22. 터치는 CDP 모의 입력이며 실기기는 쓰지 않았다.
- **변경 범위** · 이 문서와 `tests/test_reef_contacts.py`만 추가했다. 앱 원본은 고치지 않았다. 아래 패치는 별도 사본에서만 시험했다.

## 결론

한 번의 손동작으로 두 칸이 진행되거나, 쉬는 동안 도착 판정이 나는 경우는 찾지 못했다. 반대로 **맞게 누른 탭이 사라지고 길 안내가 켜지는 결함**을 재현했다. 먼저 고칠 것은 R1과 R2다.

| 번호 | 심각도 | 문제 | 위치 | 패치 |
| --- | --- | --- | --- | --- |
| R1 | 높음 | 이동 중인 잠수함이 다음 모양의 탭을 가로챈다 | `reef.css` `.reef-pilot` | 있음 |
| R2 | 높음 | 맞는 모양을 빠르게 두 번 누르면 길 안내가 켜진다 | `reef.js` `pilot.onclick` | 있음 |
| R3 | 중간 | 이미 지나온 곳을 누르면 오답으로 센다 | `reef.js` `move` | 있음 |
| R4 | 중간 | Enter를 누르고 있으면 진주가 켜졌다 꺼진다 | `piece-input.js` | 있음 |
| R5 | 중간, 실기기 확인 필요 | 다른 손가락이 닿아 있으면 ‘쉬기’가 열리지 않는다 | `app.js` `rest.onclick` | 제안만 |
| R6 | 중간, 설계 판단 필요 | 손바닥이 조개 위에 먼저 닿으면 다른 조개의 탭은 무시되고, 손바닥을 떼면 그 조개가 눌린다 | `piece-input.js` `hold` | 제안만 |
| R7 | 낮음 | 짝꿍을 다 찾은 뒤에도 ‘살짝 보기’가 켜진다 | `reef.js` `reefPairs` | 있음 |
| R8 | 낮음, 설계 판단 필요 | 마지막 진주를 두 번 누르면 완성이 바로 취소된다 | `reef.js` `reefCrown` | 없음 |

## 발견한 문제

### R1 · 이동 중인 잠수함이 탭을 가로챈다

- **재현** · 포도반, 도전(5곳), 움직임 켜기. 첫 모양이 위쪽 가운데(50%, 33%), 다음 모양이 아래쪽 가운데(50%, 61%)인 판에서 첫 모양을 누르고 약 0.2초 뒤 다음 모양을 누른다.
- **기대** · 지나온 곳 2, 길 안내 꺼짐
- **실제** · 지나온 곳 1, 길 안내 켜짐. 120ms와 300ms 뒤에는 정상이고 180ms와 240ms 뒤에는 실패했다.
- **원인** · 잠수함이 `z-index:2`로 항로 위를 지나가고, 잠수함을 누르면 길 안내가 바뀐다.
- **범위** · 출발·도착·다음 위치의 조합을 직선 이동으로 계산하면 보통에서 80개 중 2개, 도전에서 150개 중 9개가 겹친다. 쉬움에서는 겹치지 않는다.

### R2 · 빠르게 두 번 누르면 길 안내가 켜진다

- **재현** · 움직임을 줄인 상태에서 맞는 모양을 60, 200, 450ms 간격으로 두 번 누른다. 움직임을 켠 상태에서는 450ms 간격에서 재현된다.
- **기대** · 지나온 곳 1, 길 안내 꺼짐
- **실제** · 지나온 곳 1, 길 안내 켜짐. 도착한 잠수함이 두 번째 탭을 받는다.
- **영향** · 움직임 줄이기를 쓰는 아이에게 더 자주 생긴다.

### R3 · 지나온 곳을 누르면 오답으로 센다

- **재현** · 보통(4곳)에서 두 곳을 지난 뒤 첫 모양을 두 번 누른다.
- **기대** · 변화 없음
- **실제** · 두 번 틀린 것으로 세어 다음 길이 강조된다.

### R4 · Enter를 누르고 있으면 선택이 되풀이된다

- **재현** · 진주 왕관에서 첫 조개에 포커스를 두고 Enter를 길게 누른다. 시험에서는 keydown을 네 번 보냈다.
- **기대** · 진주 하나가 켜진 상태
- **실제** · 켜짐과 꺼짐이 되풀이되어 꺼진 상태로 끝난다.
- **참고** · 패치는 공용 입력 모듈에 있으므로 꽃밭, 주스, 소풍에도 적용된다.

### R5 · 다른 손가락이 닿아 있으면 ‘쉬기’가 열리지 않는다

- **재현** · 한 손가락을 화면 가장자리나 조개 위에 둔 채 다른 손가락으로 ‘쉬기’를 누른다. 모의 입력에서는 두 경우 모두 창이 열리지 않았다.
- **원인** · `click`에만 연결되어 있는데, 브라우저는 두 번째 접촉에 `click`을 보내지 않을 수 있다.
- **제안** · 실기기에서 같은 결과가 나오면 ‘쉬기’와 ‘처음으로’는 `pointerup`에서도 동작하게 한다. 이때 이어지는 `click`과 겹쳐 두 번 실행되지 않아야 한다.

### R6 · 조개 위에 먼저 닿은 손바닥

- **재현** · 첫 조개를 누른 채 셋째 조개를 다른 손가락으로 누르고 뗀 다음, 처음 손가락을 뗀다.
- **실제** · 셋째 조개는 반응하지 않고, 처음 손가락을 뗄 때 첫 조개가 켜진다. 가장자리처럼 버튼이 아닌 곳에 닿은 손바닥은 문제가 없다.
- **판단** · 한 번에 한 조각만 잡는 현재 규칙의 결과다. 동시에 두 칸이 진행되는 것을 막아 주므로 바로 바꾸기보다, INPUT-02에서 실제 손바닥의 접촉 면적과 시간을 본 뒤 정하는 것이 좋다.

### R7 · R8

- **R7** · 왕관과 항로는 완성 뒤 도움 버튼이 꺼지는데 짝꿍만 켜져 있다. 패치에서 동작을 맞췄다.
- **R8** · 다시 눌러 빼는 기능은 기존 시험이 의도한 동작이다. 다만 자두반에서는 빠른 두 번 누름이 완성 직후에 생기기 쉽다. 완성 뒤 약 1초 동안 빼기를 막는 방법을 검토해 달라.

## 놀이 상태와 접근성

- 난이도 왕복과 연습 뒤의 상태 유지, 음소거, 드래그 대체 탭, 버튼 크기와 배치는 기존 `tests/test_reef.py`로 통과를 확인했다.
- 두 번째 손가락을 먼저 떼거나 첫 손가락을 먼저 떼어도 한 칸만 진행된다.
- 화면 낭독기와 포커스 이동 전체는 확인하지 않았다.

## 제안 패치

`git apply`로 적용한 뒤 `python3 tools/offline.py`로 오프라인 목록을 갱신해야 한다. 700ms는 두 번 누르기를 거르기 위한 잠정값이며 아이의 실제 탭 간격으로 조정해야 한다.

```diff
diff --git a/prototype/piece-input.js b/prototype/piece-input.js
index b71db98..bb3011f 100644
--- a/prototype/piece-input.js
+++ b/prototype/piece-input.js
@@ -47,6 +47,10 @@ function bindPieceInput(field,{buttons,ghost,targets,draw,over='receiving',drop,
     button.addEventListener('click',e=>{
       if(e.detail && button.dataset.skipNative)e.stopImmediatePropagation();
     },{capture:true,signal});
+    // Holding Enter repeats native clicks and can undo the same piece.
+    button.addEventListener('keydown',e=>{
+      if(e.repeat && e.key==='Enter')e.preventDefault();
+    },{signal});
     button.addEventListener('pointerdown',e=>{
       if(button.disabled || e.button!==0)return;
       if(hold){
diff --git a/prototype/reef.css b/prototype/reef.css
index af5197c..6cc5b64 100644
--- a/prototype/reef.css
+++ b/prototype/reef.css
@@ -77,6 +77,7 @@
 .reef-board .reef-port {padding:1.3%; background:#f2fbff; box-shadow:inset 0 0 0 1cqw #95e3ef,0 .85cqw #0e155382;}
 .reef-board .reef-port.reef-cue,.reef-board .reef-port.receiving {box-shadow:0 0 0 1.1cqw #ffde66,0 0 4cqw #ffeb82; background:#fff3c9;}
 .reef-board .reef-port.visited {background:#95e9f2a8; box-shadow:inset 0 0 0 1cqw #c4fff9;}
+.reef-board .reef-port:not(.visited) {z-index:3;}
 .reef-board .reef-pilot {z-index:2; width:20%; filter:drop-shadow(0 1cqw .7cqw #30165773);}
 .reef-board .reef-pilot.carrying {opacity:.35;}
 .reef-chest {visibility:hidden; position:absolute; bottom:2%; width:24%; left:38%; height:22%;}
diff --git a/prototype/reef.js b/prototype/reef.js
index 220def4..a59ab00 100644
--- a/prototype/reef.js
+++ b/prototype/reef.js
@@ -244,6 +244,7 @@ function reefPairs({board,n,help,progress,practice}){
       b.setAttribute('aria-label',(i+1)+'번 조개'+(visible?', '+oceanFriends[deck[i]][0]:'')+(done?', 짝꿍':''));
     });
     help.textContent=peek?'다시 덮기':'살짝 보기';
+    help.disabled=found.size===n;
   }
   help.onclick=()=>{
     help.ariaPressed=String(help.ariaPressed!=='true');
@@ -295,7 +296,7 @@ function reefChart({board,n,help,progress,practice}){
   const ports=[...board.querySelectorAll('.reef-port')],pilot=board.querySelector('.reef-pilot');
   const map=[...board.querySelectorAll('.reef-map span')];
   const steps=[origin];
-  let misses=0;
+  let misses=0,arrived=-Infinity;
   function draw(){
     const k=steps.length-1,complete=k===n;
     const guide=misses>=2 || help.ariaPressed==='true';
@@ -321,9 +322,10 @@ function reefChart({board,n,help,progress,practice}){
   }
   function move(port){
     const i=ports.indexOf(port),k=steps.length-1;
-    if(k===n)return;
+    if(k===n || port.matches('.visited'))return;
     stopAudio();
     if(tokens[i]===route[k]){
+      arrived=performance.now();
       popSound();
       steps.push(points[i]);
       misses=0;
@@ -340,7 +342,10 @@ function reefChart({board,n,help,progress,practice}){
     draw();
     if(!practice && help.ariaPressed==='true')speak(['reef-light']);
   };
-  pilot.onclick=()=>help.click();
+  // The second half of a quick double tap lands on the arriving submarine.
+  pilot.onclick=()=>{
+    if(performance.now()-arrived>700)help.click();
+  };
   ports.forEach(b=>b.onclick=()=>move(b));
   reefInput(board,[...ports,pilot],ports,move);
   draw();
```

## 시험 결과

| 시험 | 원본 `4cddd1f` | 패치한 사본 |
| --- | --- | --- |
| `npm run check:play` | 통과 | 통과 |
| `npm run build` 후 `python3 tests/test_reef.py dist` | 통과 | 통과 |
| `test_reef_contacts.py` travel (R1) | **실패** | 통과 |
| `test_reef_contacts.py` double (R2) | **실패** | 통과 |
| `test_reef_contacts.py` passed (R3) | **실패** | 통과 |
| `test_reef_contacts.py` repeat (R4) | **실패** | 통과 |
| `test_reef_contacts.py` second_up_first, first_up_first | 통과 | 통과 |
| `test_post.py`, `test_picnic.py`, `test_little.py`, `test_juice.py` | 실행 안 함 | 통과 |

새 시험은 원본에서 종료 코드 1로 끝나는 것이 정상이다. 패치를 반영한 뒤 `check:play`에 넣는 것을 권한다. R1 시험은 애니메이션을 중간에 멈춰서 누르므로 실행 속도에 좌우되지 않는다.

## 이전 단일 HTML과 비교

`claude/blissful-davinci-Slxft`의 `kids-edu-app.html`과 활동 목록 수준에서 비교했다. 문항을 하나씩 대조하지는 않았다.

| 이전 기능 | 현재 | 의견 |
| --- | --- | --- |
| 계이름과 리듬 패드, 동요 | 없음 | 가장 분명한 빈자리다. 외부 유튜브 링크는 빼고 기기에서 소리를 만드는 작은 건반만 검토한다 |
| 슬라이딩 퍼즐 | 없음 | 우선순위 낮음. 동화 그림 조각 맞추기로 바꾸는 편이 앱에 어울린다 |
| 그림 저장 | 픽셀 아트와 그림판에 내보내기 코드가 보이지 않음 | DATA-02에서 작품 보관 여부를 정한 뒤 판단한다 |
| 10~12세 단계와 영어 문법 | 해당 반 없음 | 대상 연령을 정할 때 함께 결정한다 |
| 기억력 카드, 한글·수학·영어 퀴즈, 동화 낭독, 자유 그리기 | 대체됨 | 이전 코드를 옮기면 중복이다 |
| 실시간 AI 문제·삽화, 브라우저에 저장하는 API 키 | 없음 | 옮기지 않는다. 키 노출과 검수되지 않은 내용의 위험이 있다 |

`산호 짝꿍`과 `그림 짝 찾기`는 규칙이 비슷하다. 그림과 대상 반이 달라 지금 합칠 필요는 없다.

## 가장 큰 출시 위험 세 가지

1. **실기기 입력 · INPUT-02, INPUT-08, QA-01** · 지금까지의 터치 근거는 모두 모의 입력이다. 통과 기준: iPad Safari와 Galaxy Chrome에서 R1~R6을 각 20회 시험해 누락과 두 칸 진행이 0회이고, 누른 뒤 반응이 100ms 안에 시작한다.
2. **오프라인 저장과 용량 · WEB-02, WEB-07** · 기본 웹 빌드는 3,277개 파일, 약 142MB다. 통과 기준: iOS와 Android에서 저장 중단 후 재개, 완전 종료, 비행기 모드 재실행이 각각 성공한다. 경량판은 R05 감수를 마친 뒤 기본으로 정한다.
3. **내용 감수와 권리 · QA-02, BIZ-01** · 합성 음성과 그림, 각색본을 판매에 쓸 수 있는지 정해지지 않았다. 통과 기준: 모든 음성과 장면에 감수 기록이 있고, 자산별 출처와 상업 이용 조건에 빈칸이 없으며, 아동 개인정보와 보호자 동의 검토가 끝난다.

## 확인하지 않은 항목

- 실제 iPad·Galaxy·펜, VoiceOver와 TalkBack, 음성의 자연스러움, 아이의 실제 사용
- `check:play`와 위 표에 없는 나머지 시험, 단독 HTML과 경량판, 패치 뒤의 꽃밭 시험
- 그림 요청서의 내용. `art_requests/`에는 의견을 추가하지 않았다
