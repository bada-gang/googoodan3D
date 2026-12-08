/**
 * '영롱한' 수확물이 나왔을 때의 연출 (config/shiny). 열매 따기 · 생산물 받기가 함께 쓴다.
 *  - 반짝이(레벨업과 같은 입자)를 한 번 더 터뜨리고, 금빛 글자 · 안내("영롱한 X가 나왔어요!" · "특별한 X가 나왔어요!")를 띄운다
 *  - 축하 소리는 없다 (2026-12 사용자 요청) — 수확 소리만 그대로 난다
 */
import { PALETTE } from '@/config/artTokens';
import { josa } from '@/config/josa';
import { shinyKind } from '@/config/shiny';
import { floatText } from '../effects/effects';
import { spawnParticles } from '../effects/particles';
import type { ShinyBaseId } from '@/types/game';
import { toast } from './gameplay';

interface Point {
  x: number;
  y: number;
  z: number;
}

/**
 * @param at 반짝이를 터뜨릴 곳 (보통 수확 별과 같은 곳)
 * @param textAt 금빛 글자를 띄울 곳 (보통 수확 글자보다 조금 위)
 * @param base 보통 것의 id (열매면 "영롱한", 생산물이면 "특별한")
 * @param baseName 보통 것의 이름 (사과 · 달걀 …)
 */
export function celebrateShiny(at: Point, textAt: Point, base: ShinyBaseId, baseName: string): void {
  const name = shinyKind(base).prefix + baseName;
  // 24개는 너무 많았다 — 2/3 로 (2026-12 사용자 요청)
  spawnParticles('sparkle', at, 16);
  floatText({ x: textAt.x, y: textAt.y + 0.6, z: textAt.z }, `${name} +1`, PALETTE.gold);
  toast(`${josa(name, '이/가')} 나왔어요!`, 'reward');
}
