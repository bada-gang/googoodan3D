/**
 * 밤이 되면 한 번 알려 준다: "마굿간에 쥐가 들어왔어요!" (이번 밤에 아직 쥐를 안 쫓았을 때만).
 * 화면에는 아무것도 그리지 않는다 — 알림(toast)만 띄운다.
 */
import { useEffect } from 'react';
import { nightIndex } from '@/config/dayNight';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';

const CHECK_MS = 3000;
/** 이번 밤에 이미 알렸는지 (장면을 오가도 한 번만) */
let noticedNight: number | null = null;

export function MouseChaseNotice(): null {
  useEffect(() => {
    const id = window.setInterval(() => {
      const store = useGameStore.getState();
      if (store.status !== 'ready' || !store.canChaseMouse()) return;
      const night = nightIndex();
      if (noticedNight === night) return;
      noticedNight = night;
      useUiStore.getState().pushToast({ text: '마굿간에 쥐가 들어왔어요! 마굿간에 가 보세요', tone: 'info' });
    }, CHECK_MS);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
