/**
 * '쥐를 쫓아라!' 지난 시즌 랭킹 창 (2026-12 사용자 요청). 결과 화면 랭킹 맨 아래 [지난 시즌 랭킹 보기]로 연다.
 * 가장 최근에 끝난 시즌 하나만 보여 준다 (끝난 시즌 문서 하나만 읽는다 — data/leaderboard 의 PastSeason).
 * 이 창은 결과 화면 위에 뜨고, [닫기] · 바깥 누르기 · Enter · 스페이스 · Esc 로 닫으면 결과 화면으로 돌아간다.
 */
import { useEffect, useState } from 'react';
import { repositories } from '@/data';
import { endedDateLabel, lastPastSeason, seasonLabel, type PastSeason } from '@/data/leaderboard';
import { useGameStore } from '@/state/gameStore';
import { useKeys } from '../../common/keyboard';
import { OverlayShell } from '../../common/ui';
import { RankRows } from './RankRows';

type Load = { state: 'loading' } | { state: 'none' } | { state: 'failed' } | { state: 'ready'; past: PastSeason };

export function PastSeasonRanking({ onClose }: { onClose: () => void }): React.ReactElement {
  const board = useGameStore((s) => s.mouseChaseBoard);
  const myId = useGameStore((s) => s.profile?.id);
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    const season = board ? lastPastSeason(board) : null;
    if (season === null) {
      setLoad({ state: 'none' });
      return;
    }
    let alive = true;
    repositories()
      .leaderboard.loadMouseChaseSeason(season)
      .then((past) => alive && setLoad(past ? { state: 'ready', past } : { state: 'none' }))
      .catch((error) => {
        console.error('[mouseChase] 지난 시즌 랭킹을 불러오지 못했다', error);
        if (alive) setLoad({ state: 'failed' });
      });
    return () => {
      alive = false;
    };
  }, [board]);

  useKeys({ Enter: onClose, Space: onClose, Escape: onClose });

  return (
    <OverlayShell title="지난 시즌 랭킹" onClose={onClose} centerFooter>
      <div className="mx-auto flex w-full max-w-[360px] flex-col gap-2">
        {load.state === 'loading' && <Note>지난 시즌 랭킹을 불러오는 중…</Note>}
        {load.state === 'failed' && <Note>지난 시즌 랭킹을 불러오지 못했어요</Note>}
        {load.state === 'none' && <Note>아직 지난 시즌 기록이 없어요</Note>}
        {load.state === 'ready' && (
          <>
            <p className="font-game mt-2 text-center text-[1.6rem] text-ink">&lt;{seasonLabel(load.past.season)}&gt;</p>
            <p className="font-game -mt-1 mb-1 text-center text-[1.1rem] text-ink-soft">
              {endedDateLabel(load.past)}에 끝났어요
            </p>
            <ol className="soft-scrollbar flex max-h-[334px] flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1.5">
              <RankRows rows={load.past.top} myId={myId} />
            </ol>
          </>
        )}
      </div>
    </OverlayShell>
  );
}

function Note({ children }: { children: React.ReactNode }): React.ReactElement {
  return <p className="font-game mt-3 text-center text-[1.2rem] text-ink-soft">{children}</p>;
}
