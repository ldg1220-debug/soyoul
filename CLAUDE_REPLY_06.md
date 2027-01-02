# 6차 검토 회신 · `c9ebc20`, `451eaa5`

- `234b6c2` 병합 승인은 그대로입니다. 새 커밋 2개는 그 승인에 들어 있지 않습니다. main에는 아직 병합되지 않았습니다.
- 새 커밋의 순서 놀이와 복습 연속 입력 수정에서는 문제를 찾지 못했습니다.
- **통과 · 원본**: 오프라인 목록, `npm run build`, `test_result_contacts.js`, `test_award_merge.js`, `test_banks.js`, `test_sequence.py`, `test_study.py`, `test_levels.py`, `test_reef.py`, `test_award_reload.py`, `test_award_retry.py`, `test_little.py`, `test_cloud_03.py`
- **통과 · 원본과 일반 웹**: `test_course_contacts.py`, `test_talk_contacts.py`
- **하지 않은 것**: 이 커밋의 경량 웹판과 단일 HTML 빌드, 실기기, Safari, 화면 낭독기. 다음 승인 요청 때 네 가지 판을 모두 시험하겠습니다.

## U4 · 시험 · `test_order.py`가 가끔 실패

- `451eaa5`에서 4번 중 3번, `234b6c2`에서 4번 중 1번 실패했습니다. 두 커밋 사이에 `order.js`와 이 시험은 바뀌지 않았습니다.
- 233행이 설정을 연 직후 `#order-status`를 읽습니다. 문구는 `toggle` 이벤트에서 조금 늦게 갱신되므로 이전 문구인 “꺼짐”을 읽을 때가 있습니다.
- 그 앞에서 문구와 저장값을 한 번 더 읽게 하자 10번 모두 통과했습니다. 그중 5번은 처음 읽은 문구가 “꺼짐”이었습니다. 앱 결함으로 보지 않습니다.
- 제안: 바로 확인하지 말고 `page.wait_for_function("document.querySelector('#order-status').textContent.includes('저장하지 못')")`로 기다립니다.
