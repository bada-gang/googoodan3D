/**
 * 마굿간 밤 미니 게임 '쥐를 쫓아라!' (저장되는 것): 최고 기록과 마지막으로 한 밤.
 * 밤마다 MOUSE_CHASE.playsPerNight 번까지 — 시작하는 순간 한 번 쓴 것으로 친다 (중간에 나가도 돌려주지 않는다).
 * 다 못 하고 아침이 되면 그 밤 기회는 끝 (밤 번호가 바뀌면 다시 0부터 센다).
 * 이번 시즌 내 최고 기록을 넘기면 랭킹 문서(data/leaderboard)에 넣는다 — 순위 안에 들 때만 실제로 쓴다.
 * 시즌: 선생님이 랭킹을 초기화하면 시즌이 바뀌고, 그때부터 "내 최고 기록"도 0 부터 다시 센다 (seasonBest).
 * 시즌 번호는 시작 화면을 열 때 랭킹 문서를 한 번 읽어 안다 (못 읽으면 지난번에 안 시즌으로).
 * 메달(가방, 팔면 1,000원)과 "최고 기록 달성!"은 전체 1등 기록을 새로 세웠을 때만 (사용자 요청) — 랭킹 문서에 넣어 봐야 알 수 있다.
 * 메달은 하룻밤에 한 번만 (사용자 요청: 일부러 기록을 조금씩 여러 번 넘겨 메달을 모으지 않게). 그 밤에 또 1등 기록을 세우면 "최고 기록 달성!"만.
 * 규칙 숫자는 config/mouseChase.
 * 랭킹 문서는 저장하지 않는 상태(mouseChaseBoard)로 들고 있어 결과 화면이 서버를 또 읽지 않게 한다.
 */
import { isNightNow, nightIndex } from '@/config/dayNight';
import { MOUSE_CHASE } from '@/config/mouseChase';
import { repositories } from '@/data';
import { boardSeason, type Leaderboard } from '@/data/leaderboard';
import type { MouseChaseRecord } from '@/types/game';
import type { GameSlice } from './types';

/**
 * 시험 서버(npm run dev:offline, 5174)에서는 밤마다 판 수 제한 없이 몇 번이든 할 수 있다 (사용자 요청 — 시험하기 편하게).
 * 서버가 막혀 이 기기 저장으로 내려간 실제 수업은 해당하지 않는다 (빌드 모드로만 가린다). 밤이어야 하는 것은 같다 (?daytime=night)
 */
const UNLIMITED_ON_TEST_SERVER = import.meta.env.MODE === 'offline';

export interface MouseChaseResult {
  /** 내 최고 기록을 넘겼는지 */
  newPersonalBest: boolean;
  /** 이번 판 전의 내 최고 기록 */
  previousBest: number;
}

export interface MouseChaseSlice {
  mouseChase: MouseChaseRecord;
  /** 이번 판 랭킹 문서 (저장하지 않는다, 전체 1~10등). 아직 안 읽었으면 null */
  mouseChaseBoard: Leaderboard | null;
  /** 새 기록을 랭킹 문서에 넣는 중 (끝나면 mouseChaseBoard 가 채워진다) */
  mouseChaseBoardPending: boolean;
  /** 이번 판에 전체 1등 기록을 새로 세웠는지. 랭킹에 넣는 중이면 null */
  mouseChaseTopRecord: boolean | null;
  /** 이번 판에 메달을 받았는지 (1등 기록이어도 이번 밤에 이미 받았으면 false) */
  mouseChaseMedal: boolean;
  /** 랭킹 문서 읽기 (시작 화면 · 결과 화면). force 가 아니면 이미 있거나 넣는 중일 때 다시 읽지 않는다 */
  loadMouseChaseBoard: (force?: boolean) => Promise<void>;
  /** 이번 시즌 내 최고 기록 (랭킹이 초기화되어 시즌이 바뀌었으면 0) */
  mouseChaseSeasonBest: () => number;
  /** 이번 밤에 시작한 판 수 (다른 밤이면 0) */
  mouseChasePlaysTonight: () => number;
  /** 지금 할 수 있는지: 밤이고, 이번 밤 기회가 남았다 */
  canChaseMouse: () => boolean;
  /** 이번 밤 기회를 하나 쓴 것으로 적는다. 못 하면 false */
  startMouseChase: () => boolean;
  /** 끝: 기록을 견주고 상금을 준다 */
  finishMouseChase: (score: number) => MouseChaseResult;
}

export const createMouseChaseSlice: GameSlice<MouseChaseSlice> = (set, get) => ({
  mouseChase: { best: 0, night: null },
  mouseChaseBoard: null,
  mouseChaseBoardPending: false,
  mouseChaseTopRecord: false,
  mouseChaseMedal: false,

  loadMouseChaseBoard: async (force = false) => {
    if (get().mouseChaseBoardPending || (!force && get().mouseChaseBoard)) return;
    set({ mouseChaseBoardPending: true });
    try {
      set({ mouseChaseBoard: await repositories().leaderboard.loadMouseChase() });
    } finally {
      set({ mouseChaseBoardPending: false });
    }
  },

  mouseChaseSeasonBest: () => {
    const record = get().mouseChase;
    const known = get().mouseChaseBoard;
    // 예전 저장(시즌 없음)은 시즌 0 의 기록이 best 와 같다
    const mySeason = record.season ?? 0;
    const mine = record.seasonBest ?? record.best;
    if (!known) return mine;
    return boardSeason(known) === mySeason ? mine : 0;
  },

  mouseChasePlaysTonight: () => {
    const { night, plays } = get().mouseChase;
    return night === nightIndex() ? (plays ?? 1) : 0;
  },

  canChaseMouse: () =>
    isNightNow() && (UNLIMITED_ON_TEST_SERVER || get().mouseChasePlaysTonight() < MOUSE_CHASE.playsPerNight),

  startMouseChase: () => {
    if (!get().canChaseMouse()) return false;
    // 랭킹 문서는 시작 화면에서 읽은 것을 그대로 둔다 (시즌 번호를 알아야 한다). 새 기록이면 넣을 때 새로 받는다
    const plays = get().mouseChasePlaysTonight() + 1;
    set((s) => ({
      mouseChase: { ...s.mouseChase, night: nightIndex(), plays },
      mouseChaseTopRecord: false,
      mouseChaseMedal: false,
    }));
    return true;
  },

  finishMouseChase: (score) => {
    const previousBest = get().mouseChaseSeasonBest();
    if (score <= previousBest) return { newPersonalBest: false, previousBest };
    const season = boardSeason(get().mouseChaseBoard ?? { top: [] });
    // best 는 처음부터의 최고 기록(남겨 둔다), seasonBest 는 이번 시즌 최고 기록
    set((s) => ({
      mouseChase: { ...s.mouseChase, best: Math.max(s.mouseChase.best, score), season, seasonBest: score },
    }));
    // 랭킹 문서에 넣는다 (순위 안에 들 때만 실제로 쓴다). 넣은 뒤의 랭킹을 그대로 결과 화면에 쓴다.
    // 실패해도 게임은 그대로 — 다음에 기록을 넘길 때 다시 넣는다
    const profile = get().profile;
    if (profile) {
      set({ mouseChaseBoardPending: true, mouseChaseTopRecord: null });
      repositories()
        .leaderboard.submitMouseChase({
          playerId: profile.id,
          name: profile.displayName,
          avatarId: profile.avatarId,
          classId: profile.classId ?? null,
          best: score,
        })
        .then(({ board, previousTop }) => {
          // 전체 1등 기록을 새로 세웠으면 메달 (팔면 MOUSE_CHASE.medalPrice 원). 단 하룻밤에 한 번만
          const topRecord = score > previousTop && board.top[0]?.playerId === profile.id;
          const night = nightIndex();
          const medal = topRecord && get().mouseChase.medalNight !== night;
          if (medal) {
            get().addItem('medal', 1);
            set((s) => ({ mouseChase: { ...s.mouseChase, medalNight: night } }));
          }
          // 그 사이에 선생님이 초기화했으면 넣은 기록은 새 시즌 것이다
          if (boardSeason(board) !== season) set((s) => ({ mouseChase: { ...s.mouseChase, season: boardSeason(board) } }));
          set({ mouseChaseBoard: board, mouseChaseTopRecord: topRecord, mouseChaseMedal: medal });
        })
        .catch((error: unknown) => {
          // 랭킹을 못 보면 1등인지 알 수 없다 — 메달 없음
          console.warn('[mouseChase] 랭킹 기록 저장 실패', error);
          set({ mouseChaseTopRecord: false });
        })
        .finally(() => set({ mouseChaseBoardPending: false }));
    }
    return { newPersonalBest: true, previousBest };
  },
});
