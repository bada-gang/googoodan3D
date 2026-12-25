/**
 * 개발용 ?dev-all: 지금 고른 학생을 "전부 있음"으로 채운다 (새 기능을 한꺼번에 시험할 때).
 *
 *  - 14레벨(모든 나무 · 가축 해금), 돈 100,000원
 *  - 벽지 · 바닥재 전부, 잡화 낚싯대 3개 전부 (쓰는 것은 기본 낚싯대)
 *  - 모든 동물을 최대 마릿수까지 (꿀벌 3통 포함)
 *  - 밭 8칸에 열매 맺은 나무 (새 나무부터)
 *  - 물 · 먹이 50개, 씨앗 종류마다 2개, 가구 · 장식 하나씩, 물고기 · 보물 하나씩(도감에도), 영롱한 키위 · 특별한 우유 · 메달 2개씩
 *
 * 학급 서버(Firebase)에 저장되는 개발 서버(5173)에서는 하지 않는다 — 진짜 학생 기록을 바꾸면 안 된다.
 * 오프라인 서버(npm run dev:offline, 5174)에서만 채운다.
 */
import { ANIMAL_LIST, FLOORS, FURNITURE, FURNITURE_BY_ID, TREE_LIST, WALLPAPERS, seedIdOf } from '@/config/catalog';
import { RODS, rodUnlockKey } from '@/config/rods';
import { FISH_ORDER } from '@/config/fishing';
import { UNLOCKS } from '@/config/balance';
import { repositories, storageMode } from '@/data';
import { TOP } from '@/data/leaderboard';
import { AVATARS } from '@/config/strings';
import { useUiStore } from '@/state/uiStore';
import { useGameStore } from '@/state/gameStore';
import { todayKey } from '@/state/game/saveData';
import type { TreeSpeciesId } from '@/types/game';

/** 밭 8칸에 심을 나무 (새 나무 · 비싼 나무부터) */
const PLOT_TREES: TreeSpeciesId[] = ['chestnut', 'dragonfruit', 'kiwi', 'tangerine', 'blueberry', 'banana', 'persimmon', 'grape'];

export function fillEverything(): void {
  if (storageMode() !== 'local') {
    console.warn('?dev-all 은 오프라인 서버(5174)에서만 씁니다. 학급 서버에 저장되는 곳에서는 하지 않았습니다.');
    return;
  }
  const level = 14;
  const today = todayKey();
  useGameStore.setState((s) => ({
    level,
    experience: 0,
    money: 100000,
    unlocked: [
      ...new Set([
        ...s.unlocked,
        ...UNLOCKS.filter((u) => u.level <= level && u.level > 1).map((u) => `level_${u.level}`),
        ...[...WALLPAPERS, ...FLOORS].map((surface) => `surface_${surface.id}`),
        ...RODS.map((rod) => rodUnlockKey(rod.id)),
      ]),
    ],
    plots: s.plots.map((plot, i) => ({
      ...plot,
      species: PLOT_TREES[i % PLOT_TREES.length],
      stage: 'fruiting',
      growthPoints: 0,
      fruitCount: 4,
      harvestCount: 0,
    })),
    fishDex: Object.fromEntries(FISH_ORDER.map((id) => [id, s.fishDex[id] ?? { caught: 1, firstCaughtAt: today }])),
  }));

  const store = useGameStore.getState();
  for (const animal of ANIMAL_LIST) {
    let owned = useGameStore.getState().animals.filter((a) => a.species === animal.id).length;
    while (owned < animal.maxCount) {
      store.addAnimal(animal.id);
      owned += 1;
    }
  }
  const topUp = (id: string, count: number) => {
    const have = useGameStore.getState().itemCount(id);
    if (have < count) useGameStore.getState().addItem(id, count - have);
  };
  topUp('water', 50);
  topUp('feed', 50);
  for (const tree of TREE_LIST) topUp(seedIdOf(tree.id), 2);
  for (const item of FURNITURE) topUp(item.id, 1);
  for (const fish of FISH_ORDER) topUp(fish, 1);
  // 아지트 비밀 상자에 넣어 볼 보물 (전설 물고기는 위에서 하나씩)
  for (const treasure of ['shiny_kiwi', 'shiny_milk', 'medal']) topUp(treasure, 2);
  // 화면 알림 없이 조용히 (시험 준비 알림은 사용자가 볼 필요가 없다 — 사용자 요청)
  console.info('[dev] ?dev-all: 전부 채웠다');
}

/**
 * 개발용 ?dev-place=a,b: 마당 설치물을 처음 서는 자리 가까이(집 앞 길 양옆)에 놓는다 (새 설치물을 바로 볼 때).
 * 같은 주소로 다시 열어도 겹쳐 쌓이지 않게, 전에 이렇게 놓은 것(dev_ 로 시작)은 지우고 다시 놓는다. 오프라인 서버(5174)에서만.
 */
export function placeForTest(ids: string[]): void {
  if (storageMode() !== 'local') {
    console.warn('?dev-place 는 오프라인 서버(5174)에서만 씁니다.');
    return;
  }
  const yardIds = ids.filter((id) => FURNITURE_BY_ID[id]?.area === 'yard');
  // 집 앞 길(x = -8) 양옆에 번갈아: 왼쪽 -10.8, 오른쪽 -5.2 부터 2.6m 씩 바깥으로
  const spot = (i: number) => ({ x: i % 2 === 0 ? -10.8 - Math.floor(i / 2) * 2.6 : -5.2 + Math.floor(i / 2) * 2.6, z: -0.6 });
  useGameStore.setState((s) => ({
    yard: {
      ...s.yard,
      placed: [
        ...s.yard.placed.filter((p) => !p.instanceId.startsWith('dev_')),
        ...yardIds.map((id, i) => ({ instanceId: `dev_${id}`, itemId: id, ...spot(i), rotation: 0 })),
      ],
    },
  }));
  console.info(`[dev] ?dev-place: ${yardIds.join(', ')} 를 마당에 놓았다`);
}

/**
 * 개발용 ?dev-rank: 쥐 쫓기 랭킹에 시험 기록 TOP 명(5칸 ~ 50칸)을 넣고 쥐 쫓기 창을 연다. 오프라인 서버(5174)에서만.
 * 지난 시즌이 3개보다 적으면 "지난시즌-N" 기록으로 채워 끝내 둔다 ([지난 시즌 랭킹 보기] 시험용)
 */
export async function fillRanking(): Promise<void> {
  if (storageMode() !== 'local') {
    console.warn('?dev-rank 는 오프라인 서버(5174)에서만 씁니다.');
    return;
  }
  const board = await repositories().leaderboard.loadMouseChase();
  for (let n = (board.history ?? []).length + 1; n <= 3; n += 1) {
    for (let i = 1; i <= TOP; i += 1) {
      await repositories().leaderboard.submitMouseChase({
        playerId: `dev_past_${n}_${i}`,
        name: `지난${n}-${i}`,
        avatarId: AVATARS[(i + 3) % AVATARS.length].id,
        classId: null,
        best: i * (n + 1),
      });
    }
    await repositories().leaderboard.resetMouseChase();
  }
  for (let i = 1; i <= TOP; i += 1) {
    await repositories().leaderboard.submitMouseChase({
      playerId: `dev_rank_${i}`,
      name: `시험${i}`,
      avatarId: AVATARS[i % AVATARS.length].id,
      classId: null,
      best: i * 5,
    });
  }
  useUiStore.getState().openOverlay('mouseChase');
}
