/**
 * 아지트의 비밀 상자 창 (2026-12 사용자 요청: 보물 보관함). 왼쪽은 가방의 보물, 오른쪽은 상자.
 * 누르면 하나씩 반대쪽으로 옮긴다. 상자에 넣은 것은 가방에 없으니 가게에서 팔리지 않는다.
 * 보물: 전설 물고기 · 영롱한(특별한) 수확물 · 메달 (config/rare 의 isTreasure)
 */
import { SELLABLE_ORDER } from '@/config/catalog';
import { isRare, isTreasure } from '@/config/rare';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import type { Inventory } from '@/types/game';
import { itemIcon, itemName } from '../common/icons';
import { ItemCard, OverlayShell } from '../common/ui';

export function SecretBoxOverlay(): React.ReactElement {
  const close = useUiStore((s) => s.closeOverlay);
  const inventory = useGameStore((s) => s.inventory);
  const box = useGameStore((s) => s.hideout.box);
  const putInBox = useGameStore((s) => s.putInBox);
  const takeFromBox = useGameStore((s) => s.takeFromBox);

  return (
    <OverlayShell title="비밀 상자" onClose={close} centerFooter wide>
      <p className="font-game mt-3 mb-3 text-center text-[1.3rem] text-ink-soft">보물을 누르면 자리를 옮겨요</p>
      <div className="grid grid-cols-2 gap-4">
        <Side title="가방" items={inventory} empty="가방에 보물이 없어요" onPick={putInBox} />
        <Side title="비밀 상자" items={box} empty="상자가 비었어요" onPick={takeFromBox} />
      </div>
    </OverlayShell>
  );
}

function Side({
  title,
  items,
  empty,
  onPick,
}: {
  title: string;
  items: Inventory;
  empty: string;
  onPick: (itemId: string) => boolean;
}): React.ReactElement {
  const treasures = SELLABLE_ORDER.filter((id) => isTreasure(id) && (items[id] ?? 0) > 0);
  return (
    <section className="flex min-h-[330px] flex-col gap-3 rounded-2xl border-2 border-ink/15 bg-white/50 p-4">
      <h3 className="font-game text-[1.5rem] text-ink">{title}</h3>
      {treasures.length === 0 ? (
        <p className="font-game m-auto text-[1.2rem] text-ink-soft">{empty}</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {treasures.map((id) => (
            <ItemCard
              key={id}
              icon={itemIcon(id)}
              name={itemName(id)}
              count={items[id]}
              rare={isRare(id)}
              onClick={() => onPick(id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
