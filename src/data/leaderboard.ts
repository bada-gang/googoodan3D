/**
 * 랭킹 문서: 미니 게임 기록 1등부터 TOP 등까지만 문서 하나에 적어 둔다 (전체 랭킹 — 반을 나누지 않는다, 사용자 요청).
 *
 * 서버 읽기 · 쓰기를 아끼려고 (2026-11 사용자 요청): 학생 문서를 다 읽어 순위를 매기지 않는다.
 *  - 보기: 문서 하나만 읽는다
 *  - 쓰기: 내 최고 기록을 넘겼고, 그 기록이 1~TOP 등 안에 들 때만 고쳐 쓴다
 * 이름 · 얼굴은 기록을 세울 때의 것이다 (나중에 이름을 바꾸면 다음 기록 때 바뀐다).
 *
 * 시즌: 선생님 화면에서 랭킹을 초기화하면 시즌 번호가 1 오르고 랭킹이 빈다 (2026-11 사용자 요청).
 * 학생은 "이번 시즌 내 최고 기록"을 따로 적어 두어(types/game 의 MouseChaseRecord.season · seasonBest),
 * 새 시즌에는 0칸부터 다시 겨룬다 — 학생마다 저장을 고치지 않아도 된다.
 *
 * 끝난 시즌의 1~TOP 등은 따로 남긴다 (PastSeason, 지난 시즌 랭킹 보기). 기록이 없던 시즌은 남기지 않는다.
 * 시즌은 선생님이 직접 초기화할 때만 바뀐다. (2026-12 에 넣었던 "매주 월요일 자동 초기화"는 사용자 요청으로 뺐다)
 * 서버 저장은 data/firebase (트랜잭션: 읽고 고쳐 쓰기를 한 번에), 이 기기 저장은 data/local.
 */
import type { AvatarId } from '@/types/game';

/** 랭킹에 적는 등수 */
export const TOP = 10;

export interface BoardEntry {
  playerId: string;
  name: string;
  avatarId: AvatarId;
  classId: string | null;
  best: number;
}

export interface Leaderboard {
  /** 시즌 번호 (랭킹을 초기화할 때마다 1 오른다). 예전 문서에는 없다 — 0 */
  season?: number;
  /** 1등부터 TOP 등까지 (전체) */
  top: BoardEntry[];
  /** 예전(월요일 자동 초기화를 쓰던 때) 적어 둔 주. 지금은 쓰지 않는다 */
  weekStart?: string;
  /** 남겨 둔 지난 시즌 번호들 (오래된 것부터). 예전 문서에는 없다 */
  history?: number[];
}

/** 끝난 시즌의 랭킹 (문서 하나씩) */
export interface PastSeason {
  season: number;
  top: BoardEntry[];
  /** 예전(월요일 자동 초기화를 쓰던 때) 적어 둔 주. 지금은 쓰지 않는다 */
  weekStart?: string;
  /** 끝난 때 (ISO 시각) */
  endedAt: string;
}

/** 한국 시각 (UTC+9, 서머타임 없음) — 끝난 날을 보여 줄 때 */
const KST_OFFSET_MS = 9 * 3600_000;

/** 끝난 시즌을 남기는 문서 이름 (leaderboards3d/…) */
export function pastSeasonId(season: number): string {
  return `mouseChase_season_${season}`;
}

/** 가장 최근에 끝난(남겨 둔) 시즌 번호. 없으면 null */
export function lastPastSeason(board: Leaderboard): number | null {
  const list = board.history ?? [];
  return list.length > 0 ? list[list.length - 1] : null;
}

/**
 * 새 시즌을 시작한다 (선생님 화면의 [랭킹 초기화]): 시즌 번호 +1, 랭킹을 비우고, 기록이 있었으면 끝난 시즌으로 남긴다.
 */
export function startNewSeason(board: Leaderboard, now: number): { next: Leaderboard; archive: PastSeason | null } {
  const season = boardSeason(board);
  const top = board.top ?? [];
  const archive: PastSeason | null = top.length > 0 ? { season, top, endedAt: new Date(now).toISOString() } : null;
  const history = board.history ?? [];
  return { next: { season: season + 1, top: [], history: archive ? [...history, season] : history }, archive };
}

/** 이 랭킹의 시즌 번호 */
export function boardSeason(board: Leaderboard): number {
  return board.season ?? 0;
}

export function emptyLeaderboard(): Leaderboard {
  return { season: 0, top: [] };
}

/** 지금 1등 기록 (아무도 없으면 0) */
export function topBest(board: Leaderboard): number {
  return board.top?.[0]?.best ?? 0;
}

/** 넣은 결과: 넣은 뒤의 랭킹과, 넣기 전 1등 기록 (전체 1등 기록을 새로 세웠는지 가린다) */
export interface SubmitResult {
  board: Leaderboard;
  previousTop: number;
}

/** 새 기록을 넣는다. 순위가 바뀌었을 때만 changed (그때만 문서를 다시 쓴다) */
export function mergeEntry(board: Leaderboard, entry: BoardEntry): { board: Leaderboard; changed: boolean } {
  const list = board.top ?? [];
  const mine = list.find((e) => e.playerId === entry.playerId);
  if (mine && mine.best >= entry.best) return { board, changed: false };
  const next = [...list.filter((e) => e.playerId !== entry.playerId), entry]
    .sort((a, b) => b.best - a.best || a.name.localeCompare(b.name))
    .slice(0, TOP);
  const changed = next.some((e) => e.playerId === entry.playerId) || !!mine;
  // 시즌 번호 · 지난 시즌 목록은 그대로 두고 순위만 바꾼다
  return changed ? { board: { ...board, season: boardSeason(board), top: next }, changed: true } : { board, changed: false };
}

/**
 * 화면에 보이는 시즌 번호: 남겨 둔(기록이 있던) 시즌을 끝난 순서대로 1, 2, 3 … 지금 시즌은 그다음 번호 (2026-12 사용자 요청).
 * 문서의 시즌 번호(season)는 그대로 둔다 — 학생 저장의 "이번 시즌 내 최고 기록"이 이 번호로 시즌을 가린다.
 * 지난 시즌 남기기가 생기기 전에 초기화한 시즌 · 기록 없이 끝난 시즌은 세지 않는다.
 */
export function seasonLabel(board: Leaderboard, season: number): string {
  const history = board.history ?? [];
  const order = history.indexOf(season);
  return `시즌 ${order >= 0 ? order + 1 : history.length + 1}`;
}

/** 끝난 날 (한국 시각 "12월 13일"). 예전 자동 초기화로 월요일 0시에 끝난 시즌은 그 전날(일요일)로 보인다 */
export function endedDateLabel(past: PastSeason): string {
  const kst = new Date(new Date(past.endedAt).getTime() - 1 + KST_OFFSET_MS);
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}
