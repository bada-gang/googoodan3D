/**
 * 화면 흐름과 오버레이 상태. 게임 데이터와 분리한다.
 */
import { create } from 'zustand';
import type { InteractionPrompt, SceneKey, ToastPayload } from '@/bridge/events';
import type { MathContext, MathQuestion } from '@/types/learning';
import type { PlacementArea } from '@/types/game';

/** 'ended' 는 수업을 끝내고 저장까지 마친 상태. 여기서는 게임으로 되돌아가지 않는다. */
export type AppScreen = 'class' | 'profile' | 'tables' | 'game' | 'ended';

export type OverlayKind =
  | null
  | 'inventory'
  | 'shopSeed'
  | 'shopFurniture'
  | 'decorate'
  | 'settings'
  | 'chest'
  | 'levelUp'
  /** 헛간 밤 미니 게임 '쥐를 쫓아라!' (ui/overlays/mouseChase) */
  | 'mouseChase'
  /** 동물 옮기기: 목장 ↔ 헛간 (ui/overlays/BarnAnimalsOverlay) */
  | 'barnAnimals'
  /** 아지트의 비밀 상자 (ui/overlays/SecretBoxOverlay) */
  | 'secretBox';

export interface ActiveMathRequest {
  requestId: string;
  context: MathContext;
  title: string;
  question: MathQuestion;
}

export interface ToastItem extends ToastPayload {
  id: number;
}

interface UiState {
  screen: AppScreen;
  currentScene: SceneKey;
  overlay: OverlayKind;
  prompts: InteractionPrompt[];
  math: ActiveMathRequest | null;
  toasts: ToastItem[];
  decorateArea: PlacementArea | null;
  levelUpTo: number | null;
  /** 로딩 중 표시 */
  booting: boolean;
  /**
   * 3D 월드 그리기를 멈춘다 (마지막 장면이 그대로 남는다). 화면을 다 덮는 미니 게임 중에 태블릿이 두 화면을 함께 그리지 않게
   * (world/WorldRoot 의 frameloop). 지금은 쥐를 쫓아라! 게임 화면이 켠다
   */
  worldPaused: boolean;
  /** 게임 시작 로딩: 마당 · 시장 · 헛간 모델을 몇 개 받았는지 (world/rendering/StartPreload). 아직 시작 전이면 null */
  preload: { done: number; total: number } | null;
  /** 마당 · 시장 · 헛간 모델을 다 받았는지 (그 전에는 booting 을 끄지 않는다) */
  modelsReady: boolean;

  setScreen: (screen: AppScreen) => void;
  setScene: (scene: SceneKey) => void;
  openOverlay: (overlay: OverlayKind) => void;
  closeOverlay: () => void;
  setPrompts: (prompts: InteractionPrompt[]) => void;
  setMath: (request: ActiveMathRequest | null) => void;
  pushToast: (toast: ToastPayload) => void;
  dismissToast: (id: number) => void;
  setDecorateArea: (area: PlacementArea | null) => void;
  showLevelUp: (level: number | null) => void;
  setBooting: (booting: boolean) => void;
  setWorldPaused: (paused: boolean) => void;
  setPreload: (preload: { done: number; total: number } | null) => void;
  setModelsReady: (ready: boolean) => void;
}

/** 이 장면에서 꾸미는 곳. 꾸밀 수 없는 장면(시장 · 헛간)이면 null */
export function decorateAreaOf(scene: SceneKey): PlacementArea | null {
  if (scene === 'YardScene') return 'yard';
  if (scene === 'HomeScene') return 'home';
  return scene === 'HideoutScene' ? 'hideout' : null;
}

let toastSeq = 0;

export const useUiStore = create<UiState>()((set) => ({
  screen: 'class',
  currentScene: 'YardScene',
  overlay: null,
  prompts: [],
  math: null,
  toasts: [],
  decorateArea: null,
  levelUpTo: null,
  booting: true,
  worldPaused: false,
  preload: null,
  modelsReady: false,

  setScreen: (screen) => set({ screen }),
  setScene: (currentScene) => set({ currentScene }),
  openOverlay: (overlay) => set({ overlay }),
  closeOverlay: () => set({ overlay: null }),
  setPrompts: (prompts) => set({ prompts }),
  setMath: (math) => set({ math }),

  pushToast: (toast) =>
    set((s) => {
      toastSeq += 1;
      const item: ToastItem = { ...toast, id: toastSeq };
      return { toasts: [...s.toasts, item].slice(-3) };
    }),

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setDecorateArea: (decorateArea) => set({ decorateArea }),
  showLevelUp: (levelUpTo) => set({ levelUpTo }),
  setBooting: (booting) => set({ booting }),
  setWorldPaused: (worldPaused) => set({ worldPaused }),
  setPreload: (preload) => set({ preload }),
  setModelsReady: (modelsReady) => set({ modelsReady }),
}));
