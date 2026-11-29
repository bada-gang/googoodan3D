/**
 * 모닥불(campfire)의 일렁이는 불꽃 (2026-11 사용자 요청: 가볍게 일렁이게).
 * 3D 모델 불꽃은 굳어 있어서, 그 위에 늘 카메라를 보는 불꽃 그림 판 2장(바깥 주황 · 안쪽 노랑)을 겹쳐
 * 크기 · 기울기 · 밝기를 조금씩 흔든다. 그리기 2번, 그림은 캔버스로 한 번만 만들어 같이 쓴다.
 * 밤에 퍼지는 빛은 따로 (rendering/dayNight 의 NightGlow, config/furniture3d 의 glow).
 * 놓는 곳: gameplay/decorate 의 PlacedFurniture (furniture3d 의 flame 이 있는 물건)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, type Sprite } from 'three';

let texture: CanvasTexture | null = null;

/** 아래가 둥글고 위가 뾰족한 불꽃 하나 (가운데가 밝다). 흰색으로 그려 두고 색은 재질에서 입힌다 */
function flameTexture(): CanvasTexture {
  if (texture) return texture;
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.beginPath();
  g.moveTo(w / 2, 4);
  g.bezierCurveTo(w * 0.62, h * 0.32, w * 0.98, h * 0.55, w * 0.9, h * 0.76);
  g.bezierCurveTo(w * 0.82, h * 0.98, w * 0.18, h * 0.98, w * 0.1, h * 0.76);
  g.bezierCurveTo(w * 0.02, h * 0.55, w * 0.38, h * 0.32, w / 2, 4);
  g.closePath();
  const fill = g.createRadialGradient(w / 2, h * 0.75, 2, w / 2, h * 0.62, h * 0.55);
  fill.addColorStop(0, 'rgba(255,255,255,1)');
  fill.addColorStop(0.55, 'rgba(255,255,255,0.75)');
  fill.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fill;
  g.fill();
  texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** 불꽃마다 흔들리는 박자를 다르게 (여러 개 놓아도 똑같이 흔들리지 않게) */
let seedCounter = 0;

export function CampfireFlame({ y, size }: { y: number; size: number }): React.ReactElement {
  const outer = useRef<Sprite>(null);
  const inner = useRef<Sprite>(null);
  const seed = useRef((seedCounter += 1.7));

  useFrame(() => {
    const t = performance.now() / 1000 + seed.current;
    // 여러 빠르기의 흔들림을 섞어 불규칙하게 (매 프레임 계산은 sin 몇 번뿐)
    const flicker = Math.sin(t * 9.3) * 0.07 + Math.sin(t * 17.1) * 0.04 + Math.sin(t * 3.1) * 0.05;
    const sway = Math.sin(t * 5.7) * 0.06 + Math.sin(t * 11.3) * 0.03;
    if (outer.current) {
      const h = size * (1 + flicker);
      outer.current.scale.set(size * 0.62 * (1 - flicker * 0.5), h, 1);
      outer.current.position.set(sway * size * 0.25, y + h / 2, 0);
      outer.current.material.rotation = sway * 0.35;
      outer.current.material.opacity = 0.85 + flicker;
    }
    if (inner.current) {
      const h = size * 0.62 * (1 - flicker * 0.8);
      inner.current.scale.set(size * 0.36, h, 1);
      inner.current.position.set(-sway * size * 0.12, y + h / 2 - size * 0.02, 0.01);
      inner.current.material.rotation = -sway * 0.25;
    }
  });

  return (
    <group>
      <sprite ref={outer} renderOrder={3}>
        <spriteMaterial
          map={flameTexture()}
          color="#ff8a2a"
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
      <sprite ref={inner} renderOrder={4}>
        <spriteMaterial
          map={flameTexture()}
          color="#ffe27a"
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}
