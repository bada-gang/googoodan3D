/** 동물: 들이기, 먹이 주기, 생산물 받기, 헛간에 넣고 빼기. */
import { produceAmount, ANIMAL_REST, BARN_CAPACITY } from '@/config/balance';
import { ANIMAL_SPECIES } from '@/config/catalog';
import { rollShiny, shinyIdOf } from '@/config/shiny';
import type { AnimalInstance, AnimalSpeciesId, ProduceId } from '@/types/game';
import type { GameSlice } from './types';

export interface ProduceResult {
  produce: ProduceId;
  /** 실제로 받은 개수. 세 번 틀리면 0 일 수 있다. */
  count: number;
  /** 이번으로 정해진 횟수를 채워 쉬기 시작했는지 (config/balance ANIMAL_REST) */
  rests: boolean;
  /** count 중 1개가 영롱한 생산물이었는지 (config/shiny) */
  shiny: boolean;
}

export interface AnimalSlice {
  animals: AnimalInstance[];

  /** 이 종류를 몇 마리 키우는지 */
  animalCount: (species: AnimalSpeciesId) => number;
  /** 우리에 더 들일 수 있는지 (종류마다 최대 마릿수 — catalog 의 maxCount) */
  canAddAnimal: (species: AnimalSpeciesId) => boolean;

  addAnimal: (species: AnimalSpeciesId) => AnimalInstance | null;
  feedAnimal: (animalId: string) => boolean;
  /** 헛간의 빈자리에 넣는다. 꽉 찼거나 옮길 수 없는 동물(꿀벌)이면 false */
  moveToBarn: (animalId: string) => boolean;
  /** 헛간에서 목장으로 내보낸다 */
  moveToPen: (animalId: string) => boolean;
  /** @param wrongAttempts 정답까지 틀린 횟수. 적을수록 많이 받는다. */
  collectProduce: (animalId: string, wrongAttempts?: number) => ProduceResult | null;
}

export const createAnimalSlice: GameSlice<AnimalSlice> = (set, get) => ({
  animals: [],

  animalCount: (species) => get().animals.filter((a) => a.species === species).length,

  canAddAnimal: (species) => get().animalCount(species) < ANIMAL_SPECIES[species].maxCount,

  addAnimal: (species) => {
    // 최대 마릿수를 넘기지 않는다. 제한이 생기기 전에 더 들인 동물은 그대로 둔다 (빼앗지 않는다)
    if (!get().canAddAnimal(species)) return null;
    const animal: AnimalInstance = {
      id: `animal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      species,
      care: 0,
      produceReady: false,
      spot: Math.random(),
    };
    set((s) => ({ animals: [...s.animals, animal] }));
    return animal;
  },

  moveToBarn: (animalId) => {
    const { animals } = get();
    const animal = animals.find((a) => a.id === animalId);
    if (!animal || animal.species === 'bee' || animal.barnSlot !== undefined) return false;
    const taken = new Set(animals.map((a) => a.barnSlot));
    const slot = Array.from({ length: BARN_CAPACITY }, (_, i) => i).find((i) => !taken.has(i));
    if (slot === undefined) return false;
    set({ animals: animals.map((a) => (a.id === animalId ? { ...a, barnSlot: slot } : a)) });
    return true;
  },

  moveToPen: (animalId) => {
    const { animals } = get();
    if (animals.find((a) => a.id === animalId)?.barnSlot === undefined) return false;
    // 자리 번호는 칸째로 뺀다. undefined 를 남기면 서버(Firestore)가 저장을 거부한다
    set({
      animals: animals.map((a) => {
        if (a.id !== animalId) return a;
        const { barnSlot: _left, ...rest } = a;
        return rest;
      }),
    });
    return true;
  },

  feedAnimal: (animalId) => {
    const animal = get().animals.find((a) => a.id === animalId);
    if (!animal || animal.produceReady) return false;
    // 쉬는 중에는 돌볼 수 없다 (ANIMAL_REST)
    if ((animal.restUntil ?? 0) > Date.now()) return false;
    // 먹이를 하나 쓴다. 없으면 줄 수 없다.
    if (!get().consumeItem('feed')) return false;
    const goal = ANIMAL_SPECIES[animal.species].careGoal;
    const care = animal.care + 1;
    set((s) => ({
      animals: s.animals.map((a) =>
        a.id === animalId
          ? { ...a, care: care >= goal ? 0 : care, produceReady: care >= goal }
          : a,
      ),
    }));
    return true;
  },

  collectProduce: (animalId, wrongAttempts = 0) => {
    const animal = get().animals.find((a) => a.id === animalId);
    if (!animal?.produceReady) return null;
    const produce = ANIMAL_SPECIES[animal.species].produceId;
    // 한 번에 맞힐수록 많이 받는다. (요청 6)
    const count = produceAmount(wrongAttempts);
    // 한 번에 맞히면 5% 확률로 그중 1개가 영롱한 생산물 (config/shiny)
    const shiny = rollShiny(wrongAttempts, count);
    if (count - shiny > 0) get().addItem(produce, count - shiny);
    if (shiny) get().addItem(shinyIdOf(produce), shiny);
    // 정해진 횟수만큼 받으면 잠시 쉰다 (ANIMAL_REST)
    const collects = (animal.collects ?? 0) + 1;
    const rests = collects >= ANIMAL_REST.collectsBeforeRest;
    set((s) => ({
      animals: s.animals.map((a) =>
        a.id === animalId
          ? {
              ...a,
              produceReady: false,
              collects: rests ? 0 : collects,
              // 쉬지 않을 때는 restUntil 을 건드리지 않는다. 예전에는 `restUntil: a.restUntil` 로 빈 값(undefined)을 넣어
              // 서버(Firestore)가 저장을 통째로 거부했고, 그 뒤로 그 수업 내내 이 기기에만 저장됐다 (2026-11 버그)
              ...(rests ? { restUntil: Date.now() + ANIMAL_REST.restMinutes * 60_000 } : {}),
            }
          : a,
      ),
    }));
    return { produce, count, rests, shiny: shiny > 0 };
  },
});
