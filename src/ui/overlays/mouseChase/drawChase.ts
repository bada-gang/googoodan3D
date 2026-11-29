/**
 * '쥐를 쫓아라!' 그리기 (캔버스 2D). 규칙은 chaseGame.ts.
 * 3D 장면 위에 띄우는 평면 화면 (게임 중에는 3D 를 멈춘다). 그림 몇 장을 매 프레임 그린다 — 화면 전체를 덮는 칠하기(바탕 · 벽 · 어둡게)가 가장 무겁다.
 * 그림(config/assets 의 ASSETS.mouseChase, 캐릭터 고르기 그림)이 아직 없으면 단순한 모양으로 대신한다.
 */
import type { ChaseGame } from './chaseGame';

export interface ChaseImages {
  wall: HTMLImageElement | null;
  bale: HTMLImageElement | null;
  mouseRun: HTMLImageElement | null;
  mouseScared: HTMLImageElement | null;
  /** 내 캐릭터: 뛰는 옆모습(characterSprite)이 준비되기 전에는 고르기 그림 */
  player: HTMLImageElement | HTMLCanvasElement | null;
  /** 뛰는 옆모습 [A, B] (오른쪽을 봄). 한 칸 오를 때마다 번갈아 그린다 */
  playerRun: HTMLCanvasElement[] | null;
}

/** 화면 따라가기 (그리기 사이에 이어진다) */
export interface ChaseCamera {
  index: number;
  column: number;
}

/** 쥐는 캐릭터보다 이만큼 앞 칸에서 달아난다 */
const MOUSE_AHEAD = 3;

let wallPattern: { image: HTMLImageElement; pattern: CanvasPattern } | null = null;

type Sprite = HTMLImageElement | HTMLCanvasElement;

function ready<T extends Sprite>(image: T | null): image is T {
  if (!image) return false;
  return image instanceof HTMLCanvasElement ? image.width > 0 : image.complete && image.naturalWidth > 0;
}

function sizeOf(image: Sprite): { w: number; h: number } {
  return image instanceof HTMLCanvasElement ? { w: image.width, h: image.height } : { w: image.naturalWidth, h: image.naturalHeight };
}

/** 그림을 가운데 아래 기준으로 (발이 칸 위에 닿게). flip 이면 좌우를 뒤집는다 */
function drawSprite(g: CanvasRenderingContext2D, image: Sprite, x: number, y: number, height: number, flip = false, tilt = 0): void {
  const { w, h } = sizeOf(image);
  const width = (height * w) / h;
  g.save();
  g.translate(x, y);
  if (tilt) g.rotate(tilt);
  if (flip) g.scale(-1, 1);
  g.drawImage(image, -width / 2, -height, width, height);
  g.restore();
}

/** 쥐가 깜짝 놀라 있는 시간 (초). 2026-11 사용자 요청: 1.3 → 2/3 */
const SCARED_SECONDS = 0.87;
/** 그중 펄쩍 뛰는 시간 (초, 0.6 → 2/3) */
const SCARED_HOP_SECONDS = 0.4;

/** 화면 확대 (2026-11 사용자 요청: 20% 더 가까이). 건초 · 캐릭터 · 쥐 · 벽 무늬가 함께 커진다 */
const ZOOM = 1.2;

export function drawChase(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  game: ChaseGame,
  camera: ChaseCamera,
  images: ChaseImages,
  now: number,
  dt: number,
  /** 가장자리 어둡게 · 달빛을 이 캔버스에 매 프레임 그릴지. ?chasefast 면 따로 한 번만 그린 덮개(drawChaseShade)를 쓴다 */
  shadeInCanvas = true,
): void {
  // 칸 크기: 화면 너비에 맞춘다 (한 줄에 6.5칸 ÷ ZOOM 쯤). 건초 그림은 원래 비율로 그리고 (납작하게 누르지 않는다),
  // 칸끼리 위아래로 겹쳐 계단처럼 쌓인 모습이 되게 한다
  const baleW = (w / 6.5) * ZOOM;
  const baleH = baleW * 0.62;
  const stepX = baleW * 0.92;
  const stepY = baleW * 0.44;
  /** 건초 그림 안에서 윗면이 있는 높이 (그림 위쪽 투명한 부분을 빼고) */
  const BALE_TOP = 0.2;

  // 화면이 캐릭터를 부드럽게 따라간다. 가로는 캐릭터와 4칸 앞의 가운데를 비춰, 한쪽으로 길게 이어져도 갈 길이 보이게
  const follow = 1 - Math.exp(-dt * 10);
  camera.index += (game.index - camera.index) * follow;
  const lookAhead = (game.columns[game.index] + game.columns[game.index + 4]) / 2;
  camera.column += (lookAhead - camera.column) * follow * 0.6;
  const baseY = h * 0.74;
  const xOf = (i: number) => w / 2 + (game.columns[i] - camera.column) * stepX;
  const yOf = (i: number) => baseY - (i - camera.index) * stepY;

  // 미끄러진 순간 화면이 흔들린다
  const slipAge = game.end === 'slip' ? now - game.endedAt : Infinity;
  const shake = slipAge < 0.35 ? (1 - slipAge / 0.35) * 10 : 0;
  g.save();
  g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  // 배경: 밤 마굿간 판자 벽 (위로 올라갈수록 천천히 흘러내린다)
  g.fillStyle = '#232b47';
  g.fillRect(-20, -20, w + 40, h + 40);
  if (ready(images.wall)) {
    if (!wallPattern || wallPattern.image !== images.wall) {
      const pattern = g.createPattern(images.wall, 'repeat');
      if (pattern) wallPattern = { image: images.wall, pattern };
    }
    if (wallPattern) {
      const tile = w * 0.75 * ZOOM;
      const scale = tile / images.wall.naturalWidth;
      const scroll = ((camera.index * stepY * 0.45) % tile + tile) % tile;
      g.save();
      g.translate(0, scroll);
      g.scale(scale, scale);
      g.fillStyle = wallPattern.pattern;
      g.fillRect(-20 / scale, -tile / scale, (w + 40) / scale, (h + tile * 2) / scale);
      g.restore();
    }
  }

  // 건초 더미: 높은 칸부터 그려 아래 칸이 앞에 오게
  const from = Math.max(0, game.index - 6);
  const to = game.index + 16;
  for (let i = to; i >= from; i -= 1) {
    const x = xOf(i);
    const y = yOf(i);
    if (y < -baleH * 2 || y > h + baleH) continue;
    if (ready(images.bale)) {
      const drawH = (baleW * images.bale.naturalHeight) / images.bale.naturalWidth;
      g.drawImage(images.bale, x - baleW / 2, y - drawH * BALE_TOP, baleW, drawH);
    } else {
      g.fillStyle = '#d9a441';
      g.fillRect(x - baleW / 2 + 2, y - baleH * 0.25, baleW - 4, baleH * 0.9);
    }
  }

  // 쥐: 몇 칸 앞에서 깡충깡충. 문제를 한 번에 맞히면 깜짝 놀라 펄쩍
  const mouseIndex = game.index + MOUSE_AHEAD;
  const scaredAge = now - game.scaredAt;
  const scared = game.scaredAt >= 0 && scaredAge < SCARED_SECONDS;
  const mouseImage = scared ? images.mouseScared : images.mouseRun;
  const hop = scared ? Math.sin(Math.min(1, scaredAge / SCARED_HOP_SECONDS) * Math.PI) * baleH * 1.4 : Math.abs(Math.sin(now * 7)) * baleH * 0.18;
  const mx = xOf(mouseIndex);
  const my = yOf(mouseIndex) - hop;
  const mouseFacesLeft = game.direction(mouseIndex + 1) === -1;
  if (ready(mouseImage)) {
    drawSprite(g, mouseImage, mx, my + baleH * 0.05, baleH * (scared ? 1.25 : 1.05), !scared && mouseFacesLeft);
  } else {
    g.fillStyle = '#9a9ca6';
    g.beginPath();
    g.ellipse(mx, my - baleH * 0.3, baleW * 0.28, baleH * 0.3, 0, 0, Math.PI * 2);
    g.fill();
  }

  // 내 캐릭터: 오를 때 깡충, 미끄러지면 기울며 떨어진다
  const stepAge = now - game.steppedAt;
  const jump = game.steppedAt >= 0 && stepAge < 0.18 ? Math.sin((stepAge / 0.18) * Math.PI) * baleH * 0.45 : 0;
  const fall = game.end === 'slip' ? Math.min(1, slipAge / 0.6) : 0;
  const px = xOf(game.index) + fall * game.facing * stepX * 0.6;
  const py = yOf(game.index) - jump + fall * fall * h * 0.5;
  const playerHeight = baleH * 1.9;
  // 뛰는 모습 A · B 를 한 칸마다 번갈아 (왼쪽을 볼 때는 뒤집어 그린다)
  const run = images.playerRun;
  const playerImage = run && run.length > 0 ? run[game.index % run.length] : images.player;
  if (ready(playerImage)) {
    drawSprite(g, playerImage, px, py + baleH * 0.05, playerHeight, game.facing === -1, fall * game.facing * 1.2);
  } else {
    g.fillStyle = '#3f6fa8';
    g.fillRect(px - baleW * 0.2, py - playerHeight * 0.6, baleW * 0.4, playerHeight * 0.6);
    g.fillStyle = '#f3cfa8';
    g.beginPath();
    g.arc(px, py - playerHeight * 0.75, baleW * 0.2, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  // 가장자리를 어둡게 (밤 마굿간의 깊이감) + 위쪽에서 들어오는 달빛. 색 번짐은 화면 크기가 바뀔 때만 새로 만든다
  if (shadeInCanvas) drawChaseShade(g, w, h);
}

/** 가장자리 어둡게 + 달빛. 게임 캔버스에 매 프레임, 또는 (?chasefast) 위에 겹친 덮개 캔버스에 크기가 바뀔 때만 한 번 */
export function drawChaseShade(g: CanvasRenderingContext2D, w: number, h: number): void {
  const light = lighting(g, w, h);
  g.fillStyle = light.edge;
  g.fillRect(0, 0, w, h);
  g.fillStyle = light.moon;
  g.fillRect(0, 0, w, h * 0.4);
}

/** 가장자리 어둡게 · 달빛 색 번짐 (화면 크기마다 한 번만 만든다 — 매 프레임 만들지 않게) */
let lightCache: { g: CanvasRenderingContext2D; w: number; h: number; edge: CanvasGradient; moon: CanvasGradient } | null = null;

function lighting(g: CanvasRenderingContext2D, w: number, h: number): { edge: CanvasGradient; moon: CanvasGradient } {
  if (lightCache && lightCache.g === g && lightCache.w === w && lightCache.h === h) return lightCache;
  const edge = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.max(w, h) * 0.75);
  edge.addColorStop(0, 'rgba(10,12,28,0)');
  edge.addColorStop(1, 'rgba(10,12,28,0.55)');
  const moon = g.createLinearGradient(0, 0, 0, h * 0.4);
  moon.addColorStop(0, 'rgba(255,240,200,0.16)');
  moon.addColorStop(1, 'rgba(255,240,200,0)');
  lightCache = { g, w, h, edge, moon };
  return lightCache;
}
