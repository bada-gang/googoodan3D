/**
 * '영롱한' 수확물 (2026-12 사용자 요청).
 * 나무 열매 · 가축 생산물을 받을 때 문제를 한 번에 맞히면 5% 확률로 그중 1개가 "영롱한 X"(열매) · "특별한 X"(생산물)가 된다.
 *  - 값은 열매 5배 · 생산물 4배 (config/catalog SELL_PRICE)
 *  - 새 그림은 없다: 보통 것의 그림에 레어템 금빛 효과(ui/common/RareIcon)를 씌운다 (config/rare)
 *  - 가방 · 농장 가게에서 보통 것과 따로 쌓이고 따로 판다. 도감 · 축하 소리는 없다
 * 쓰는 곳: state/game/farmSlice (열매 따기), state/game/animalSlice (생산물 받기)
 */
import type { FruitId, ProduceId, ShinyBaseId, ShinyId } from '@/types/game';

export const SHINY = {
  /** 한 번에 맞혔을 때 영롱한(특별한) 것이 나올 확률 */
  chance: 0.05,
  /** 나무 열매: "영롱한 사과", 값 = 보통 것 × 5 */
  fruit: { prefix: '영롱한 ', priceMultiplier: 5 },
  /** 가축 생산물: "특별한 달걀", 값 = 보통 것 × 4 (2026-12 사용자 요청) */
  produce: { prefix: '특별한 ', priceMultiplier: 4 },
} as const;

const PRODUCE_BASES: readonly string[] = ['egg', 'goatMilk', 'wool', 'milk', 'honey'] satisfies ProduceId[];

/** 열매인지 생산물인지에 따라 이름 앞말 · 값 배수 */
export function shinyKind(base: ShinyBaseId): { prefix: string; priceMultiplier: number } {
  return PRODUCE_BASES.includes(base) ? SHINY.produce : SHINY.fruit;
}

/** 영롱한 것이 나올 수 있는 것 (가게 · 가방에 놓이는 순서) */
export const SHINY_BASES: ShinyBaseId[] = [
  'apple',
  'orange',
  'peach',
  'cherry',
  'grape',
  'persimmon',
  'banana',
  'blueberry',
  'tangerine',
  'kiwi',
  'chestnut',
  'dragonfruit',
  'egg',
  'goatMilk',
  'wool',
  'milk',
  'honey',
] satisfies (FruitId | ProduceId)[];

const PREFIX = 'shiny_';

export function shinyIdOf(base: ShinyBaseId): ShinyId {
  return `${PREFIX}${base}`;
}

export function isShinyId(id: string): id is ShinyId {
  return id.startsWith(PREFIX) && (SHINY_BASES as string[]).includes(id.slice(PREFIX.length));
}

/** 영롱한 것 → 보통 것 (그림을 함께 쓴다). 영롱한 것이 아니면 null */
export function baseOfShiny(id: string): ShinyBaseId | null {
  return isShinyId(id) ? (id.slice(PREFIX.length) as ShinyBaseId) : null;
}

/** 개발용 ?dev-shiny: 한 번에 맞히면 언제나 영롱한 것이 나온다 (world/debug/devSetup — 오프라인 시험용) */
export const SHINY_TEST = { always: false };

/**
 * 받을 count 개 중 몇 개가 영롱한 것인지 (0 또는 1).
 * 한 번에 맞혔을 때(wrongAttempts 0)만 SHINY.chance 확률로 1개
 */
export function rollShiny(wrongAttempts: number, count: number): 0 | 1 {
  if (wrongAttempts !== 0 || count < 1) return 0;
  return SHINY_TEST.always || Math.random() < SHINY.chance ? 1 : 0;
}
