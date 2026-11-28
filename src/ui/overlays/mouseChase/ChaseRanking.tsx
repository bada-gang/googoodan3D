/**
 * '쥐를 쫓아라!' 랭킹: 우리 반 1~5등 · 우리 학교 1~10등 (랭킹 문서 하나, data/leaderboard).
 * 새 기록을 세웠으면 그때 받은 랭킹을 그대로 보여 주고, 아니면 문서 하나만 읽는다 (state/game/mouseChaseSlice).
 */
import { useEffect, useState } from 'react';
import { NO_CLASS, type BoardEntry } from '@/data/leaderboard';
import { useGameStore } from '@/state/gameStore';
import { avatarIcon } from '../../common/icons';
import { GameButton, Icon } from '../../common/ui';

type Scope = 'class' | 'school';

export function ChaseRanking(): React.ReactElement {
  const profile = useGameStore((s) => s.profile);
  const myBest = useGameStore((s) => s.mouseChase.best);
  const board = useGameStore((s) => s.mouseChaseBoard);
  const pending = useGameStore((s) => s.mouseChaseBoardPending);
  const [scope, setScope] = useState<Scope>('class');
  const [failed, setFailed] = useState(false);

  // 아직 없으면 한 번 읽는다 (새 기록을 넣는 중이면 끝날 때까지 기다린다 — 넣기가 실패하면 그때 읽는다)
  useEffect(() => {
    if (board || pending || failed) return;
    void useGameStore
      .getState()
      .loadMouseChaseBoard()
      .catch(() => setFailed(true));
  }, [board, pending, failed]);

  const tabs = (
    <div className="mb-2 flex justify-center gap-2">
      {(['class', 'school'] as const).map((key) => (
        <GameButton key={key} tone={scope === key ? 'gold' : 'plain'} onClick={() => setScope(key)}>
          {key === 'class' ? '우리 반' : '우리 학교'}
        </GameButton>
      ))}
    </div>
  );

  if (failed && !board) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오지 못했어요</p>;
  if (!board || pending) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오는 중…</p>;

  const rows: BoardEntry[] = scope === 'class' ? (board.classes[profile?.classId ?? NO_CLASS] ?? []) : board.school;
  const inList = rows.some((r) => r.playerId === profile?.id);
  return (
    <div className="w-full">
      {tabs}
      {rows.length === 0 ? (
        <p className="font-game text-center text-[1.05rem] text-ink-soft">아직 기록이 없어요. 첫 기록의 주인공이 되어 봐요!</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {rows.map((row, i) => (
            <li
              key={row.playerId}
              className={[
                'flex items-center gap-3 rounded-xl border-2 px-3 py-1',
                row.playerId === profile?.id ? 'border-gold bg-gold/25' : 'border-ink/15 bg-white/60',
              ].join(' ')}
            >
              <span className="font-game w-7 text-center text-[1.15rem] text-ink">{i + 1}</span>
              <Icon src={avatarIcon(row.avatarId)} size={30} alt="" />
              <span className="font-game flex-1 truncate text-[1.05rem] text-ink">{row.name}</span>
              <span className="font-game text-[1.05rem] tabular-nums text-ink">{row.best}칸</span>
            </li>
          ))}
        </ol>
      )}
      {/* 순위 밖이면 등수는 모른다 (랭킹 문서에는 위쪽만 적어 둔다) — 내 기록만 보여 준다 */}
      {!inList && myBest > 0 && (
        <p className="font-game mt-2 text-center text-[1.05rem] text-ink-soft">내 최고 기록 {myBest}칸</p>
      )}
    </div>
  );
}
