/**
 * 비밀 상자: 다가가서 열면 보물 창(ui/overlays/SecretBoxOverlay)이 뜨고, 그동안 뚜껑이 열려 있다.
 * 코드로 만든 나무 궤짝 (몸통 · 뚜껑 = 그리기 2번).
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { PALETTE } from '@/config/artTokens';
import { useUiStore } from '@/state/uiStore';
import { coloredPartsGeometry, type Part } from '../../props/coloredParts';
import { useInteractable } from '../../systems/interaction';
import { BOX, COLORS } from './hideoutLayout';

const { width: W, depth: D } = BOX;
const BODY_H = 0.42;
const LID_H = 0.16;
/** 뚜껑이 열리는 각도 (라디안) */
const OPEN = -1.15;

function bodyParts(): Part[] {
  const bands: Part[] = [-0.32, 0.32].map((x) => ({ at: [x, BODY_H / 2, 0], size: [0.09, BODY_H + 0.02, D + 0.03], color: PALETTE.goldShade }));
  return [
    { at: [0, BODY_H / 2, 0], size: [W, BODY_H, D], color: COLORS.beam },
    // 열었을 때 보이는 속
    { at: [0, BODY_H + 0.003, 0], size: [W - 0.12, 0.01, D - 0.12], color: COLORS.hole },
    ...bands,
  ];
}

/** 뚜껑. 뒤쪽 경첩이 원점 */
function lidParts(): Part[] {
  const z = D / 2;
  const bands: Part[] = [-0.32, 0.32].map((x) => ({ at: [x, LID_H / 2, z], size: [0.09, LID_H + 0.04, D + 0.07], color: PALETTE.goldShade }));
  return [
    { at: [0, LID_H / 2, z], size: [W + 0.05, LID_H, D + 0.05], color: COLORS.beamDark },
    ...bands,
    { at: [0, 0, D + 0.04], size: [0.16, 0.18, 0.05], color: PALETTE.gold },
  ];
}

export function SecretBox(): React.ReactElement {
  const lid = useRef<Group>(null);
  const body = useMemo(() => coloredPartsGeometry(bodyParts()), []);
  const top = useMemo(() => coloredPartsGeometry(lidParts()), []);
  useEffect(
    () => () => {
      body.dispose();
      top.dispose();
    },
    [body, top],
  );

  useInteractable({
    id: 'secret_box',
    position: () => BOX,
    range: 1.4,
    prompts: () => [{ id: 'open_box', label: '비밀 상자 열기', enabled: true }],
    onAction: () => useUiStore.getState().openOverlay('secretBox'),
  });

  useFrame((_, delta) => {
    if (!lid.current) return;
    const target = useUiStore.getState().overlay === 'secretBox' ? OPEN : 0;
    lid.current.rotation.x += (target - lid.current.rotation.x) * Math.min(1, delta * 9);
  });

  return (
    <group position={[BOX.x, 0, BOX.z]}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial vertexColors roughness={0.8} />
      </mesh>
      <group ref={lid} position={[0, BODY_H, -D / 2]}>
        <mesh geometry={top}>
          <meshStandardMaterial vertexColors roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}
