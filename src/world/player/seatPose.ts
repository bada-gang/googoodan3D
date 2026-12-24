/**
 * 앉고 눕는 자세의 숫자와, 가구 위로 폴짝 올라앉는 움직임. 자세를 뼈에 넣는 것은 Player.
 * 캐릭터마다 다리 길이가 달라서(공룡은 아주 짧다) 엉덩이 높이를 모델에서 재서 앉는 면에 맞춘다.
 */
import { Vector3, type Bone, type Group } from 'three';
import type { SeatState } from '../state/runtime';

/** 올라앉거나 내려오는 데 걸리는 시간 (초)과 그동안 폴짝 뛰는 높이 (m) */
const HOP_SECONDS = 0.3;
const HOP_HEIGHT = 0.22;

/** 앉기: 허벅지를 앞으로, 무릎은 조금만 굽힌다 (다리가 짧아 쭉 뻗어야 앉은 것처럼 보인다). 팔은 살짝 앞 */
export const SIT = { leg: -1.4, shin: 0.3, arm: -0.35, raise: 0.12 } as const;
/** 눕기: 등을 대고 머리는 침대 머리맡(뒤쪽)으로. 머리가 베개에 얹히게 조금 든다 */
export const LIE = { lean: -Math.PI / 2 + 0.14, arm: 0, raise: 0.35 } as const;

/** 엉덩이 뼈가 앉는 면보다 높은 정도 (엉덩이 살 두께) */
const BOTTOM = 0.07;
/** 누웠을 때 몸 가운데 축이 이불보다 높은 정도 (등 두께) */
const BACK = 0.12;
/** 누웠을 때 침대 가운데에서 발까지 (키 1.2m 의 절반보다 조금 짧게 — 머리가 베개에 온다) */
const HALF_BODY = 0.54;

/** 흔들의자: 기우는 각도 (라디안, 약 4도)와 한 번 오가는 시간 (초). 앉은 뒤 1초에 걸쳐 커진다 */
const ROCK_ANGLE = 0.07;
const ROCK_SECONDS = 2.8;

/** 지금 흔들의자가 기운 각도 (x 축, + 는 앞으로). 의자와 캐릭터가 같이 쓴다. 흔들의자가 아니면 0 */
export function rockAngle(seat: SeatState, changedAt: number): number {
  if (!seat.rocks) return 0;
  const t = (performance.now() - changedAt) / 1000 - HOP_SECONDS;
  if (t <= 0) return 0;
  return -Math.sin((t / ROCK_SECONDS) * Math.PI * 2) * ROCK_ANGLE * Math.min(1, t);
}

/** 캐릭터 발 기준 엉덩이(다리 뼈 시작) 높이 */
export function hipHeight(body: Group, leg: Bone): number {
  return body.worldToLocal(leg.getWorldPosition(new Vector3())).y;
}

/** 앉거나 누웠을 때 캐릭터 발 자리: 바닥에서의 높이와, 보는 방향으로 밀리는 거리 */
export function seatedRoot(seat: SeatState, hip: number, rock: number): { y: number; forward: number } {
  if (seat.pose === 'sit') {
    // 흔들의자는 바닥을 축으로 기운다: 몸도 그 축을 따라 앞뒤로 밀린다 (엉덩이 자리가 축 바로 위라 z 는 무시한다)
    const y = seat.height - hip + BOTTOM;
    return { y: y * Math.cos(rock), forward: y * Math.sin(rock) };
  }
  return { y: seat.height + BACK, forward: HALF_BODY };
}

/** 앉거나 일어난 뒤 지난 정도: ease 는 0 → 1, lift 는 그동안의 폴짝 높이. 다 끝났으면 null */
export function seatHop(changedAt: number): { ease: number; lift: number } | null {
  const k = (performance.now() - changedAt) / 1000 / HOP_SECONDS;
  if (changedAt === 0 || k >= 1) return null;
  return { ease: k * k * (3 - 2 * k), lift: Math.sin(k * Math.PI) * HOP_HEIGHT };
}
