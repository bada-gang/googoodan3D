/**
 * 마굿간 밤 미니 게임 '쥐를 쫓아라!' (저장되는 것): 최고 기록과 마지막으로 한 밤.
 * 밤마다 한 번 — 시작하는 순간 그 밤은 쓴 것으로 친다 (중간에 나가도 다시 못 한다).
 * 최고 기록을 넘기면 상금을 주고, 반 랭킹용으로 이름 문서에도 기록을 적는다. 규칙 숫자는 config/mouseChase.
 */
import { isNightNow, nightIndex } from '@/config/dayNight';
import { MOUSE_CHASE } from '@/config/mouseChase';
import { repositories } from '@/data';
import type { MouseChaseRecord } from '@/types/game';
import type { GameSlice } from './types';

export interface MouseChaseResult {
  /** 최고 기록을 넘겼는지 */
  newRecord: boolean;
  /** 이번 판 전의 최고 기록 */
  previousBest: number;
  /** 받은 상금 (기록을 못 넘기면 0) */
  reward: number;
}

export interface MouseChaseSlice {
  mouseChase: MouseChaseRecord;
  /** 지금 할 수 있는지: 밤이고, 이번 밤에 아직 안 했다 */
  canChaseMouse: () => boolean;
  /** 이번 밤을 쓴 것으로 적는다. 못 하면 false */
  startMouseChase: () => boolean;
  /** 끝: 기록을 견주고 상금을 준다 */
  finishMouseChase: (score: number) => MouseChaseResult;
}

export const createMouseChaseSlice: GameSlice<MouseChaseSlice> = (set, get) => ({
  mouseChase: { best: 0, night: null },

  canChaseMouse: () => isNightNow() && get().mouseChase.night !== nightIndex(),

  startMouseChase: () => {
    if (!get().canChaseMouse()) return false;
    set((s) => ({ mouseChase: { ...s.mouseChase, night: nightIndex() } }));
    return true;
  },

  finishMouseChase: (score) => {
    const previousBest = get().mouseChase.best;
    if (score <= previousBest) return { newRecord: false, previousBest, reward: 0 };
    const reward = MOUSE_CHASE.recordReward;
    set((s) => ({
      mouseChase: { ...s.mouseChase, best: score },
      profile: s.profile ? { ...s.profile, mouseChaseBest: score } : s.profile,
    }));
    get().addMoney(reward);
    // 반 랭킹은 이름 문서에서 읽는다. 실패해도 게임은 그대로 (다음에 기록을 넘길 때 다시 적힌다)
    const profile = get().profile;
    if (profile) {
      void repositories()
        .player.setMouseChaseBest(profile.id, score)
        .catch((error) => console.warn('[mouseChase] 랭킹 기록 저장 실패', error));
    }
    return { newRecord: true, previousBest, reward };
  },
});
