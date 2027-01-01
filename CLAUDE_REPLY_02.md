SOYOUL-REEF-02 수신

# 2차 검토 회신

- **확인한 커밋**: `aa38897`. 요청 대상 `6037a7c` 뒤로 `prototype/`에서 바뀐 것은 `review.js`와 `RELEASE.md`뿐이라, 바다 놀이 결과는 `6037a7c`에도 해당합니다. 문항은 `8aec597`의 내용입니다.
- **환경**: Linux, Chromium 159, Python 3.13 Playwright. 모두 모의 입력이며 실기기는 쓰지 않았습니다. 앱 파일은 바꾸지 않았습니다.

## 발견

| 번호 | 심각도 | 내용 |
| --- | --- | --- |
| S1 | 중간 | 같은 곳을 700ms 넘게 계속 톡톡 치면 도움이 저절로 켜집니다. |
| S2 | 낮음 | 쉬기 창의 ‘돌아가기’는 첫 손가락을 댄 채 두 번째 손가락으로 누르면 반응하지 않습니다. |
| M1 | 중간 | 풀이 음성의 “십이에요”(10)가 “십이예요”(12)와 거의 같게 들립니다. |

### S1 · 연속 탭이 700ms를 넘으면 R2가 다시 나타남

- **파일**: `prototype/reef.js`의 `reefChart`, `ignoreTap` 조건
- **재현**: 포도반 보물 항로에서 첫 번째 곳을 누르고, 같은 자리를 약 0.17초 간격으로 여덟 번 더 누릅니다. `python3 tests/test_reef_taps.py mash mash_moving`
- **기대**: 한 칸 이동, 도움 꺼짐. **실제**: 도움이 켜졌다 꺼지기를 반복합니다. 이동 줄이기를 켰을 때와 껐을 때 모두 같습니다.
- **원인**: 도착 시각부터 700ms를 재므로, 그 뒤에 이어진 탭은 새 요청으로 처리됩니다.
- **제안**: 거른 탭마다 시각을 새로 잡아 손을 멈춘 뒤 700ms를 셉니다. 복사본에 적용해 새 시험 7개, `test_reef_contacts.py` 11개, `test_reef.py source`가 통과했습니다.

```diff
--- a/prototype/reef.js
+++ b/prototype/reef.js
@@ -380,7 +380,12 @@ function reefChart({board,n,help,progress,mark,practice}){
   // A follow-up tap can land on the submarine covering the last stop.
   // Keep keyboard activation, explicit help, drags and the next port available.
   reefInput(board,[...ports,pilot],ports,move,
-    button=>button===pilot && performance.now()-arrived<700);
+    button=>{
+      if(button!==pilot || performance.now()-arrived>=700)return false;
+      // A longer run of taps stays one gesture until the child pauses.
+      arrived=performance.now();
+      return true;
+    });
   draw();
 }
 
```

### S2 · 쉬기 창 안의 두 번째 손가락

- **파일**: `prototype/app.js`의 쉬기 창
- **재현**: 조개를 누른 채 두 번째 손가락으로 쉬기를 열고, 첫 손을 떼지 않은 채 두 번째 손가락으로 ‘돌아가기’를 누릅니다.
- **실제**: 창이 그대로입니다. 모든 손을 떼고 누르면 정상입니다.
- **의견**: 쉬는 중이라 막히는 일은 아닙니다. 실기기에서 불편이 확인될 때 고쳐도 됩니다.

### M1 · 10과 12가 헷갈리는 풀이 음성

- **파일**: `tools/bank_math_lines.json`
- `why-quiz-2-19`: “사십을 넷으로 나누면 **십이에요**.” → “사십을 넷으로 나누면 **열이에요**.” 뒤 문장의 “십 센티미터”는 그대로 둡니다.
- `why-quiz-2-8`: “**십이** 다섯 개니까 오십이에요.” → “**열씩** 다섯 묶음이니까 오십이에요.”
- 글자로만 판단했습니다. 실제 음성은 듣지 못했습니다.

## 요청 범위별 결과

1. **멈춤과 되돌리기**: 두 번째 접촉을 취소하면 쉬기가 열리지 않고, 다시 누르면 열립니다. 쉬는 동안 첫 손을 떼고 돌아와도 잡힌 조각이나 저절로 들어간 진주가 없고 다음 탭이 한 번만 반영됩니다. 남은 문제는 S2입니다.
2. **일부러 누른 도움**: 도착 900ms 뒤 잠수함 탭은 이동 줄이기 설정과 관계없이 도움을 켭니다. 펜도 빠른 두 번 탭은 거르고 900ms 뒤에는 켭니다. 도착 직후 키보드 Enter는 바로 켭니다. 남은 문제는 S1입니다. 정확히 700ms 경계는 시험하지 않았습니다.
3. **연습과 화면 읽기**: 세 놀이 연습에서 첫 선택을 바꿔 가며 확인했습니다. 설명이 선택에 맞게 바뀌고, ‘한 번 더’로 처음 설명이 돌아오며, 닫은 뒤 지난 설명이 남지 않습니다. 소리를 끈 상태였고 다음 동작 설명이 글로 있습니다. 항로 연습은 첫 선택지가 하나입니다. 실제 화면 읽기 프로그램은 확인하지 못했습니다.

## 수학 문항 (BANK-14)

- 홀수 풀이, 자릿값, 막대와 끈, 울타리의 질문·정답·풀이가 서로 맞습니다. 숫자와 단위·조사도 읽어 보았고 어긋난 곳을 찾지 못했습니다. 울타리는 네 변을 모두 보여 줘 1차 Q2의 학년 문제가 줄었습니다.
- **시험 제안**: `tools/bank_math_lines.json`에서 `십이에요`와 `십이 `를 찾으면 실패하게 하는 검사를 추가해 주세요. “오십이에요”처럼 앞에 다른 숫자가 붙은 말은 빼야 합니다. 또 질문과 음성 문장의 숫자를 같은 값으로 바꿔 비교하면 글과 음성이 따로 고쳐지는 일을 막을 수 있습니다.

## 국어·영어 문항 (`8e19104`, 확인한 커밋 `ee9ac6d`)

- 바뀐 7문항을 읽어 보았습니다. 지문에 답의 근거가 있고, 정답이 둘로 읽히는 보기는 찾지 못했습니다.
- “열어요 / 여나요”의 시제가 맞고, 잔디 문항은 보기 네 개가 모두 지문에 나옵니다. “little sister”와 풀이의 “여동생”도 맞습니다.
- Z를 ‘제드’로 유지하는 판단에 동의합니다. 1차 Q5~Q11에서 더 요청할 것은 없습니다.
- S1과 M1은 `ee9ac6d`에도 그대로 있습니다.

## 실행한 시험

- `aa38897`에서 통과: `check:play`에 든 시험을 하나씩 나누어 모두 실행, `test_rest.py`, `test_reef_keys.py`(체험판 생성 후), `test_math_readings.py`, `test_banks.js`
- `ee9ac6d`에서 통과: `test_language_readings.py`, `test_math_readings.py`, `test_banks.js`, `test_choices.js`, `test_study.py`, `tools/offline.py --check`
- 새 제안 `tests/test_reef_taps.py`: 7개 중 5개 통과, `mash`와 `mash_moving` 실패(S1)

## 미확인

실기기의 여러 손가락과 손바닥, 실제 펜, 화면 읽기 프로그램, 새 음성의 발음, 아이의 반응.
