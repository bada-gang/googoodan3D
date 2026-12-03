/**
 * 마굿간 밤 미니 게임 '쥐를 쫓아라!' 규칙 숫자. (2026-11 사용자 요청)
 *
 * 밤마다 playsPerNight 번까지: 마굿간에 쥐가 들어온다 (다 못 하고 아침이 되면 그 밤 기회는 끝). 지그재그로 쌓인 건초 더미를 올라 쥐를 쫓는다.
 * 다음 칸이 같은 쪽이면 '올라가기', 반대쪽이면 '방향 바꾸기'. 틀리게 누르거나 시간이 다 되면 끝.
 * 20칸마다 문제 하나 (학생이 고른 단 · 문제 묶음에서, ui/mathFlow). 보상은 기록 경쟁뿐 — 최고 기록을 넘기면 메달 하나 (팔면 medalPrice 원).
 * 게임 화면은 ui/overlays/mouseChase, 밤 계산은 config/dayNight 의 nightIndex.
 */
export const MOUSE_CHASE = {
  /** 이름 */
  name: '쥐를 쫓아라!',
  /** 한 밤에 할 수 있는 판 수 (2026-11 사용자 요청: 1 → 3). 아침이 되면 남은 기회는 사라진다 */
  playsPerNight: 5, // 2026-12 사용자 요청: 3 → 5
  /** 몇 칸마다 문제를 낼지 (학생이 고른 단 · 문제 묶음에서) */
  questionEvery: 20,
  /** 최고 기록을 넘기면 받는 메달(가방에 들어간다)의 파는 값 (config/catalog SELL_PRICE.medal) */
  medalPrice: 1000, // 2026-11 사용자 요청: 100 → 1,000원
  /** 시간 막대 (0~100) */
  time: {
    start: 100,
    /** 1초에 줄어드는 양: base + 지금 칸 수 × perStep (올라갈수록 빨라진다) */
    drainBase: 9,
    drainPerStep: 0.3, // 2026-11 사용자 요청: 0.22 → 0.3 (50칸 24, 100칸 39)
    /** 한 칸 오를 때 차는 양 */
    refillPerStep: 7,
    /** 문제를 한 번에 맞히면 가득, 아니면 이만큼 줄어든다 (그래도 이 아래로는 안 내려간다) */
    wrongPenalty: 25,
    wrongFloor: 20,
  },
  /** 다음 칸이 방향을 바꿀 확률 */
  turnChance: 0.35,
  // 랭킹에 적는 등수(전체 1~10등)는 data/leaderboard 의 TOP
} as const;
