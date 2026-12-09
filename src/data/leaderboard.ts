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
 * 매주 월요일 0시(한국 시각)에 저절로 새 시즌이 된다 (2026-12 사용자 요청). 서버 프로그램이 없으니
 * 새 주에 처음 랭킹을 여는 사람(학생 · 선생님)의 기기가 바꾼다 (rollover — 트랜잭션이라 한 번만 바뀐다).
 * 단, 그 시즌에 기록을 남긴 사람이 MIN_PLAYERS_TO_ROLL 명보다 적으면 넘기지 않고 다음 주까지 이어 간다 (2026-12 사용자 요청).
 * 끝난 시즌의 1~TOP 등은 따로 남긴다 (PastSeason, 지난 시즌 랭킹 보기). 기록이 없던 시즌은 남기지 않는다.
 *  - 기기 시계가 틀리면 그 기기가 일찍 바꿀 수 있다. 태블릿 시계는 보통 자동으로 맞으니 그대로 둔다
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
  /** 이 시즌이 시작된 주의 월요일 (한국 시각 YYYY-MM-DD). 예전 문서에는 없다 — 처음 열 때 적는다 */
  weekStart?: string;
  /** 남겨 둔 지난 시즌 번호들 (오래된 것부터). 예전 문서에는 없다 */
  history?: number[];
}

/** 끝난 시즌의 랭킹 (문서 하나씩) */
export interface PastSeason {
  season: number;
  top: BoardEntry[];
  /** 그 시즌이 시작된 주의 월요일 (모르면 없다) */
  weekStart?: string;
  /** 끝난 때 (ISO 시각) */
  endedAt: string;
}

/** 월요일 자동 초기화는 랭킹에 이만큼(명) 이상 있을 때만. 적으면 같은 시즌을 다음 주까지 이어 간다 (선생님 초기화는 언제든) */
export const MIN_PLAYERS_TO_ROLL = 5;

/** 새 시즌이 시작되는 때: 매주 월요일 0시, 한국 시각 (UTC+9, 서머타임 없음) */
const KST_OFFSET_MS = 9 * 3600_000;

/** 이 시각이 든 주의 월요일 (한국 시각 YYYY-MM-DD) */
export function weekStartOf(now: number): string {
  const kst = new Date(now + KST_OFFSET_MS);
  const sinceMonday = (kst.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - sinceMonday));
  return monday.toISOString().slice(0, 10);
}

/** 그 주 다음 월요일 (YYYY-MM-DD) */
function nextMonday(weekStart: string): string {
  return new Date(Date.parse(`${weekStart}T00:00:00Z`) + 7 * 86400_000).toISOString().slice(0, 10);
}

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
 * 새 시즌을 시작한다: 시즌 번호 +1, 랭킹을 비우고, 기록이 있었으면 끝난 시즌으로 남긴다.
 * 선생님 화면의 [랭킹 초기화]와 매주 월요일 자동 초기화가 함께 쓴다.
 */
export function startNewSeason(
  board: Leaderboard,
  now: number,
  /** 끝난 때. 자동 초기화는 그 주가 끝난 월요일 0시, 선생님 초기화는 지금 */
  endedAt: number = now,
): { next: Leaderboard; archive: PastSeason | null } {
  const season = boardSeason(board);
  const top = board.top ?? [];
  const archive: PastSeason | null =
    top.length > 0
      ? { season, top, endedAt: new Date(endedAt).toISOString(), ...(board.weekStart ? { weekStart: board.weekStart } : {}) }
      : null;
  const history = board.history ?? [];
  return {
    next: { season: season + 1, top: [], weekStart: weekStartOf(now), history: archive ? [...history, season] : history },
    archive,
  };
}

/**
 * 랭킹을 이번 주에 맞춘다. 바꿀 것이 없으면 null.
 *  - 주가 바뀌었으면 새 시즌 (지난 시즌은 archive 로 남긴다)
 *  - 주가 바뀌었어도 기록한 사람이 MIN_PLAYERS_TO_ROLL 명보다 적으면 시즌은 그대로, 이번 주만 적는다
 *    (이번 주를 적어 두어야 주 중간에 5명이 차도 그 자리에서 넘어가지 않고 다음 월요일에 넘어간다)
 *  - 예전 문서(weekStart 없음)는 지금 시즌을 그대로 두고 이번 주만 적는다 (배포하자마자 랭킹이 지워지지 않게)
 *  - 시계가 거꾸로 간 기기(지난주로 보이는 기기)는 아무것도 바꾸지 않는다
 */
export function rollover(board: Leaderboard, now: number): { next: Leaderboard; archive: PastSeason | null } | null {
  const week = weekStartOf(now);
  if (!board.weekStart) return { next: { ...board, weekStart: week }, archive: null };
  if (week <= board.weekStart) return null;
  if ((board.top ?? []).length < MIN_PLAYERS_TO_ROLL) return { next: { ...board, weekStart: week }, archive: null };
  // 그 시즌은 다음 월요일 0시에 끝났다 (새 주에 처음 연 때가 아니라)
  const boundary = Date.parse(`${nextMonday(board.weekStart)}T00:00:00+09:00`);
  return startNewSeason(board, now, boundary);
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
  // 시즌 번호 · 이번 주 · 지난 시즌 목록은 그대로 두고 순위만 바꾼다
  return changed ? { board: { ...board, season: boardSeason(board), top: next }, changed: true } : { board, changed: false };
}

/** 화면에 보이는 시즌 번호 (문서의 시즌 번호는 0 부터, 화면은 1 부터) */
export function seasonLabel(season: number): string {
  return `시즌 ${season + 1}`;
}

/** 끝난 날 (한국 시각 "12월 13일"). 월요일 0시에 끝났으면 그 전날(일요일)로 보인다 */
export function endedDateLabel(past: PastSeason): string {
  const kst = new Date(new Date(past.endedAt).getTime() - 1 + KST_OFFSET_MS);
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}
