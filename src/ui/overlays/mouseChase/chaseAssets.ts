/**
 * '쥐를 쫓아라!' 그림 미리 불러 두기 (렉 줄이기 3번, 2026-11).
 * 시작 화면을 여는 순간 그림 파일 읽기 · 풀기와 캐릭터 옆모습 찍기를 시작해서, 게임이 시작될 때(카운트다운)는 다 끝나 있게 한다.
 * 같은 그림은 한 번만 만든다 (판마다 새 그림을 만들어 다시 풀지 않게).
 */
import { ASSETS } from '@/config/assets';
import { MODELS } from '@/config/models';
import { modelUrl } from '@/config/modelReady';
import type { CharacterId } from '@/types/game';
import { realImageUrl } from '../../common/icons';
import { sideSprites, type CharacterSprites } from './characterSprite';

const images = new Map<string, HTMLImageElement | null>();

/** 그림 하나 (한 번만 만든다). 파일이 없으면 null */
export function chaseImage(key: string): HTMLImageElement | null {
  if (images.has(key)) return images.get(key)!;
  const url = realImageUrl(key);
  let image: HTMLImageElement | null = null;
  if (url) {
    image = new Image();
    image.src = url;
    // 그리기 전에 미리 풀어 둔다 (처음 그릴 때 멈칫하지 않게)
    void image.decode().catch(() => undefined);
  }
  images.set(key, image);
  return image;
}

/** 캐릭터 뛰는 옆모습 (3D 모델을 찍는다, 캐릭터마다 한 번) */
export function chaseSprites(characterId: CharacterId): Promise<CharacterSprites | null> {
  const file = modelUrl(MODELS.characters[characterId]);
  return file ? sideSprites(file) : Promise.resolve(null);
}

/** 시작 화면을 열 때 부른다: 게임에 쓸 그림을 모두 미리 준비하기 시작한다 */
export function preloadChase(characterId: CharacterId): void {
  void prepareChase(characterId);
}

/** 준비를 기다리는 가장 긴 시간 (ms). 느린 기기에서도 이보다 오래 막지 않는다 (못 끝낸 것은 게임 중에 마저 준비된다) */
const PREPARE_LIMIT_MS = 5000;

/**
 * 게임 시작 전 로딩 (사용자 요청: 시작 전에 조금 기다려도 되니 게임 중 렉이 걸릴 일은 미리).
 * 그림 파일 읽기 · 풀기, 캐릭터 뛰는 옆모습 찍기가 끝나면 끝난다.
 */
export function prepareChase(characterId: CharacterId): Promise<void> {
  const keys = [...Object.values(ASSETS.mouseChase), ASSETS.portraits[characterId]];
  const decoded = keys.map((key) => {
    const image = chaseImage(key);
    return image ? image.decode().catch(() => undefined) : Promise.resolve();
  });
  const all = Promise.all([...decoded, chaseSprites(characterId)]).then(() => undefined);
  const limit = new Promise<void>((resolve) => window.setTimeout(resolve, PREPARE_LIMIT_MS));
  return Promise.race([all, limit]);
}
