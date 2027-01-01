# 소율이랑 작업 인계 · 2027-01-01

저장소는 ldg1220-debug/soyoul, 작업 브랜치는 codex/soyoul-play-review다. main에는 예약 검사가 있으므로 앱 개발은 작업 브랜치에서 이어간다. 먼저 git status와 최신 변경을 확인하고 AGENTS.md, DEVELOPMENT_PLAN.md, prototype/RELEASE.md, DAILY_REVIEWS.md, CLAUDE_REVIEW.md를 읽는다.

## 바로 이어갈 일

- 직전 검증 완료 기준은 e3bf67b다. Claude 5fd223c의 S1 연속 탭과 M1 수학 풀이를 반영했다. 원본 7개와 일일 검사, 놀이 회귀 검사를 통과했다. 실제 발음 청취와 실기기 검증은 남아 있다.
- 55fbeef는 FUN-27 작업 중간 저장이다. prototype/reef.js와 reef.css에서 포도반 보물 항로의 보물상자 크기를 키우고 뚜껑과 금화를 분리했다. 동작 줄이기에서는 최종 열린 그림을 표시하도록 했다. 오프라인 목록 갱신, 목록 검사, JS 문법과 git diff 공백 검사까지 마쳤다. 이 변경의 화면·놀이 검증은 아직 안 했다.
- 먼저 44px 닫힘·열림 정지 화면을 비교한다. 320×568 및 568×320에서 포도반 세 난이도와 두 단계 연습을 끝내고 항구 가림, 다시 시작, 무음, 앱의 동작 줄이기 및 시스템 동작 줄이기를 확인한다. tests/test_reef.py와 tests/test_reef_pairs.py에 필요한 검사를 보강한다. 외부 제작 그림 요청은 art_requests/briefs.json의 IMG-006에 분리해 두었다.
- 변경 시 python3 tools/offline.py 후 npm run check:play를 실행한다. 원본, 웹 빌드, 경량 웹, 단일 HTML에서 확인하고 계획과 검토 문서에 근거·다음 과제를 남긴다.
- Codex가 코드·기존 시험·계획과 병합을 맡는다. Claude는 claude/kids-edu-app-handoff-YxIr9에만 검토와 시험을 제안한다. 이 브랜치에 직접 쓰지 않는다.
- 한국 날짜별로 DAILY_REVIEWS.md를 먼저 확인한다. 2027-01-01 별도 어린이·보호자 모의 검토는 끝났다. GitHub Actions의 09:17 자동 검사와 두 검토자의 의견은 구별한다. 실제 아이나 보호자에게 연락하지 않는다.
- 네 반의 놀이·교과·동화·친구 대화와 접근성을 계속 개선한다. 비교 앱과 같은 과업의 실제 관찰 또는 기기 시험으로 9.5점 이상이고 중대한 진행·정답·안전·개인정보 결함이 없을 때 목표 달성을 판단한다. 점수를 추정하지 않는다. 미회신 조사는 python3 tools/research.py로 중복 여부를 확인한다.
