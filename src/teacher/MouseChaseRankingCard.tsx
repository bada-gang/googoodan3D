/**
 * 선생님 화면: 미니 게임 '쥐를 쫓아라!' 전체 랭킹 보기 · 초기화 · 지난 시즌 보기 (2026-11 · 12 사용자 요청).
 * 랭킹은 반을 나누지 않는 문서 하나다 (data/leaderboard). 초기화하면 시즌이 바뀌고,
 * 학생들의 "내 최고 기록"도 새 시즌에서는 0칸부터 다시 센다 (state/game/mouseChaseSlice 의 seasonBest).
 * 시즌은 여기 [랭킹 초기화]로만 바뀐다 (월요일 자동 초기화는 사용자 요청으로 뺐다). 끝난 시즌은 모두 남겨 두고 여기서 골라 본다.
 */
import { useCallback, useEffect, useState } from 'react';
import { repositories } from '@/data';
import {
  TOP,
  boardSeason,
  endedDateLabel,
  seasonLabel,
  type BoardEntry,
  type Leaderboard,
  type PastSeason,
} from '@/data/leaderboard';
import { Button, Card, EmptyNote } from './ui';

export function MouseChaseRankingCard(): React.ReactElement {
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setBoard(await repositories().leaderboard.loadMouseChase());
      setError('');
    } catch (e) {
      console.error('[teacher] 쥐를 쫓아라! 랭킹을 불러오지 못했다', e);
      setError('랭킹을 불러오지 못했어요.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = async () => {
    const ok = window.confirm(
      '쥐를 쫓아라! 전체 랭킹을 지금 초기화할까요?\n모든 반의 랭킹이 비워지고, 학생들의 "내 최고 기록"도 0칸부터 다시 시작해요.\n지금 시즌 랭킹은 "지난 시즌"에 남아요.',
    );
    if (!ok) return;
    setBusy(true);
    try {
      await repositories().leaderboard.resetMouseChase();
      await load();
    } catch (e) {
      console.error('[teacher] 쥐를 쫓아라! 랭킹 초기화 실패', e);
      setError('초기화하지 못했어요. 잠시 뒤 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const rows = board?.top ?? [];
  return (
    <Card
      title="쥐를 쫓아라! 전체 랭킹"
      right={
        <Button tone="danger" disabled={busy || !board} onClick={() => void reset()}>
          {busy ? '초기화하는 중…' : '랭킹 초기화'}
        </Button>
      }
    >
      {error && <p className="mb-2 text-[0.95rem] text-berry">{error}</p>}
      {board && (
        <p className="mb-3 text-[0.9rem] text-ink-soft">
          {seasonLabel(board, boardSeason(board))} · 모든 반이 함께 겨루는 1~{TOP}등이에요. [랭킹 초기화]를 누르면 새 시즌이
          시작되고, 지금 시즌은 아래 "지난 시즌"에 남아요.
        </p>
      )}
      {!board && !error && <EmptyNote>랭킹을 불러오는 중이에요…</EmptyNote>}
      {board && rows.length === 0 && <EmptyNote>아직 이번 시즌 기록이 없어요.</EmptyNote>}
      {rows.length > 0 && <Rows rows={rows} />}
      {board && <PastSeasons board={board} />}
    </Card>
  );
}

/** 지난 시즌: 고른 시즌의 1~TOP 등 (끝난 시즌 문서 하나만 읽는다) */
function PastSeasons({ board }: { board: Leaderboard }): React.ReactElement {
  const history = board.history ?? [];
  const newestFirst = [...history].reverse();
  const [season, setSeason] = useState<number | null>(newestFirst[0] ?? null);
  const [past, setPast] = useState<PastSeason | null>(null);
  const [error, setError] = useState('');

  // 새 시즌이 생기면(초기화) 가장 최근 것을 고른다
  const newest = newestFirst[0] ?? null;
  useEffect(() => setSeason(newest), [newest]);

  useEffect(() => {
    if (season === null) return;
    let alive = true;
    setPast(null);
    setError('');
    repositories()
      .leaderboard.loadMouseChaseSeason(season)
      .then((value) => alive && setPast(value))
      .catch((e) => {
        console.error('[teacher] 지난 시즌 랭킹을 불러오지 못했다', e);
        if (alive) setError('지난 시즌 랭킹을 불러오지 못했어요.');
      });
    return () => {
      alive = false;
    };
  }, [season]);

  return (
    <div className="mt-5 border-t border-ink/10 pt-4">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <h3 className="text-[1.05rem] font-bold text-ink">지난 시즌</h3>
        {newestFirst.length > 0 && (
          <select
            value={season ?? ''}
            onChange={(e) => setSeason(Number(e.target.value))}
            className="rounded-lg border border-ink/20 bg-white px-2 py-1 text-[0.95rem] text-ink"
          >
            {newestFirst.map((n) => (
              <option key={n} value={n}>
                {seasonLabel(board, n)}
              </option>
            ))}
          </select>
        )}
        {past && <span className="text-[0.9rem] text-ink-soft">{endedDateLabel(past)}에 끝났어요</span>}
      </div>
      {newestFirst.length === 0 && <EmptyNote>아직 끝난 시즌이 없어요. 기록이 있던 시즌만 남아요.</EmptyNote>}
      {error && <p className="text-[0.95rem] text-berry">{error}</p>}
      {season !== null && !past && !error && <EmptyNote>불러오는 중이에요…</EmptyNote>}
      {past && <Rows rows={past.top} />}
    </div>
  );
}

function Rows({ rows }: { rows: BoardEntry[] }): React.ReactElement {
  return (
    <ol className="flex max-w-[420px] flex-col gap-1.5">
      {rows.map((row, i) => (
        <li key={row.playerId} className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white px-3 py-1.5">
          <span className="font-game w-6 text-center text-[1.1rem] text-ink">{i + 1}</span>
          <span className="flex-1 truncate text-[1rem] text-ink">{row.name}</span>
          <span className="text-[1rem] text-ink tabular-nums">{row.best}칸</span>
        </li>
      ))}
    </ol>
  );
}
