/**
 * 똑같이 나눈 모양에서 몇 칸을 색칠한 그림 (분수 문제 '색칠한 부분', math/fractions).
 * 코드로 그리는 그림이라 새 그림 파일은 없다. 막대는 parts 칸, 원은 parts 조각이다.
 */
import type { PartsFigure } from '@/types/learning';

const FILL = '#f6a23c';
const EMPTY = '#fffaf0';
const LINE = 'var(--color-ink)';

export function PartsPicture({ figure }: { figure: PartsFigure }): React.ReactElement {
  const { shape, parts, filled } = figure;
  const label = `똑같이 ${parts}칸으로 나눈 것 중 ${filled}칸 색칠`;
  if (shape === 'bar') {
    const width = 480 / parts;
    return (
      <svg viewBox="0 0 488 98" className="h-[98px] w-[488px]" role="img" aria-label={label}>
        {Array.from({ length: parts }, (_, i) => (
          <rect key={i} x={4 + i * width} y={4} width={width} height={90} fill={i < filled ? FILL : EMPTY} stroke={LINE} strokeWidth={4} />
        ))}
      </svg>
    );
  }
  // 12시 방향에서 시작해 시계 방향으로
  const point = (i: number) => {
    const angle = (i / parts) * Math.PI * 2 - Math.PI / 2;
    return `${80 + Math.cos(angle) * 74} ${80 + Math.sin(angle) * 74}`;
  };
  return (
    <svg viewBox="0 0 160 160" className="h-[160px] w-[160px]" role="img" aria-label={label}>
      {Array.from({ length: parts }, (_, i) => (
        <path
          key={i}
          d={`M80 80 L${point(i)} A74 74 0 0 1 ${point(i + 1)} Z`}
          fill={i < filled ? FILL : EMPTY}
          stroke={LINE}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
