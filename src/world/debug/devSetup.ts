/**
 * 개발 중(또는 배포본에서 ?debug) 쓰는 콘솔 손잡이와 개발용 주소 옵션. WorldRoot 가 처음 뜰 때 한 번 부른다.
 *   ?dev-furniture  가구 · 장식을 하나씩 가방에
 *   ?dev-animals    동물을 한 마리씩
 *   ?dev-ready      밭마다 열매, 동물 생산물 준비 (저장된 상태를 실제로 바꾼다 — 시험 학생으로만)
 *   ?dev-all        전부 있음: 10레벨 · 돈 · 모든 동물(최대 마릿수) · 밭 8칸에 열매 맺은 나무 · 씨앗 · 가구 · 물고기 도감 (devAll.ts)
 *   ?dev-rank       쥐 쫓기 랭킹에 시험 기록 10명을 넣고 쥐 쫓기 창을 바로 연다, 지난 시즌이 없으면 하나 만든다 (?daytime=night 와 함께 — 오프라인 서버에서만)
 *   ?dev-shiny      한 번에 맞히면 언제나 영롱한 수확물이 나온다 (config/shiny)
 *   ?dev-place=a,b  마당 설치물을 처음 서는 자리 앞에 바로 놓는다 (예: ?dev-place=duck_pond,campfire — 오프라인 서버에서만)
 */
import { gameEvents } from '@/bridge/eventBus';
import { FURNITURE } from '@/config/catalog';
import { SHINY_TEST } from '@/config/shiny';
import { useGameStore } from '@/state/gameStore';
import { decorateFloorHover, decorateFloorTap, useDecorate } from '../gameplay/decorate';
import { input, obstacles, player } from '../state/runtime';
import { useWorldScene } from '../state/scenes';
import { fillEverything, fillRanking, placeForTest } from './devAll';

/** 배포본에서도 주소에 ?debug 를 붙이면 콘솔 손잡이(__googooWorld · __googooR3f)를 열어 둔다 (태블릿 성능 점검용) */
export const DEBUG_HANDLES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

export function setupDevTools(): void {
  // 개발 중(또는 배포본에서 ?debug) 콘솔에서 캐릭터 위치·입력을 들여다볼 수 있게 해 둔다. 성능 측정에도 쓴다
  if (import.meta.env.DEV || DEBUG_HANDLES) {
    (window as unknown as { __googooWorld?: unknown }).__googooWorld = {
      player,
      input,
      obstacles,
      // 게임이 실제로 쓰는 것과 같은 것 (콘솔에서 import 하면 개발 서버가 다른 사본을 줄 수 있다)
      store: useGameStore,
      scene: useWorldScene,
      decorate: { tap: decorateFloorTap, hover: decorateFloorHover, state: useDecorate },
      events: gameEvents,
    };
  }
  if (import.meta.env.DEV) {
    // 주소에 ?dev-animals 를 붙이면 동물을 한 마리씩 넣어 준다 (시장이 생기기 전 시험용)
    // ?dev-furniture 면 가구 · 장식을 하나씩 가방에 넣어 준다 (시장이 생기기 전 꾸미기 시험용)
    if (new URLSearchParams(window.location.search).has('dev-furniture')) {
      const store = useGameStore.getState();
      for (const item of FURNITURE) {
        if (store.itemCount(item.id) === 0) useGameStore.getState().addItem(item.id);
      }
    }
    if (new URLSearchParams(window.location.search).has('dev-animals')) {
      const store = useGameStore.getState();
      for (const species of ['chicken', 'goat', 'sheep', 'cow', 'bee'] as const) {
        if (!store.animals.some((a) => a.species === species)) useGameStore.getState().addAnimal(species);
      }
    }
    // ?dev-all 이면 지금 고른 학생을 "전부 있음"으로 채운다 (오프라인 시험용, devAll.ts)
    if (new URLSearchParams(window.location.search).has('dev-all')) fillEverything();
    // ?dev-rank 면 쥐 쫓기 랭킹을 10명으로 채우고 창을 연다 (devAll.ts)
    if (new URLSearchParams(window.location.search).has('dev-rank')) void fillRanking();
    // ?dev-place=a,b 면 마당 설치물을 처음 서는 자리 앞에 놓는다 (새 설치물 바로 보기, devAll.ts)
    const place = new URLSearchParams(window.location.search).get('dev-place');
    if (place) placeForTest(place.split(',').map((id) => id.trim()).filter(Boolean));
    // ?dev-shiny 면 한 번에 맞힐 때마다 영롱한 수확물이 나온다 (영롱한 연출 · 가게 시험용, config/shiny)
    if (new URLSearchParams(window.location.search).has('dev-shiny')) SHINY_TEST.always = true;
    // ?dev-ready 면 밭마다 열매가 열리고(빈 밭엔 사과나무) 동물은 생산물이 준비된다 (수확 소리 · 연출 시험용)
    if (new URLSearchParams(window.location.search).has('dev-ready')) {
      useGameStore.setState((s) => ({
        plots: s.plots.map((plot) => ({
          ...plot,
          species: plot.species ?? 'apple',
          stage: 'fruiting',
          fruitCount: Math.max(plot.fruitCount, 5),
        })),
        animals: s.animals.map((animal) => ({ ...animal, produceReady: true })),
      }));
    }
  }
}
