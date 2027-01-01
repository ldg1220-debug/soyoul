SOYOUL-CLOUD-03 수신

# 3차 검토 회신

- **확인한 커밋**: `3a64023`. 요청 대상 `5d10c20` 뒤에 올라온 FUN-27, FUN-28을 포함합니다.
- **환경**: Linux, Chromium 159, Python 3.13 Playwright. 모두 모의 입력이며 실기기는 쓰지 않았습니다. 앱 파일은 바꾸지 않았습니다.
- **의견**: FUN-27에서는 고칠 점을 찾지 못했습니다. FUN-28은 T2를, `6a7e379`는 T1을 보완해 주세요. 이 문서는 검토 의견이며 병합이나 배포 승인이 아닙니다.

## 발견

| 번호 | 심각도 | 내용 |
| --- | --- | --- |
| T1 | 중간 | 저장된 보물함 기록이 깨져 있으면 이후 보상이 계속 저장되지 않습니다. |
| T2 | 낮음 | 진주 왕관과 산호 짝꿍도 마치면 처음부터인데, 쉬기 안내는 보물 항로에서만 알려 줍니다. |

### T1 · 깨진 기록 때문에 계속 저장 실패

- **파일**: `prototype/levels.js`의 `saveAwards`. `6a7e379`에서 생긴 변화입니다.
- **재현**: `localStorage`의 `soyoul.stickers.v1`을 `{broken`으로 바꾸고 새로고침합니다. 방울 놀이를 마치고 ‘다시 저장하기’를 누릅니다. `python3 tests/test_cloud_03.py damaged_save`
- **기대**: 새 스티커 1개가 저장됩니다. `ee9ac6d`에서는 그렇게 됩니다. **실제**: 다시 눌러도 저장되지 않고, 새로고침하면 새 스티커가 사라집니다.
- **원인**: `JSON.parse` 오류와 배열이 아닌 값을 모두 저장 실패로 돌려보냅니다. 별 기록도 같은 함수를 쓰지만 별은 따로 시험하지 않았습니다.
- 일어날 가능성은 낮지만, 한 번 생기면 화면 안내대로 해도 풀리지 않습니다.

### T2 · 쉬기 안내가 한 놀이에만 적용됨

- **파일**: `prototype/app.js`의 `restControls`
- **재현**: 진주 왕관이나 산호 짝꿍에서 하나를 누르고, 쉬기 → ‘여기서 마치기’ → 다시 들어갑니다. `python3 tests/test_cloud_03.py rest_note_crown rest_note_pairs`
- **기대**: 보물 항로처럼 “마치면 다음엔 처음부터 해요”라고 알려 줍니다. **실제**: “하던 곳에서 다시 할 수 있어요”라고 나오지만, 다시 들어가면 처음부터입니다.

### 제안

복사본에 적용해 새 시험 11개와 `test_award_retry.py`, `test_reef.py source`, `test_rest.py`, `test_levels.py`가 통과했습니다.

```diff
diff --git a/prototype/app.js b/prototype/app.js
index f87458e..8a7dca6 100644
--- a/prototype/app.js
+++ b/prototype/app.js
@@ -143,8 +143,8 @@ function restControls() {
     button.setAttribute('aria-pressed',value);
   }
   restContinue.hidden=!soundOn || !interruptedSpeech;
-  const route=app.querySelector('.reef-room:not([hidden]) .reef-2');
-  if(route){
+  const reef=app.querySelector('.reef-room:not([hidden])');
+  if(reef){
     restNote.textContent=restContinue.hidden?
       '돌아가면 이어서 해요. 마치면 다음엔 처음부터 해요.':
       '돌아가면 소리는 멈춰요. 마치면 다음엔 처음부터 해요.';
diff --git a/prototype/levels.js b/prototype/levels.js
index f973bcb..7c54db7 100644
--- a/prototype/levels.js
+++ b/prototype/levels.js
@@ -26,8 +26,10 @@ try {
 function saveAwards(key,awards){
   try {
     const raw=localStorage.getItem(key);
-    const stored=raw===null?[]:JSON.parse(raw);
-    if(!Array.isArray(stored))return false;
+    let stored=[];
+    // An unreadable record holds nothing to merge. Replace it, as before.
+    try { stored=JSON.parse(raw); } catch { /* start from this session */ }
+    if(!Array.isArray(stored))stored=[];
     const valid=key===levelKey
       ? activities.flatMap(item=>levelNames.map((_,i)=>starId(item,i)))
       : stickerIds;
```

## 요청 범위별 결과

1. **구름 톡톡**: 잠들었다 깨면 꽃은 남고 듣기 문구는 처음으로 돌아옵니다. 나갔다 들어오면 꽃이 초기화됩니다. 무음, 쉬기, 연습 뒤 시작은 기존 `test_clouds.py`로 확인했습니다. 펜을 짚은 채 4초 기다리는 경우는 코드로만 보았고, 짚는 순간 안내가 꺼지게 되어 있습니다.
2. **S1·S2**: 같은 곳을 세 번 누르고 바로 다른 항구를 누르면 두 칸 이동합니다. 쉬기 창의 ‘돌아가기’는 밖으로 미끄러지거나 취소되면 그대로 쉽니다. 끌어 옮긴 직후 잠수함을 누르면 무시되고, 900ms 뒤에는 도움이 켜집니다. Safari는 확인하지 못했습니다.
3. **M1**: 두 풀이 원고가 ‘열’로 바뀐 것을 글로 확인했습니다. 음성은 듣지 못했습니다.
4. **산호 짝꿍**: 살짝 보기와 다시 덮기 뒤에도 첫 선택만 선택 상태이고, 덮인 조개에서 동물 이름이 나오지 않습니다.
5. **진주 왕관**: 왼쪽 가장자리에 놓으면 한 번 들어갑니다. 먼 곳, 취소, 도중에 쉬기, 이미 넣은 진주 끌기는 진행을 바꾸지 않습니다.
6. **잠수함 연습**: 항구가 아닌 곳에 놓거나 끄는 중 화면을 돌리면 넘어가지 않고, 다시 끌면 진행합니다. 844×390에서 연습 버튼이 좌우로 잘리지 않습니다. 끄는 중 닫기는 시험하지 않았습니다.
7. **저장과 무음**: 일부만 복구, 다른 창의 저장과 합치기는 `test_award_retry.py`에서 통과했습니다. 남은 문제는 T1입니다. 무음 그림을 아이가 구별하는지는 실제 관찰이 필요합니다.

**FUN-27**: 키보드로 완주하면 초점이 결과로 가고 Tab 한 번으로 ‘돌아가기’에 닿습니다. 연습을 다시 시작하면 두 항구가 켜집니다. 원본과 정규 웹 빌드에서 `test_reef.py`로 확인했습니다. 화면 낭독기로는 확인하지 못했습니다.

## Windows에서 못 돌린 검사

`3a64023` 전체 저장소에서 다음이 통과했습니다.

- `tools/offline.py --check`: 3,365개 파일
- `check:play`에 든 시험을 하나씩 나누어 모두 실행
- `daily_review.py`의 어린이 5개와 보호자 3개에 해당하는 시험. 도구 자체는 실행하지 않았습니다.
- `test_language_readings.py`, `test_little.py`, `test_levels.py`, `test_banks.js`
- `npm run build`, 그 결과물로 `test_reef.py dist`, `test_clouds.py dist`, `test_award_retry.py dist`

경량 웹판과 단일 HTML은 이번에 만들거나 시험하지 않았습니다.

## 다음 우선순위 의견

1. T1
2. T2
3. 경량 웹판과 단일 HTML의 정규 빌드와 시험
4. 실기기: 여러 손가락, Safari, 화면 낭독기, 10과 12의 청취

새 놀이를 늘리기 전에 4번의 실제 관찰을 먼저 받는 편이 좋습니다. 9.5점은 모의 시험으로 판정할 수 없습니다.
