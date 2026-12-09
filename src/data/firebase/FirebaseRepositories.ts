/**
 * Firestore 기반 저장소 구현. (명세 72 · Phase 8)
 *
 * 데이터 구조 — 한 학급이 하나의 프로젝트를 함께 쓴다.
 * 2D 판(googoodan)과 같은 Firebase 프로젝트를 쓰므로, 3D 판은 이름 끝에 3d 를 붙인 컬렉션에 따로 둔다.
 * 저장 데이터 모양이 달라서 섞이면 안 된다. 두 판의 학생 명단도 따로다.
 *
 *   classes3d/{classId}                 학급 이름 (여러 반이 같은 프로젝트를 쓴다)
 *   players3d/{playerId}                이름 · 캐릭터 · 반(classId) · 마지막 접속
 *   saves3d/{playerId}                  진행도 (돈 · 밭 · 동물 · 가방 · 집 · 마당)
 *   stats3d/{playerId}                  학습 통계 (문제별 정답률)
 *
 * 학생 계정이 없으므로 문서 키는 익명 UID 가 아니라 playerId 다.
 * 그래서 어느 태블릿에서 접속하든 이름만 고르면 이어서 할 수 있다.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Transaction,
} from 'firebase/firestore';
import { sortClasses, type AvatarId, type CharacterId, type ClassRoom, type GameSaveData, type PlayerProfile } from '@/types/game';
import type { LearningStats } from '@/types/learning';
import type {
  ClassRepository,
  GameStateRepository,
  LeaderboardRepository,
  LearningRepository,
  PlayerRepository,
  RepositoryBundle,
} from '../repositories';
import { firestore } from './app';
import { CLASSES, LEADERBOARDS, PLAYERS, SAVES, STATS } from './collections';
import {
  emptyLeaderboard,
  mergeEntry,
  pastSeasonId,
  rollover,
  startNewSeason,
  topBest,
  type BoardEntry,
  type Leaderboard,
  type PastSeason,
  type SubmitResult,
} from '../leaderboard';

function newPlayerId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `player_${Date.now().toString(36)}_${random}`;
}

export class FirebasePlayerRepository implements PlayerRepository {
  async listProfiles(classId?: string): Promise<PlayerProfile[]> {
    // 반을 주면 그 반 학생 문서만 서버에서 골라 읽는다 (Firestore 는 읽은 문서 수만큼 센다)
    const players = collection(firestore(), PLAYERS);
    const snapshot = await getDocs(classId ? query(players, where('classId', '==', classId)) : players);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }) as PlayerProfile)
      .sort((a, b) => (b.lastPlayedAt ?? '').localeCompare(a.lastPlayedAt ?? ''));
  }

  async getProfile(playerId: string): Promise<PlayerProfile | null> {
    const snapshot = await getDoc(doc(firestore(), PLAYERS, playerId));
    if (!snapshot.exists()) return null;
    return { id: snapshot.id, ...snapshot.data() } as PlayerProfile;
  }

  async createProfile(
    displayName: string,
    avatarId: AvatarId,
    characterId: CharacterId = 'boy',
    classId: string | null = null,
  ): Promise<PlayerProfile> {
    const now = new Date().toISOString();
    const profile: PlayerProfile = {
      id: newPlayerId(),
      displayName: displayName.trim(),
      avatarId,
      characterId,
      createdAt: now,
      lastPlayedAt: null,
      classId,
    };
    const { id, ...body } = profile;
    await setDoc(doc(firestore(), PLAYERS, id), body);
    return profile;
  }

  async updateLook(
    playerId: string,
    look: { avatarId?: AvatarId; characterId?: CharacterId },
  ): Promise<void> {
    // undefined 를 그대로 보내면 Firestore 가 거부한다. 채워진 것만 보낸다.
    const patch = Object.fromEntries(Object.entries(look).filter(([, v]) => v !== undefined));
    if (Object.keys(patch).length === 0) return;
    await updateDoc(doc(firestore(), PLAYERS, playerId), patch);
  }

  async rename(playerId: string, displayName: string): Promise<void> {
    await updateDoc(doc(firestore(), PLAYERS, playerId), { displayName: displayName.trim() });
  }

  async setClass(playerId: string, classId: string | null): Promise<void> {
    await updateDoc(doc(firestore(), PLAYERS, playerId), { classId });
  }


  async touchLastPlayed(playerId: string): Promise<void> {
    await updateDoc(doc(firestore(), PLAYERS, playerId), {
      lastPlayedAt: new Date().toISOString(),
    });
  }

  async deleteProfile(playerId: string): Promise<void> {
    const db = firestore();
    await Promise.all([
      deleteDoc(doc(db, PLAYERS, playerId)),
      deleteDoc(doc(db, SAVES, playerId)),
      deleteDoc(doc(db, STATS, playerId)),
    ]);
  }
}

export class FirebaseGameStateRepository implements GameStateRepository {
  async load(playerId: string): Promise<GameSaveData | null> {
    const snapshot = await getDoc(doc(firestore(), SAVES, playerId));
    return snapshot.exists() ? (snapshot.data() as GameSaveData) : null;
  }

  async save(playerId: string, data: GameSaveData): Promise<void> {
    // 오프라인이면 이 호출은 로컬 큐에 쌓였다가 연결되면 자동으로 올라간다.
    await setDoc(doc(firestore(), SAVES, playerId), data);
  }

  async reset(playerId: string): Promise<void> {
    await deleteDoc(doc(firestore(), SAVES, playerId));
  }
}

export class FirebaseLearningRepository implements LearningRepository {
  async loadStats(playerId: string): Promise<LearningStats | null> {
    const snapshot = await getDoc(doc(firestore(), STATS, playerId));
    return snapshot.exists() ? (snapshot.data() as LearningStats) : null;
  }

  async saveStats(playerId: string, stats: LearningStats): Promise<void> {
    await setDoc(doc(firestore(), STATS, playerId), stats);
  }

}

export class FirebaseClassRepository implements ClassRepository {
  async listClasses(): Promise<ClassRoom[]> {
    const snapshot = await getDocs(collection(firestore(), CLASSES));
    return sortClasses(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as ClassRoom));
  }

  async createClass(name: string, password: string | null): Promise<ClassRoom> {
    const room: ClassRoom = {
      id: `class_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      createdAt: new Date().toISOString(),
      password,
    };
    const { id, ...body } = room;
    await setDoc(doc(firestore(), CLASSES, id), body);
    return room;
  }

  async renameClass(classId: string, name: string): Promise<void> {
    await updateDoc(doc(firestore(), CLASSES, classId), { name: name.trim() });
  }

  async setClassPassword(classId: string, password: string | null): Promise<void> {
    await updateDoc(doc(firestore(), CLASSES, classId), { password });
  }

  async deleteClass(classId: string): Promise<void> {
    await deleteDoc(doc(firestore(), CLASSES, classId));
  }
}

/**
 * 랭킹 문서 하나 (leaderboards3d/mouseChase) + 끝난 시즌 문서 (leaderboards3d/mouseChase_season_N).
 * 기록은 트랜잭션으로 읽고 고쳐 써 두 학생이 동시에 써도 지워지지 않는다.
 * 주가 바뀌었으면 (월요일 0시) 읽을 때 · 기록을 넣을 때 새 시즌으로 바꾼다 (data/leaderboard 의 rollover).
 * 서버 쓰기는 한 주에 한 번(새 시즌) 더 늘 뿐이다.
 */
export class FirebaseLeaderboardRepository implements LeaderboardRepository {
  private ref() {
    return doc(firestore(), LEADERBOARDS, 'mouseChase');
  }

  private pastRef(season: number) {
    return doc(firestore(), LEADERBOARDS, pastSeasonId(season));
  }

  /**
   * 트랜잭션 안에서 지금 랭킹을 읽고 이번 주에 맞춘다 (쓰지는 않는다).
   * 주가 바뀌었으면 맞춘 랭킹(board)과 남길 지난 시즌(archive), 랭킹 문서를 다시 써야 하는지(dirty)를 돌려준다.
   * 같은 문서를 한 트랜잭션에서 두 번 쓰지 않도록, 쓰기는 부르는 쪽에서 한 번에 한다.
   */
  private async read(tx: Transaction): Promise<{ board: Leaderboard; archive: PastSeason | null; dirty: boolean }> {
    const snapshot = await tx.get(this.ref());
    const board = snapshot.exists() ? ({ ...emptyLeaderboard(), ...snapshot.data() } as Leaderboard) : emptyLeaderboard();
    const rolled = rollover(board, Date.now());
    return rolled ? { board: rolled.next, archive: rolled.archive, dirty: true } : { board, archive: null, dirty: false };
  }

  async loadMouseChase(): Promise<Leaderboard> {
    // 보통은 문서 하나만 읽는다. 이번 주가 아니면(한 주에 한 번) 트랜잭션으로 새 시즌을 연다
    const snapshot = await getDoc(this.ref());
    const board = snapshot.exists() ? ({ ...emptyLeaderboard(), ...snapshot.data() } as Leaderboard) : emptyLeaderboard();
    if (!rollover(board, Date.now())) return board;
    return runTransaction(firestore(), async (tx) => {
      const { board: next, archive, dirty } = await this.read(tx);
      if (archive) tx.set(this.pastRef(archive.season), archive);
      if (dirty) tx.set(this.ref(), next);
      return next;
    });
  }

  async loadMouseChaseSeason(season: number): Promise<PastSeason | null> {
    const snapshot = await getDoc(this.pastRef(season));
    return snapshot.exists() ? (snapshot.data() as PastSeason) : null;
  }

  async resetMouseChase(): Promise<void> {
    await runTransaction(firestore(), async (tx) => {
      const { board, archive: weekly } = await this.read(tx);
      const { next, archive } = startNewSeason(board, Date.now());
      if (weekly) tx.set(this.pastRef(weekly.season), weekly);
      if (archive) tx.set(this.pastRef(archive.season), archive);
      tx.set(this.ref(), next);
    });
  }

  async submitMouseChase(entry: BoardEntry): Promise<SubmitResult> {
    return runTransaction(firestore(), async (tx) => {
      const { board: current, archive, dirty } = await this.read(tx);
      const { board, changed } = mergeEntry(current, entry);
      if (archive) tx.set(this.pastRef(archive.season), archive);
      if (changed || dirty) tx.set(this.ref(), board);
      return { board, previousTop: topBest(current) };
    });
  }
}

export function createFirebaseRepositories(): RepositoryBundle {
  return {
    player: new FirebasePlayerRepository(),
    classes: new FirebaseClassRepository(),
    gameState: new FirebaseGameStateRepository(),
    learning: new FirebaseLearningRepository(),
    leaderboard: new FirebaseLeaderboardRepository(),
  };
}
