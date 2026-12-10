# 한 잔의 하루 — 바리스타 직업 체험

"오늘, 출근합니다" 시리즈의 카페예요. 주문 받기, 계산, 커피 만들기, 테이블 정리, 컵 씻기, 퇴근까지 손으로 해 봐요. 화면의 낱말과 틀은 [shared/DESIGN.md](../shared/DESIGN.md) 8절을 따라요.

## 실행

빌드나 npm 설치가 필요 없어요. 저장소 루트에서 실행해요.

```sh
python3 -m http.server 8080 --directory barista-day/dist
```

브라우저에서 http://localhost:8080 을 열어요. HTML 파일을 더블클릭하면 ES 모듈을 불러오지 못해요.

3D(WebGL)를 그릴 수 없는 기기에서는 `boot.mjs` 가 알아서 같은 주소에서 그림과 버튼 화면(`fallback.mjs`)으로 바꿔요. 주소 끝에 `?flat` 을 붙이면 3D가 되는 기기에서도 그 화면으로 해요. 예전 주소 `fallback.html` 은 `?flat` 으로 넘겨 줘요.

## 파일

- `dist/boot.mjs`: 3D 카페(`game.js`)와 그림·버튼 화면(`fallback.mjs`) 가운데 하나를 연다.
- `dist/game.js`: 카페 홀(걷기, 손님, 위쪽 띠, 할 일 칸).
- `dist/payment.mjs`, `workbench.mjs`, `cleanup.mjs`, `washbench.mjs`: 가까이 보는 손 장면 네 가지. 진행 표시는 `hands-ui.mjs`.
- `dist/shift.mjs`: 하루의 규칙(3D와 그림·버튼 화면이 함께 쓴다).
- `dist/career.mjs`: 체험 시계, 일당, 퇴근 뒤 화면.
- `dist/send-records.mjs`: 선생님께 출근 기록 보내기. `museum-day/dist/send-records.mjs` 와 같은 파일이고, 코드를 어디에 보내는지 알려 주는 문장 하나만 달라요.
- `dist/shared/`: 저장소 `shared/` 의 복사본. 여기서 고치지 않아요.

## 검사

저장소 루트에서 Node.js 22 이상으로 실행해요.

```sh
node barista-day/tests/shared-contract.mjs
node barista-day/tests/payment.mjs
node barista-day/tests/receipt.mjs
node barista-day/tests/layout.mjs
node barista-day/tests/hands.mjs
node barista-day/tests/career.mjs
node barista-day/tests/fallback.mjs
node barista-day/tests/send-records.mjs
```

`shared-contract.mjs` 는 `dist/shared/` 가 지금 작업 폴더의 `shared/` 와 같은지 보고 `shared/test.mjs` 를 돌려요. 다른 브랜치를 받아 오지 않아요.

`tests/*.cjs` 와 `tests/ending.html` 은 예전 화면(2026-11)을 브라우저로 살피던 도구예요. 지금 화면의 요소 이름과 맞지 않아서 그대로는 돌지 않아요.

## 배포와 데이터

`dist/`를 정적 호스팅의 공개 루트로 배포합니다. 루트의 `dist/` 제외 규칙을 이 폴더의 `.gitignore`에서 해제했습니다. Three.js와 라이선스가 포함되어 외부 CDN은 필요 없습니다. 개인 정보·인증 정보·기존 Sites의 호스팅 설정은 포함하지 않습니다.

완료한 출근 기록만 `localStorage['workday-records-v1']`에 저장합니다. 소리 켬·끔은 `localStorage['barista-day-sound']`에 둡니다. 하루 중간의 상태는 새로 고치면 처음으로 돌아갑니다. 통합 지갑은 동일 origin에서만 공유됩니다. 이번 저장소 변경을 기존 공개 사이트에 자동 배포하지는 않았습니다.

## 선생님께 기록 보내기

저장한 기록이 있으면 시작 화면에 **선생님께 출근 기록 보내기**가 나타납니다. 퇴근 화면에서는 현재 하루의 기록 저장에 성공한 뒤 나타납니다. 3D 없는 그림·버튼 화면에서도 쓸 수 있습니다.

번호나 이름을 적고 코드를 만든 뒤 복사해서 선생님께만 보냅니다. 친구들이 보는 곳에는 올리지 않습니다. 같은 기기·origin의 병원과 바리스타 기록 전체가 포함됩니다. 번호나 이름은 코드에만 들어가며 앱 저장소에 저장하지 않습니다. 창을 닫으면 입력과 코드를 제거합니다. 자동 전송·서버 업로드는 없습니다. 복사가 거부되면 선택된 코드에서 직접 복사합니다.

교사 쪽 가져오기/CSV 화면은 career-day에 있으며 여기에는 학생 보내기 화면만 있습니다.


## 화면 배치

폰은 위가 3D(기본 45dvh, 손 장면과 크게 보기는 56dvh, 높이 700px 이하 폰의 손 장면은 50dvh), 아래가 할 일 칸이에요. PC(800px 이상)는 왼쪽이 3D, 오른쪽이 할 일 칸(40%, 최소 400px)이에요. 가장 중요한 버튼은 할 일 칸 맨 아래에 붙어 있어서 스크롤하지 않아도 보여요.

하루 중간에 새로 고치면 처음(08:30)부터 다시 시작해요. 남긴 출근 기록은 그대로 있어요.
