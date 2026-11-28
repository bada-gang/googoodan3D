/**
 * 마굿간 쥐 쫓기('쥐를 쫓아라!')를 지금 할 수 있는지 — 밤이고 이번 밤에 아직 안 했다 (state/game/mouseChaseSlice).
 * 밤은 벽시계로 바뀌므로 몇 초마다 다시 본다. 마당의 말풍선(yard/pen/BarnMouseBubble)과 마굿간의 쥐(barn/NightMouse)가 쓴다.
 */
import { useEffect, useState } from 'react';
import { useGameStore } from '@/state/gameStore';

const CHECK_MS = 2000;

export function useMouseChaseAvailable(): boolean {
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
