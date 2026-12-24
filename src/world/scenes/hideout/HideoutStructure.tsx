/**
 * 나만의 아지트 안 모양 (시안 A, 2026-12): 판자 바닥 · 세로 판자 벽 · 둥근 창 · 들보,
 * 방을 뚫고 자란 나무 줄기와 잎, 앞 난간과 그 너머의 잎, 줄사다리가 걸린 구멍. 모두 코드로 만든 모양이고, 그림은 창밖 풍경 한 장뿐이다.
 * 색만 다른 부품은 하나로 합쳐(props/coloredParts) 이 파일의 그리기는 바닥 · 벽 · 부품 · 창밖 풍경 = 4번이다.
 * 자리 숫자는 hideoutLayout.ts.
 */
import { useEffect, useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { BufferGeometry, Material } from 'three';
import { PALETTE } from '@/config/artTokens';
import { ASSETS } from '@/config/assets';
import { WindowView } from '../../props/WindowView';
import { coloredPartsGeometry, type Part } from '../../props/coloredParts';
import { mergedBoxGeometry } from '../../props/mergedBoxes';
import { ArtTexture } from '../../rendering/assets';
import { applyGroundShadow } from '../../rendering/groundShadow';
import {
  BACK_Z,
  COLORS,
  FRONT_EXTENSION,
  FRONT_Z,
  HALF_W,
  HATCH,
  RAIL_HEIGHT,
  ROOM,
  TRUNK,
  WALL_HEIGHT,
  WALL_THICKNESS,
  WINDOW,
} from './hideoutLayout';

type Press = (event: ThreeEvent<MouseEvent>) => void;
type Hover = (event: ThreeEvent<PointerEvent>) => void;

/** 바닥에 미리 구운 가구 그림자를 칠한다 */
function withBakedShadow(material: Material | null): void {
  if (material) applyGroundShadow(material);
}

export function Floor({ onClick, onPointerMove }: { onClick: Press; onPointerMove: Hover }): React.ReactElement {
  const depth = ROOM.depth + FRONT_EXTENSION;
  return (
    <mesh position-z={FRONT_EXTENSION / 2} rotation-x={-Math.PI / 2} onClick={onClick} onPointerMove={onPointerMove}>
      <planeGeometry args={[ROOM.width, depth]} />
      <ArtTexture assetKey={ASSETS.textures.floor} repeat={[ROOM.width / 2, depth / 2]}>
        {(map) => <meshStandardMaterial ref={withBakedShadow} map={map} color={COLORS.floor} roughness={0.95} />}
      </ArtTexture>
    </mesh>
  );
}

/** 벽 세 장. 판자 질감은 가로 줄이라 uv 를 눕혀 세로 판자로 쓴다 */
function wallGeometry(): BufferGeometry {
  const y = WALL_HEIGHT / 2;
  const side = ROOM.depth + FRONT_EXTENSION;
  const back = ROOM.width + WALL_THICKNESS;
  const wall = (x: number, z: number, length: number, rotationY = 0) => ({
    x,
    y,
    z,
    w: length,
    h: WALL_HEIGHT,
    d: WALL_THICKNESS,
    rotationY,
    uvRepeat: [length / 2, WALL_HEIGHT / 2] as [number, number],
  });
  const geometry = mergedBoxGeometry([
    wall(0, BACK_Z, back),
    wall(-HALF_W, FRONT_EXTENSION / 2, side, Math.PI / 2),
    wall(HALF_W, FRONT_EXTENSION / 2, side, -Math.PI / 2),
  ]);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return geometry;
}

/** 뒷벽을 누르면 onBackWall* 로 넘긴다 (시계 · 액자를 건다) */
export function Walls({ onBackWallClick, onBackWallMove }: { onBackWallClick: Press; onBackWallMove: Hover }): React.ReactElement {
  const geometry = useMemo(wallGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const onBackWall = (z: number) => z < BACK_Z + WALL_THICKNESS;
  return (
    <mesh
      geometry={geometry}
      onClick={(event) => onBackWall(event.point.z) && onBackWallClick(event)}
      onPointerMove={(event) => onBackWall(event.point.z) && onBackWallMove(event)}
    >
      <ArtTexture assetKey={ASSETS.textures.floor} repeat={[1, 1]}>
        {(map) => <meshStandardMaterial map={map} color={COLORS.wall} roughness={0.95} />}
      </ArtTexture>
    </mesh>
  );
}

/* ------------------------------ 합쳐 그리는 부품 ------------------------------ */

/** 기둥 · 들보 · 굽도리 · 둥근 창틀 */
function frameParts(): Part[] {
  const inX = HALF_W - WALL_THICKNESS / 2;
  const inZ = BACK_Z + WALL_THICKNESS / 2;
  const { beam: wood, beamDark: woodDark } = COLORS;
  const parts: Part[] = [];
  for (const side of [-1, 1]) {
    // 구석 기둥 · 앞 기둥
    parts.push({ from: [side * (inX - 0.08), 0, inZ + 0.08], to: [side * (inX - 0.08), WALL_HEIGHT, inZ + 0.08], radius: 0.13, color: wood });
    parts.push({ from: [side * (inX - 0.05), 0, FRONT_Z], to: [side * (inX - 0.05), WALL_HEIGHT, FRONT_Z], radius: 0.15, color: wood });
    // 옆벽 가로대 · 굽도리
    parts.push({ from: [side * inX, 1.7, inZ], to: [side * inX, 1.7, FRONT_Z], radius: 0.09, color: wood });
    parts.push({ at: [side * (inX - 0.03), 0.08, 0], size: [0.08, 0.16, ROOM.depth], color: woodDark });
  }
  parts.push({ at: [0, 0.08, inZ + 0.03], size: [ROOM.width, 0.16, 0.08], color: woodDark });

  const { x, y, size } = WINDOW;
  const r = size / 2;
  const wz = inZ + 0.05;
  parts.push({ ring: [x, y, wz], radius: r, tube: 0.1, color: woodDark });
  parts.push({ at: [x, y, wz], size: [0.08, size, 0.06], color: woodDark });
  parts.push({ at: [x, y, wz], size: [size, 0.08, 0.06], color: woodDark });
  return parts;
}

/** 앞 난간: 기둥 · 손잡이 가로대. 바깥은 나무 위라 걸어 나갈 수 없다 */
function railParts(): Part[] {
  const parts: Part[] = [];
  const posts = 5;
  for (let i = 1; i < posts; i++) {
    const x = -HALF_W + (ROOM.width * i) / posts;
    parts.push({ at: [x, RAIL_HEIGHT / 2, FRONT_Z + 0.1], size: [0.14, RAIL_HEIGHT, 0.14], color: COLORS.beam });
  }
  parts.push({ at: [0, RAIL_HEIGHT, FRONT_Z + 0.1], size: [ROOM.width, 0.1, 0.18], color: COLORS.rail });
  parts.push({ at: [0, RAIL_HEIGHT * 0.45, FRONT_Z + 0.1], size: [ROOM.width, 0.07, 0.08], color: COLORS.beam });
  return parts;
}

/** 나무 줄기 · 가지 · 잎 뭉치 */
function treeParts(): Part[] {
  const { x, z, radius: r } = TRUNK;
  const { bark, barkDark } = COLORS;
  const parts: Part[] = [
    { from: [x, 0, z], to: [x, 0.45, z], radius: r * 1.25, toRadius: r, color: barkDark, segments: 14 },
    { from: [x, 0.4, z], to: [x + 0.1, WALL_HEIGHT, z], radius: r * 1.02, toRadius: r * 0.72, color: bark, segments: 14 },
    // 왼쪽 · 앞쪽으로 뻗은 가지
    { from: [x - 0.2, 1.5, z + 0.1], to: [x - 1.7, 2.35, z + 0.15], radius: 0.2, toRadius: 0.08, color: bark },
    { from: [x + 0.2, 1.3, z + 0.3], to: [x + 0.7, 2.1, z + 2.1], radius: 0.2, toRadius: 0.08, color: bark },
  ];
  // 가지 끝 · 줄기 위쪽 · 난간 너머 (이 방이 나무 위에 있다는 것이 보이게)
  parts.push(...leafCluster(x - 1.75, 2.3, z + 0.25, 0.3));
  parts.push(...leafCluster(x + 0.6, 2.1, z + 2.0, 0.3));
  for (const lx of [-3.6, -2.5, -1.2, 0.1, 1.3, 2.6, 3.7]) {
    parts.push(...leafCluster(lx, -0.15 + 0.1 * Math.sin(lx * 5), FRONT_Z + 0.62, 0.36));
  }
  return parts;
}

/** 둥근 잎 뭉치: 세 가지 초록 공 다섯 개를 겹친다. 마당 아지트의 나무 모양과 같은 느낌 */
function leafCluster(x: number, y: number, z: number, size: number): Part[] {
  const [dark, mid, light] = COLORS.leaves;
  const ball = (dx: number, dy: number, dz: number, scale: number, color: string): Part => ({
    ball: [x + dx * size, y + dy * size, z + dz * size],
    radius: size * scale,
    color,
    segments: 10,
  });
  return [
    ball(0, 0, 0, 1, mid),
    ball(-0.95, -0.15, 0.1, 0.75, dark),
    ball(0.95, -0.1, 0.15, 0.78, dark),
    ball(-0.4, 0.55, 0.1, 0.7, light),
    ball(0.45, 0.35, 0.4, 0.65, mid),
  ];
}

/** 내려가는 구멍: 어두운 속 · 나무 테 · 걸쳐 놓은 줄사다리 */
function hatchParts(): Part[] {
  const { x, z, size } = HATCH;
  const half = size / 2;
  const { beam: wood, rail: woodLight, rope } = COLORS;
  const parts: Part[] = [
    { at: [x, 0.012, z], size: [size, 0.02, size], color: COLORS.hole },
    { at: [x, 0.06, z - half], size: [size + 0.24, 0.12, 0.14], color: wood },
    { at: [x, 0.06, z + half], size: [size + 0.24, 0.12, 0.14], color: wood },
    { at: [x - half, 0.06, z], size: [0.14, 0.12, size], color: wood },
    { at: [x + half, 0.06, z], size: [0.14, 0.12, size], color: wood },
  ];
  // 줄사다리는 뒤쪽 테에 걸려 구멍 속으로 내려간다 (속은 평평한 판이라 바닥에 눕혀 그린다)
  for (const side of [-0.22, 0.22]) {
    parts.push({ from: [x + side, 0.15, z - half - 0.05], to: [x + side, 0.05, z + half * 0.7], radius: 0.035, color: rope });
    parts.push({ ball: [x + side, 0.15, z - half], radius: 0.07, color: rope, segments: 8 });
  }
  for (const t of [0.2, 0.5, 0.8]) {
    const rz = z - half + size * 0.85 * t;
    parts.push({ from: [x - 0.24, 0.12 - 0.07 * t, rz], to: [x + 0.24, 0.12 - 0.07 * t, rz], radius: 0.04, color: woodLight });
  }
  return parts;
}

/** 움직이지 않는 부품 전부 한 덩어리 (그림자는 드리우지 않는다) */
export function Woodwork(): React.ReactElement {
  const geometry = useMemo(
    () => coloredPartsGeometry([...frameParts(), ...railParts(), ...treeParts(), ...hatchParts()]),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.88} />
    </mesh>
  );
}

export function RoundWindow(): React.ReactElement {
  return (
    <WindowView
      round
      assetKey={ASSETS.environment.hideoutWindow}
      width={WINDOW.size}
      height={WINDOW.size}
      position={[WINDOW.x, WINDOW.y, BACK_Z + WALL_THICKNESS / 2 + 0.03]}
      fallbackColor={PALETTE.windowLight}
    />
  );
}
