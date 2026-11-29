/**
 * 3D 세상에 띄우는 말풍선: 둥근 흰 풍선 + 아래 꼬리 + 게임 글꼴(Jua) 글자. 늘 카메라를 보는 판 하나 (그리기 1번).
 * 그림 파일 없이 캔버스에 그린다. 위아래로 살짝 떠다닌다.
 * 쓰는 곳: 마당 마굿간 문 위 "쥐가 들어왔다!"(yard/pen/BarnMouseBubble), 마굿간 쥐 위 "찍찍.."(barn/NightMouse).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';

/** 꼬리 끝은 판 가운데에서 아래로 판 높이의 이만큼 (꼬리 끝을 무엇 위에 맞출 때 쓴다) */
export const BUBBLE_TAIL = 0.46;

/**
 * 그림 배율: 512×256 기준으로 그리고 2배(1024×512) 크기로 만든다 (사용자 요청 — 글자가 흐려 보였다).
 * 화면에서 판이 그림보다 작으면 줄인 그림(밉맵)을 쓰는데, 원본이 크면 그만큼 덜 줄어 또렷하다.
 * 그리기 횟수는 같아 프레임에 영향이 없다 (그림 메모리만 말풍선 하나에 약 1.5MB 늘어남)
 */
const RESOLUTION = 2;

function drawBubble(text: string): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w * RESOLUTION;
  canvas.height = h * RESOLUTION;
  const g = canvas.getContext('2d')!;
  g.scale(RESOLUTION, RESOLUTION);
  const ink = '#4a3a2f';
  // 둥근 말풍선 + 아래 꼬리
  const r = 56;
  const top = 14;
  const bottom = 196;
  g.beginPath();
  g.moveTo(16 + r, top);
  g.arcTo(w - 16, top, w - 16, bottom, r);
  g.arcTo(w - 16, bottom, 16, bottom, r);
  g.lineTo(w / 2 + 34, bottom);
  g.lineTo(w / 2 - 6, h - 10);
  g.lineTo(w / 2 - 22, bottom);
  g.arcTo(16, bottom, 16, top, r);
  g.arcTo(16, top, w - 16, top, r);
  g.closePath();
  g.fillStyle = '#fffaf0';
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = ink;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = ink;
  // 짧은 글(찍찍..)은 풍선을 채우게 크게, 긴 글은 64px 그대로
  const font = (px: number) => `${px}px Jua, 'Noto Sans KR', sans-serif`;
  g.font = font(64);
  const fit = (64 * (w - 32) * 0.78) / Math.max(1, g.measureText(text).width);
  g.font = font(Math.round(Math.max(64, Math.min(120, fit))));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, (top + bottom) / 2 + 4);
  return canvas;
}

export function SpeechBubble({
  text,
  position,
  width,
  bob = 0.04,
}: {
  text: string;
  /** 판 가운데 자리 */
  position: [number, number, number];
  /** 판 너비 (m). 높이는 너비의 반 */
  width: number;
  /** 위아래로 떠다니는 폭 (m) */
  bob?: number;
}): React.ReactElement | null {
  // 글꼴을 불러온 뒤에 그린다 (먼저 그리면 기본 글꼴로 나온다).
  // 한글 웹 글꼴은 글자 묶음별로 나뉘어 있어서, 쓸 글자(text)를 같이 넘겨야 그 글자가 든 묶음까지 받는다
  // (글자 없이 부르면 다른 화면에서 그 글자를 이미 썼을 때만 Jua 로 나왔다 — 가끔 기본 글꼴이던 까닭)
  const [readyText, setReadyText] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    document.fonts
      .load('64px Jua', text)
      .catch(() => undefined)
      .finally(() => alive && setReadyText(text));
    return () => {
      alive = false;
    };
  }, [text]);
  const fontReady = readyText === text;
  const texture = useMemo(() => {
    if (!fontReady) return null;
    const t = new CanvasTexture(drawBubble(text));
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [fontReady, text]);
  useEffect(() => () => texture?.dispose(), [texture]);

  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.position.y = position[1] + Math.sin(performance.now() / 450) * bob;
  });

  if (!texture) return null;
  return (
    <group ref={group} position={position}>
      <Billboard>
        <mesh renderOrder={2}>
          <planeGeometry args={[width, width / 2]} />
          <meshBasicMaterial map={texture} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}
