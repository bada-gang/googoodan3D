/**
 * 3D 월드의 뿌리. 캔버스 설정과 지금 보여줄 장면을 고른다.
 *
 * 태블릿 성능을 위해 화면 배율(dpr)을 1 로 고정한다 (화질 "보통"). 레티나 태블릿의 2~3배를 그대로 쓰면
 * 픽셀 수가 4~9배가 되어 프레임이 떨어진다. 프레임에 따라 화질을 바꾸던 장치는 사용자 요청으로 뺐다.
 * 그림자 경계는 PCF (soft 보다 픽셀마다 그림자를 덜 읽는다).
 * 화면을 다 덮는 미니 게임 중에는 그리기를 멈춘다 (uiStore worldPaused — 마지막 장면이 뒤에 그대로 남는다).
 * 다시 그릴 때 첫 프레임 시간이 길어도 움직이는 것들은 한 프레임 길이를 묶어 두어 순간이동하지 않는다.
 */
import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { PALETTE } from '@/config/artTokens';
import { useUiStore } from '@/state/uiStore';
import { gameEvents } from '@/bridge/eventBus';
import { DayNightSystem, NightStars } from './rendering/dayNight';
import { EffectsLayer } from './effects/effects';
import { InteractionSystem } from './systems/interaction';
import { Player } from './player/Player';
import { HOME_VIEW, HomeWorld } from './scenes/home/HomeWorld';
import { HIDEOUT_VIEW, HideoutWorld } from './scenes/hideout/HideoutWorld';
import { TownWorld } from './scenes/town/TownWorld';
import { YardWorld } from './scenes/yard/YardWorld';
import { BARN_VIEW, BarnWorld } from './scenes/barn/BarnWorld';
import { resetWorldScene, useWorldScene } from './state/scenes';
import { isIndoorScene, type WorldSceneKey } from './state/sceneStore';
import { DevHandle, FrameCap, FrameCounter } from './debug/DebugTools';
import { DEBUG_HANDLES, setupDevTools } from './debug/devSetup';
import { TEST_FLAGS } from './debug/testFlags';
import { SoftEnvironment, Sun } from './rendering/lighting';
import { CameraRig, type FixedView } from './systems/CameraRig';
import { StartPreload } from './rendering/StartPreload';
import { InputSystem } from './systems/InputSystem';

/** 지붕 아래 장면: 방 전체가 보이는 고정 카메라와, 벽 너머 빈 곳의 색 (하늘이 보이면 어색하다) */
const INDOOR: Partial<Record<WorldSceneKey, { view: FixedView; background: string }>> = {
  HomeScene: { view: HOME_VIEW, background: '#efe2cc' },
  // 나무 위라 난간 너머는 잎 그늘색
  HideoutScene: { view: HIDEOUT_VIEW, background: '#4d7f33' },
  // 지붕 그늘색
  BarnScene: { view: BARN_VIEW, background: '#4a3324' },
};

export default function WorldRoot(): React.ReactElement {
  const scene = useWorldScene((s) => s.scene);
  const indoor = isIndoorScene(scene);
  const room = INDOOR[scene];
  const paused = useUiStore((s) => s.worldPaused);

  useEffect(() => {
    // 게임 화면에 들어올 때는 마당에서 시작한다. 장면이 준비되면 HUD 가 뜬다 (useGameBridge 가 booting 을 끈다)
    resetWorldScene();
    gameEvents.emit('scene:changed', { sceneKey: 'YardScene' });
    // 콘솔 손잡이 · 개발용 주소 옵션(?dev-animals 등) (debug/devSetup)
    setupDevTools();
  }, []);

  return (
    <Canvas
      dpr={1}
      // ?cap30 이면 직접 박자를 맞춰 그린다 (FrameCap)
      frameloop={TEST_FLAGS.cap30 || paused ? 'never' : 'always'}
      shadows={TEST_FLAGS.noShadow ? false : 'percentage'}
      camera={{ position: [0, 9, 12], fov: 40, near: 0.5, far: 120 }}
      gl={{ antialias: !TEST_FLAGS.noAntialias, powerPreference: 'high-performance' }}
      style={{ background: PALETTE.skyBottom }}
    >
      {/* key 를 나눠야 바깥 · 집 안 배경이 각자 따로 만들어진다. 같은 자리라 하나를 같이 쓰면
          밤낮이 칠한 하늘색(노을 · 밤)이 집 안 배경에 남는다 */}
      {room ? (
        <color key={scene} attach="background" args={[room.background]} />
      ) : (
        <>
          <color key="outdoor" attach="background" args={[PALETTE.skyTop]} />
          <fog attach="fog" args={[PALETTE.skyBottom, 26, 60]} />
        </>
      )}

      <Sun />
      <SoftEnvironment />
      {/* 밤낮: 장면이 바뀌면 바로 그 장면의 하늘색으로 */}
      <DayNightSystem key={`daynight_${scene}`} outdoor={!indoor} />
      {!indoor && <NightStars />}
      {/* 장면이 바뀌면 카메라를 새 자리로 바로 옮긴다 (날아가면 어지럽다) */}
      {/* 지붕 아래 장면은 방 전체가 보이게 카메라를 고정한다 */}
      <CameraRig key={`camera_${scene}`} fixed={room?.view} />
      <InputSystem />
      <InteractionSystem />
      {/* 게임 시작 로딩: 마당 · 시장 모델을 미리 받는다 (그동안 로딩 화면, ui/screens/GameScreen) */}
      <StartPreload />

      {scene === 'YardScene' && <YardWorld />}
      {scene === 'HomeScene' && <HomeWorld />}
      {scene === 'HideoutScene' && <HideoutWorld />}
      {scene === 'BarnScene' && <BarnWorld />}
      {scene === 'TownScene' && <TownWorld />}
      <Player />
      <EffectsLayer />
      <FrameCounter />
      {TEST_FLAGS.cap30 && !paused && <FrameCap fps={30} />}
      {(import.meta.env.DEV || DEBUG_HANDLES) && <DevHandle />}
    </Canvas>
  );
}
