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
  return changed ? { board: { season: boardSeason(board), top: next }, changed: true } : { board, changed: false };
}
