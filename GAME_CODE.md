# 소율이랑 놀이 개발 지도

전체 소스 ZIP을 풀면 이 문서와 같은 폴더에 `index.html`이 있습니다. 코드 전용 ZIP은 검토용으로 그림, MP3, 글꼴을 뺐습니다. 수학·대화·동화에도 놀이가 연결되므로 두 ZIP 모두 브라우저 코드 전체와 테스트, 제작 도구를 담았습니다.

## 실행하기

전체 소스 폴더에서 Python 3으로 다음 명령을 실행하고 브라우저에서 [소율이랑 열기](http://127.0.0.1:8000/)를 누릅니다. 창을 닫은 뒤 서버는 Ctrl+C로 멈춥니다. 앱을 실행할 때 외부 패키지나 계정, API 키가 필요하지 않습니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

첫 화면에서 **놀이 → 별빛 주스 가게**를 선택합니다. 과일을 누르거나 끌어 넣고 믹서를 누릅니다. 주스를 친구에게 끌어 주거나 친구를 누릅니다. 주문과 달라도 맛을 봅니다. ‘한 잔 더’와 ‘맛 모음’으로 다시 만들 수 있습니다. 해나 달을 눌러 배경을 바꾸고 ‘잘 자요’를 누르면 두 친구가 잠듭니다. 화면을 나가면 맛 모음이 비워집니다.

꽃밭과 케이크를 따로 사용하려면 `python3 tools/garden_sample.py garden.html`을 실행합니다. 이 파일에서는 세 반을 고르고 꽃 심기와 나비 산책, 장식 올리기와 촛불 놀이를 해 볼 수 있습니다. 별은 실행 중에만 남습니다. `tests/test_decorations.py`는 입력과 활동 복귀, `tests/test_garden_sample.py`는 전달용 HTML과 웹앱을 검사합니다.

## 배포판과 목소리

- [게임 개선안 적용 기록](GAME_RELEASE.md)에 Vite 빌드, 놀이별 분리, 오프라인 저장과 복구 시험을 정리했습니다. 처음 개발 원본을 실행할 때는 위의 Python 서버만으로 충분합니다. 실제 배포용 파일을 만들 때는 아래 명령을 사용합니다.
- [TTS 제작과 재생](TTS.md)은 이름별 음성 설정, 모델 경로와 검사를 설명합니다. TTS 예제 ZIP에만 조정 전 샘플이 들어 있습니다.

```sh
npm ci
npm run build
python3 tools/offline.py --dist --check
python3 tests/test_web_build.py
python3 tests/test_web_delivery.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

## 어디부터 읽을까

[메뉴와 실행 순서](index.html)에서 CSS와 자바스크립트 로드 순서를 확인합니다. 이 버전은 빌드 과정이 없는 일반 스크립트이며 여러 파일이 같은 전역 범위를 사용합니다. 파일 하나를 모듈로 바꿔 불러오면 공유 상수에 접근할 수 없습니다. 아래 경로는 모두 [prototype](prototype/) 안에 있습니다.

| 놀이와 동작 | 시작 파일과 함수 | 함께 쓰는 파일 |
| --- | --- | --- |
| 별빛 주스 가게 | [juice.js](prototype/juice.js) · openJuice, bindJuiceDrag, juiceDemo | juice.css, forest-art.js, bakery.js, playground.js |
| 누구게? 까꿍!, 과일 쏙쏙 | [little.js](prototype/little.js) · playLittle, [picnic.js](prototype/picnic.js) · playPicnic, bindSnackPlay, bindSnackTable | little.css, picnic.css, forest-art.js, piece-input.js, playground.js |
| 바닷속 톡톡과 도감 | [ocean.js](prototype/ocean.js) · bubblePlay | ocean-art.js, ocean.css |
| 진주 왕관, 산호 짝꿍, 보물 항로 | [reef.js](prototype/reef.js) · bindReef, reefCrown, reefPairs, reefChart | reef.css, ocean.js, ocean-art.js, piece-input.js, study.js |
| 꽃밭 만들기와 나비 산책 | [garden.js](prototype/garden.js) · gardenPlay, gardenSky, bindDecorations, decorationExample | piece-input.js, activities.css, arcade.css, bakery.css |
| 케이크 꾸미기와 촛불 놀이 | [bakery.js](prototype/bakery.js) · bakeryPlay, showCakeParty | bakery.css, garden.js, forest-art.js |
| 별빛 우주여행 | [sky.js](prototype/sky.js) · starPlay | sky.css |
| 픽셀 아트 | [mosaic.js](prototype/mosaic.js) · pixelPlay | mosaic.css |
| 별섬 탐험대, 벽돌 깨기 | [arcade.js](prototype/arcade.js) · startArcade, islandWalk, islandBlocks | arcade.css, levels.js |
| 그림 짝 찾기, 장면 찾기, 말 조각 | [games.js](prototype/games.js) · playGame, playPairs, buildSentence | catalog.js, play.css |
| 연못 놀이터, 종이배, 간식 나누기 | [pond.js](prototype/pond.js) · openPond, playBoats | pond.css, study.js |
| 오리와 거북이, 숲속 친구 극장 | [forest.js](prototype/forest.js) · visitForest, [pond.js](prototype/pond.js) | forest-art.js, forest-lines.js, forest.css, talk.js, express.js |
| 동화 속 선택과 순서 놀이 | [shore.js](prototype/shore.js) · startShore, [sequence.js](prototype/sequence.js) · playSequence | shore.css, story-lessons.js, reader.js, editions.js |
| 알파벳 우체국, 가게 놀이 | [post.js](prototype/post.js) · openPost, [wallet.js](prototype/wallet.js) · openWallet | boards.js, post.css, wallet.css |
| 그림 기차, 묶음, 수학 그림 | [freight.js](prototype/freight.js), [grouping.js](prototype/grouping.js), [math-pictures.js](prototype/math-pictures.js) | study.js, review.js, advanced.js, rides.js |
| 한글·영어 쓰기와 별 콕콕 | [sketch.js](prototype/sketch.js), [star-trace.js](prototype/star-trace.js) | notebook.js, handwriting.js, stroke-guide.js, letter-lens.js |

## 공통 동작

- [piece-input.js](prototype/piece-input.js)의 bindPieceInput은 주스 가게·과일 쏙쏙·우체국의 누르기와 끌기를 통합합니다. [app.js](prototype/app.js)의 render.session은 이전 화면의 미완료 조작과 애니메이션을 정리합니다.
- [app.js](prototype/app.js)의 showHome에서 반과 메뉴에 맞는 화면을 조립합니다. [chooser.js](prototype/chooser.js)가 두 개씩 보기와 그림 찾기를 담당합니다. 같은 놀이를 양쪽 경로에서 열어 보세요.
- [library.js](prototype/library.js)의 playSets와 [levels.js](prototype/levels.js)의 startActivity, missions, showProgress에서 추천과 단계별 목표를 확인합니다. [playground.js](prototype/playground.js)의 startFun이 그림 놀이를 엽니다. 별빛 주스 가게와 앵두반 함께 놀이는 점수를 기록하지 않습니다.
- [tutorial.js](prototype/tutorial.js)와 [tutorial-lines.js](prototype/tutorial-lines.js)는 ‘따라 해 보기’의 별도 상태와 안내입니다. [app.js](prototype/app.js)의 interruptContact가 회전·창 전환·대화상자 진입 때 미완료 동작을 취소합니다.
- 목소리는 app.js의 speak, responseTake, stopAudio로 재생합니다. 효과음은 playground.js의 popSound와 arcade.js의 arcadeSound에서 제어합니다. 음성은 기기에 내려받는 MP3이며 앱에서 마이크나 외부 TTS를 호출하지 않습니다.
- 그림·소리·폰트는 전체 ZIP의 prototype/assets에 있습니다. 동화·학습용 글과 그림 정의가 게임과 공유됩니다. [출시 점검](prototype/RELEASE.md)과 [개발 점검표](DEVELOPMENT_PLAN.md)를 함께 참고하세요. 실기기 확인과 상업 배포 전 검토는 남아 있습니다.

## 수정 후 검사

일반 실행과 달리 브라우저 자동 검사에는 Python Playwright와 PATH에서 찾을 수 있는 Chromium이 필요합니다. 문제 생성 검사에는 Node.js를 씁니다. 파일을 수정했다면 오프라인 목록을 먼저 다시 만듭니다.

```sh
python3 tools/offline.py
python3 tools/offline.py --check
python3 tests/test_juice.py
python3 tests/test_pictures.py
python3 tests/test_chooser.py
python3 tests/test_rest.py
node tests/test_banks.js
python3 tools/export.py soyoul.html
python3 tests/test_export.py soyoul.html
```

나머지 소스는 tests 폴더에서 대상별로 찾습니다. HTML 경로나 비교용 원본을 받는 검사는 해당 파일의 실행 인수를 확인하세요. 이전 배포판·원본 합성 음성·음성 모델은 이 게임 소스에 포함되지 않습니다.

## 반별 바다 놀이만 실행하기

원본 자산이 있는 전체 저장소에서 `python3 tools/reef_sample.py reef.html`을 실행합니다. 만든 HTML에는 세 놀이와 필요한 음성이 들어갑니다. `python3 tests/test_reef.py source reef.html`로 휴대폰·태블릿 크기, 쉬기, 두 손가락과 끌기·누르기를 확인합니다. 웹 빌드 뒤에는 `python3 tests/test_reef.py dist dist-compact`로 두 배포판을 점검합니다. `node tests/test_reef_deck.js`는 연습이 다음 판 순서를 바꾸지 않는지 확인합니다.

## 주스 가게만 따로 실행하기

전체 소스에서 아래 명령을 실행하면 그림과 목소리가 포함된 단일 HTML이 만들어집니다. 생성에는 Python 3 표준 라이브러리를 사용합니다. 검사는 Chromium과 Python Playwright를 사용합니다.

```sh
python3 tools/juice_sample.py juice.html
python3 tests/test_juice_sample.py juice.html
python3 tests/test_play_contact.py juice.html
python3 tools/post_sample.py trip.html --trip
python3 tests/test_trip.py trip.html
```

한 파일로 읽는 코드 문서와 ZIP 두 개를 다시 만들려면 `python3 tools/game_sources.py output`을 실행합니다. 게임 소스는 코드 ZIP에, 실행에 필요한 이미지와 소리까지는 전체 ZIP에 들어갑니다. 생성한 단일 HTML은 별도 결과물입니다.
