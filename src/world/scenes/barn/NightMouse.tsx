/**
 * 밤에 마굿간에 들어온 쥐. 다가가 누르면 미니 게임 '쥐를 쫓아라!'가 열린다 (ui/overlays/mouseChase).
 * 밤이고 이번 밤에 아직 안 했을 때만 보인다 (state/game/mouseChaseSlice 의 canChaseMouse).
 * 쥐 그림 한 장을 카메라 쪽으로 기울인 판에 입혀 깡충거린다 (그리기 1번).
 */
import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { ASSETS } from '@/config/assets';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import { ArtTexture } from '../../rendering/assets';
import { useInteractable } from '../../systems/interaction';
import { BACK_Z } from './barnLayout';

/** 쥐 자리: 뒷벽 짚더미 옆 빈 바닥 */
const SPOT = { x: 1.0, z: BACK_Z + 1.4 };
/** 판 크기 (m) */
const SIZE = 0.6;
/** 고정 카메라(BARN_VIEW)를 바라보게 뒤로 젖히는 각도 */
const FACE_CAMERA = -0.69;
/** 밤이 되었는지 · 이미 했는지 다시 보는 간격 (ms) */
const CHECK_MS = 2000;

function useMouseAvailable(): boolean {
  const [available, setAvailable] = useState(() => useGameStore.getState().canChaseMouse());
  useEffect(() => {
    const id = window.setInterval(() => setAvailable(useGameStore.getState().canChaseMouse()), CHECK_MS);
    return () => window.clearInterval(id);
  }, []);
  // 게임을 시작하면(이번 밤을 쓰면) 바로 사라진다
  const night = useGameStore((s) => s.mouseChase.night);
  useEffect(() => setAvailable(useGameStore.getState().canChaseMouse()), [night]);
  return available;
}

export function NightMouse(): React.ReactElement | null {
  const available = useMouseAvailable();
  const body = useRef<Group>(null);

  useInteractable({
    id: 'barn_mouse',
    position: () => SPOT,
    range: 1.6,
    prompts: () =>
      useGameStore.getState().canChaseMouse() ? [{ id: 'chase', label: '쥐 쫓아내기', enabled: true, highlight: true }] : [],
    onAction: () => useUiStore.getState().openOverlay('mouseChase'),
  });

  useFrame(() => {
    if (!body.current) return;
    const t = performance.now() / 1000;
    // 깡충깡충, 가끔 좌우를 두리번
    body.current.position.y = Math.abs(Math.sin(t * 5)) * 0.08;
    body.current.scale.x = Math.sin(t * 0.8) > 0 ? 1 : -1;
  });

  if (!available) return null;
  return (
    <group position={[SPOT.x, 0, SPOT.z]}>
      <group ref={body}>
        <mesh position-y={SIZE / 2} rotation-x={FACE_CAMERA}>
          <planeGeometry args={[SIZE, SIZE]} />
          <ArtTexture assetKey={ASSETS.mouseChase.mouseRun}>
            {(map) => <meshBasicMaterial map={map} color={map ? '#ffffff' : '#9a9ca6'} transparent alphaTest={0.4} toneMapped={false} />}
          </ArtTexture>
        </mesh>
      </group>
    </group>
  );
}
