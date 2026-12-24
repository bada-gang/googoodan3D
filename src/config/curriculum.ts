/**
 * 무엇을 가르치는가. (명세 11)
 *
 * 연습하는 단 목록이 세 곳에 따로 적혀 있던 것을 여기로 모았다 —
 * 학생 선택 화면, 교사 화면, 연습 필요 판단.
 * 1단과 10단은 넣지 않는다. 2학년 교육과정의 곱셈구구는 2~9단이다.
 */
export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9] as const;

export type Table = (typeof TABLES)[number];

/**
 * 곱셈구구 말고 고를 수 있는 문제 묶음. 곱셈구구 단과 함께 여러 개를 고를 수 있다.
 * 문제 범위는 math/problemSets.ts 에 있다.
 * 이름표(div1 · div2 …)는 저장된 학생 선택 · 기록과 이어져 있어 바꾸지 않는다. 내용이 바뀌면 이름(LABEL)만 바꾼다.
 */
const CALC_SETS = ['div1', 'div2', 'div2r', 'sub'] as const;

/**
 * 분수 (2026-12 사용자 요청): 초등 3학년, 2022 개정 교육과정 [4수01-09] ~ [4수01-12]. 앞 넷은 3-1, 뒤 넷은 3-2 에서 배운다.
 * 문제 범위 · 오답은 math/fractions.
 */
const FRACTION_SETS = ['frpic', 'frcmp', 'frunit', 'frdec', 'frof', 'frkind', 'frmix', 'frimp'] as const;

export const PROBLEM_SETS = [...CALC_SETS, ...FRACTION_SETS] as const;

export type ProblemSet = (typeof PROBLEM_SETS)[number];
export type FractionSet = (typeof FRACTION_SETS)[number];

export function isFractionSet(set: string): set is FractionSet {
  return (FRACTION_SETS as readonly string[]).includes(set);
}

/** 고르는 화면 · 선생님 화면에서 묶음을 모아 보이는 단위 */
export const PROBLEM_GROUPS: { label: string; sets: readonly ProblemSet[] }[] = [
  { label: '나눗셈 · 뺄셈', sets: CALC_SETS },
  { label: '분수', sets: FRACTION_SETS },
];

/** 학생 화면 · 교사 화면에 보이는 묶음 이름 */
export const PROBLEM_SET_LABEL: Record<ProblemSet, string> = {
  // 2026-11: 예전 '한 자리 ÷ 한 자리'(8 ÷ 2) 대신 구구단을 거꾸로 써서 푸는 나눗셈 (사용자 요청)
  div1: '구구단으로 푸는 나눗셈',
  // 2026-11: 구구단을 거꾸로 써서는 못 푸는 것(몫이 두 자리)만 (사용자 요청)
  div2: '두 자리 ÷ 한 자리',
  div2r: '나머지가 있는 나눗셈',
  sub: '받아내림 뺄셈',
  frpic: '색칠한 부분 분수로 쓰기',
  frcmp: '분수의 크기 비교',
  frunit: '단위분수의 크기 비교',
  frdec: '분수와 소수',
  frof: '분수만큼 구하기',
  frkind: '진 · 가 · 대분수 찾기',
  frmix: '가분수 → 대분수',
  frimp: '대분수 → 가분수',
};

/** 묶음 버튼 아래 작은 예시 */
export const PROBLEM_SET_EXAMPLE: Record<ProblemSet, string> = {
  div1: '42 ÷ 6',
  div2: '84 ÷ 4',
  div2r: '45 ÷ 6 = 7 … 3',
  sub: '43 − 7',
  frpic: '8칸 중 3칸 = 3/8',
  frcmp: '3/7 < 5/7',
  frunit: '1/5 < 1/3',
  frdec: '7/10 = 0.7',
  frof: '12의 2/3 = 8',
  frkind: '7/4은 가분수',
  frmix: '17/5 = 3 2/5',
  frimp: '3 2/5 = 17/5',
};

export function isProblemSet(value: unknown): value is ProblemSet {
  return typeof value === 'string' && (PROBLEM_SETS as readonly string[]).includes(value);
}
