/**
 * 게임 시작 로딩: 마당 · 시장 3D 모델을 모두 받아 둔 뒤 화면을 연다 (2026-11 사용자 요청).
 * 받기 전에는 모델 자리에 임시 모양(찰흙처럼 보이는 것)이 보였다가 바뀌어서다.
 *
 *  - 미리 받는 것: 내 캐릭터 · 건물(집 · 마굿간 겉 · 가게 · 통) · 나무 · 숲 · 새싹 · 가축 · 열매
 *  - 미리 받지 않는 것: 집 안 가구 · 마당 설치물 · 마굿간 안 물건 — 그 장면에 처음 들어가거나 놓을 때 받는다 (사용자 결정)
 * 모델마다 따로 기다려 몇 개를 받았는지 센다 (uiStore preload → ui/screens/GameScreen 의 로딩 화면).
 * 한 번 받은 모델은 drei useGLTF 가 기억해 두어, 장면에서 다시 받지 않는다.
 * 너무 오래 걸리면(TIMEOUT_MS) 기다리지 않고 연다 — 못 받은 것은 장면에서 마저 받는다.
 */
import { Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { MODELS } from '@/config/models';
import { modelUrl } from '@/config/modelReady';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import { characterOf } from '@/types/game';

/** 이만큼 지나면 다 받지 못했어도 화면을 연다 (느린 와이파이에서 오래 막지 않게) */
const TIMEOUT_MS = 20_000;

function flatKeys(group: Record<string, string>): string[] {
  return Object.values(group);
}

/** 마당 · 시장에 나오는 모델 주소 (아직 만들지 않은 모델은 빼고) */
function outdoorUrls(characterKey: string): string[] {
  const keys = [
    characterKey,
    ...flatKeys(MODELS.buildings),
    ...flatKeys(MODELS.trees),
    ...flatKeys(MODELS.scenery),
    MODELS.sprout,
    ...flatKeys(MODELS.animals),
    ...flatKeys(MODELS.fruits),
  ];
  return [...new Set(keys)].map(modelUrl).filter((url): url is string => !!url);
}

const done = new Set<string>();

function finish(): void {
  const ui = useUiStore.getState();
  if (ui.modelsReady) return;
  ui.setModelsReady(true);
  ui.setBooting(false);
}

/** 모델 하나를 받는다 (그리지 않는다) */
function PreloadOne({ url, total }: { url: string; total: number }): null {
  useGLTF(url);
  useEffect(() => {
    done.add(url);
    useUiStore.getState().setPreload({ done: done.size, total });
    if (done.size >= total) finish();
  }, [url, total]);
  return null;
}

export function OutdoorPreload(): React.ReactElement | null {
  const characterId = useGameStore((s) => characterOf(s.profile));
  const urls = useMemo(() => outdoorUrls(MODELS.characters[characterId]), [characterId]);

  useEffect(() => {
    if (useUiStore.getState().modelsReady) return;
    useUiStore.getState().setPreload({ done: urls.filter((u) => done.has(u)).length, total: urls.length });
    if (urls.length === 0) finish();
    const timer = window.setTimeout(finish, TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [urls]);

  return (
    <>
      {urls.map((url) => (
        // 하나가 오래 걸려도 다른 것을 막지 않게 따로따로
        <Suspense key={url} fallback={null}>
          <PreloadOne url={url} total={urls.length} />
        </Suspense>
      ))}
    </>
  );
}
