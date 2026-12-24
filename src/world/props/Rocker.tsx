/**
 * 흔들의자: 누가 앉아 있으면 바닥을 축으로 살짝 앞뒤로 흔들린다 (config/seats 의 rocks).
 * 앉은 캐릭터도 같은 각도(player/seatPose 의 rockAngle)로 움직여 함께 흔들린다. 일어나면 천천히 멈춘다.
 * swaying 표시: 미리 구운 그림자가 흔들릴 때마다 다시 굽지 않게 한다 (rendering/bakedShadows).
 */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { rockAngle } from '../player/seatPose';
import { player } from '../state/runtime';

/** 일어난 뒤 제자리로 돌아가는 빠르기 */
const SETTLE = 4;

export function Rocker({ seatId, children }: { seatId: string; children: ReactNode }): React.ReactElement {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    if (player.seat?.id === seatId) group.current.rotation.x = rockAngle(player.seat, player.seatChangedAt);
    else group.current.rotation.x *= Math.exp(-SETTLE * delta);
  });
  return (
    <group ref={group} userData={{ swaying: true }}>
      {children}
    </group>
  );
}
