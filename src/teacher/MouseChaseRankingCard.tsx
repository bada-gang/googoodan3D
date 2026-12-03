/**
 * 선생님 화면: 미니 게임 '쥐를 쫓아라!' 전체 랭킹 보기 · 초기화 (2026-11 사용자 요청).
 * 랭킹은 반을 나누지 않는 문서 하나다 (data/leaderboard). 초기화하면 시즌이 바뀌고,
 * 학생들의 "내 최고 기록"도 새 시즌에서는 0칸부터 다시 센다 (state/game/mouseChaseSlice 의 seasonBest).
 */
import { useCallback, useEffect, useState } from 'react';
import { repositories } from '@/data';
import { TOP, boardSeason, type Leaderboard } from '@/data/leaderboard';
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
      '쥐를 쫓아라! 전체 랭킹을 초기화할까요?\n모든 반의 랭킹이 비워지고, 학생들의 "내 최고 기록"도 0칸부터 다시 시작해요. 되돌릴 수 없어요.',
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
          시즌 {boardSeason(board) + 1} · 모든 반이 함께 겨루는 1~{TOP}등이에요. 초기화하면 새 시즌이 시작돼요.
        </p>
      )}
      {!board && !error && <EmptyNote>랭킹을 불러오는 중이에요…</EmptyNote>}
      {board && rows.length === 0 && <EmptyNote>아직 이번 시즌 기록이 없어요.</EmptyNote>}
      {rows.length > 0 && (
        <ol className="flex max-w-[420px] flex-col gap-1.5">
          {rows.map((row, i) => (
            <li key={row.playerId} className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white px-3 py-1.5">
              <span className="font-game w-6 text-center text-[1.1rem] text-ink">{i + 1}</span>
              <span className="flex-1 truncate text-[1rem] text-ink">{row.name}</span>
              <span className="text-[1rem] text-ink tabular-nums">{row.best}칸</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
