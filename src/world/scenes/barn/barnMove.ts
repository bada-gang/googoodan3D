/** 헛간 문 앞의 '동물 옮기기' 버튼 (밖: yard/pen/AnimalPen, 안: BarnWorld). 옮길 동물이 있을 때만 뜬다 */
import type { InteractionPrompt } from '@/bridge/events';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import { audio } from '@/audio/sfx';

export const MOVE_ANIMALS = 'move_animals';

export function barnMovePrompts(): InteractionPrompt[] {
  const any = useGameStore.getState().animals.some((a) => a.species !== 'bee');
  return any ? [{ id: MOVE_ANIMALS, label: '동물 옮기기', enabled: true }] : [];
}

export function openBarnAnimals(): void {
  // 헛간 문은 문 소리만 내서(silentTap) 이 버튼의 딸깍은 여기서 낸다
  audio.play('tap');
  useUiStore.getState().openOverlay('barnAnimals');
}
