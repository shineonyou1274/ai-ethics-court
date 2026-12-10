# 새빛 방송국 · 방송연출가의 하루

처음 출연하는 보람 님에게 생방송 시작을 손 신호로 알려 주겠다고 약속한다. 리허설에서 구도·초점·소리를 맞춘 다음 속보가 들어오면 인터뷰 시작을 누가 맡을지 결정한다. 그날의 선택에 따라 퇴근 전 대화와 기록이 달라진다.

## 직접 조작

- 카메라 손잡이를 밀어 얼굴을 담고 초점 링 가장자리를 둥글게 돌린다. 확인 버튼은 모니터의 구도와 초점을 함께 검사한다.
- 서로 다른 두 목소리와 배경 선율을 들으며 은색 페이더 세 개를 위아래로 민다. 소리를 끈 상태에서도 미터로 같은 작업을 할 수 있다.
- 큐에 맞는 카메라를 미리 고른 뒤 TAKE로 송출한다. 첫 장면·인터뷰·손 클로즈업을 거쳐 이름 자막을 올린다. 큐를 놓치면 진행자가 기다린 시간이 더해진다.
- 길이가 각각 8초·12초·16초인 세 컷을 시장·인물·손 순으로 한 트랙에 놓는다. 편집 칼을 집어서 마지막 컷의 확대 눈금 30초 지점에 놓으면 끝 6초가 잘린다.

## 실행과 통합

정적 파일은 `dist/`에 있다. 저장소 루트에서 `python3 -m http.server 8000` 실행 후 `/broadcast-day/dist/`를 연다. 통합 담당자는 dist 내용을 운영 경로 `/broadcast-day/`로 복사하고 `broadcast-producer` 도장을 연결한다. WebGL을 사용할 수 없는 기기는 SVG 투영으로 같은 모델을 조작한다. `?view=flat`으로도 검사할 수 있다.

`day.mjs`가 일정과 급여·기록, `studio.mjs`가 방송국과 이동, `hands.mjs`와 `feed.mjs`가 장비와 모니터 영상을 담당한다. 두 가상 인물의 대사는 로컬 한국어 합성 음성으로 제작했다. 음향은 사용자가 듣기를 눌렀을 때만 재생하며 작업대를 떠날 때 정지한다.

## 자료와 검사

[커리어넷 방송연출가](https://www.career.go.kr/cloud/w/job/view?seq=301) 직업 코드 301의 시리즈 수록 자료(워크넷 2021, 연 4,500만 원)를 공통 급여 산식에 넣는다. [방송심의에 관한 규정](https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2200000108985)의 객관성과 사생활 보호 원칙을 제보 확인과 리허설 사용 판단에 연결했다.

`node broadcast-day/tests/contract.mjs`로 기록·급여·교사 코드 계약을 확인한다. Playwright Chromium 준비 후 `BROADCAST_URL=http://127.0.0.1:8000/broadcast-day/dist/ node broadcast-day/tests/day-browser.cjs`로 휴대폰 세 크기와 데스크톱에서 하루를 조작한다.

## 2026-12-10 시리즈 통일 (shared/DESIGN.md 8절)

- 화면 틀은 `dist/frame.mjs` 에 있어요. 박물관과 방송국이 같은 파일을 써요(`tests/contract.mjs` 가 두 파일이 같은지 확인해요). 틀을 고치면 두 앱에 똑같이 고쳐요.
- 글꼴(Jua, 고운돋움)은 `dist/fonts/` 에 실었어요. 바깥에서 불러오지 않아요.
- 버튼은 `shared/design.css` 의 `.wd-btn` / `.wd-btn.ghost`, 판단 장면은 번호 붙은 `.choice` 카드예요. 위쪽 띠는 3D 위 왼쪽에 겹쳐 있고, 가까이 보기와 지도 카메라는 띠 높이만큼 아래 칸에 맞춰요(`studio.mjs` 의 `frameBench`, `frameMap`).
- 첫 화면은 앞사람 기록이 있으면 "누구의 기록인가요?"를 먼저 물어요. 하루 중간 상태는 이 탭의 `sessionStorage` 에 남겨서 새로 고쳐도 이어 할 수 있어요(탭을 닫으면 사라져요).
- 퇴근 뒤 순서: 오늘의 일당 명세서 → 퇴근길의 나(카드를 눌러 💛, 🪨) → 출근 기록에 남겼어요.
- 검사: 저장소 맨 위에서 `python3 -m http.server 8821` 을 띄우고 `node broadcast-day/tests/day-browser.cjs` 를 돌려요. 폰 세 크기, PC(동작 줄이기), 3D 없는 기기(`flat`)를 실제 입력으로 처음부터 기록 보내기까지 해 봐요. `BROADCAST_DEVICE=phone|se|small|desktop|flat`, `BROADCAST_URL`, `BROADCAST_REVIEW`, `BROADCAST_VIDEO` 로 고를 수 있어요. 검사의 카메라는 앱의 `frameBench` 를 그대로 불러 써요(예전에는 식을 따로 적어 둬서 PC 화면에서 어긋났어요).
- 직업 이름은 화면 어디서나 출근 기록과 같은 `방송연출가`예요(`dist/day.mjs` 의 `jobName`). 첫 화면에서 "흔히 PD라고 불러요"라고 한 번 알려 줘요.
- ♪ 버튼으로 소리를 모두 끄고 켜요. 고른 것은 `localStorage` 의 `broadcast-day-sound` 에 남아요.
