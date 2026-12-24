/** 꾸미기: 집 안 · 마당 · 아지트 안에 가구 놓기 / 옮기기 / 돌리기 / 치우기, 벽지와 바닥. */
import type { HideoutState, HomeState, PlacedItem, PlacementArea, YardState } from '@/types/game';
import type { GameSlice } from './types';

/** 놓는 곳마다의 저장 칸. 곳 이름과 저장 칸 이름이 같다 (s.home · s.yard · s.hideout) */
interface Places {
  home: HomeState;
  yard: YardState;
  hideout: HideoutState;
}

export interface DecorateSlice extends Places {
  placeItem: (area: PlacementArea, itemId: string, x: number, z: number, rotation?: number) => PlacedItem | null;
  moveItem: (area: PlacementArea, instanceId: string, x: number, z: number) => void;
  /** 90° 돌린다 (꾸미기의 '돌리기') */
  rotateItem: (area: PlacementArea, instanceId: string) => void;
  retrieveItem: (area: PlacementArea, instanceId: string) => void;
  setWallpaper: (surfaceId: string) => void;
  setFloor: (surfaceId: string) => void;
}

/** 그곳에 놓인 물건 목록만 바꾼다 */
function changePlaced(s: Places, area: PlacementArea, change: (items: PlacedItem[]) => PlacedItem[]): Partial<Places> {
  return { [area]: { ...s[area], placed: change(s[area].placed) } };
}

export const createDecorateSlice: GameSlice<DecorateSlice> = (set, get) => ({
  home: { wallpaperId: 'wall_cream', floorId: 'floor_wood', placed: [] },
  yard: { placed: [] },
  hideout: { placed: [], box: {} },

  placeItem: (area, itemId, x, z, rotation = 0) => {
    if (!get().consumeItem(itemId)) return null;
    const placed: PlacedItem = {
      instanceId: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      itemId,
      x,
      z,
      rotation,
    };
    set((s) => changePlaced(s, area, (items) => [...items, placed]));
    return placed;
  },

  moveItem: (area, instanceId, x, z) =>
    set((s) => changePlaced(s, area, (items) => items.map((p) => (p.instanceId === instanceId ? { ...p, x, z } : p)))),

  rotateItem: (area, instanceId) =>
    set((s) =>
      changePlaced(s, area, (items) =>
        items.map((p) => (p.instanceId === instanceId ? { ...p, rotation: ((p.rotation ?? 0) + 1) % 4 } : p)),
      ),
    ),

  retrieveItem: (area, instanceId) => {
    const target = get()[area].placed.find((p) => p.instanceId === instanceId);
    if (!target) return;
    get().addItem(target.itemId);
    set((s) => changePlaced(s, area, (items) => items.filter((p) => p.instanceId !== instanceId)));
  },

  setWallpaper: (surfaceId) => set((s) => ({ home: { ...s.home, wallpaperId: surfaceId } })),
  setFloor: (surfaceId) => set((s) => ({ home: { ...s.home, floorId: surfaceId } })),
});
