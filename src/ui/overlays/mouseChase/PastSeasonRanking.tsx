/**
 * '쥐를 쫓아라!' 지난 시즌 랭킹 창 (2026-12 사용자 요청). 결과 화면 랭킹 맨 아래 [지난 시즌 랭킹 보기]로 연다.
 * 가장 최근에 끝난 시즌부터 보여 주고, 제목 양옆 화살표(PC 는 ← →)로 그 전 시즌들을 골라 본다 (2026-12 사용자 요청).
 * 보는 시즌의 문서 하나만 읽는다 (data/leaderboard 의 PastSeason, 한 번 읽으면 기억).
 * 이 창은 결과 화면 위에 뜨고, [닫기] · 바깥 누르기 · Enter · 스페이스 · Esc 로 닫으면 결과 화면으로 돌아간다.
 */
import { useEffect, useState } from 'react';
import { repositories } from '@/data';
import { endedDateLabel, seasonLabel, type PastSeason } from '@/data/leaderboard';
import { useGameStore } from '@/state/gameStore';
import { useKeys } from '../../common/keyboard';
import { GameButton, OverlayShell } from '../../common/ui';
import { RankRows } from './RankRows';

/** 끝난 시즌은 바뀌지 않으니 한 번 읽은 것은 기억해 둔다 (창을 여러 번 열어도 서버를 다시 읽지 않는다) */
const seen = new Map<number, PastSeason | null>();

type Load = { state: 'loading' } | { state: 'none' } | { state: 'failed' } | { state: 'ready'; past: PastSeason };

export function PastSeasonRanking({ onClose }: { onClose: () => void }): React.ReactElement {
  const board = useGameStore((s) => s.mouseChaseBoard);
  const myId = useGameStore((s) => s.profile?.id);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  /** 남겨 둔 시즌 번호들 (오래된 것부터)과 지금 보는 자리. 처음에는 가장 최근 시즌 */
  const history = board?.history ?? [];
  const [at, setAt] = useState(history.length - 1);
  const season = history[at] ?? null;
  const move = (step: number) => setAt((i) => Math.min(history.length - 1, Math.max(0, i + step)));

  useEffect(() => {
    if (season === null) {
      setLoad({ state: 'none' });
      return;
    }
    const show = (past: PastSeason | null) => setLoad(past ? { state: 'ready', past } : { state: 'none' });
    if (seen.has(season)) {
      show(seen.get(season)!);
      return;
    }
    let alive = true;
    setLoad({ state: 'loading' });
    repositories()
      .leaderboard.loadMouseChaseSeason(season)
      .then((past) => {
        seen.set(season, past);
        if (alive) show(past);
      })
      .catch((error) => {
        console.error('[mouseChase] 지난 시즌 랭킹을 불러오지 못했다', error);
        if (alive) setLoad({ state: 'failed' });
      });
    return () => {
      alive = false;
    };
  }, [season]);

  useKeys({ Enter: onClose, Space: onClose, Escape: onClose, ArrowLeft: () => move(-1), ArrowRight: () => move(1) });

  return (
    <OverlayShell title="지난 시즌 랭킹" onClose={onClose} centerFooter>
      {/* 시즌을 넘길 때 창 크기가 출렁이지 않게 높이를 잡아 둔다 */}
      <div className={`mx-auto flex w-full max-w-[360px] flex-col gap-2 ${season === null ? '' : 'min-h-[430px]'}`}>
        {board && season !== null && (
          <div className="mt-2 flex items-center justify-between">
            <GameButton ariaLabel="이전 시즌" disabled={at <= 0} onClick={() => move(-1)}>
              ◀
            </GameButton>
            <p className="font-game text-center text-[1.6rem] text-ink">&lt;{seasonLabel(board, season)}&gt;</p>
            <GameButton ariaLabel="다음 시즌" disabled={at >= history.length - 1} onClick={() => move(1)}>
              ▶
            </GameButton>
          </div>
        )}
        {load.state === 'loading' && <Note>지난 시즌 랭킹을 불러오는 중…</Note>}
        {load.state === 'failed' && <Note>지난 시즌 랭킹을 불러오지 못했어요</Note>}
        {load.state === 'none' && <Note>아직 지난 시즌 기록이 없어요</Note>}
        {load.state === 'ready' && (
          <>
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
