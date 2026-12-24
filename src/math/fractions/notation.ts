/**
 * 분수 글자 표기와 값.
 *
 * 문제 · 선택지 · 정답은 글자로 다룬다 (types/learning). 분수는 "3/8", 대분수는 "3 2/5", 소수는 "0.7" 로 적고,
 * 화면에서만 세로로 쌓아 그린다 (ui/common/MathText).
 */
export const frac = (num: number, den: number): string => `${num}/${den}`;
export const mixed = (whole: number, num: number, den: number): string => `${whole} ${num}/${den}`;

/** 글자 → 값. "3 2/5" → 3.4 */
export function valueOf(text: string): number {
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text);
  if (!m) return Number(text);
  return Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]);
}
