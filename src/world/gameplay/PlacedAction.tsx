/**
 * 놓인 물건에 다가가면 뜨는 버튼: 나만의 아지트(올라가기) · 앉고 눕는 가구(config/seats).
 * 버튼이 없는 물건이면 아무것도 등록하지 않는다. 꾸미기 중에는 상호작용이 버튼을 숨긴다 (systems/interaction).
 */
import { useEffect } from 'react';
import { FURNITURE_3D } from '@/config/furniture3d';
import { SEATS } from '@/config/seats';
import type { PlacedItem } from '@/types/game';
import { enterHideout } from '../scenes/hideout/hideoutDoor';
import { PLAYER_RADIUS, player } from '../state/runtime';
import { leaveSeat } from '../systems/movement';
import { useInteractable } from '../systems/interaction';
import { seatId, takeSeat } from './seating';

/** 물건에 닿아 선 자리보다 이만큼 멀어도 버튼이 뜬다 (m) */
const REACH = 0.55;

function reachOf(itemId: string): number {
  // 부딪히는 원은 반지름의 0.8 배 (decorate 의 PlacedFurniture)
  return FURNITURE_3D[itemId].radius * 0.8 + PLAYER_RADIUS + REACH;
}

export function PlacedAction({ item }: { item: PlacedItem }): React.ReactElement | null {
  if (item.itemId === 'treehouse') return <HideoutDoor item={item} />;
  return SEATS[item.itemId] ? <SeatAction item={item} /> : null;
}

function HideoutDoor({ item }: { item: PlacedItem }): null {
  useInteractable({
    id: `hideout_${item.instanceId}`,
    silentTap: true,
    position: () => item,
    range: reachOf(item.itemId),
    prompts: () => [{ id: 'enter_hideout', label: '아지트에 올라가기', enabled: true }],
    onAction: enterHideout,
  });
  return null;
}

function SeatAction({ item }: { item: PlacedItem }): null {
  const id = seatId(item);
  const label = SEATS[item.itemId].pose === 'lie' ? '눕기' : '앉기';

  useInteractable({
    id,
    position: () => item,
    range: reachOf(item.itemId),
    // 밭 · 문 · 동물 버튼이 먼저다
    yields: true,
    prompts: () => [
      player.seat?.id === id ? { id: 'stand', label: '일어나기', enabled: true } : { id: 'sit', label, enabled: true },
    ],
    onAction: (actionId) => (actionId === 'stand' ? leaveSeat() : takeSeat(item)),
  });

  // 앉아 있던 가구가 옮겨지거나 치워지면 일어난다
  useEffect(
    () => () => {
      if (player.seat?.id === id) leaveSeat();
    },
    [id, item.x, item.z, item.rotation],
  );
  return null;
}
