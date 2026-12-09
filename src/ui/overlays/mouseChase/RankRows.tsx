/**
 * '쥐를 쫓아라!' 랭킹 줄들 (등수 · 얼굴 · 이름 · 칸 수). 이번 시즌 랭킹(ChaseRanking)과
 * 지난 시즌 랭킹(PastSeasonRanking)이 같은 모양으로 쓴다. 내 줄은 금빛으로 (data-mine — 목록을 내 줄까지 내릴 때 찾는다).
 */
import type { BoardEntry } from '@/data/leaderboard';
import { avatarIcon } from '../../common/icons';
import { Icon } from '../../common/ui';

export function RankRows({ rows, myId }: { rows: BoardEntry[]; myId: string | undefined }): React.ReactElement {
  return (
    <>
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
    </>
  );
}
