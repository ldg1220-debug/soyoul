# 스티커 합치기 · Blood 0.0.30

Claude 검토 브랜치 f2ef7c3의 예제를 바탕으로 스티커 12개를 합치는 계산만 이식했다. 상태 읽기, 유효한 번호 선별, 무작위 추첨, 저장, 탭 간 잠금과 실패 재시도는 기존 JavaScript에서 맡는다.

## 규칙과 빌드

- 비트 0~11은 스티커 번호다. 이번 탭에서 가진 그림과 저장된 그림의 합집합에 두 탭이 함께 뽑은 미저장 그림 수만큼 빈 번호를 작은 순으로 채운다. 결과는 최대 12개다.
- blood/album에서 아래 명령을 실행한다. 컴파일러 캐시를 쓸 수 있는 환경이 필요하다.

```sh
blood --version
blood check
blood lint
blood test --engine vm
```

- 저장소 루트에서 다음 명령으로 다시 빌드한다. 생성된 prototype/album-rule.js도 커밋한다. 일반 웹과 오프라인 단일 파일을 만들 때는 별도 Blood 설치가 필요 없다.

```sh
node blood/build.mjs
python tools/offline.py
node tests/test_album_rule.js
node tests/test_award_merge.js
node tests/test_award_visibility.js
python tests/test_album_rule.py source
```

## 검증 경계

- tests/fixtures/levels-before-blood.js는 b69cfbe의 기존 saveAwards를 보존한 비교 기준이다. 실제 앱에는 포함하지 않는다. 비교할 때 새 규칙을 연결한 levels.js를 기준으로 쓰지 않는다.
- 별은 기존 방식으로 저장한다. WebAssembly를 사용할 수 없으면 스티커를 덮어쓰지 않고 기존 저장 실패 안내와 재시도를 사용한다. 첫 화면에서는 컴파일하지 않는다.
- 일반 웹과 경량 웹, 단일 HTML을 만든 뒤 tests/test_album_rule.py에 source dist dist-compact 및 두 HTML 경로를 차례로 전달한다. 각 형태에서 컴파일을 막고 한 판을 마친 후 별만 저장됐는지, 실패 안내가 유지되는지, 다시 허용하고 재시도하면 한 장만 저장되고 새로고침 후 남는지 확인한다.
