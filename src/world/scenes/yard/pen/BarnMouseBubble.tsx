/**
 * 밤 알림: 마굿간 문 위에 뜨는 말풍선 "쥐가 들어왔다!" (사용자 요청 — 알림 글 대신).
 * 밤이고 이번 밤에 아직 쥐를 안 쫓았을 때만 보인다 (gameplay/useMouseChaseAvailable).
 * 말풍선은 그림 파일 없이 캔버스에 그린다 (게임 글꼴 Jua). 늘 카메라를 보는 판 하나라 그리기 1번이다.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { useMouseChaseAvailable } from '../../../gameplay/useMouseChaseAvailable';
import { BARN } from './penLayout';

const TEXT = '쥐가 들어왔다!';
/**
 * 마굿간 문 앞 위. 마당 카메라에서 마굿간 문은 화면 위쪽 끝이라, 너무 높으면 말풍선이 화면 밖으로 잘린다 —
 * 우리 안(문에서 2~6m 앞)에 서 있을 때 말풍선이 통째로 보이는 높이 · 자리로 맞췄다
 */
const POSITION: [number, number, number] = [BARN.x, 2.0, BARN.z + 2.8];
/** 판 크기 (m) */
const WIDTH = 2.4;
const HEIGHT = 1.2;

function drawBubble(): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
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
  g.font = "64px Jua, 'Noto Sans KR', sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(TEXT, w / 2, (top + bottom) / 2 + 4);
  return canvas;
}

export function BarnMouseBubble(): React.ReactElement | null {
  const available = useMouseChaseAvailable();
  // 글꼴을 불러온 뒤에 그린다 (먼저 그리면 기본 글꼴로 나온다)
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts
      .load("64px Jua")
      .catch(() => undefined)
      .finally(() => alive && setFontReady(true));
    return () => {
      alive = false;
    };
  }, []);
  const texture = useMemo(() => {
    if (!fontReady) return null;
    const t = new CanvasTexture(drawBubble());
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [fontReady]);
  useEffect(() => () => texture?.dispose(), [texture]);

  // 살짝 위아래로 떠다닌다
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.position.y = POSITION[1] + Math.sin(performance.now() / 450) * 0.08;
  });

  if (!available || !texture) return null;
  return (
    <group ref={group} position={POSITION}>
      <Billboard>
        <mesh renderOrder={2}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <meshBasicMaterial map={texture} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}
