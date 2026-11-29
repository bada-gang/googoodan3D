/**
 * 모닥불(campfire)의 일렁이는 불꽃 (2026-11 사용자 요청: 가볍게 일렁이게).
 * 3D 모델 불꽃은 굳어 있어서, 그 위에 늘 카메라를 보는 불꽃 그림 판 1장을 겹쳐 크기 · 기울기 · 밝기를 조금씩 흔든다.
 * 그림 한 장에 바깥 주황 불꽃과 안쪽 노란 불꽃을 함께 그려 그리기 1번 (예전 2장 → 사용자 요청으로 1장).
 * 그림은 캔버스로 한 번만 만들어 모든 모닥불이 같이 쓴다.
 * 밤에 퍼지는 빛은 따로 (rendering/dayNight 의 NightGlow, config/furniture3d 의 glow).
 * 놓는 곳: gameplay/decorate 의 PlacedFurniture (furniture3d 의 flame 이 있는 물건)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, type Sprite } from 'three';

let texture: CanvasTexture | null = null;

/** 아래가 둥글고 위가 뾰족한 불꽃 모양 (가로 w · 세로 h, 밑동 가운데가 (cx, bottom)) */
function flamePath(g: CanvasRenderingContext2D, cx: number, bottom: number, w: number, h: number): void {
  const top = bottom - h;
  g.beginPath();
  g.moveTo(cx, top);
  g.bezierCurveTo(cx + w * 0.12, top + h * 0.3, cx + w * 0.48, top + h * 0.52, cx + w * 0.4, top + h * 0.76);
  g.bezierCurveTo(cx + w * 0.32, bottom, cx - w * 0.32, bottom, cx - w * 0.4, top + h * 0.76);
  g.bezierCurveTo(cx - w * 0.48, top + h * 0.52, cx - w * 0.12, top + h * 0.3, cx, top);
  g.closePath();
}

/** 바깥 주황 불꽃 + 안쪽 노란 불꽃 (가운데가 밝고 가장자리는 사라진다) */
function flameTexture(): CanvasTexture {
  if (texture) return texture;
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const layer = (fw: number, fh: number, color: string) => {
    flamePath(g, w / 2, h - 4, fw, fh);
    const fill = g.createRadialGradient(w / 2, h - fh * 0.25, 2, w / 2, h - fh * 0.38, fh * 0.55);
    fill.addColorStop(0, color.replace('A', '1'));
    fill.addColorStop(0.55, color.replace('A', '0.75'));
    fill.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = fill;
    g.fill();
  };
  // 더해 그리기(빛처럼 겹칠수록 밝아짐)라 안쪽 노랑은 바깥 주황 위에서 더 밝게 보인다
  g.globalCompositeOperation = 'lighter';
  layer(w, h - 6, 'rgba(255,138,42,A)');
  layer(w * 0.55, (h - 6) * 0.62, 'rgba(255,226,122,A)');
  texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** 불꽃마다 흔들리는 박자를 다르게 (여러 개 놓아도 똑같이 흔들리지 않게) */
let seedCounter = 0;

export function CampfireFlame({ y, size }: { y: number; size: number }): React.ReactElement {
  const flame = useRef<Sprite>(null);
  const seed = useRef((seedCounter += 1.7));

  useFrame(() => {
    if (!flame.current) return;
    const t = performance.now() / 1000 + seed.current;
    // 여러 빠르기의 흔들림을 섞어 불규칙하게 (매 프레임 계산은 sin 몇 번뿐)
    const flicker = Math.sin(t * 9.3) * 0.07 + Math.sin(t * 17.1) * 0.04 + Math.sin(t * 3.1) * 0.05;
    const sway = Math.sin(t * 5.7) * 0.06 + Math.sin(t * 11.3) * 0.03;
    const h = size * (1 + flicker);
    flame.current.scale.set(size * 0.62 * (1 - flicker * 0.5), h, 1);
    flame.current.position.set(sway * size * 0.25, y + h / 2, 0);
    flame.current.material.rotation = sway * 0.35;
    flame.current.material.opacity = 0.88 + flicker;
  });

  return (
    <sprite ref={flame} renderOrder={3}>
      <spriteMaterial map={flameTexture()} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
