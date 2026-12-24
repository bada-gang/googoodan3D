/**
 * 가구에 앉기 · 눕기 · 일어나기 (어떤 가구인지는 config/seats).
 * 앉아 있는 동안 캐릭터 자리는 가구 위이고, 걸으려고 하거나 [일어나기]를 누르면 앉기 전 자리로 돌아온다
 * — 그 자리는 서 있던 곳이라 가구나 벽에 끼지 않는다. 걷기로 일어나기는 systems/movement.
 * 꾸미기를 시작하거나 그 가구를 옮기면 일어난다.
 */
import { SEATS } from '@/config/seats';
import { gameEvents } from '@/bridge/eventBus';
import type { PlacedItem } from '@/types/game';
import { input, player } from '../state/runtime';
import { leaveSeat } from '../systems/movement';

export function seatId(item: PlacedItem): string {
  return `seat_${item.instanceId}`;
}

export function takeSeat(item: PlacedItem): void {
  const seat = SEATS[item.itemId];
  if (!seat || player.seat) return;
  const angle = (item.rotation ?? 0) * (Math.PI / 2);
  player.seat = {
    id: seatId(item),
    pose: seat.pose,
    height: seat.height,
    rocks: seat.rocks ?? false,
    from: { x: player.position.x, z: player.position.z },
    ready: false,
  };
  player.seatChangedAt = performance.now();
  player.emote = null;
  player.position.x = item.x + Math.sin(angle) * seat.z;
  player.position.z = item.z + Math.cos(angle) * seat.z;
  player.facing = angle;
  input.tapTarget = null;
}

gameEvents.on('decorate:mode', ({ on }) => {
  if (on) leaveSeat();
});
