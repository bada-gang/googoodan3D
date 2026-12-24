/**
 * 동물 옮기기 창: 목장 ↔ 헛간 (2026-12 사용자 요청). 헛간 문 앞(밖 · 안)에서 연다.
 * 동물을 누르면 바로 반대쪽으로 옮긴다. 헛간은 BARN_CAPACITY 마리까지. 꿀벌(양봉 통)은 옮기지 않는다.
 */
import { BARN_CAPACITY } from '@/config/balance';
import { ANIMAL_SPECIES } from '@/config/catalog';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import type { AnimalInstance } from '@/types/game';
import { audio } from '@/audio/sfx';
import { animalIcon } from '../common/icons';
import { Icon, OverlayShell } from '../common/ui';

export function BarnAnimalsOverlay(): React.ReactElement {
  const close = useUiStore((s) => s.closeOverlay);
  const animals = useGameStore((s) => s.animals);
  const moveToBarn = useGameStore((s) => s.moveToBarn);
  const moveToPen = useGameStore((s) => s.moveToPen);

  const movable = animals.filter((a) => a.species !== 'bee');
  const inPen = movable.filter((a) => a.barnSlot === undefined);
  const inBarn = movable.filter((a) => a.barnSlot !== undefined);
  const full = inBarn.length >= BARN_CAPACITY;

  return (
    <OverlayShell title="동물 옮기기" onClose={close} centerFooter wide>
      <p className="font-game mt-3 mb-3 text-center text-[1.3rem] text-ink-soft">동물을 누르면 자리를 옮겨요</p>
      <div className="grid grid-cols-2 gap-4">
        <Side title="목장" count={`${inPen.length}마리`} animals={inPen} disabled={full} empty="목장이 비었어요" onPick={moveToBarn} />
        <Side
          title="헛간"
          count={`${inBarn.length} / ${BARN_CAPACITY}마리`}
          animals={inBarn}
          empty="헛간이 비었어요"
          onPick={moveToPen}
        />
      </div>
    </OverlayShell>
  );
}

function Side({
  title,
  count,
  animals,
  disabled = false,
  empty,
  onPick,
}: {
  title: string;
  count: string;
  animals: AnimalInstance[];
  /** 옮겨 갈 곳이 꽉 찼다 */
  disabled?: boolean;
  empty: string;
  onPick: (animalId: string) => boolean;
}): React.ReactElement {
  return (
    <section className="flex min-h-[330px] flex-col gap-3 rounded-2xl border-2 border-ink/15 bg-white/50 p-4">
      <h3 className="font-game flex items-baseline justify-between text-[1.5rem] text-ink">
        {title}
        <span className="text-[1.2rem] text-ink-soft tabular-nums">{count}</span>
      </h3>
      {animals.length === 0 ? (
        <p className="font-game m-auto text-[1.2rem] text-ink-soft">{empty}</p>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {animals.map((animal) => (
            <button
              key={animal.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                audio.play('tap');
                onPick(animal.id);
              }}
              className="btn-game flex min-h-[112px] flex-col !gap-0 !px-1 !py-2 text-[1.2rem]"
            >
              <Icon src={animalIcon(animal.species)} size={64} alt="" />
              {ANIMAL_SPECIES[animal.species].name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
