/**
 * '쥐를 쫓아라!' 반 랭킹: 같은 반 학생의 최고 기록(이름 문서의 mouseChaseBest)을 큰 순서로.
 * 이름 문서는 반 단위로 한 번에 읽는다 (반 학생 수만큼 읽기). 결과 화면을 열 때 한 번만 읽는다.
 */
import { useEffect, useState } from 'react';
import { MOUSE_CHASE } from '@/config/mouseChase';
import { repositories } from '@/data';
import { useGameStore } from '@/state/gameStore';
import type { PlayerProfile } from '@/types/game';
import { avatarIcon } from '../../common/icons';
import { Icon } from '../../common/ui';

interface Row {
  id: string;
  name: string;
  avatar: PlayerProfile['avatarId'];
  best: number;
}

export function ChaseRanking(): React.ReactElement {
  const profile = useGameStore((s) => s.profile);
  const myBest = useGameStore((s) => s.mouseChase.best);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    repositories()
      .player.listProfiles(profile.classId ?? undefined)
      .then((profiles) => {
        if (!alive) return;
        // 방금 세운 기록은 서버에 아직 안 올라갔을 수 있다 — 내 줄은 내 기록으로
        const list = profiles
          .map((p) => ({ id: p.id, name: p.displayName, avatar: p.avatarId, best: p.id === profile.id ? myBest : (p.mouseChaseBest ?? 0) }))
          .filter((r) => r.best > 0)
          .sort((a, b) => b.best - a.best || a.name.localeCompare(b.name));
        setRows(list);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [profile, myBest]);

  if (failed) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오지 못했어요</p>;
  if (!rows) return <p className="text-[1rem] text-ink-soft">랭킹을 불러오는 중…</p>;

  const myRank = rows.findIndex((r) => r.id === profile?.id) + 1;
  const top = rows.slice(0, MOUSE_CHASE.rankingShow);
  return (
    <div className="w-full">
      <p className="font-game mb-2 text-center text-[1.2rem] text-ink">우리 반 랭킹</p>
      <ol className="flex flex-col gap-1.5">
        {top.map((row, i) => (
          <li
            key={row.id}
            className={[
              'flex items-center gap-3 rounded-xl border-2 px-3 py-1.5',
              row.id === profile?.id ? 'border-gold bg-gold/25' : 'border-ink/15 bg-white/60',
            ].join(' ')}
          >
            <span className="font-game w-7 text-center text-[1.2rem] text-ink">{i + 1}</span>
            <Icon src={avatarIcon(row.avatar)} size={32} alt="" />
            <span className="font-game flex-1 truncate text-[1.1rem] text-ink">{row.name}</span>
            <span className="font-game text-[1.1rem] tabular-nums text-ink">{row.best}칸</span>
          </li>
        ))}
      </ol>
      {myRank > MOUSE_CHASE.rankingShow && (
        <p className="font-game mt-2 text-center text-[1.05rem] text-ink-soft">
          나는 {myRank}등 ({myBest}칸)
        </p>
      )}
    </div>
  );
}
