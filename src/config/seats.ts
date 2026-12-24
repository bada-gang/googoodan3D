/**
 * 앉거나 누울 수 있는 가구 (2026-12 사용자 요청: 침대 · 소파 · 의자 · 벤치 같은 쉬운 것만. 놀이터 기구는 아직 없다).
 * 재미로만 하는 일이라 돈 · 경험치 · 문제는 없다. 움직이는 부분은 world/gameplay/seating, 자세는 world/player/Player.
 *
 * 숫자는 가구 모델의 높이를 재서 맞춘 것이다 (m, 가구 가운데 기준. +z 가 가구 앞쪽).
 */
export interface Seat {
  pose: 'sit' | 'lie';
  /** 앉는 면(누우면 이불 위) 높이 */
  height: number;
  /** 엉덩이 자리의 앞뒤. 누우면 몸 가운데 자리 */
  z: number;
  /** 앉으면 앞뒤로 살짝 흔들린다 (흔들의자, world/props/Rocker) */
  rocks?: boolean;
}

export const SEATS: Record<string, Seat> = {
  bed_basic: { pose: 'lie', height: 0.54, z: 0 },
  bed_starlight: { pose: 'lie', height: 0.55, z: 0 },
  sofa_cozy: { pose: 'sit', height: 0.56, z: 0.26 },
  beanbag: { pose: 'sit', height: 0.32, z: 0.12 },
  rocking_chair: { pose: 'sit', height: 0.57, z: 0.06, rocks: true },
  chair_basic: { pose: 'sit', height: 0.47, z: 0.1 },
  bench_wood: { pose: 'sit', height: 0.43, z: 0.08 },
};
