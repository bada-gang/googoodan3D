/**
 * 밤에 마굿간에 들어온 쥐. 다가가 누르면 미니 게임 '쥐를 쫓아라!'가 열린다 (ui/overlays/mouseChase).
 * 밤이고 이번 밤 기회(5번)가 남았을 때만 보인다 (state/game/mouseChaseSlice 의 canChaseMouse).
 * 쥐 그림 한 장을 카메라 쪽으로 기울인 판에 입혀 깡충거린다 (그리기 1번). 위에 "찍찍.." 말풍선 (그리기 1번).
 * 발밑에 작은 동그란 그림자 (player/BlobShadow, 그리기 1번 — 사용자 요청).
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { ASSETS } from '@/config/assets';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import { ArtTexture } from '../../rendering/assets';
import { useInteractable } from '../../systems/interaction';
import { useMouseChaseAvailable } from '../../gameplay/useMouseChaseAvailable';
import { SpeechBubble } from '../../props/SpeechBubble';
import { BlobShadow } from '../../player/BlobShadow';
import { BACK_Z } from './barnLayout';

/** 쥐 자리: 뒷벽 짚더미 옆 빈 바닥 */
const SPOT = { x: 1.0, z: BACK_Z + 1.4 };
/** 판 크기 (m) */
const SIZE = 0.6;
/** 발밑 그림자 지름 (m) — 쥐 몸통 크기쯤 */
const SHADOW_SIZE = 0.42;
/** 고정 카메라(BARN_VIEW)를 바라보게 뒤로 젖히는 각도 */
const FACE_CAMERA = -0.69;

export function NightMouse(): React.ReactElement | null {
  const available = useMouseChaseAvailable();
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
      {/* 발밑 그림자 (깡충거려도 바닥에 그대로) */}
      <BlobShadow size={SHADOW_SIZE} />
      <group ref={body}>
        <mesh position-y={SIZE / 2} rotation-x={FACE_CAMERA}>
          <planeGeometry args={[SIZE, SIZE]} />
          <ArtTexture assetKey={ASSETS.mouseChase.mouseRun}>
            {(map) => <meshBasicMaterial map={map} color={map ? '#ffffff' : '#9a9ca6'} transparent alphaTest={0.4} toneMapped={false} />}
          </ArtTexture>
        </mesh>
      </group>
      {/* 쥐 위 말풍선 "찍찍.." (깡충거림과 따로 살짝 떠다닌다, props/SpeechBubble) */}
      <SpeechBubble text="찍찍.." position={[0, SIZE + 0.6, 0]} width={1.4} />
    </group>
  );
}
