/**
 * 끝난 시즌 랭킹을 기기에 저장해 두고 다시 쓴다 (2026-12 사용자 요청).
 * 끝난 시즌은 바뀌지 않으니, 기기마다 시즌 하나를 서버에서 딱 한 번만 읽는다 (게임을 껐다 켜도).
 * 서버에 없었거나 읽지 못한 것은 저장하지 않는다 — 다음에 다시 읽어야 해서다.
 * 쓰는 곳: data/firebase 의 loadMouseChaseSeason (학생의 지난 시즌 창 · 선생님 화면이 함께 쓴다)
 */
import type { PastSeason } from '../leaderboard';
import { KEYS, readJson, writeJson } from './storage';

export async function cachedPastSeason(
  season: number,
  fetchSeason: () => Promise<PastSeason | null>,
): Promise<PastSeason | null> {
  const key = KEYS.pastSeason(season);
  const saved = readJson<PastSeason | null>(key, null);
  if (saved && Array.isArray(saved.top)) return saved;
  const past = await fetchSeason();
  if (past) writeJson(key, past);
  return past;
}
