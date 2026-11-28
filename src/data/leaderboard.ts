/**
 * 랭킹 문서: 미니 게임 기록 1등부터 몇 등까지만 문서 하나에 적어 둔다.
 *
 * 서버 읽기 · 쓰기를 아끼려고 (2026-11 사용자 요청): 학생 문서를 다 읽어 순위를 매기지 않는다.
 *  - 보기: 문서 하나만 읽는다 (학교 1~SCHOOL_TOP 등 + 반마다 1~CLASS_TOP 등이 다 들어 있다)
 *  - 쓰기: 내 최고 기록을 넘겼고, 그 기록이 학교나 우리 반 순위 안에 들 때만 고쳐 쓴다
 * 이름 · 얼굴은 기록을 세울 때의 것이다 (나중에 이름을 바꾸면 다음 기록 때 바뀐다).
 * 서버 저장은 data/firebase (트랜잭션: 읽고 고쳐 쓰기를 한 번에), 이 기기 저장은 data/local.
 */
import type { AvatarId } from '@/types/game';

export const SCHOOL_TOP = 10;
export const CLASS_TOP = 5;
/** 반이 없는 학생은 이 열쇠로 묶는다 */
export const NO_CLASS = '_';

export interface BoardEntry {
  playerId: string;
  name: string;
  avatarId: AvatarId;
  classId: string | null;
  best: number;
}

export interface Leaderboard {
  school: BoardEntry[];
  /** 반 id → 그 반 1~CLASS_TOP 등 */
  classes: Record<string, BoardEntry[]>;
}

export function emptyLeaderboard(): Leaderboard {
  return { school: [], classes: {} };
}

function placeIn(list: BoardEntry[], entry: BoardEntry, size: number): { list: BoardEntry[]; changed: boolean } {
  const others = list.filter((e) => e.playerId !== entry.playerId);
  const mine = list.find((e) => e.playerId === entry.playerId);
  if (mine && mine.best >= entry.best) return { list, changed: false };
  const next = [...others, entry].sort((a, b) => b.best - a.best || a.name.localeCompare(b.name)).slice(0, size);
  const changed = next.some((e) => e.playerId === entry.playerId) || !!mine;
  return { list: next, changed };
}

/** 새 기록을 넣는다. 학교나 반 순위가 바뀌었을 때만 changed (그때만 문서를 다시 쓴다) */
export function mergeEntry(board: Leaderboard, entry: BoardEntry): { board: Leaderboard; changed: boolean } {
  const school = placeIn(board.school, entry, SCHOOL_TOP);
  const key = entry.classId ?? NO_CLASS;
  const cls = placeIn(board.classes[key] ?? [], entry, CLASS_TOP);
  if (!school.changed && !cls.changed) return { board, changed: false };
  return { board: { school: school.list, classes: { ...board.classes, [key]: cls.list } }, changed: true };
}
