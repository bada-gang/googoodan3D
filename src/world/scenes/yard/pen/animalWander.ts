/**
 * 우리 동물이 어디로 걸어갈지 (움직임 상태 · 다음 자리 · 쉬러 가는 통 자리).
 * 걷는 모습(뒤뚱 · 숨쉬기 · 먹기)은 Animal.tsx, 돌보기 규칙(먹이 · 생산물)은 animalActions.ts.
 *
 * 2026-11 사용자 요청:
 *  - 쉬기 시작한 동물은 건초통이나 물통 앞까지 꼭 간다 (가다가 다른 동물이 막으면 옆으로 돌아가고, 오래 막히면 통 앞 다른 자리로 간다).
 *    도착하면 통을 보고 먹기나 마시기를 한 번 하고, 그 뒤로는 자유롭게 돌아다닌다.
 *  - 자유롭게 다니는 동물은 통 앞(쉬러 오는 자리)을 목적지로 고르지 않는다.
 *  - 양봉 통이 있는 자리만 피한다 (예전에는 통이 없어도 왼쪽 울타리 앞 3.4m 를 늘 비워 둬서 그쪽에 안 갔다).
 *  - 넓게 다니게: 갈 만한 자리를 몇 개 뽑아 지금 자리에서 가장 먼 곳으로 간다.
 *
 * 동물끼리 겹치지 않게 하는 규칙은 animalSpacing.ts.
 */
import { useGameStore } from '@/state/gameStore';
import type { AnimalInstance } from '@/types/game';
import { HIVE_RADIUS, HIVE_SLOTS } from '../apiary/apiaryLayout';
import { type Spaced, blockerAt, clearance } from './animalSpacing';
import { PEN_MIN_X, PEN_MIN_Z, TROUGH, WATER_TROUGH, pen } from './penLayout';

export interface AnimalMotion extends Spaced {
  /** 울타리 · 통에서 띄우는 반지름. 걷지 않는 양봉 통은 0 */
  radius: number;
  facing: number;
  target: { x: number; z: number } | null;
  /** 다음 걸음을 시작할 시각 (초) */
  restUntil: number;
  /** 몸짓. duration 은 ms (없으면 1.2초) */
  emote: { kind: 'eat' | 'happy'; startedAt: number; duration?: number } | null;
  walkPhase: number;
  moving: boolean;
  /** 쉬러 통에 가는 중 (도착하면 먹기 · 마시기 한 번) */
  visit: TroughVisit | null;
  /** 이 방향을 보도록 천천히 돈다 (통 앞에서 먹을 때) */
  faceTo: number | null;
}

export interface TroughVisit {
  spot: { x: number; z: number };
  /** 통을 보는 방향 */
  face: number;
  /** 다른 동물에 막혀 기다리기 시작한 시각 (초) */
  waitingSince: number | null;
  /** 막혔을 때 비켜 도는 쪽. 한쪽으로 계속 돌아야 왔다 갔다 하지 않는다 */
  side: 1 | -1;
}

/** 동물 위치. 상호작용 거리 · 느낌표 · 서로 피하기에 쓴다 */
export const motions = new Map<string, AnimalMotion>();

/** 울타리에서 몸(반지름)에 이만큼만 더 띄운다 (구석구석까지 다니게) */
const WALL_GAP = 0.15;
/** 통의 반 두께 (x) */
const TROUGH_HALF_X = 0.35;
/** 먹는 몸짓 길이 (ms) */
export const VISIT_EAT_MS = 3000;
/** 쉬러 가다 이만큼 막혀 있으면 통 앞 다른 자리로 바꾼다 (초) */
const VISIT_RETRY_SECONDS = 3;
/** 자유롭게 다닐 때는 이만큼 앞을 보고 미리 멈춘다 (m) */
const LOOK_AHEAD = 0.25;
/** 쉬러 가다 막히면 이 각도로 비켜 돌아간다 (라디안) */
const DETOURS = [0.4, 0.8, 1.2, 1.6, 2];

interface Box {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

const TROUGH_BOXES: Box[] = [TROUGH, WATER_TROUGH].map((t) => ({ x: t.x, z: t.z, halfX: TROUGH_HALF_X, halfZ: t.length / 2 }));

/** 통 앞 띠: 쉬러 온 동물이 서는 곳. 자유롭게 다니는 동물은 여기를 목적지로 고르지 않는다 */
const TROUGH_FRONT: Box = (() => {
  const minZ = Math.min(TROUGH.z - TROUGH.length / 2, WATER_TROUGH.z - WATER_TROUGH.length / 2);
  const maxZ = Math.max(TROUGH.z + TROUGH.length / 2, WATER_TROUGH.z + WATER_TROUGH.length / 2);
  const maxX = Math.min(TROUGH.x, WATER_TROUGH.x) - TROUGH_HALF_X;
  const width = 1.6;
  return { x: maxX - width / 2, z: (minZ + maxZ) / 2, halfX: width / 2, halfZ: (maxZ - minZ) / 2 };
})();

/** 지금 있는 양봉 통 자리 (산 통 수만큼 앞에서부터) */
function hiveBoxes(): Box[] {
  const hives = useGameStore.getState().animals.filter((a) => a.species === 'bee').length;
  return HIVE_SLOTS.slice(0, hives).map((slot) => ({ x: slot.x, z: slot.z, halfX: HIVE_RADIUS + 0.1, halfZ: HIVE_RADIUS + 0.1 }));
}

function inBox(x: number, z: number, box: Box, pad: number): boolean {
  return Math.abs(x - box.x) < box.halfX + pad && Math.abs(z - box.z) < box.halfZ + pad;
}

/** 몸이 통 · 양봉 통에 닿는 자리인가 */
function blocked(x: number, z: number, radius: number, boxes: Box[]): boolean {
  return boxes.some((box) => inBox(x, z, box, radius + 0.1));
}

/** 곧장 걸어가는 길이 통을 지나는지 (동물은 장애물을 돌아가지 않는다) */
function pathBlocked(from: { x: number; z: number }, to: { x: number; z: number }, radius: number, boxes: Box[]): boolean {
  for (let i = 1; i <= 8; i += 1) {
    const k = i / 8;
    if (blocked(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, radius, boxes)) return true;
  }
  return false;
}

function spotAt(u: number, v: number, radius: number): { x: number; z: number } {
  const m = radius + WALL_GAP;
  return { x: PEN_MIN_X + m + u * (pen.width - m * 2), z: PEN_MIN_Z + m + v * (pen.depth - m * 2) };
}

/**
 * 다음에 걸어갈 곳. 우리 안 아무 곳 중 (통 · 양봉 통 · 통 앞 띠 · 그것들을 지나는 길은 빼고)
 * 갈 만한 자리 4개를 뽑아 지금 자리에서 가장 먼 곳 — 우리 안을 넓게 돌아다닌다.
 */
export function randomSpot(from: AnimalMotion): { x: number; z: number } {
  const { radius } = from;
  const boxes = [...TROUGH_BOXES, ...hiveBoxes()];
  let best: { x: number; z: number } | null = null;
  let bestDistance = -1;
  let found = 0;
  for (let tries = 0; tries < 24 && found < 4; tries += 1) {
    const spot = spotAt(Math.random(), Math.random(), radius);
    if (blocked(spot.x, spot.z, radius, boxes) || inBox(spot.x, spot.z, TROUGH_FRONT, radius)) continue;
    if (pathBlocked(from, spot, radius, boxes) || clearance(spot.x, spot.z, from, motions.values()) < 0) continue;
    const distance = Math.hypot(spot.x - from.x, spot.z - from.z);
    // 첫걸음부터 다른 동물에 막히는 쪽은 고르지 않는다
    const k = LOOK_AHEAD / Math.max(distance, LOOK_AHEAD);
    if (blockerAt(from.x + (spot.x - from.x) * k, from.z + (spot.z - from.z) * k, from, motions.values())) continue;
    found += 1;
    if (distance > bestDistance) {
      best = spot;
      bestDistance = distance;
    }
  }
  return best ?? { x: pen.center.x, z: pen.center.z };
}

/** 쉬러 갈 통: 건초통(먹기)이나 물통(마시기) 중 하나, 통 길이 안 아무 자리 바로 앞 */
export function troughVisit(radius: number): TroughVisit {
  const trough = Math.random() < 0.5 ? TROUGH : WATER_TROUGH;
  return {
    spot: {
      x: trough.x - TROUGH_HALF_X - radius - 0.15,
      z: trough.z + (Math.random() - 0.5) * Math.max(0, trough.length - 0.6),
    },
    // 통은 동물 오른쪽(+x)에 있다
    face: Math.PI / 2,
    waitingSince: null,
    side: Math.random() < 0.5 ? 1 : -1,
  };
}

/**
 * 이번 걸음의 방향 (목적지 쪽 단위 방향 ux · uz 에서 시작). 갈 수 없으면 null.
 * 자유롭게 다닐 때는 막히면 null — 멈췄다가 다른 곳을 고른다.
 * 쉬러 갈 때는 포기하지 않는다: 가만히 선 동물은 비켜 주게 하고, 옆으로 돌아가고, 오래 막히면 통 앞 다른 자리로 바꾼다.
 */
export function stepDirection(motion: AnimalMotion, ux: number, uz: number, step: number, now: number): { x: number; z: number } | null {
  const visit = motion.visit;
  const reachAhead = visit ? step : Math.max(step, LOOK_AHEAD);
  const blocker = blockerAt(motion.x + ux * reachAhead, motion.z + uz * reachAhead, motion, motions.values());
  if (!blocker) {
    if (visit) visit.waitingSince = null;
    // 앞을 멀리 봤을 때 비었어도, 실제로 딛는 자리를 한 번 더 본다
    return blockerAt(motion.x + ux * step, motion.z + uz * step, motion, motions.values()) ? null : { x: ux, z: uz };
  }
  if (!visit) return null;

  if (blocker.radius > 0 && !blocker.target && !blocker.visit && !blocker.emote) {
    blocker.target = randomSpot(blocker);
    blocker.restUntil = 0;
  }
  visit.waitingSince ??= now;
  if (now - visit.waitingSince > VISIT_RETRY_SECONDS) {
    motion.visit = troughVisit(motion.radius);
    motion.target = motion.visit.spot;
    return null;
  }
  const boxes = [...TROUGH_BOXES, ...hiveBoxes()];
  for (const turn of [...DETOURS, ...DETOURS.map((angle) => -angle)]) {
    const angle = turn * visit.side;
    const x = ux * Math.cos(angle) - uz * Math.sin(angle);
    const z = ux * Math.sin(angle) + uz * Math.cos(angle);
    const nx = motion.x + x * step;
    const nz = motion.z + z * step;
    if (!insidePen(nx, nz, motion.radius) || blocked(nx, nz, motion.radius, boxes)) continue;
    if (!blockerAt(nx, nz, motion, motions.values())) {
      if (turn < 0) visit.side = visit.side === 1 ? -1 : 1;
      return { x, z };
    }
  }
  return null;
}

function insidePen(x: number, z: number, radius: number): boolean {
  const m = radius + WALL_GAP;
  return Math.abs(x - pen.center.x) <= pen.width / 2 - m && Math.abs(z - pen.center.z) <= pen.depth / 2 - m;
}

/** 자리 찾기 칸 수 (가로 · 세로) */
const GRID_X = 32;
const GRID_Z = 14;

/**
 * 우리에 막 들어온 동물의 자리를 정한다: 이미 있는 동물과 겹치면 가장 가까운 빈자리로 옮긴다.
 * 빈자리가 하나도 없으면 가장 덜 겹치는 자리. (그리기 전에 한 마리씩 차례로 부른다)
 */
export function settle(motion: AnimalMotion): void {
  if (clearance(motion.x, motion.z, motion, motions.values()) >= 0) return;
  const boxes = [...TROUGH_BOXES, ...hiveBoxes()];
  let best: { x: number; z: number } | null = null;
  let bestScore = -Infinity;
  for (let i = 0; i <= GRID_X; i += 1) {
    for (let j = 0; j <= GRID_Z; j += 1) {
      const spot = spotAt(i / GRID_X, j / GRID_Z, motion.radius);
      if (blocked(spot.x, spot.z, motion.radius, boxes) || inBox(spot.x, spot.z, TROUGH_FRONT, motion.radius)) continue;
      const room = clearance(spot.x, spot.z, motion, motions.values());
      // 빈자리끼리는 가까운 순, 겹치는 자리는 빈자리보다 늘 뒤로
      const score = room >= 0 ? -Math.hypot(spot.x - motion.x, spot.z - motion.z) : room - 1000;
      if (score > bestScore) {
        best = spot;
        bestScore = score;
      }
    }
  }
  if (best) Object.assign(motion, best);
}

/** 처음 자리는 저장된 spot(0~1)으로 정한다. 다시 들어와도 비슷한 곳에 있다 (겹치면 settle 이 옮긴다) */
export function startSpot(animal: AnimalInstance, index: number, radius: number): { x: number; z: number } {
  const spot = spotAt((animal.spot + index * 0.37) % 1, (index * 0.53 + 0.2) % 1, radius);
  const boxes = [...TROUGH_BOXES, ...hiveBoxes()];
  // 통 자리에 걸리면 가운데 쪽으로 옮긴다
  return blocked(spot.x, spot.z, radius, boxes) ? { x: pen.center.x + (index - 1.5) * 0.9, z: spot.z } : spot;
}
