/**
 * 글자 속의 분수를 교과서처럼 위아래로 쌓아 보여 준다: "17/5 = 3 2/5" → 분자 · 가로줄 · 분모.
 * 분수가 없는 글자는 그대로 나온다. 표기 규칙은 math/fractions/notation.
 * 쓰는 곳: 문제 창(식 · 보기 · 힌트), 연습 고르기의 예시, 선생님 화면의 자주 틀리는 문제
 */
import { Fragment } from 'react';

/** "3 2/5" 의 자연수 부분까지 한 덩어리로 (줄이 바뀔 때 떨어지지 않게) */
const FRACTION = /(?:(\d+) )?(\d+)\/(\d+)/g;

export function MathText({ text }: { text: string }): React.ReactElement {
  const parts: React.ReactNode[] = [];
  let from = 0;
  for (const match of text.matchAll(FRACTION)) {
    const [all, whole, num, den] = match;
    if (match.index > from) parts.push(<Fragment key={from}>{text.slice(from, match.index)}</Fragment>);
    parts.push(<Fraction key={`f${match.index}`} whole={whole} num={num} den={den} />);
    from = match.index + all.length;
  }
  if (from < text.length) parts.push(<Fragment key={from}>{text.slice(from)}</Fragment>);
  return <>{parts}</>;
}

function Fraction({ whole, num, den }: { whole?: string; num: string; den: string }): React.ReactElement {
  return (
    <span className="mx-[0.08em] inline-flex items-center align-middle whitespace-nowrap">
      {whole && <span className="mr-[0.12em]">{whole}</span>}
      <span className="inline-flex flex-col items-center text-[0.72em] leading-none">
        <span className="px-[0.2em] pb-[0.1em]">{num}</span>
        <span aria-hidden className="h-[0.09em] min-h-[2px] w-full rounded-full bg-current" />
        <span className="px-[0.2em] pt-[0.12em]">{den}</span>
      </span>
    </span>
  );
}
