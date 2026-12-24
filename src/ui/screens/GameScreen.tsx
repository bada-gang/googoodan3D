/**
 * 게임 화면: 3D 캔버스 위에 React UI 를 오버레이한다. (명세 68)
 *
 * 캔버스는 선명도를 위해 배율 조정 레이어 밖에서 실제 화면 크기로 그리고(GameScreen.Canvas),
 * UI 는 논리 해상도 레이어 안에서 그린다.
 */
import { GameCanvas } from '@/world/GameCanvas';
import { useUiStore } from '@/state/uiStore';
import { GameHUD } from '../hud/GameHUD';
import { TouchControls } from '../hud/TouchControls';
import { DecorateOverlay } from '../overlays/DecorateOverlay';
import { FarmShopOverlay } from '../overlays/FarmShopOverlay';
import { FishingOverlay } from '../overlays/FishingOverlay';
import { FurnitureShopOverlay } from '../overlays/FurnitureShopOverlay';
import { InventoryOverlay } from '../overlays/InventoryOverlay';
import { LevelUpOverlay } from '../overlays/LevelUpOverlay';
import { MathQuestionOverlay } from '../overlays/MathQuestionOverlay';
import { MiniGameOverlay } from '../overlays/MiniGameOverlay';
import { BarnAnimalsOverlay } from '../overlays/BarnAnimalsOverlay';
import { SecretBoxOverlay } from '../overlays/SecretBoxOverlay';
import { MouseChaseOverlay } from '../overlays/mouseChase/MouseChaseOverlay';
import { SeedPickerOverlay } from '../overlays/SeedPickerOverlay';
import { SettingsOverlay } from '../overlays/SettingsOverlay';
import { ToastLayer } from '../overlays/ToastLayer';
import { useGameBridge } from '../useGameBridge';

export function GameScreen(): React.ReactElement {
  useGameBridge();
  const overlay = useUiStore((s) => s.overlay);
  const booting = useUiStore((s) => s.booting);
  const preload = useUiStore((s) => s.preload);
  const scene = useUiStore((s) => s.currentScene);

  // 미니게임에는 자체 정보 막대가 있어서 상단 HUD 와 겹친다. 그동안은 숨긴다. (요청 5)
  const inMiniGame = scene === 'FruitCatchScene';

  return (
    <div className="pointer-events-none absolute inset-0">
      {!booting && (
        <>
          {!inMiniGame && <GameHUD />}
          <TouchControls />
        </>
      )}

      {/* 게임 시작 로딩: 마당 · 시장 · 헛간 모델을 다 받을 때까지 (world/rendering/StartPreload) — 받는 중인 임시 모양이 보이지 않게 덮는다 */}
      {booting && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-sky-soft">
          <p className="font-game animate-pulse text-[2.2rem] text-ink">구구 마을로 접속 중...</p>
          {preload && preload.total > 0 && (
            <p className="font-game text-[1.3rem] text-ink-soft tabular-nums">
              {preload.done} / {preload.total}
            </p>
          )}
        </div>
      )}

      <ToastLayer />

      {overlay === 'inventory' && <InventoryOverlay />}
      {overlay === 'shopSeed' && <FarmShopOverlay />}
      {overlay === 'shopFurniture' && <FurnitureShopOverlay />}
      {overlay === 'decorate' && <DecorateOverlay />}
      {overlay === 'settings' && <SettingsOverlay />}
      {overlay === 'mouseChase' && <MouseChaseOverlay />}
      {overlay === 'barnAnimals' && <BarnAnimalsOverlay />}
      {overlay === 'secretBox' && <SecretBoxOverlay />}

      <FishingOverlay />
      <SeedPickerOverlay />
      <MiniGameOverlay />
      <LevelUpOverlay />
      <MathQuestionOverlay />
    </div>
  );
}

/** 3D 캔버스만 담는 레이어. 배율 조정 레이어 밖에 둔다. */
GameScreen.Canvas = function GameScreenCanvas(): React.ReactElement {
  return <GameCanvas />;
};
