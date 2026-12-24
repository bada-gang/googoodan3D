/**
 * 게임 시작 로딩: 마당 · 시장 · 마굿간 안에 나오는 것을 모두 받아 둔 뒤 화면을 연다 (2026-11 사용자 요청).
 * 받기 전에는 모델 자리에 임시 모양(찰흙처럼 보이는 것)이 보였다가 바뀌어서다.
 *
 *  - 미리 받는 것: 내 캐릭터 · 건물(집 · 마굿간 겉 · 가게 · 통) · 나무 · 숲 · 새싹 · 가축 · 열매
 *  - 마굿간 안: 물건 모델 · 벽 판자 · 다락 창 풍경 · 쥐 그림. 학생 거의 모두가 쥐 쫓기를 하러 들어가서다 (2026-12 사용자 요청)
 *  - 미리 받지 않는 것: 집 안 가구 · 마당 설치물 — 그 장면에 처음 들어가거나 놓을 때 받는다 (사용자 결정)
 * 파일마다 따로 기다려 몇 개를 받았는지 센다 (uiStore preload → ui/screens/GameScreen 의 로딩 화면).
 * 한 번 받은 것은 drei useGLTF · useTexture 가 기억해 두어, 장면에서 다시 받지 않는다.
 * 하나를 못 받아도 받은 것으로 치고 넘어간다 (그 자리는 장면에서 임시 모양이 된다).
 * 너무 오래 걸리면(TIMEOUT_MS) 기다리지 않고 연다 — 못 받은 것은 장면에서 마저 받는다.
 */
import { Suspense, useEffect, useMemo } from 'react';
import { useGLTF, useTexture } from '@react-three/drei';
import { isArtReady, realAssetUrl } from '@/config/artReady';
import { ASSETS } from '@/config/assets';
import { MODELS } from '@/config/models';
import { modelUrl } from '@/config/modelReady';
import { useGameStore } from '@/state/gameStore';
import { useUiStore } from '@/state/uiStore';
import { characterOf } from '@/types/game';
import { LoadFailureGuard } from './assets';

/** 이만큼 지나면 다 받지 못했어도 화면을 연다 (느린 와이파이에서 오래 막지 않게) */
const TIMEOUT_MS = 20_000;

function flatKeys(group: Record<string, string>): string[] {
  return Object.values(group);
}

/** 마당 · 시장 · 마굿간 안에 나오는 모델 주소 (아직 만들지 않은 모델은 빼고) */
function modelUrls(characterKey: string): string[] {
  const keys = [
    characterKey,
    ...flatKeys(MODELS.buildings),
    ...flatKeys(MODELS.trees),
    ...flatKeys(MODELS.scenery),
    MODELS.sprout,
    ...flatKeys(MODELS.animals),
    ...flatKeys(MODELS.fruits),
    ...flatKeys(MODELS.barnProps),
  ];
  return [...new Set(keys)].map(modelUrl).filter((url): url is string => !!url);
}

/** 마굿간 안에서 처음 쓰는 그림 (바닥 흙 · 잔디는 마당에서 이미 쓴다) */
const BARN_TEXTURES = [ASSETS.textures.floor, ASSETS.environment.barnWindow, ASSETS.mouseChase.mouseRun];

function textureUrls(): string[] {
  return BARN_TEXTURES.map((key) => (isArtReady(key) ? realAssetUrl(key) : null)).filter((url): url is string => !!url);
}

const done = new Set<string>();

function finish(): void {
  const ui = useUiStore.getState();
  if (ui.modelsReady) return;
  ui.setModelsReady(true);
  ui.setBooting(false);
}

interface One {
  url: string;
  total: number;
}

/** 모델 하나를 받는다 (그리지 않는다) */
function PreloadModel({ url, total }: One): React.ReactElement {
  useGLTF(url);
  return <Done url={url} total={total} />;
}

/** 그림 하나를 받아 그래픽 카드에까지 올려 둔다 */
function PreloadTexture({ url, total }: One): React.ReactElement {
  useTexture(url);
  return <Done url={url} total={total} />;
}

/** 하나 끝남 (받았거나, 못 받아서 넘어가거나) */
function Done({ url, total }: One): null {
  useEffect(() => {
    done.add(url);
    useUiStore.getState().setPreload({ done: done.size, total });
    if (done.size >= total) finish();
  }, [url, total]);
  return null;
}

export function StartPreload(): React.ReactElement | null {
  const characterId = useGameStore((s) => characterOf(s.profile));
  const models = useMemo(() => modelUrls(MODELS.characters[characterId]), [characterId]);
  const textures = useMemo(textureUrls, []);
  const urls = useMemo(() => [...models, ...textures], [models, textures]);
  const total = urls.length;

  useEffect(() => {
    if (useUiStore.getState().modelsReady) return;
    useUiStore.getState().setPreload({ done: urls.filter((u) => done.has(u)).length, total: urls.length });
    if (urls.length === 0) finish();
    const timer = window.setTimeout(finish, TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [urls]);

  return (
    <>
      {urls.map((url, i) => (
        // 하나가 오래 걸리거나 실패해도 다른 것을 막지 않게 따로따로
        <LoadFailureGuard key={url} fallback={<Done url={url} total={total} />} label={url}>
          <Suspense fallback={null}>
            {i < models.length ? <PreloadModel url={url} total={total} /> : <PreloadTexture url={url} total={total} />}
          </Suspense>
        </LoadFailureGuard>
      ))}
    </>
  );
}
