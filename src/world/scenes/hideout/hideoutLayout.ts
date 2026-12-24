/**
 * 나만의 아지트 안의 크기 · 자리 숫자. 모양은 HideoutStructure, 장면(걷기 · 꾸미기 · 드나들기)은 HideoutWorld.
 * 집(10 × 7m)보다 작고 아늑하게, 카메라도 그만큼 가깝다.
 */
import { Color } from 'three';

/** 방 크기 (m) */
export const ROOM = { width: 8, depth: 5.8 } as const;
export const HALF_W = ROOM.width / 2;
export const BACK_Z = -ROOM.depth / 2;
export const FRONT_Z = ROOM.depth / 2;
export const WALL_THICKNESS = 0.2;
/** 보이는 벽 높이 (벽 위로 바깥이 보이지 않게 넉넉히) */
export const WALL_HEIGHT = 5.6;
/** 옆벽 · 바닥은 난간 밑까지 조금 더 나간다 */
export const FRONT_EXTENSION = 0.2;

export const HIDEOUT_VIEW = { position: [0, 5.3, 7.4], target: [0, 0.45, 0] } as {
  position: [number, number, number];
  target: [number, number, number];
};

/** 뒷벽 왼쪽의 둥근 창 (지름) */
export const WINDOW = { x: -2.1, y: 1.15, size: 1.5 };
/** 바닥을 뚫고 올라온 나무 줄기 (뒤 오른쪽 구석) */
export const TRUNK = { x: 2.95, z: -2.05, radius: 0.72 };
/** 비밀 상자 (줄기 왼쪽 벽 앞) */
export const BOX = { x: 1.35, z: -2.3, width: 0.9, depth: 0.6 };
/** 내려가는 구멍 (바닥 오른쪽 앞) */
export const HATCH = { x: 2.9, z: 1.2, size: 1.15 };
/** 앞 난간 높이. 높으면 앞쪽 바닥의 물건을 가린다 */
export const RAIL_HEIGHT = 0.5;

/** 처음 서는 자리: 구멍 왼쪽 */
export const SPAWN = { x: HATCH.x - 1.3, z: HATCH.z, facing: 0 };

/** 가구를 놓을 수 있는 바닥 */
export const PLACE_BOUNDS = { minX: -HALF_W + 0.2, maxX: HALF_W - 0.2, minZ: BACK_Z + 0.2, maxZ: FRONT_Z - 0.2 };

export const HIDEOUT_SHADOW_BOUNDS = { minX: -HALF_W - 1, maxX: HALF_W + 1, minZ: BACK_Z - 1, maxZ: FRONT_Z + 1 };
export const HIDEOUT_SHADOW = { color: new Color('#2a1a10'), opacity: 0.42 };

/** 바닥 · 벽 색은 흰 바탕 판자 질감에 곱한다. 나머지는 단색 부품 */
export const COLORS = {
  floor: '#cf8748',
  wall: '#e3a468',
  beam: '#a9652f',
  beamDark: '#7d4722',
  rail: '#bd7a3f',
  bark: '#8f5a34',
  barkDark: '#74452a',
  rope: '#e3c27a',
  hole: '#3a2618',
  leaves: ['#5f9f35', '#74b63f', '#8cc94f'],
};
