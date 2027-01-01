# 소율이랑 목소리 코드와 실행 방법

앱은 대사를 미리 MP3로 만들어 두고 기기에서 재생합니다. 웹앱이 아이 목소리를 녹음하거나 글을 외부 TTS 서비스에 보내지 않습니다. 과일을 누를 때 나는 효과음과 말소리는 따로 제어합니다.

## 처음 살펴볼 파일

| 할 일 | 경로 | 살펴볼 부분 |
| --- | --- | --- |
| 글을 소리로 만들기 | [tools/tts_make.py](tools/tts_make.py) | load_engine, synthesize, main. 기존 합성 절차를 명령줄 도구로 정리했습니다. |
| 대사와 합성 설정 바꾸기 | [tools/tts_lines.json](tools/tts_lines.json) | 주스 가게 36개, 반응 변형 6개, 꽃밭과 케이크 안내 4개, 글자와 낱말 쓰기 안내 16개, 소풍 안내와 두 친구의 답 8개. 각 id가 MP3 이름이 됩니다. |
| 화자와 어린 톤 적용 | [tools/young_voices.py](tools/young_voices.py) | role과 VOICES에서 12가지 역할을 구분합니다. adjust로 공명과 음높이를, level로 음량을 조정합니다. |
| 질문·인사·대답 끝 조절 | [tools/intonation.py](tools/intonation.py)와 [설정](tools/intonation.json) | SHAPES의 7가지 곡선과 tune, shape. 666개 ID에 적용합니다. 그 밖의 대사는 원래의 억양 흐름을 따릅니다. |
| 재생, 무음, 속도와 다시 듣기 | [prototype/app.js](prototype/app.js) | restControls, receiveVoices, stopAudio, responseTake, speak. 자주 나오는 세 문장은 각각 세 번의 다른 낭독을 순환합니다. |
| 동화 및 구간 반복 | [prototype/reader.js](prototype/reader.js), [prototype/read-along.js](prototype/read-along.js) | readBook, playExcerpt. 안내를 요청할 때 본문과 겹치지 않도록 합니다. |
| 목소리와 장면 연결 | [prototype/juice.js](prototype/juice.js) | juiceLines의 키와 speak 호출을 연결합니다. |
| 과일 나눠 먹기 | [little.js](prototype/little.js)와 [picnic.js](prototype/picnic.js) | littleLines에서 과일을 고를 때의 질문과 토리·보리의 답을 찾습니다. 같은 친구에게 다시 주면 다른 대답을 들을 수 있습니다. |
| 꽃밭과 케이크의 안내 | [prototype/garden.js](prototype/garden.js)와 [prototype/bakery.js](prototype/bakery.js) | `garden-lift`, `garden-place`, `garden-walk`, `garden-home`으로 옮길 때와 산책할 때의 말을 정합니다. |
| 영어 철자와 화면 강조 | [prototype/post.js](prototype/post.js), [boards.js](prototype/boards.js), [study.js](prototype/study.js), [review.js](prototype/review.js) | saySpelling과 solvedEnglish가 글자 이름과 낱말을 구분합니다. banana의 두 번째 a도 누른 자리에서 강조됩니다. 영어 음원은 전체 앱에 있습니다. |
| 글자와 낱말 쓰기 | [prototype/sketch.js](prototype/sketch.js), [notebook.js](prototype/notebook.js), [handwriting.js](prototype/handwriting.js) | `promptKey`와 `updatePrompt`로 화면의 글과 다시 듣기를 맞춥니다. 쓰던 획에서 손을 떼면 `paper-resume`으로 바꿉니다. |
| 말끝을 눈으로 비교하기 | [tools/tts_listen.py](tools/tts_listen.py)와 [HTML 틀](tools/tts_listen.html) | 두 MP3에서 0.01초마다 기본 주파수를 추정해 한 그래프에 그립니다. |

## 모델 없이 해 보기

예제 포함 ZIP에는 70개의 조정 전 파일이 `examples/takes`에 있고 같은 이름의 앱 음성이 `prototype/assets/voice`에 있습니다. 코드 전용 ZIP에는 MP3가 없습니다. 두 ZIP에 든 브라우저 파일은 연결 방식을 확인하기 위한 발췌본입니다. 전체 앱을 실행하려면 게임 전체 소스가 필요합니다.

Python 3.12 환경에서 ZIP을 풀고 이 문서가 있는 폴더에서 실행합니다. Windows 가상 환경 활성화 명령은 `.venv\Scripts\activate`입니다.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r tools/tts_requirements.txt
python tools/tts_listen.py listen.html
python tools/young_voices.py examples/takes my-voices --jobs 2
python tools/tts_listen.py my-test.html --voices my-voices
python tests/test_tts_make.py
```

원본은 24kHz 모노 MP3입니다. 출력은 비어 있는 별도 폴더를 지정합니다. 앱에 들어간 음성을 재가공하면 목소리가 지나치게 높아질 수 있습니다. 같은 원본으로 다시 만들어도 Praat 합성과 MP3 인코딩 과정에서 파형에 차이가 생길 수 있습니다. 시험은 재생 길이, 음량, 피크와 10ms 간격의 소리 크기 변화를 비교합니다. 실제 청취에서 발음과 자연스러움을 확인하세요.

### 말끝을 직접 비교할 때

1. 예제 ZIP에 넣은 `listen.html`을 브라우저로 엽니다. 설치 없이 오프라인에서 바로 들을 수 있습니다. 첫 화면의 ‘어떤 과일을 넣을까?’에서 이어 듣기를 누르면 원본, 앱에 쓰는 소리 순서로 들립니다. 이전·다음 버튼이나 목록에서 다른 대사를 고릅니다.
2. 21번과 22번의 토리·보리 목소리를 듣고, 41번과 42번의 재시도 안내를 비교합니다. 앞의 두 대사는 화자가 다르고, 뒤의 두 대사는 같은 화자의 다른 낭독입니다. 아이가 실제로 듣기 편한지는 별도 청취가 필요합니다.
   43~46번은 꽃밭과 케이크에서 그림을 옮기고 나비와 산책하는 안내입니다. 44번 ‘어디에 놓을까요?’와 46번 ‘꽃을 모두 만났어요. 고마워요!’의 끝소리를 들어 보세요.
   47~62번은 쓰기 안내입니다. 위쪽 ‘쓰기’를 누르면 53번 ‘초록 화살표부터 이어서 써요.’로 이동합니다. ‘말끝만’을 켜고 ‘원본과 앱 목소리 이어 듣기’를 누르면 두 파일에서 마지막으로 음높이가 잡힌 지점 중 늦은 쪽을 기준으로 약 1.2초 앞에서 시작합니다. 짧은 파일은 처음부터 들립니다. 57번 ‘다음 별을 찾아볼까요?’와 62번 ‘낱말을 완성했어요!’도 비교해 보세요.
   63~70번은 앵두반 ‘같이 먹자’에서 듣는 말입니다. ‘소풍’으로 이동해 63번과 65번의 질문, 67~70번 토리·보리의 답을 들어 보세요. ‘냠냠’이 두 번 분명히 들리는지, 감사 인사가 매번 같은 높이에서 끝나는지도 살펴보세요.
3. 원본은 파란 점선, 앱 소리는 주황 실선입니다. 음높이가 추정되지 않는 구간은 비웁니다. 두 파일의 길이가 다르면 생성 단계에서 중단합니다. 녹음에 담긴 음량 차이가 남아 있습니다. 끝에 별도 곡선을 지정하지 않은 대사도 역할에 따른 전체 음색과 피치는 바뀔 수 있습니다.
4. 위 명령으로 별도 생성한 `my-test.html`에는 다시 보정한 70개가 들어갑니다. 새 대사를 만들었다면 `python tools/tts_listen.py new.html --takes my-session/takes --voices my-session/voice --lines my-lines.json`으로 제작합니다. JSON에는 두 폴더에 모두 있는 ID만 적습니다. 만들어진 HTML에는 MP3와 문구가 내장됩니다. 파일을 전달할 때 공개 가능한 내용인지 먼저 확인합니다.

브라우저 시험은 선택 사항입니다. Playwright와 Chromium을 설치한 환경에서 `python tests/test_tts_listen.py listen.html`로 비교 파일을 검사합니다.

## 앱 목소리 용량 줄이기

기본판은 합성과 억양 조정이 끝난 MP3를 그대로 사용합니다. 경량판에서 추가한 [compact_media.py](tools/compact_media.py)는 이 MP3를 개별 Ogg Opus 파일로 변환합니다. 말끝의 억양은 변환 전에 조절합니다. 이 단계에서 화자나 대사는 바뀌지 않습니다. 앱을 사용 중인 아이의 목소리는 받지 않습니다.

예제 포함 ZIP에서도 아래 절차를 실행할 수 있습니다. 앞의 가상 환경과 FFmpeg 7의 libopus가 필요합니다. 기본 그림이 들어 있는 전체 앱에서 실행하면 libaom-av1으로 AVIF도 생성합니다.

```sh
python -m pip install pystoi==0.4.1
python tools/compact_media.py build-voices
python tests/test_compact_audio.py build-voices voice-check.json
```

- `build-voices/voice`에 예제 음성 70개가 만들어집니다. 아이디와 텍스트는 `tools/tts_lines.json`에 있습니다. 경량판은 Ogg Opus를 지원하는 브라우저용입니다.
- `rate`는 원본 길이와 종류에 따라 목표 전송률을 22, 27, 32kbps로 정합니다. 짧은 자음과 낱말에 더 넉넉하게 배정합니다. 전체판에서 처음 변환한 결과를 원본과 비교하고 33개는 48kbps와 20ms 프레임을 사용합니다. 이 중 28개는 변환 전에 0.6dB 올립니다. 새로 녹음하거나 합성하면 기존 보정 목록 `QUIET`과 `DETAIL`을 다시 확인하세요.
- [비교 검사](tests/test_compact_audio.py)는 24kHz 모노로 디코딩한 표본 수, 음량 변화 1LU 미만, 4배로 보간한 피크가 1 미만인지 확인합니다. STOI는 압축으로 신호가 달라진 후보를 찾는 지표입니다. 유효 구간이 짧으면 이 값은 비워 둡니다. 실제 발음, 듣기 편안함, 아이와 비슷한 목소리인지는 직접 들어 보고 판단합니다.

## 바다 놀이 9문장

[별도 원고](tools/reef_lines.json)는 [놀이 코드](prototype/reef.js)의 `reefLines`와 일치해야 합니다. 합성할 때 `--lines tools/reef_lines.json`을 사용합니다. 기존 비교 묶음 70개에는 이 9개를 넣지 않았습니다. 새 합성 원본이 있으면 `python3 tools/tts_listen.py reef-listen.html --takes my-session/takes --lines tools/reef_lines.json`으로 보정 전후를 비교할 수 있습니다. 앱에는 완성된 음성만 포함합니다. 기기와 가족을 통한 청취 감수는 별도입니다.

## 새 문장 합성하기

별도 준비물이 두 가지 있습니다. 첫째는 PATH에 등록된 FFmpeg입니다. 둘째는 로컬 모델 `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`입니다. 모델 가중치는 포함하지 않습니다. [sherpa-onnx 음성 모델 배포처](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models)에서 같은 모델명을 확인하세요. `--model`은 네 가지 int8 ONNX 파일과 tts.json, unicode_indexer.bin, voice.bin이 바로 들어 있는 폴더입니다. 모델과 라이브러리 및 배포물의 상용 이용 조건은 별도 검토해야 합니다. [Supertonic 3 모델 이용 조건](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE)

```sh
python tools/tts_make.py --model ./sherpa-onnx-supertonic-3-tts-int8-2026-05-11 --output my-session --only juice-pick juice-0-tori juice-0-bori say-retry-c
```

`--only`를 생략하면 70개를 모두 만듭니다. `my-session/takes`에 합성 직후 음성, `my-session/voice`에 보정한 음성이 생깁니다. 앱을 덮어쓰지 않습니다. 새 대사는 다음 형식의 JSON 배열을 저장하고 `--lines my-lines.json`으로 지정합니다.

```json
[
  {"id":"my-guide","text":"어떤 색으로 칠해 볼까?","sid":0,"lang":"ko","speed":0.88,"seed":55,"steps":4}
]
```

- `sid`는 합성 모델의 기본 화자 번호입니다. 앱의 후처리 화자는 파일 이름과 `role`이 정합니다. 새 키의 기본값은 guide입니다.
- 끝을 가볍게 올리는 권유라면 `tools/intonation.json`의 invite 배열에 새 ID를 한 번만 넣습니다. 거절이나 안전 안내의 어조는 따로 판단합니다.
- 소율이랑의 전체 음성 3,219개 중 비교용 70개와 바다 놀이 9개, 수학 9개(`tools/bank_math_lines.json`), 국어·영어 11개(`tools/bank_language_lines.json`), 구름 놀이 4개(`tools/cloud_lines.json`)에 대한 합성 설정을 제공합니다. 새 안내만 합성하려면 위 명령에서 `--only` 뒤의 목록을 `paper-resume paper-more paper-done`으로 바꿉니다. 비어 있는 새 출력 폴더를 지정하세요. 전체 3,219개의 합성 원고 일괄 재생성 도구는 포함하지 않습니다.
- 전체 앱과 함께 쓸 때는 청취한 MP3를 같은 ID의 `prototype/assets/voice`에 넣고 `python3 tools/offline.py`를 실행합니다. 웹 배포판은 `npm run build`를 다시 실행합니다. 비교 시트와 전체 음성 검사는 각각 별도 기준본과 전체 자산이 필요합니다.
