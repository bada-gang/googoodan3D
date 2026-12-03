/**
 * '쥐를 쫓아라!' 전체 랭킹 1~10등 (랭킹 문서 하나, data/leaderboard).
 * 줄 크기는 그대로 두고 목록만 스크롤한다 (사용자 요청) — 다섯 줄 반이 보여서 아래에 더 있는 것을 알 수 있다. 반을 나누지 않는다 (사용자 요청).
 * 새 기록을 세웠으면 그때 받은 랭킹을 그대로 보여 주고, 아니면 문서 하나만 읽는다 (state/game/mouseChaseSlice).
 */
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/state/gameStore';
import { avatarIcon } from '../../common/icons';
import { Icon } from '../../common/ui';

export function ChaseRanking(): React.ReactElement {
  const profile = useGameStore((s) => s.profile);
  const board = useGameStore((s) => s.mouseChaseBoard);
  const pending = useGameStore((s) => s.mouseChaseBoardPending);
  const [failed, setFailed] = useState(false);

  // 아직 없으면 한 번 읽는다 (새 기록을 넣는 중이면 끝날 때까지 기다린다 — 넣기가 실패하면 그때 읽는다)
  useEffect(() => {
    if (board || pending || failed) return;
    void useGameStore
      .getState()
      .loadMouseChaseBoard()
      .catch(() => setFailed(true));
  }, [board, pending, failed]);

  // 내 줄이 아래에 가려져 있으면 목록을 내 줄까지 내려 둔다 (사용자 요청). 창 전체가 아니라 목록만 움직인다
  const list = useRef<HTMLOListElement>(null);
  const myId = profile?.id;
  useEffect(() => {
    const box = list.current;
    const mine = box?.querySelector<HTMLElement>('[data-mine]');
    if (!box || !mine) return;
    const bottom = mine.offsetTop + mine.offsetHeight;
    if (bottom > box.clientHeight) box.scrollTop = mine.offsetTop - (box.clientHeight - mine.offsetHeight) / 2;
  }, [board, pending, myId]);

  if (failed && !board) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오지 못했어요</p>;
  if (!board || pending) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오는 중…</p>;

  const rows = board.top ?? [];
  return (
    // 표는 너무 길지 않게 (가운데에 좁게). 글씨는 크게 (사용자 요청)
    <div className="mx-auto w-full max-w-[360px]">
      <p className="font-game mb-2 text-center text-[1.6rem] text-ink">&lt;전체 랭킹&gt;</p>
      {rows.length === 0 ? (
        <p className="font-game text-center text-[1.05rem] text-ink-soft">아직 기록이 없어요. 첫 기록의 주인공이 되어 봐요!</p>
      ) : (
        <ol ref={list} className="soft-scrollbar relative flex max-h-[334px] flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1.5">
          {rows.map((row, i) => (
            <li
              key={row.playerId}
              data-mine={row.playerId === myId || undefined}
              className={[
                'flex shrink-0 items-center gap-3 rounded-xl border-2 px-3 py-1.5',
                row.playerId === myId ? 'border-gold bg-gold/25' : 'border-ink/15 bg-white/60',
              ].join(' ')}
            >
              <span className="font-game w-8 text-center text-[1.55rem] text-ink">{i + 1}</span>
              <Icon src={avatarIcon(row.avatarId)} size={40} alt="" />
              <span className="font-game flex-1 truncate text-[1.45rem] text-ink">{row.name}</span>
              <span className="font-game text-[1.45rem] tabular-nums text-ink">{row.best}칸</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
