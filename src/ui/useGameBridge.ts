/**
 * 3D 월드 -> React 이벤트를 UI 상태로 옮긴다. (명세 71)
 */
import { useEffect } from 'react';
import { gameEvents } from '@/bridge/eventBus';
import { useUiStore } from '@/state/uiStore';
import { askMath } from './mathFlow';

export function useGameBridge(): void {
  useEffect(() => {
    const disposers = [
      gameEvents.on('scene:changed', ({ sceneKey }) => {
        useUiStore.getState().setScene(sceneKey);
        // 처음에는 마당 · 시장 · 마굿간 모델을 다 받은 뒤에 화면을 연다 (world/rendering/StartPreload 가 끈다)
        if (useUiStore.getState().modelsReady) useUiStore.getState().setBooting(false);
        // 장면이 바뀌면 열려 있던 오버레이는 닫는다.
        if (useUiStore.getState().overlay !== null) useUiStore.getState().closeOverlay();
      }),

      gameEvents.on('interaction:changed', ({ prompts }) => {
        useUiStore.getState().setPrompts(prompts);
      }),

      gameEvents.on('toast', (payload) => {
        useUiStore.getState().pushToast(payload);
      }),

      gameEvents.on('level:up', ({ level }) => {
        useUiStore.getState().showLevelUp(level);
      }),

      gameEvents.on('shop:open', ({ shop }) => {
        const overlay =
          shop === 'seed' ? 'shopSeed' : 'shopFurniture';
        useUiStore.getState().openOverlay(overlay);
      }),

      // 3D 월드가 문제를 요청하면 여기서 문제를 만들어 보여주고 결과를 돌려준다.
      gameEvents.on('math:request', ({ requestId, context, title }) => {
        void askMath(context, title, requestId).then(({ correct, wrongAttempts, failedQuestions }) => {
          gameEvents.emit('math:result', { requestId, correct, wrongAttempts, failedQuestions });
        });
      }),
    ];

    return () => {
      for (const dispose of disposers) dispose();
    };
  }, []);
}
