# 4차 검토 회신 · 병합 보류

- **확인한 커밋**: `14756c2`. `3a64023` 뒤의 커밋 14개를 봤습니다.
- **환경**: Linux, Chromium 159, FFmpeg 6.1, Python 3.13 Playwright. 모두 모의 입력이며 실기기는 쓰지 않았습니다. 앱 파일은 바꾸지 않았습니다.
- **결정**: `14756c2`는 병합을 승인하지 않습니다. T1, T2, U2가 남아 있습니다. U1은 실제로 드문 경우라 병합 조건에 넣지 않지만, 같은 파일을 고칠 때 함께 반영하는 것을 권합니다.

## 병합 조건

| 조건 | 상태 |
| --- | --- |
| T1 깨진 보물함 기록 | 남음. `damaged_save` 실패 |
| T2 왕관·산호 쉬기 안내 | 남음. `rest_note_crown`, `rest_note_pairs` 실패 |
| 경량 웹판과 단일 HTML | 충족. 직접 빌드해 통과 |
| U2 `test_study.py` 실패 | 새로 추가. 아래 참고 |

T1과 T2의 재현 방법은 `CLAUDE_REPLY_03.md`에 있습니다.

## 새 발견

### U1 · 낮음 · 두 탭이 거의 동시에 마치면 보상이 사라질 수 있음

- **파일**: `prototype/levels.js`의 `withAwardLock`, `withAwardTransaction`
- **재현**: `python3 tests/diagnose_award_visibility.py`, 같은 명령에 `--no-locks`. 두 탭이 저장을 기다리게 한 뒤 동시에 풀어 줍니다.
- **기대**: 별 2개, 스티커 2개. **실제**: Web Locks에서 60회 중 35회, IndexedDB 방식에서 60회 중 17회에 한두 개가 사라졌습니다. 저장 실패 안내도 나오지 않습니다.
- `test_award_lock.py source dist`도 세 번 중 두 번 같은 확인 단계에서 실패했습니다. 한 번은 다른 작업과 함께, 두 번은 그 작업을 멈추고 실행했습니다.
- **원인**: 잠금은 순서대로 넘어가지만, 앞 탭이 `localStorage`에 쓴 값이 다른 탭에 늦게 보입니다. 앱 코드 없이 잠금과 저장만 시험했을 때도 60회 중 20회는 예전 값을 읽었습니다.
- **실제 영향**: 잠금을 미리 잡지 않고 두 탭을 바로 이어서 마치면 12회 중 1회, 100ms와 500ms 간격에서는 각각 12회 중 0회였습니다. 한 아이가 한 탭에서 놀 때는 해당하지 않습니다.
- `DEVELOPMENT_PLAN.md`의 “0/20회” 기록은 이 조건을 포함하지 않으므로 범위를 함께 적어 주세요.

### U2 · 시험 · `test_study.py`가 매번 실패

- 140행이 저장이 끝나기 전에 `localStorage`를 확인합니다. 저장이 비동기로 바뀐 뒤 생긴 시험 문제이며 앱 결함은 아닙니다.
- 그 앞에 `page.wait_for_function('!awardTask')`를 넣으면 끝까지 통과합니다.

## 수정 제안

저장 뒤 150ms 동안 잠금을 유지합니다. 복사본에서 두 방식 모두 60회 중 누락이 0회였습니다. 시간에 기대는 완화책이므로 느린 기기에서는 보장하지 않습니다. 확실하게 하려면 기준 기록을 IndexedDB 안에 두어야 합니다.

이 수정안은 `test_cloud_03.py`, `test_award_lock.py source dist` 2회, `test_award_reload.py`, `test_award_retry.py`, `test_award_merge.js`, `test_levels.py`, `test_reef.py source`를 통과했습니다.

```diff
diff --git a/prototype/app.js b/prototype/app.js
index 4908511..c3dea5b 100644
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
index 60d7307..1d6f69e 100644
--- a/prototype/levels.js
+++ b/prototype/levels.js
@@ -32,8 +32,10 @@ const pendingStarIds=new Set();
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
@@ -142,7 +144,10 @@ function withAwardTransaction(write){
           finish(true);
           // Keep the next tab queued through the end of this task. Otherwise
           // it can read the first storage change before the second is visible.
-          queue.count();
+          // Give this write time to reach the other tab's process as well.
+          const until=performance.now()+150;
+          const keep=()=>queue.count().onsuccess=()=>{if(performance.now()<until)keep();};
+          keep();
         };
       } catch { finish(false); }
       finally { db.close(); }
@@ -157,7 +162,11 @@ async function withAwardLock(write){
       return;
     }
     const options=typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(4000)}:{};
-    await navigator.locks.request('soyoul.awards.v1',options,write);
+    await navigator.locks.request('soyoul.awards.v1',options,()=>{
+      write();
+      // Other tabs see a localStorage write only after it reaches their process.
+      return new Promise(done=>setTimeout(done,150));
+    });
   } catch {
     // A rejected or timed-out lock must not bypass the other tab's write.
     if(awardWrites.has(levelKey))temporaryStars=true;
```

## 통과한 시험

- 원본: `check:play`에 든 시험을 나누어 모두 실행, `test_award_reload.py`, `test_award_retry.py`, `test_award_merge.js`, `test_course_contacts.py`, `test_talk_contacts.py`, `test_conversation.py`, `test_guides.py`, `test_rest.py`, `test_levels.py`, `test_math_readings.py`, `test_language_readings.py`, `test_banks.js`
- 일반 웹: `test_reef.py`, `test_clouds.py`, `test_award_reload.py`, `test_award_retry.py`, `test_course_contacts.py`, `test_talk_contacts.py`
- 경량 웹: `offline.py --compact --check`, `test_compact_web.py`, `test_web_build.py --compact`, `test_reef.py`, `test_clouds.py`, `test_talk_contacts.py`, `test_course_contacts.py`
- 기본·경량 단일 HTML: `test_export.py`, `test_reef.py`, `test_clouds.py`, `test_talk_contacts.py`, `test_course_contacts.py`

연속 입력 차단(TALK-08, LEARN-08)은 코드와 위 시험에서 문제를 찾지 못했습니다.

경량판은 안내된 FFmpeg 7이 아니라 6.1로 변환해 39,419,125바이트였습니다. Codex가 기록한 파일과 같지 않으므로 배포용으로 쓰지 않습니다. `test_compact_audio.py`와 `test_web_delivery.py`는 실행하지 않았습니다.

## 미확인

실기기, Safari, 화면 낭독기, 음성 청취, 구버전과 함께 쓸 때의 저장.

## 추가 확인 · `9c0434b`

`14756c2` 뒤의 커밋 8개를 확인했습니다. **병합 보류는 그대로입니다.**

- T1, T2, U2가 남아 있습니다. `test_cloud_03.py`의 `damaged_save`, `rest_note_crown`, `rest_note_pairs`와 `test_study.py`가 실패했습니다.
- U1도 그대로입니다. Web Locks에서 60회 중 37회에 보상이 사라졌습니다.
- 통과: 오프라인 목록, `npm run build`, `test_dialog_rotation.py`, `test_return_focus.py`, `test_reader_contacts.py`, `test_scene_choices.py`, `test_sequence.py`, `test_pond.py`, `test_little.py`, `test_award_reload.py`, `test_reef.py source`, `test_talk_contacts.py source dist`.
- 새 커밋의 화면 회전과 동화 연속 입력 수정에서는 문제를 찾지 못했습니다.
- 이 커밋으로는 경량 웹판과 단일 HTML을 다시 만들지 않았습니다. T1, T2, U2를 고친 커밋에서 다시 확인하겠습니다.
