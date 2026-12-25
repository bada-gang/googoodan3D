# 코드 지도

고치거나 더하려는 것이 어느 파일에 있는지 찾는 문서. 파일마다 맨 위 주석에 그 파일이 하는 일이 한두 줄로 적혀 있다.

## 한눈에 보기

```
src/
  config/        숫자 · 목록 · 이름 (밸런스, 상품 목록, 배치, 모델 목록) ← 내용 바꾸기는 대부분 여기
  types/         게임 데이터 모양 (타입)
  math/          문제 출제기(곱셈구구 · 나눗셈 · 받아내림 뺄셈) · 오답 선택지 · 연습 필요 판단
  state/         게임 상태(저장되는 것) · UI 상태 · 기기 설정 · 자동 저장
    game/          게임 상태를 주제별로 나눈 조각 (세션 · 진행 · 가방 · 밭 · 동물 · 꾸미기 · 학습)
  data/          저장소 (Firebase 서버 저장, 안 되면 이 기기 localStorage 로 자동 전환)
  bridge/        3D 월드 ↔ React UI 이벤트 약속
  audio/         효과음 · 배경음
  ui/            React 화면: 시작 화면, HUD, 문제 팝업, 가게 · 가방 · 꾸미기 · 설정 창
  world/         3D 월드 (React Three Fiber)
    scenes/        장면별 내용: yard(마당 · 밭 · 동물 우리), home(집 안), hideout(나만의 아지트 안), barn(헛간 안), town(시장)
    player/        내 캐릭터
    systems/       카메라 · 입력 · 이동 · 상호작용(가까이 가면 뜨는 버튼)
    gameplay/      월드 공통 규칙(문제 풀기 · 경험치 · 알림), 꾸미기(가구 놓기)
    effects/       별 터지기 · 물방울 · 떠오르는 글자 · 느낌표
    rendering/     빛 · 그림자 · 밤낮 · 모델과 질감 불러오기
    props/         여러 장면이 같이 쓰는 소품(땅 · 길 · 표지판)
    state/         매 프레임 쓰는 위치 · 장애물, 장면 바꾸기
    debug/         fps 측정 · 개발용 주소 옵션
  teacher/       선생님 화면 (teacher.html) — 학급 만들기 · 반별 학생 · 기록
scripts/         그림 · 3D 모델 · 소리 만드는 도구 (npm run art / model / audio)
  lib/             단계별 도구 (3D 변환, 모양 다듬기, 색 보정, 그림자 사본, 자동 뼈대, Codex, 아이콘)
dev/             개발 중 확인용 페이지 (그림 모아보기, 모델 미리보기)
public/assets/   게임이 읽는 완성 파일 (그림 · 모델 · 소리)
art-src/         생성 원본 (git 에 안 들어감 — 아래 "백업" 참고)
```

## 무엇을 고치려면 어느 파일

### 숫자 · 내용 바꾸기

| 하고 싶은 것 | 파일 |
| --- | --- |
| 돈 · 경험치 · 레벨 · 수확량 · 상자 보상 · 출제 비율 | `src/config/balance.ts` |
| 나무 · 동물 · 물/먹이 · 판매 값 | `src/config/catalog.ts` |
| 가구 · 마당 장식 · 벽지 · 바닥재 (종류 · 값, 레벨 해금 없음, 코드로 만드는 것은 `codeBuilt`) | `src/config/decor.ts` |
| 잡화 낚싯대 (값 · 능력 · 손에 든 색) | `src/config/rods.ts` |
| 물고기 (이름 · 값 · 무는 정도 · 막대 빠르기와 칸 너비) · 하루 낚시 횟수 | `src/config/fishing.ts` |
| 영롱한 · 특별한 수확물 (한 번에 맞히면 5% 확률로 1개가 열매는 "영롱한 X"(값 5배) · 생산물은 "특별한 X"(값 4배), 새 그림 없이 보통 그림 + 금빛 효과): 숫자 · id `src/config/shiny.ts` / 나오는 곳 `state/game/farmSlice.ts` · `animalSlice.ts` / 연출(반짝이 · 떠오르는 금빛 글자 "영롱한 X +1", 안내 · 소리 없음) `src/world/gameplay/harvestFeedback.ts` | 값 · 이름 · 가게 순서는 `config/catalog.ts` 의 `shinyRecord` |
| 레어템 금빛 효과를 줄지 (전설 물고기 · 영롱한 수확물) | `src/config/rare.ts` (효과 그림은 `ui/common/RareIcon.tsx`) |
| 마당 · 시장 배치 (밭 자리, 우리 크기, 건물 위치) | `src/config/layout.ts` |
| 가구의 3D 크기와 놓는 방식 (바닥/벽) | `src/config/furniture3d.ts` |
| 3D 모델 목록 · 크기 · 색 보정 | `src/config/models.ts` |
| 그림(아이콘 · 질감) 목록 | `src/config/assets.ts` |
| 밤낮 길이 · 하늘색 | `src/config/dayNight.ts` |
| 화면 글자 (게임 이름, 구역 이름, 캐릭터 이름) | `src/config/strings.ts` |
| 학기 중 켜고 끄는 기능 (새 이름 만들기, 구역 표지판) | `src/config/features.ts` |
| 출처 표기 | `src/config/credits.ts` |
| 색 팔레트 | `src/config/artTokens.ts` (UI 쪽 같은 값: `src/styles/index.css`) |

### 게임 규칙

| 하고 싶은 것 | 파일 |
| --- | --- |
| 심기 · 물 주기 · 수확 규칙 (상태 변화) | `src/state/game/farmSlice.ts` |
| 밭에서 뜨는 버튼 · 문제 내기 · 연출 | `src/world/scenes/yard/farm/farmActions.ts` |
| 먹이 주기 · 생산물 규칙 (상태 변화) | `src/state/game/animalSlice.ts` |
| 동물에게 뜨는 버튼 · 문제 내기 · 연출 | `src/world/scenes/yard/pen/animalActions.ts` |
| 동물이 걸어갈 곳 (넓게 돌아다니기 · 통 앞 피하기 · 양봉 통 자리만 피하기 · 쉬러 통에 가기) | `src/world/scenes/yard/pen/animalWander.ts` (걷는 모습은 `Animal.tsx`) |
| 사고팔기 · 가방 | `src/state/game/inventorySlice.ts` |
| 낚시 횟수 · 물고기 도감 · 낚싯대 사기 · 쓰는 낚싯대 (저장되는 것) | `src/state/game/fishingSlice.ts` |
| 낚시 한 번의 진행 (던지기 → 입질 → 끌어올리기) | `src/state/fishingStore.ts` |
| 돈 · 경험치 · 레벨업 · 상자 | `src/state/game/progressSlice.ts` |
| 가구 놓기 · 옮기기 · 돌리기 · 치우기 (저장되는 것) | `src/state/game/decorateSlice.ts` |
| 꾸미기 조작 (3D 에서 들고 다니기, 놓을 수 있는지) | `src/world/gameplay/decorate.tsx` |
| 저장 데이터 모양 · 옛 저장본 고치기 | `src/state/game/saveData.ts` |
| 자동 저장 시점 (20초마다 모아서, 레벨업 · 장면 이동 · 앱 닫기는 바로, 바뀐 문서만 — Firebase 쓰기 절약) | `src/state/persistence.ts` (`SAVE_EVERY_MS`) |
| 문제 출제 (어떤 문제를 낼지, 고른 묶음끼리 같은 확률) | `src/math/questionGenerator.ts` |
| 나눗셈 · 뺄셈 묶음 (문제 범위 · 헷갈리는 오답 · 힌트) | `src/math/problemSets.ts` |
| 분수 묶음 6개 (3학년, 2026-12): 문제 목록 · 열쇠 · 한 묶음에 섞는 모양(FORMS) `src/math/fractions/pools.ts` / 식 · 정답 · 오답 · 힌트 · 교사 화면 이름 `questions.ts` / 표기 `notation.ts` | 분수를 세로로 그리기 `src/ui/common/MathText.tsx`, 색칠한 부분 그림 `src/ui/common/PartsPicture.tsx` |
| 묶음 이름 · 예시 · 모아 보이는 단위(PROBLEM_GROUPS) (선택 화면 · 교사 화면) | `src/config/curriculum.ts` |
| 출제기 점검 (정답 · 선택지 확인, 유형별 비율): `npx tsx --tsconfig tsconfig.scripts.json scripts/check-questions.ts` | `scripts/check-questions.ts` |
| 조사 (닭이 · 염소가, 레벨 2가): 이름 뒤에 조사를 직접 쓰지 말고 `josa(이름, '이/가')`. 점검: `npx tsx --tsconfig tsconfig.scripts.json scripts/check-josa.ts` | `src/config/josa.ts`, `scripts/check-josa.ts` |
| 오답 선택지 | `src/math/distractors.ts` |
| 정답/오답 처리 흐름 | `src/ui/mathFlow.ts` |
| 학습 기록 (정답률 · 오답 복습 · 오늘 푼 문제 `today`, 설정 창 "오늘의 기록 / 전체 기록") | `src/state/game/learningSlice.ts` (오늘 날짜 계산 `src/types/learning.ts` 의 todayRecord) |

### 3D 화면

| 하고 싶은 것 | 파일 |
| --- | --- |
| 마당 전체 배치 (집 · 길 · 표지판 · 덤불) | `src/world/scenes/yard/YardWorld.tsx` |
| 밭 흙 · 테두리 모양 | `src/world/scenes/yard/farm/PlotBeds.tsx` |
| 나무 모양 · 흔들림 · 단계별 크기 | `src/world/scenes/yard/farm/Tree.tsx` |
| 열매 위치 · 색 · 수확할 때 날아가기 | `src/world/scenes/yard/farm/Fruits.tsx` |
| 울타리 · 헛간 · 여물통 · '헛간 들어가기' 버튼 거리 | `src/world/scenes/yard/pen/AnimalPen.tsx` |
| 우리 크기 · 문 · 건초통 · 물통 자리(오른쪽에 ㅣ자) · 동물 크기와 걷는 빠르기 | `src/world/scenes/yard/pen/penLayout.ts` |
| 동물 움직임 (걷기 · 먹기 · 기뻐하기) | `src/world/scenes/yard/pen/Animal.tsx` |
| 가축 휴식 (3번 받으면 3분 쉼 · zzz · "쉬는 중" 버튼 · 쉬기 시작하면 건초통/물통 앞까지 가서 먹기/마시기 한 번: `pen/animalWander` 의 `troughVisit`) | 숫자 `config/balance.ts` 의 `ANIMAL_REST`, 규칙 `src/world/scenes/yard/pen/animalRest.ts`, zzz 그림 `world/effects/effects.tsx` 의 `Marker kind="sleep"` |
| 가축끼리 안 겹치게 (처음 자리 · 걷기 · 쉬러 가기, 몸 길이 기준) | 규칙 `src/world/scenes/yard/pen/animalSpacing.ts`, 쓰는 곳 `animalWander.ts` 의 settle · stepDirection, 몸 길이 `penLayout.ts` 의 reach |
| 양봉 통 자리 (우리 안 왼쪽 울타리 앞 세로로, 동물 · 꾸미기 금지) · 통마다 꿀벌 수 | `src/world/scenes/yard/apiary/apiaryLayout.ts` |
| 양봉 통 (돌보기 · 벌꿀 받기는 다른 가축과 같은 `pen/animalActions`) | `src/world/scenes/yard/apiary/Apiary.tsx` |
| 통 둘레를 나는 꿀벌 (코드로 만든 모양 · 인스턴싱) | `src/world/scenes/yard/apiary/BeeSwarm.tsx` |
| 집 안: 숫자(방 크기 · 문 · 창 · 카메라 `HOME_VIEW` · 그림자 색) / 방 모양(바닥 · 벽 · 창 · 문 · 굽도리, 합쳐 그림) / 장면(걷기 · 꾸미기 · 문) | `src/world/scenes/home/homeLayout.ts` / `HomeStructure.tsx` / `HomeWorld.tsx` |
| 나만의 아지트 안 (2026-12, 마당의 아지트에서 올라감): 숫자(방 · 카메라 · 창 · 줄기 · 상자 · 구멍 · 색) / 모양(바닥 · 벽 · 들보 · 나무 · 난간 · 구멍) / 장면(걷기 · 꾸미기 규칙) / 드나들기 | `src/world/scenes/hideout/hideoutLayout.ts` / `HideoutStructure.tsx` / `HideoutWorld.tsx` / `hideoutDoor.ts` (놓은 가구 저장: `hideout.placed`, 집 안 가구를 놓는다 — `config/decor.ts` 의 fitsArea) |
| 아지트의 비밀 상자 (보물 보관함: 전설 물고기 · 영롱한/특별한 수확물 · 메달을 넣어 두면 안 팔림): 3D 상자 `src/world/scenes/hideout/SecretBox.tsx`, 창 `src/ui/overlays/SecretBoxOverlay.tsx` | 넣기 · 꺼내기 `src/state/game/hideoutSlice.ts`, 넣을 수 있는 것 `src/config/rare.ts` 의 isTreasure |
| 가구에 앉기 · 눕기 (침대 · 소파 · 빈백 · 흔들의자 · 의자 · 벤치, 보상 없음): 가구마다 높이 · 자리 `src/config/seats.ts`, 버튼 `src/world/gameplay/PlacedAction.tsx` (아지트 올라가기 버튼도), 앉고 일어나기 `seating.ts` | 자세 `src/world/player/seatPose.ts` (뼈에 넣기 `Player.tsx`), 걸으면 일어나기 `systems/movement.ts` 의 leaveSeat, 흔들의자 흔들림 `src/world/props/Rocker.tsx` (각도 · 박자는 seatPose 의 ROCK_*) |
| 헛간에 동물 넣기 (4마리까지, 정해진 자리에 서 있음, 2026-12): 옮기기 창 `src/ui/overlays/BarnAnimalsOverlay.tsx`, 문 앞 버튼 `src/world/scenes/barn/barnMove.ts`, 그리기 `BarnAnimals.tsx` (우리와 같은 부품 `yard/pen/Animal.tsx` 의 stall), 자리 `barnLayout.ts` 의 ANIMAL_SPOTS | 저장 `state/game/animalSlice.ts` 의 barnSlot, 마릿수 `config/balance.ts` 의 BARN_CAPACITY |
| 헛간 안: 크기 · 카메라 · 물건 자리 · 부딪힘 · 색 (숫자는 여기만) | `src/world/scenes/barn/barnLayout.ts` |
| 헛간 안: 들어오기 · 나가기, 무엇을 그리는지 | `src/world/scenes/barn/BarnWorld.tsx` |
| 헛간 안: 바닥 · 벽 · 기둥 · 입구 문짝 · 칸막이 · 다락 · 사다리 | `src/world/scenes/barn/BarnStructure.tsx` |
| 헛간 안: 건초 · 도구 걸이 · 손수레 등 3D 물건 · 등불 | `src/world/scenes/barn/BarnProps.tsx` (모델: `config/models.ts` 의 `barnProps`) |
| 헛간 안: 어둡기 · 물건 그림자 | 어둡기 `rendering/lighting.tsx` 의 `BARN_LIGHT`, 그림자 색 · 진하기 `barnLayout.ts` 의 `BARN_SHADOW` (한 번 굽기: `rendering/bakedShadows.tsx`) |
| 시장 (가게 건물 · 가로등 · 장식) | `src/world/scenes/town/TownWorld.tsx` |
| 시장 낚시터 (연못 · 데크 · 낚싯대 · 찌) | `src/world/scenes/town/FishingSpot.tsx` (자리: `config/layout.ts` 의 `TOWN.pond`) |
| 땅 · 흙길 | `src/world/props/Ground.tsx` |
| 카펫 (3D 모델 대신 코드로 그린 무늬: 포근한 · 알록달록) | `src/world/props/DrawnRug.tsx` |
| 창밖 풍경 그림 (집 안 창 · 헛간 다락 창 · 아지트 둥근 창, 시간에 따라 어두워짐. 그림 키 `ASSETS.environment.homeWindow` · `barnWindow` · 아지트 `hideoutWindow`) | `src/world/props/WindowView.tsx` |
| 정글짐 · 그네 (3D 모델 대신 코드로 만든 막대, 물건 하나가 그리기 호출 1번) | `src/world/props/CodeFurniture.tsx` (색 다른 부품 합치기: `props/coloredParts.ts`) |
| 모닥불의 일렁이는 불꽃 (그림 판 1장, `config/furniture3d` 의 `flame`) | `src/world/props/CampfireFlame.tsx` (놓는 곳 `world/gameplay/decorate.tsx`) |
| 오리 연못의 장난감 오리 (공 모양 부품을 합쳐 두 마리 그리기 1번, 셰이더로 둥실, `config/furniture3d` 의 `ducks`) | `src/world/props/PondDucks.tsx` (부품: `props/coloredParts.ts` 의 Ball) |
| 놓은 가구 모양 고르기 (카펫 / 코드 가구 / 3D 모델) | `src/world/gameplay/decorate.tsx` 의 `FurnitureBody` |
| 맵을 둘러싼 숲 벽 (앞줄 3D 나무 · 뒷줄 침엽수 모델, 12m 토막으로 화면 밖 안 그림 · 어두워지는 잔디 숲 바닥, 길 틈) | `src/world/props/ForestWall.tsx` |
| 표지판 | `src/world/props/SignBoard.tsx` |
| 내 캐릭터 (걷는 동작 · 밭 위 높이) | `src/world/player/Player.tsx` |
| 실내(집 안 · 헛간) 캐릭터 발밑 동그란 그림자 (실내는 해의 실시간 그림자를 끔: `rendering/lighting.tsx` 의 `Sun`) | `src/world/player/BlobShadow.tsx` |
| 걷는 빠르기 · 부딪힘 | `src/world/systems/movement.ts` |
| 카메라 거리 · 각도 | `src/world/systems/CameraRig.tsx` (고정 카메라: 집 안 `homeLayout.ts` 의 `HOME_VIEW`, 헛간 `barnLayout.ts` 의 `BARN_VIEW`) |
| 가까이 가면 뜨는 버튼의 거리 (의자처럼 다른 버튼에 양보하기: yields) | `src/world/systems/interaction.tsx` |
| 별 터지기 · 물방울 개수 | `src/world/effects/particles.tsx` |
| 떠오르는 글자 · 느낌표 | `src/world/effects/effects.tsx` |
| 해 · 그림자 범위 · 환경맵 | `src/world/rendering/lighting.tsx` |
| 미리 그린 그림자 (건물 · 울타리 · 덤불 · 꾸미기로 놓은 가구 · 밭 나무 · 집 안 창틀/문) | `src/world/rendering/bakedShadows.tsx`, `groundShadow.ts`. 가구는 `DecorateRules.bakeShadows` (집 안 · 마당 켜짐, 집 안 그림자 색은 `homeLayout.ts` 의 `HOME_SHADOW`), 밭 나무는 `farm/FarmPlot.tsx` (흙도 받는다: `PlotBeds.tsx`) |
| 게임 시작 로딩 (마당 · 시장 · 헛간 안의 모델과 헛간 그림을 미리 받고 "구구 마을로 접속 중... n / 전체", 집 안 가구 · 마당 설치물은 처음 볼 때 받음) | `src/world/rendering/StartPreload.tsx` (로딩 화면: `ui/screens/GameScreen.tsx`, 상태: `state/uiStore` 의 preload · modelsReady) |
| 캐릭터 신발이 걸을 때 늘어나지 않게 (발목 아래 꼭짓점을 정강이에만 붙임, 게임 속 캐릭터 · 쥐 쫓기 옆모습 함께) | `src/world/player/stiffenFeet.ts` |
| 그림자용 저해상도 사본 | `src/world/rendering/shadowProxies.ts` (만드는 쪽: `scripts/lib/shadowProxy.ts`) |
| 3D 변환이 놓친 천 체크무늬 다시 칠하기 (피크닉 세트, `config/furniture3d` 의 `checker`) · 옆을 보는 모델 돌리기(`yaw`) | `scripts/lib/checkerPaint.ts` (부르는 곳: `scripts/gen-model.ts` 경량화 단계) |
| 밤낮 색 · 별 · 밤 불빛 | `src/world/rendering/dayNight.tsx` |
| 모델 · 질감 불러오기 | `src/world/rendering/assets.tsx` |
| 같은 모델 여러 개를 한 번에 그리기 (인스턴싱, 움직이지 않는 장식) | `src/world/rendering/InstancedModel.tsx` |
| 캔버스 설정 (화질 · 그림자 방식) | `src/world/WorldRoot.tsx`, `src/world/GameCanvas.tsx` |
| 장면 바꾸기 (마당 ↔ 집 · 아지트 · 헛간 · 시장) | `src/world/state/scenes.ts` (지붕 아래 장면 목록: `sceneStore.ts` 의 `isIndoorScene`, 그 카메라 · 배경색: `WorldRoot.tsx` 의 INDOOR) |

### React 화면

| 하고 싶은 것 | 파일 |
| --- | --- |
| 반 고르기 → 반 비밀번호(숫자 4자리, 있으면) → 이름 고르기 → 학생 비밀번호(반에서 켰으면) → 연습할 것 고르기(구구단 · 나눗셈 · 뺄셈 · 분수) → 게임 (학급이 없으면 반 고르기를 건너뜀) | `src/App.tsx`, `src/ui/screens/` |
| 학생이 이름 · 캐릭터 바꾸기 (연습할 것 고르기 화면) | `src/ui/screens/TableSelectScreen.tsx` |
| 학생 비밀번호 (2026-12): 처음 정하기 · 누르기 화면 `src/ui/screens/StudentPinScreen.tsx`, 숫자판 `src/ui/common/PinPad.tsx` (반 비밀번호와 함께 씀), 반마다 켜고 끄기 `src/teacher/ClassBar.tsx` (`ClassRoom.studentPins`), 초기화 `src/teacher/StudentDetail.tsx` (`PlayerProfile.pin`) | 이름 고를 때 그 학생 문서 하나만 새로 읽음 `src/ui/screens/ProfileSelectScreen.tsx` |
| 학급 만들기 · 이름 · 비밀번호 바꾸기 · 지우기, 학생 반 옮기기 (선생님 화면) | `src/teacher/ClassBar.tsx`, `src/teacher/StudentDetail.tsx` |
| 선생님 화면 데이터 읽기 (이름 목록은 전부, 진행도 · 통계는 고른 반만 · 읽은 학생은 기억 · [새로고침]) | `src/teacher/useClassData.ts` |
| 선생님 화면에서 학생 레벨 · 돈 바꾸기 (칸 `src/teacher/ValueSetter.tsx`, 저장 `useClassData.ts` 의 `setLevel` · `setMoney`) | `src/teacher/StudentDetail.tsx` 의 관리 칸 |
| 학생 이름 고르기에서 고른 반 학생만 서버에서 읽기 | `src/ui/screens/ProfileSelectScreen.tsx` → `player.listProfiles(classId)` (`src/data/firebase/FirebaseRepositories.ts`) |
| 위쪽 HUD (돈 · 레벨) | `src/ui/hud/GameHUD.tsx` |
| 조이스틱 · 행동 버튼 | `src/ui/hud/TouchControls.tsx` |
| 문제 팝업 | `src/ui/overlays/MathQuestionOverlay.tsx` |
| 농장 가게 · 만물상(`FurnitureShopOverlay.tsx`) · 가방 · 꾸미기 · 설정 창 | `src/ui/overlays/` 의 같은 이름 파일 |
| 만물상의 잡화 칸: 낚싯대 사기 · 고르기 / 낚시 티켓(하루 한 번, 값 · 횟수는 `config/fishing` 의 `FISHING.ticket`) | `src/ui/overlays/RodShelf.tsx` / `FishingTicketShelf.tsx` |
| 낚시 창 (막대 멈추기 · 잡은 물고기 카드) · 물고기 도감(가방 안) | `src/ui/overlays/FishingOverlay.tsx` · `InventoryOverlay.tsx` |
| 헛간 밤 미니 게임 "쥐를 쫓아라!" (게임 화면 동안 3D 그리기 멈춤: `state/uiStore` worldPaused → `world/WorldRoot` frameloop): 숫자 `config/mouseChase.ts` / 저장(밤마다 5번까지 — 아침이 되면 남은 기회 끝, 시작 화면에 남은 기회 · 결과 화면 [한 번 더] · 최고 기록 · 메달: 가방에 들어가고 팔면 1,000원, `config/catalog` 의 `SELL_PRICE.medal`) `state/game/mouseChaseSlice.ts` / 규칙 `ui/overlays/mouseChase/chaseGame.ts` / 그리기 `drawChase.ts` / 화면 `MouseChaseOverlay.tsx` / 랭킹(전체 1~10등, 창 안에서 스크롤, 랭킹 문서 하나: `src/data/leaderboard.ts`, 서버 `leaderboards3d/mouseChase`, 선생님 화면 초기화 = 시즌 바꾸기 `src/teacher/MouseChaseRankingCard.tsx`, 학생은 이번 시즌 최고 기록 seasonBest) `ChaseRanking.tsx` / 시즌은 선생님 [랭킹 초기화]로만 바뀜 (월요일 자동 초기화는 2026-12 넣었다가 뺌) / 지난 시즌은 모두 남김 (`leaderboards3d/mouseChase_season_N`, 랭킹 문서의 history), 학생은 랭킹 맨 아래 [지난 시즌 랭킹 보기] → `PastSeasonRanking.tsx` (최근 시즌부터, 화살표로 그 전 시즌 고르기, 한 번 읽은 시즌은 기기에 저장 `src/data/local/pastSeasonCache.ts`) / 랭킹 창 "시즌은 10일마다" 안내는 `config/mouseChase.ts` 의 seasonDays (안내만), 선생님 화면은 시즌 골라 보기 / 랭킹 줄 모양 `RankRows.tsx` / 내 캐릭터 뛰는 옆모습 A · B(3D 모델에 자세를 잡아 찍음, 한 칸마다 번갈아) `characterSprite.ts` / 게임 전 준비(로딩: 그림 풀기 · 옆모습 찍기) `chaseAssets.ts` / 게임 그리기는 배율 1배 + 어둡게 · 달빛 덮개 한 번만(느린 태블릿), 게임 중 fps 는 주소 `?fps` / PC 키보드(← · A 방향 바꾸기, → · D 올라가기, Enter 시작, 문제 1~4: `ui/common/keyboard.tsx`) / 밤 알림(헛간 문 위 말풍선) `world/scenes/yard/pen/BarnMouseBubble.tsx` (말풍선 모양: `world/props/SpeechBubble.tsx`) / 헛간의 쥐 `world/scenes/barn/NightMouse.tsx` (둘 다 `world/gameplay/useMouseChaseAvailable.ts`) | 몇 번째 밤인지는 `config/dayNight.ts` 의 `nightIndex` |
| 알림(토스트) | `src/ui/overlays/ToastLayer.tsx` |
| 공통 버튼 · 창 틀 | `src/ui/common/ui.tsx` |
| 아이콘 고르기 | `src/ui/common/icons.ts` |
| 전체화면 | `src/ui/fullscreen.ts` |
| 효과음 · 배경음(마을 "Apple Cider", 쥐를 쫓아라! "Chase!" — 둘 다 파일, `npm run audio -- bgm_minigame` 처럼 하나만 다시 만들 수 있음) · 음량 | `src/audio/sfx.ts` |
| 3D ↔ UI 사이 이벤트 종류 | `src/bridge/events.ts` |

## 새로 더할 때

- **새 나무 · 동물 · 가구**: `config/catalog.ts`(가구는 `config/decor.ts`) 에 항목 → `config/models.ts` 에 모델 → `npm run model -- --only 키` → (가구면) `config/furniture3d.ts` 에 크기.
- **새 장면**: `src/world/scenes/새장면/` 폴더를 만들고, 장면 이름을 `bridge/events.ts` 의 `SceneKey` · `world/state/sceneStore.ts` 에, 그리기를 `world/WorldRoot.tsx` 에 더한다.
- **새 게임 상태**: 주제에 맞는 `state/game/*Slice.ts` 에 더한다. 저장해야 하면 `types/game.ts` 의 `GameSaveData`, `state/game/saveData.ts`, `sessionSlice.ts` 의 불러오기 · `toSaveData` 를 함께 고친다.
- **배포 (Cloudflare Workers)**: GitHub main 에 올리면 Cloudflare 가 빌드해 올린다. 설정 `wrangler.jsonc` (Worker 이름 `99village` · dist), Node 버전 `.node-version`. VITE_ 값 7개(Firebase 6 + 선생님 암호)는 Cloudflare 화면의 Build variables 에. 2026-12 Netlify 에서 옮김 (Netlify 무료 크레딧은 배포 1번 15 · 학생 접속 1GB 20 이라 모자랐다). `netlify.toml` 은 옛 설정.
- **서버 저장 (Firebase)**: 프로젝트 googoodan-bada. 컬렉션 이름은 `src/data/firebase/collections.ts`, 보안 규칙은 `firestore.rules` (이 파일이 기준, 올리기: `firebase deploy --only firestore:rules`). 옛 2D 판 데이터(players · saves · stats)는 2026-11-28 지웠고 규칙에서도 막았다 (백업: `backups/`, git 에 안 올림). 학급은 `classes3d`, 학생 문서의 `classId` 가 반을 가리킨다. 설정 값은 `.env.local` 과 Cloudflare 빌드 변수의 `VITE_FIREBASE_*`. 다른 저장 방식으로 바꾸려면 `src/data/repositories.ts` 를 구현해 `src/data/index.ts` 에서 바꿔 끼운다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 (5173). 고치면 바로 반영 |
| `npm run dev:offline` | 서버 저장 없이 이 브라우저에만 저장하는 개발 서버 (5174). 실제 수업 서버의 학생 · 진행도를 건드리지 않고 시험할 때 |
| `npm run preview:lan` | 배포본을 만들어 같은 와이파이의 태블릿에서 열기 (4173) |
| `npm run build` | 타입 검사 + 배포본 만들기 (`dist/`) |
| `npm run art` | 그림 만들기 (Codex) |
| `npm run model` | 3D 모델 만들기 (Hunyuan3D 서버를 먼저 켠다: `F:\ai\hunyuan21\run-googoo-api.bat`) |
| `npm run model -- --reoptimize` | 변환 원본으로 경량화만 다시 (서버 없이) |
| `npx tsx --tsconfig tsconfig.scripts.json scripts/gen-drafts.ts <폴더> 이름=설명 ...` | 모델 시안 여러 장 그리기 (고른 것을 `art-src/models/<키>.concept.png` 로 두고 `npm run model -- --only 키 --force`) |
| `npm run audio` | 소리 다시 만들기 (`art-src/audio-src` → `public/assets/audio`) |

## 주소 옵션

| 주소 끝에 | 하는 일 | 어디서 |
| --- | --- | --- |
| `?fps` | fps 표시 | 모두 |
| `?noshadow` `?noaa` `?pbrground` `?cap30` | 성능 비교용으로 하나씩 끄거나 바꾸기 | 모두 |
| `?debug` | 오류 자세히 보기, 콘솔 손잡이 | 모두 |
| `?dev-animals` `?dev-furniture` `?dev-ready` | 동물 · 가구 · 다 자란 나무를 바로 받기 | 개발 서버만 |
| `?dev-class` | '시험반'(학생 비밀번호 켜짐)과 학생 가나 · 다라를 만들어 두기. 이미 있으면 그대로 (`src/data/local/devClass.ts`) | 오프라인 서버(5174)만 |
| `?dev-all` | 지금 고른 학생을 "전부 있음"으로 (14레벨 · 100,000원 · 모든 동물 최대 · 밭 8칸 열매 · 씨앗 · 가구 · 물고기). 시험 이름 "전부있음" 에 쓴다 (`world/debug/devAll.ts`) | 오프라인 서버(5174)만 — 학급 서버에서는 하지 않는다 |
| `?dev-rank` | 쥐 쫓기 랭킹에 시험 기록 10명을 넣고(지난 시즌을 3개까지 채우고) 쥐 쫓기 창을 바로 열기 (`?daytime=night` 와 함께) (`world/debug/devAll.ts` 의 fillRanking) | 오프라인 서버(5174)만 |
| `?dev-place=a,b` | 마당 설치물을 집 앞 길 양옆에 바로 놓기 (예: `?dev-place=duck_pond,campfire`, 다시 열면 다시 놓음) (`world/debug/devAll.ts` 의 placeForTest) | 오프라인 서버(5174)만 |
| `?dev-shiny` | 한 번에 맞히면 언제나 영롱한 · 특별한 수확물이 나온다 (`config/shiny.ts` 의 SHINY_TEST) | 개발 서버만 |
| `?dev-fish=crown` | 낚시할 때 늘 그것이 문다 (물고기 id: `config/fishing.ts`. 막대 빠르기 시험용) | 개발 서버만 |
| `?daytime=day` / `sunset` / `night` | 시간대 고정 | 개발 서버만 |
| `?fastday=20` | 밤낮을 20배 빠르게 | 개발 서버만 |

정의: `src/world/debug/testFlags.ts`, `src/world/debug/devSetup.ts`.

## 백업

- **코드**: git. 작업 한 덩어리마다 커밋한다. `git log` 로 이력을 본다.
- **생성 원본 `art-src/`**: git 에 넣지 않는다 (크다). 원본 그림 · 3D 변환 원본(`*.raw.glb`) · 원본 소리 · 생성 기록(`log.jsonl`)이 있어서, 지우면 모델을 다시 만들 때 그림 생성 · 3D 변환부터 다시 해야 한다 (몇 시간 걸리고 결과도 달라진다). **지우지 않는다.** `art-src/models/old/` 는 바꾸기 전 원본 그림.
- **`.env.local`**: 열쇠가 들어 있다. git 에 안 들어가고, `VITE_` 를 붙이지 않는다.

## 지켜 온 결정 (다시 바꾸기 전에 확인)

- 화질은 항상 "보통"(해상도 배율 1). 화질 고르기 · 자동 조절은 없앴다.
- 그림자는 매 프레임 갱신한다. 2프레임마다 갱신하면 걷는 캐릭터가 겹쳐 보인다.
- 물체 재질(MeshStandard)과 환경맵은 유지한다. 가볍게 바꾸면 물체 품질이 눈에 띄게 떨어진다. 땅 · 길만 가벼운 재질.
- 시간대 안내 문구 · 열매 맺음 안내와 "열매 맺음" 글자 · 흙먼지 · 나뭇잎 효과는 일부러 뺐다.
- 노을은 "붉은 노을" 시안(`config/dayNight.ts` 의 `SUNSET` · `SUNSET_LIGHT`). 진하기 0.3 을 넘기면 달빛이 섞여 붉은 기운이 빠진다.
- 미니게임(6단계)은 보류. 낚시는 따로 만들었다: 곱셈 문제를 맞혀 찌를 던지고, 잡기는 막대 멈추기(문제 아님). 하루 20번.
