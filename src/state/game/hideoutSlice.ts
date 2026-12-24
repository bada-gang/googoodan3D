/**
 * 나만의 아지트의 비밀 상자: 보물(config/rare 의 isTreasure)을 가방에서 옮겨 두고, 다시 꺼낸다.
 * 상자에 있는 것은 가방에 없으므로 가게에서 팔리지 않는다. 돈 · 경험치는 생기지 않는다.
 * 아지트 안에 놓은 가구(hideout.placed)는 decorateSlice 가 맡는다.
 */
import { isTreasure } from '@/config/rare';
import type { GameSlice } from './types';

export interface HideoutSlice {
  /** 가방 → 상자 하나. 보물이 아니거나 가방에 없으면 false */
  putInBox: (itemId: string) => boolean;
  /** 상자 → 가방 하나 */
  takeFromBox: (itemId: string) => boolean;
}

export const createHideoutSlice: GameSlice<HideoutSlice> = (set, get) => ({
  putInBox: (itemId) => {
    if (!isTreasure(itemId) || !get().consumeItem(itemId)) return false;
    set((s) => ({
      hideout: { ...s.hideout, box: { ...s.hideout.box, [itemId]: (s.hideout.box[itemId] ?? 0) + 1 } },
    }));
    return true;
  },

  takeFromBox: (itemId) => {
    const have = get().hideout.box[itemId] ?? 0;
    if (have <= 0) return false;
    const box = { ...get().hideout.box };
    // 0 이 되면 칸을 지운다 (undefined 를 넣으면 서버 저장이 거절한다)
    if (have > 1) box[itemId] = have - 1;
    else delete box[itemId];
    set((s) => ({ hideout: { ...s.hideout, box } }));
    get().addItem(itemId);
    return true;
  },
});
