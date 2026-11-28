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
/** 판 크기 (m) — 문을 너무 가리지 않게 (1.4m 에서 사용자 요청으로 1.2배) */
const WIDTH = 1.7;
const HEIGHT = 0.85;
/** 마굿간 문 손잡이: 두 문짝 가운데, 높이는 건물(3.4m)의 약 21% (모델 원본 그림에서 잼). z 는 문 앞으로 살짝 띄워 문 장식에 파묻히지 않게 */
const HANDLE = { y: 0.72, z: BARN.z + 2.1 };
/** 꼬리 끝과 손잡이 사이 띄움 (사용자 요청: 화면에서 2cm 쯤 더 위로 = 약 0.3m) */
const TAIL_GAP = 0.38;
/** 말풍선 꼬리 끝이 손잡이 위에 오게: 꼬리 끝은 판 가운데에서 아래로 판 높이의 46% */
const POSITION: [number, number, number] = [BARN.x, HANDLE.y + TAIL_GAP + HEIGHT * 0.46, HANDLE.z];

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
    if (group.current) group.current.position.y = POSITION[1] + Math.sin(performance.now() / 450) * 0.04;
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
