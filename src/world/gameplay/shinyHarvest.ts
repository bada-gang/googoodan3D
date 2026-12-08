/**
 * '영롱한' 수확물이 나왔을 때의 연출 (config/shiny). 열매 따기 · 생산물 받기가 함께 쓴다.
 *  - 반짝이(레벨업과 같은 입자)를 한 번 더 터뜨리고, 떠오르는 금빛 글자("영롱한 포도 +1" · "특별한 달걀 +1")를 띄운다
 *  - 안내(토스트)는 띄우지 않는다 — 수확은 떠오르는 글자만 (2026-12 사용자 요청)
 *  - 축하 소리는 없다 (2026-12 사용자 요청) — 수확 소리만 그대로 난다
 */
import { PALETTE } from '@/config/artTokens';
import { shinyKind } from '@/config/shiny';
import { floatText } from '../effects/effects';
import { spawnParticles } from '../effects/particles';
import type { ShinyBaseId } from '@/types/game';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** 수확 글자("포도 +3" · "영롱한 포도 +1")를 띄워 두는 시간 (ms). 다른 글자(1.1초)의 2배 (2026-12 사용자 요청) */
export const HARVEST_TEXT_MS = 2200;

/** 금빛 글자를 보통 수확 글자("포도 +3") 바로 윗줄에: 글자 한 줄 높이만큼(px) 위 (예전 0.6m 는 너무 멀었다) */
const LINE_ABOVE_PX = 38;

/**
 * @param at 반짝이를 터뜨릴 곳 (보통 수확 별과 같은 곳)
 * @param textAt 보통 수확 글자를 띄우는 곳 (금빛 글자는 그 바로 윗줄)
 * @param base 보통 것의 id (열매면 "영롱한", 생산물이면 "특별한")
 * @param baseName 보통 것의 이름 (사과 · 달걀 …)
 */
export function celebrateShiny(at: Point, textAt: Point, base: ShinyBaseId, baseName: string): void {
  const name = shinyKind(base).prefix + baseName;
  // 24개는 너무 많았다 — 2/3 로 (2026-12 사용자 요청)
  spawnParticles('sparkle', at, 16);
  floatText(textAt, `${name} +1`, PALETTE.gold, { liftPx: LINE_ABOVE_PX, ms: HARVEST_TEXT_MS });
}
