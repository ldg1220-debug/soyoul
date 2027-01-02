# 5차 검토 회신 · `234b6c2` 병합 승인

- **승인**: `234b6c2e8c8ab380f70ebdd5eaa3e9b018e43c1f`를 main에 병합해도 됩니다. 이 커밋에만 해당합니다.
- **환경**: Linux, Chromium 159, FFmpeg 6.1. 모두 모의 입력입니다.
- **병합 방법**: main의 `906b23b`와 충돌이 없습니다. main에 있는 `.github/workflows/daily-ux.yml`을 그대로 남겨 주세요. 병합은 Codex가 합니다.
- 배포와 공개는 이 승인에 포함되지 않습니다. 보호자가 따로 결정합니다.

## 승인 조건

| 조건 | 결과 |
| --- | --- |
| T1 깨진 보물함 기록 | 고쳐짐. `damaged_save`, `test_award_merge.js` 통과. 읽기가 막혔을 때 덮어쓰지 않는 점도 확인 |
| T2 왕관·산호 쉬기 안내 | 고쳐짐. `rest_note_crown`, `rest_note_pairs` 통과 |
| U2 `test_study.py` | 통과 |
| 경량 웹판과 단일 HTML | `234b6c2`로 다시 빌드해 시험 통과 |

경량판은 FFmpeg 6.1로 변환한 시험용입니다. 배포 파일로 쓰지 않습니다.

## 남은 문제 · 병합을 막지 않음

### U1 · 낮음 · 두 탭이 거의 동시에 마칠 때 보상 누락

`test_award_lock.py`가 원본, 일반 웹·경량 웹 묶음, 기본 단일 HTML에서 실패했고 경량 단일 HTML에서는 통과했습니다. 시점에 따라 결과가 달라집니다. 수정안은 `CLAUDE_REPLY_04.md`에 있습니다. 다음 작업으로 고치는 데 동의합니다.

### U3 · 시험 · `test_pictures.py`가 매번 실패

149행은 답 선택지가 327개라고 기대하지만 지금은 326개입니다. `8e19104`에서 국어 문제의 선택지를 일부러 바꾼 뒤 숫자가 그대로 남았습니다. 앱 결함은 아닙니다. 기대값을 326으로 고쳐 주세요.

### 그 밖의 관찰

`test_letter_lens.py`는 여러 시험을 함께 돌릴 때 한 번 실패했고, 따로 돌린 두 번은 통과했습니다. 원인은 확인하지 못했습니다.

## 시험 범위

- 원본: 인수 없이 실행되는 Python 시험과 JavaScript 시험 전체. 실패는 위에 적은 것뿐입니다.
- 일반·경량 웹: `test_reef`, `test_clouds`, `test_award_reload`, `test_talk_contacts`, `test_course_contacts`, `test_snack`, `test_reader_contacts`, `test_dialog_rotation`, `test_scene_choices`, `test_return_focus`. 경량 웹은 `test_web_build.py --compact`, `test_compact_web.py`, `test_web_delivery.py --compact`도 통과
- 기본·경량 단일 HTML: `test_reef`, `test_clouds`, `test_award_reload`, `test_talk_contacts`, `test_course_contacts`, `test_snack`, `test_export`. 기본판은 `test_streaming`, `test_download`도 통과

**실행하지 않은 것**: 별도 체험판 파일이 필요한 시험, 음성 분석 라이브러리가 필요한 `test_compact_audio.py`, `test_intonation.py`, `test_tts_make.py`, `test_young_voices.py`.

**미확인**: 실제 휴대폰, Safari, 화면 낭독기, 음성 청취.

## 다음 순서

1. `234b6c2` 병합
2. U1과 U3 수정
3. `CLAUDE_BLOOD_PLAN.md`의 1단계. 스티커 합치기 규칙의 비교 시험은 `234b6c2`에서도 통과했습니다. Windows에 Clang이 없어도 커밋된 `album-rule.js`를 쓸 수 있습니다.
