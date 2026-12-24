/**
 * 곱셈구구 말고 고를 수 있는 문제 묶음: 문제 범위 · 선택지(헷갈리기 쉬운 오답) · 힌트.
 * 분수 묶음은 fractions/ 폴더에 있고, 여기서 이어 준다.
 *
 *  - div1  구구단으로 푸는 나눗셈: 2~9단 × 1~9 를 거꾸로 (나누는 수 2~9, 몫 1~9, 72문제)
 *          (2026-11 전까지는 '한 자리 ÷ 한 자리' 23문제였는데 17개가 ÷1 · 같은 수 나누기라 바꿨다)
 *  - div2  두 자리 ÷ 한 자리, 나누어떨어지고 몫이 두 자리인 것 — 구구단을 거꾸로 써서는 못 푸는 것만 (84 ÷ 4 = 21, 106문제)
 *  - div2r 두 자리 ÷ 한 자리, 나머지가 있는 것 (답은 "몫 … 나머지", 몫이 한 자리 수인 문제를 85%)
 *  - sub   받아내림이 있는 두 자리 − 한 자리 (일의 자리끼리 뺄 수 없는 것만)
 */
import { REMAINDER_ONE_DIGIT_RATIO } from '@/config/balance';
import { josa } from '@/config/josa';
import { isFractionSet, type FractionSet, type ProblemSet } from '@/config/curriculum';
import type { MathOp, MathQuestion, ProblemRecord } from '@/types/learning';
import { buildChoices } from './distractors';
import { drawFractionKeys, fractionKeys } from './fractions/pools';
import { buildFractionQuestion, fractionHint, fractionLabel } from './fractions/questions';

/** 나눗셈 · 뺄셈 묶음 */
type CalcSet = Exclude<ProblemSet, FractionSet>;

export interface SetCandidate {
  key: string;
  /** 분수는 0 (키에 다 있다) */
  left: number;
  right: number;
}

const OP: Record<CalcSet, MathOp> = { div1: 'div', div2: 'div', div2r: 'div', sub: 'sub' };

const fromKey = (key: string): SetCandidate => ({ key, left: 0, right: 0 });

function keyOf(op: MathOp, left: number, right: number): string {
  return op === 'div' ? `${left}/${right}` : `${left}-${right}`;
}

const pools = new Map<ProblemSet, SetCandidate[]>();

/** 묶음의 모든 문제 (한 번 만들어 두고 쓴다) */
export function setPool(set: ProblemSet): SetCandidate[] {
  const cached = pools.get(set);
  if (cached) return cached;
  if (isFractionSet(set)) {
    const keys = fractionKeys(set).map(fromKey);
    pools.set(set, keys);
    return keys;
  }
  const list: SetCandidate[] = [];
  const add = (left: number, right: number) => list.push({ key: keyOf(OP[set], left, right), left, right });
  if (set === 'div1') {
    // 구구단 거꾸로: (나누는 수 × 몫) ÷ 나누는 수
    for (let divisor = 2; divisor <= 9; divisor += 1)
      for (let quotient = 1; quotient <= 9; quotient += 1) add(divisor * quotient, divisor);
  } else if (set === 'div2') {
    // 몫이 두 자리 (구구단 범위를 넘는다)
    for (let divisor = 2; divisor <= 9; divisor += 1)
      for (let quotient = 10; divisor * quotient <= 99; quotient += 1) add(divisor * quotient, divisor);
  } else if (set === 'div2r') {
    for (let divisor = 2; divisor <= 9; divisor += 1)
      for (let dividend = 10; dividend <= 99; dividend += 1) if (dividend % divisor !== 0) add(dividend, divisor);
  } else {
    for (let minuend = 10; minuend <= 99; minuend += 1)
      for (let subtrahend = (minuend % 10) + 1; subtrahend <= 9; subtrahend += 1) add(minuend, subtrahend);
  }
  pools.set(set, list);
  return list;
}

const subPools = new Map<ProblemSet, SetCandidate[][]>();

/**
 * 이번 문제를 고를 범위. 보통은 묶음 전체.
 * 나머지가 있는 나눗셈은 몫이 한 자리 수인 문제를 85%, 두 자리 수인 문제를 15% 낸다 (config/balance REMAINDER_ONE_DIGIT_RATIO).
 */
export function drawPool(set: ProblemSet): SetCandidate[] {
  if (isFractionSet(set)) return drawFractionKeys(set).map(fromKey);
  if (set !== 'div2r') return setPool(set);
  let split = subPools.get(set);
  if (!split) {
    const all = setPool(set);
    split = [
      all.filter((c) => Math.floor(c.left / c.right) < 10),
      all.filter((c) => Math.floor(c.left / c.right) >= 10),
    ];
    subPools.set(set, split);
  }
  return Math.random() < REMAINDER_ONE_DIGIT_RATIO ? split[0] : split[1];
}

const remainderText =(q: number, r: number) => `${q} … ${r}`;

/** 오답 후보: 정답에 가까운 것 · 실제로 자주 하는 실수부터 */
function numberPool(answer: number, candidates: number[]): string[] {
  const seen = new Set<number>([answer]);
  const kept: number[] = [];
  for (const value of candidates) {
    if (value < 0 || seen.has(value)) continue;
    seen.add(value);
    kept.push(value);
  }
  return kept.map(String);
}

let seq = 0;

export function buildSetQuestion(set: ProblemSet, { key, left, right }: SetCandidate): MathQuestion {
  if (isFractionSet(set)) return buildFractionQuestion(set, key);
  seq += 1;
  const op = OP[set];
  const base = { id: `s${seq}_${key}`, key, set, op, left, right, product: 0, table: 0, kind: 'basic' as const };

  if (set === 'sub') {
    const answer = left - right;
    const ones = left % 10;
    // 받아내림을 잊은 실수: 큰 수에서 작은 수를 뺌 (43 − 7 → 44), 십의 자리를 안 줄임 (43 − 7 → 46)
    const noBorrow = Math.floor(left / 10) * 10 + (right - ones);
    const pool = numberPool(answer, [noBorrow, answer + 10, answer + 1, answer - 1, answer - 10, answer + 2, answer - 2]);
    return {
      ...base,
      correctAnswer: String(answer),
      prompt: `${left} − ${right} = ?`,
      solved: `${left} − ${right} = ${answer}`,
      choices: buildChoices(String(answer), pool),
    };
  }

  const quotient = Math.floor(left / right);
  if (set === 'div2r') {
    const remainder = left % right;
    const answer = remainderText(quotient, remainder);
    const wrong: string[] = [];
    // 나머지가 나누는 수보다 큰 실수 (45 ÷ 6 → 6 … 9), 몫을 하나 크게/작게, 나머지를 하나 다르게
    if (quotient >= 1) wrong.push(remainderText(quotient - 1, remainder + right));
    if (remainder + 1 < right) wrong.push(remainderText(quotient, remainder + 1));
    if (remainder - 1 >= 1) wrong.push(remainderText(quotient, remainder - 1));
    wrong.push(remainderText(quotient + 1, remainder));
    if (quotient >= 2) wrong.push(remainderText(quotient - 1, remainder));
    wrong.push(remainderText(quotient, right - remainder));
    return {
      ...base,
      correctAnswer: answer,
      prompt: `${left} ÷ ${right} = ?`,
      solved: `${left} ÷ ${right} = ${answer}`,
      choices: buildChoices(answer, wrong.filter((w, i) => w !== answer && wrong.indexOf(w) === i)),
    };
  }

  // 나누어떨어지는 나눗셈: 몫 근처, 나누는 수 · 십의 자리를 헷갈린 수
  const pool = numberPool(quotient, [
    quotient + 1,
    quotient - 1,
    quotient + 2,
    quotient - 2,
    ...(quotient >= 10 ? [quotient + 10, quotient - 10] : [right]),
    quotient + 3,
  ]).filter((v) => v !== '0');
  return {
    ...base,
    correctAnswer: String(quotient),
    prompt: `${left} ÷ ${right} = ?`,
    solved: `${left} ÷ ${right} = ${quotient}`,
    choices: buildChoices(String(quotient), pool),
  };
}

/** 수 + 조사 (읽는 소리의 받침에 맞춘다: 일 · 삼 · 육 · 칠 · 팔 · 십 …) */
const eul = (n: number) => josa(String(n), '을/를');
export const iga = (n: number) => josa(String(n), '이/가');

/** 오답일 때 보여 줄 힌트 */
export function setHint(question: MathQuestion): string {
  if (question.op === 'frac') return fractionHint(question.key);
  const { left, right } = question;
  if (question.op === 'sub') {
    const ones = left % 10;
    return `일의 자리 ${ones}에서 ${eul(right)} 뺄 수 없으니 십의 자리에서 10을 받아내려요 (${10 + ones} − ${right})`;
  }
  if (question.set === 'div2r') {
    return `${right}단에서 ${left}보다 크지 않은 가장 큰 수를 찾고, 남는 수를 세어 봐요`;
  }
  if (Math.floor(left / right) >= 10) {
    return `${right} × 10 = ${right * 10}부터 생각해 봐요. ${right} × ? = ${left}`;
  }
  return `${right} × ? = ${iga(left)} 되는 수를 떠올려 봐요`;
}

const OP_SIGN: Record<Exclude<MathOp, 'frac'>, string> = { mul: '×', div: '÷', sub: '−' };

/** 선생님 화면에 보이는 문제 이름. "6 × 7", "42 ÷ 6", "43 − 7", "17/5 → 대분수" */
export function formatProblem(record: Pick<ProblemRecord, 'key' | 'left' | 'right' | 'op'>): string {
  const op = record.op ?? 'mul';
  if (op === 'frac') return fractionLabel(record.key);
  return `${record.left} ${OP_SIGN[op]} ${record.right}`;
}
