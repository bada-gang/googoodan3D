/**
 * 밤 알림: 마굿간 문 손잡이 위에 뜨는 말풍선 "쥐가 들어왔다!" (사용자 요청 — 알림 글 대신).
 * 밤이고 이번 밤 쥐 쫓기 기회(3번)가 남았을 때만 보인다 (gameplay/useMouseChaseAvailable). 말풍선 모양은 props/SpeechBubble.
 */
import { useMouseChaseAvailable } from '../../../gameplay/useMouseChaseAvailable';
import { BUBBLE_TAIL, SpeechBubble } from '../../../props/SpeechBubble';
import { BARN } from './penLayout';

/** 판 너비 (m) — 문을 너무 가리지 않게 (1.4m 에서 사용자 요청으로 1.2배) */
const WIDTH = 1.7;
/** 마굿간 문 손잡이: 두 문짝 가운데, 높이는 건물(3.4m)의 약 21% (모델 원본 그림에서 잼). z 는 문 앞으로 살짝 띄워 문 장식에 파묻히지 않게 */
const HANDLE = { y: 0.72, z: BARN.z + 2.1 };
/** 꼬리 끝과 손잡이 사이 띄움 (사용자 요청: 화면에서 2cm 쯤 더 위로 = 약 0.3m) */
const TAIL_GAP = 0.38;
const POSITION: [number, number, number] = [BARN.x, HANDLE.y + TAIL_GAP + (WIDTH / 2) * BUBBLE_TAIL, HANDLE.z];

export function BarnMouseBubble(): React.ReactElement | null {
  const available = useMouseChaseAvailable();
  if (!available) return null;
  return <SpeechBubble text="쥐가 들어왔다!" position={POSITION} width={WIDTH} />;
}
