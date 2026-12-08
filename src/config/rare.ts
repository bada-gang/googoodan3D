/**
 * 레어템: 도감 · 가방 · 가게 · 잡은 카드에서 금빛으로 빛나는 효과를 준다 (ui/common/RareIcon).
 *  - 전설 물고기 (config/fishing)
 *  - 영롱한 수확물 (config/shiny)
 */
import { isLegendFish } from './fishing';
import { isShinyId } from './shiny';

export function isRare(id: string): boolean {
  return isLegendFish(id) || isShinyId(id);
}
