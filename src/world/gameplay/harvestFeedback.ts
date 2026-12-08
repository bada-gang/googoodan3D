/**
 * 수확 연출: 열매 따기 · 생산물 받기가 함께 쓴다.
 *  - 얻은 것은 떠오르는 글자로만 알린다: "포도 +3"(밝은 주황) · 바로 윗줄 "영롱한 포도 +1"(금빛).
 *    "~개를 얻었어요" · "~가 나왔어요!" 안내는 띄우지 않는다 (2026-12 사용자 요청)
 *  - 영롱한 · 특별한 것(config/shiny)이 나오면 반짝이(레벨업과 같은 입자)를 한 번 더 터뜨린다. 축하 소리는 없다
 * 글자 자리는 화면 px 로 맞춘다: m 로 옮기면 화면 크기 · 거리에 따라 간격이 달라진다.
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

/** 수확 글자를 띄워 두는 시간 (ms). 다른 글자(1.1초)의 2배 (2026-12 사용자 요청) */
const HARVEST_TEXT_MS = 2200;
/** 수확 글자가 처음 뜨는 자리를 화면에서 이만큼(px, 태블릿 약 1cm) 내린다 (2026-12 사용자 요청) */
const DROP_PX = 40;
/** 영롱한 글자는 보통 수확 글자 바로 윗줄: 글자 한 줄 높이(px) */
const LINE_PX = 38;

/**
 * 수확 글자를 띄운다.
 * @param textAt 글자 기준점 (나무 위 · 동물 머리 위). 실제로는 DROP_PX 만큼 아래에 뜬다
 * @param name 보통 것의 이름 (사과 · 달걀 …)
 * @param plain 보통 것 개수 (0 이면 그 줄은 없다)
 * @param shiny 영롱한 · 특별한 것이 나왔으면 그 보통 것의 id (없으면 null)
 * @param sparkleAt 영롱한 것이 나왔을 때 반짝이를 터뜨릴 곳 (보통 수확 별과 같은 곳)
 */
export function showHarvest(
  textAt: Point,
  name: string,
  plain: number,
  shiny: ShinyBaseId | null,
  sparkleAt: Point,
): void {
  if (plain > 0) floatText(textAt, `${name} +${plain}`, PALETTE.harvestText, { liftPx: -DROP_PX, ms: HARVEST_TEXT_MS });
  if (!shiny) return;
  // 24개는 너무 많았다 — 2/3 로 (2026-12 사용자 요청)
  spawnParticles('sparkle', sparkleAt, 16);
  const shinyName = shinyKind(shiny).prefix + name;
  floatText(textAt, `${shinyName} +1`, PALETTE.gold, { liftPx: LINE_PX - DROP_PX, ms: HARVEST_TEXT_MS });
}
