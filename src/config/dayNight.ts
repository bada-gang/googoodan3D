/**
 * 밤낮 순환. (요청 3)
 *
 * 한 바퀴 13분 — 아침~낮 7분, 노을 30초, 밤 5분 30초. (2D 판은 10 · 2 · 5분이었다. 3D 판에서 줄였다가, 2026-11 낮을 9분으로 늘렸다가 2026-12 다시 7분, 노을은 1분 → 30초, 밤은 4분 → 5분 30초)
 * 40분 수업이면 세 바퀴쯤 돌아간다.
 *
 * 시계는 **벽시계 시각**(Date.now)에서 나온다. 게임을 켠 시각부터 세면
 * 새로고침할 때마다 아침으로 되돌아가고, 옆자리 친구와 시간이 어긋난다.
 * 벽시계를 쓰면 반 전체가 같이 밤을 맞는다 — "어! 밤 됐다" 가 같이 나온다.
 * 대신 게임에 처음 들어온 순간이 밤일 수도 있다. 그게 더 자연스럽다고 봤다.
 *
 * 이 파일은 three.js 를 모른다. 순수 계산만 하고, 화면에 얹는 일은 3D 월드가 한다.
 */

/** 각 시간대의 길이(ms). */
export const DAY_PHASE_MS = {
  /** 아침~낮 */
  day: 7 * 60_000,
  /** 저녁 노을 */
  sunset: 30_000,
  /** 밤 */
  night: 5.5 * 60_000,
} as const;

export const CYCLE_MS = DAY_PHASE_MS.day + DAY_PHASE_MS.sunset + DAY_PHASE_MS.night;

const SUNSET_AT = DAY_PHASE_MS.day;
const NIGHT_AT = DAY_PHASE_MS.day + DAY_PHASE_MS.sunset;

export type DayPhase = 'day' | 'sunset' | 'night';

/**
 * 개발 중에만 듣는 배속.
 *
 * 주소 끝에 `?fastday=20` 을 붙이면 순환이 20배 빨라져 14분을 42초에 다 볼 수 있다.
 * 노을 한 번 보려고 9분을 기다릴 수는 없어서 둔 것이다.
 * 배포본에서는 import.meta.env.DEV 가 false 라 언제나 1배다.
 */
let speed: number | null = null;

function cycleSpeed(): number {
  if (speed !== null) return speed;
  speed = 1;
  if (import.meta.env.DEV && typeof location !== 'undefined') {
    const value = Number(new URLSearchParams(location.search).get('fastday'));
    if (Number.isFinite(value) && value > 0) speed = Math.min(value, 200);
  }
  return speed;
}

/**
 * 개발 중에만: 주소 끝에 `?daytime=sunset` (day · sunset · night) 을 붙이면 그 시간대 한가운데에 멈춘다.
 * 밤 화면을 보려고 순환을 기다리지 않아도 된다.
 */
let fixedMs: number | null | undefined;

function fixedTime(): number | null {
  if (fixedMs !== undefined) return fixedMs;
  fixedMs = null;
  if (import.meta.env.DEV && typeof location !== 'undefined') {
    const value = new URLSearchParams(location.search).get('daytime');
    if (value === 'day') fixedMs = DAY_PHASE_MS.day * 0.5;
    if (value === 'sunset') fixedMs = SUNSET_AT + DAY_PHASE_MS.sunset * 0.5;
    if (value === 'night') fixedMs = NIGHT_AT + DAY_PHASE_MS.night * 0.5;
  }
  return fixedMs;
}

/** 지금 순환 안에서 몇 ms 지점인가. */
export function cycleNow(at: number = Date.now()): number {
  const fixed = fixedTime();
  if (fixed !== null) return fixed;
  const t = at * cycleSpeed();
  return ((t % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
}

/**
 * 몇 번째 밤인가 (벽시계로 세는 한 바퀴 번호). 반 전체가 같은 번호를 본다.
 * 밤마다 정해진 번수만 하는 일(헛간 쥐 쫓기 5번, config/mouseChase)이 이 번호로 이번 밤에 몇 번 했는지 센다.
 * ?daytime= 으로 시간을 멈춰 둔 개발 화면에서는 늘 0.
 */
export function nightIndex(at: number = Date.now()): number {
  if (fixedTime() !== null) return 0;
  return Math.floor((at * cycleSpeed()) / CYCLE_MS);
}

/** 지금 밤인가 */
export function isNightNow(at: number = Date.now()): boolean {
  return phaseAt(cycleNow(at)) === 'night';
}

export function phaseAt(ms: number): DayPhase {
  if (ms < SUNSET_AT) return 'day';
  if (ms < NIGHT_AT) return 'sunset';
  return 'night';
}

/**
 * 구간별 값 사이를 이어서 섞는다.
 * 시간대 경계에서 색이 툭 바뀌면 화면이 고장난 것처럼 보인다.
 */
function lerpStops(stops: readonly (readonly [number, number])[], t: number): number {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    const [t1, v1] = stops[i];
    if (t > t1) continue;
    const [t0, v0] = stops[i - 1];
    const k = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
    return v0 + (v1 - v0) * k;
  }
  return stops[stops.length - 1][1];
}

/**
 * 하늘색 덮개. 세계 위에 이 색을 이 진하기로 덮는다.
 *
 * 노을은 주황, 밤은 짙은 남색이다. 밤 알파를 0.5 넘게 올리면
 * 나무 종류와 동물이 구별되지 않아 수확할 것을 못 찾는다 — 0.46 이 한계였다.
 */
export interface SkyTint {
  /** 0xRRGGBB */
  color: number;
  /** 0~1 */
  alpha: number;
}

/**
 * 노을 색. 노을이 시작될 때(start)와 가장 진할 때(mid, 노을 한가운데)의 덮개 색 · 진하기.
 * 사용자가 시안 다섯 개 중 "붉은 노을"을 골랐다 (2026-10-04). 예전 주황 노을은 거의 티가 안 났다.
 * 진하기는 0.3 을 넘기지 않는다 — 넘으면 rendering/dayNight 에서 달빛(파랑)이 섞여 붉은 기운이 빠진다.
 */
const SUNSET = { start: 0xf08848, mid: 0xd83a30, startAlpha: 0.14, midAlpha: 0.3 };
/** 햇빛 · 하늘빛에 노을색을 섞는 세기 배율. 마당 카메라엔 하늘이 거의 안 보여서 빛이 물들어야 노을로 보인다 */
export const SUNSET_LIGHT = 1.7;

const channel = (hex: number, shift: number) => (hex >> shift) & 0xff;

/** [순환 안 시각(ms), 값] 구간표. 마지막은 처음과 같아야 매끄럽게 이어진다. */
const R = [
  [0, 0xff],
  [SUNSET_AT * 0.86, 0xff],
  [SUNSET_AT, channel(SUNSET.start, 16)],
  [SUNSET_AT + DAY_PHASE_MS.sunset * 0.5, channel(SUNSET.mid, 16)],
  [NIGHT_AT, 0x4a],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.2, 0x22],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.8, 0x22],
  [CYCLE_MS, 0xff],
] as const;

const G = [
  [0, 0xff],
  [SUNSET_AT * 0.86, 0xff],
  [SUNSET_AT, channel(SUNSET.start, 8)],
  [SUNSET_AT + DAY_PHASE_MS.sunset * 0.5, channel(SUNSET.mid, 8)],
  [NIGHT_AT, 0x52],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.2, 0x30],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.8, 0x30],
  [CYCLE_MS, 0xff],
] as const;

const B = [
  [0, 0xff],
  [SUNSET_AT * 0.86, 0xff],
  [SUNSET_AT, channel(SUNSET.start, 0)],
  [SUNSET_AT + DAY_PHASE_MS.sunset * 0.5, channel(SUNSET.mid, 0)],
  [NIGHT_AT, 0x96],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.2, 0x72],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.8, 0x72],
  [CYCLE_MS, 0xff],
] as const;

const ALPHA = [
  [0, 0],
  [SUNSET_AT * 0.86, 0],
  [SUNSET_AT, SUNSET.startAlpha],
  [SUNSET_AT + DAY_PHASE_MS.sunset * 0.5, SUNSET.midAlpha],
  [NIGHT_AT, 0.4],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.2, 0.46],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.8, 0.46],
  [CYCLE_MS, 0],
] as const;

export function tintAt(ms: number): SkyTint {
  const r = Math.round(lerpStops(R, ms));
  const g = Math.round(lerpStops(G, ms));
  const b = Math.round(lerpStops(B, ms));
  return { color: (r << 16) | (g << 8) | b, alpha: lerpStops(ALPHA, ms) };
}

/**
 * 별의 진하기(0~1). 노을 후반부터 떠서 밤에 가장 밝고 새벽에 진다.
 * 어두워진 이유를 알려 주는 표시이기도 하다 — 별이 뜨면 밤이다.
 */
const STAR_ALPHA = [
  [0, 0],
  [SUNSET_AT + DAY_PHASE_MS.sunset * 0.45, 0],
  [NIGHT_AT, 0.7],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.2, 1],
  [NIGHT_AT + DAY_PHASE_MS.night * 0.82, 1],
  [CYCLE_MS, 0],
] as const;

export function starAlphaAt(ms: number): number {
  return lerpStops(STAR_ALPHA, ms);
}
