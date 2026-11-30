/**
 * 오리 연못 위에 떠 있는 장난감 오리 두 마리 (2026-11 사용자 요청: 3D 변환한 오리가 조악해 코드로 단순하게).
 * 노란 타원 공 몸 · 양옆 날개 · 공 머리 · 주황 부리 · 까만 눈 · 작은 꼬리. 공 모양 부품을 한 모양으로 합쳐(props/coloredParts)
 * 두 마리를 그리기 1번에 그린다. 둥실거림은 그림 그리는 쪽(셰이더)에서 오리마다 박자를 달리해 위아래로만 흔든다
 * — 매 프레임 계산은 시각 숫자 하나를 넘기는 것뿐.
 * 연못 모델(furniture/duck_pond)에는 오리가 없다. 놓는 곳: gameplay/decorate (config/furniture3d 의 ducks)
 */
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float32BufferAttribute, Matrix4, MeshStandardMaterial, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { coloredPartsGeometry, type Part } from './coloredParts';

// 색은 장난감처럼 쨍하게 (2026-11 사용자 요청)
const YELLOW = '#ffd60a';
/** 날개: 몸보다 조금 진한 노랑 (2026-11 사용자 요청: 날개도 귀엽게) */
const WING = '#ffbe0b';
const BEAK = '#ff7b00';
const EYE = '#2b2420';

/** 오리 한 마리 (머리가 +x 쪽, 물에 닿는 배 아래가 y = 0) */
const DUCK: Part[] = [
  // 몸통: 덜 길쭉하게 · 더 매끈하게 (조각 18개) — 둥근 고무 오리처럼 (사용자 요청)
  { ball: [0, 0.18, 0], radius: 0.2, scale: [1.12, 0.92, 1], color: YELLOW, segments: 18 },
  // 양옆 날개: 납작한 타원을 몸 옆에 붙이고 꼬리 쪽을 살짝 들어 올린다
  { ball: [-0.03, 0.21, 0.18], radius: 0.11, scale: [1.25, 0.65, 0.38], rotation: [0.15, 0, 0.3], color: WING, segments: 14 },
  { ball: [-0.03, 0.21, -0.18], radius: 0.11, scale: [1.25, 0.65, 0.38], rotation: [-0.15, 0, 0.3], color: WING, segments: 14 },
  { ball: [-0.22, 0.28, 0], radius: 0.07, scale: [1.3, 0.8, 0.9], rotation: [0, 0, 0.9], color: YELLOW, segments: 10 },
  { ball: [0.13, 0.4, 0], radius: 0.13, color: YELLOW, segments: 16 },
  { ball: [0.26, 0.38, 0], radius: 0.06, scale: [1.5, 0.55, 1.1], color: BEAK, segments: 12 },
  { ball: [0.21, 0.45, 0.07], radius: 0.022, color: EYE, segments: 6 },
  { ball: [0.21, 0.45, -0.07], radius: 0.022, color: EYE, segments: 6 },
];

/** 오리 크기 배율 (2026-11 사용자 요청: 처음 크기의 50%) */
const DUCK_SCALE = 0.5;

/** 연못 안 두 자리: x · z (m), 머리 방향(라디안), 크기, 둥실 박자 */
const SPOTS = [
  { x: -0.3, z: 0.12, yaw: 0.5, scale: 1 * DUCK_SCALE, phase: 0 },
  { x: 0.36, z: -0.18, yaw: 2.4, scale: 0.85 * DUCK_SCALE, phase: 1.7 },
];

/** 둥실거림 시각 (모든 연못이 같이 쓴다) */
const time = { value: 0 };

let shared: { geometry: BufferGeometry; material: MeshStandardMaterial } | null = null;

function ducks(): { geometry: BufferGeometry; material: MeshStandardMaterial } {
  if (shared) return shared;
  const one = coloredPartsGeometry(DUCK);
  const pieces = SPOTS.map((spot) => {
    const g = one.clone();
    g.applyMatrix4(new Matrix4().makeRotationY(spot.yaw).premultiply(new Matrix4().makeScale(spot.scale, spot.scale, spot.scale)));
    g.applyMatrix4(new Matrix4().makeTranslation(spot.x, 0, spot.z));
    // 오리마다 다른 박자로 흔들리게 꼭짓점에 박자를 적는다
    const count = g.getAttribute('position').count;
    g.setAttribute('phase', new Float32BufferAttribute(new Float32Array(count).fill(spot.phase), 1));
    return g;
  });
  const geometry = mergeGeometries(pieces, false);
  one.dispose();
  for (const p of pieces) p.dispose();
  // 고무 장난감처럼 살짝 반질반질하게 (덜 거칠게 하면 색이 더 밝고 쨍해 보인다)
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDuckTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float phase;\nuniform float uDuckTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(uDuckTime * 2.2 + phase) * 0.012;');
  };
  shared = { geometry, material };
  return shared;
}

export function PondDucks({ y }: { y: number }): React.ReactElement {
  const { geometry, material } = useMemo(ducks, []);
  useFrame(() => {
    time.value = performance.now() / 1000;
  });
  // 모양 · 재질은 모든 연못이 같이 써서, 연못 하나를 치워도 지우지 않는다 (오리 두 마리라 작다)
  return <mesh geometry={geometry} material={material} position-y={y} castShadow={false} />;
}
