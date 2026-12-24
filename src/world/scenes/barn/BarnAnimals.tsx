/**
 * 헛간에 넣은 동물들 (2026-12 사용자 요청: 목장이 꽉 차면 걷기 · 먹이 주기가 어려워서).
 * 우리의 동물과 같은 부품(yard/pen/Animal)이라 먹이 주기 · 생산물 받기 · 휴식이 똑같다.
 * 다만 정해진 자리(barnLayout 의 ANIMAL_SPOTS)에 서 있고 돌아다니지 않는다 — 통로가 막히지 않고 고르기 쉽게.
 * 실내에는 해 그림자가 없어 발밑 동그란 그림자를 단다.
 * 넣고 빼기는 ui/overlays/BarnAnimalsOverlay, 자리 번호는 state/game/animalSlice 의 barnSlot.
 */
import { useGameStore } from '@/state/gameStore';
import { Animal } from '../yard/pen/Animal';
import { ANIMAL_SPOTS } from './barnLayout';

export function BarnAnimals(): React.ReactElement {
  const animals = useGameStore((s) => s.animals);
  return (
    <>
      {animals.map((animal, index) => {
        const spot = animal.barnSlot === undefined ? undefined : ANIMAL_SPOTS[animal.barnSlot];
        return spot && <Animal key={animal.id} animal={animal} index={index} stall={spot} />;
      })}
    </>
  );
}
