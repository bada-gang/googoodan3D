/**
 * 분수 문제 만들기: 열쇠(pools.ts) → 식 · 정답 · 헷갈리기 쉬운 오답 · 힌트 · 선생님 화면 이름.
 *
 * 크기 비교는 > · < 를 고르게 하지 않고 "가장 큰 분수"를 넷 중에서 고르게 한다.
 * 부등호는 보기가 둘 · 셋뿐이라 찍어서 맞히기 쉽다 (한 번에 맞히면 수확이 늘고 영롱한 것도 나온다).
 */
import type { FractionSet } from '@/config/curriculum';
import { josa } from '@/config/josa';
import type { MathQuestion } from '@/types/learning';
import { shuffle } from '../distractors';
import { frac, mixed, valueOf } from './notation';
import type { FractionForm } from './pools';

const CHOICES = 4;
const pickOne = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const eul = (n: number) => josa(String(n), '을/를');

interface Built {
  caption?: string;
  prompt: string;
  answer: string;
  solved: string;
  /** 오답 후보. 앞쪽이 더 헷갈리기 쉬운 것 */
  wrong: string[];
  figure?: MathQuestion['figure'];
}

/** 정답과 값이 같거나(1/2 와 2/4) 서로 값이 같은 오답을 뺀다 — 맞는 답이 둘이 되지 않게 */
function distinct(answer: string, wrong: string[]): string[] {
  const seen = [valueOf(answer)];
  return wrong.filter((text) => {
    const value = valueOf(text);
    if (!(value > 0) || seen.some((v) => Math.abs(v - value) < 1e-9)) return false;
    seen.push(value);
    return true;
  });
}

/** 정답 + 오답 3개 (앞쪽 후보 다섯 개에서 섞어 고른다) */
function choicesOf(answer: string, wrong: string[]): string[] {
  const usable = distinct(answer, wrong);
  const picked = [...shuffle(usable.slice(0, 5)), ...usable.slice(5)].slice(0, CHOICES - 1);
  return shuffle([answer, ...picked]);
}

/* -------------------------------- 모양마다 -------------------------------- */

function picture(num: number, den: number): Built {
  const answer = frac(num, den);
  return {
    caption: '색칠한 부분은 전체의 얼마일까요?',
    prompt: '',
    figure: { shape: den <= 8 && Math.random() < 0.5 ? 'circle' : 'bar', parts: den, filled: num },
    answer,
    solved: answer,
    wrong: [
      // 색칠 안 한 부분, (색칠한 수)/(안 한 수), 하나 잘못 센 것
      frac(den - num, den),
      ...(den - num > num ? [frac(num, den - num)] : []),
      ...(num + 1 < den ? [frac(num + 1, den)] : []),
      ...(num > 1 ? [frac(num - 1, den)] : []),
      frac(num, den + 1),
      ...(den - 1 > num ? [frac(num, den - 1)] : []),
      frac(2, 3),
      frac(1, 4),
      frac(3, 4),
    ],
  };
}

const DIR_LABEL = { max: '가장 큰', min: '가장 작은' } as const;
type Dir = keyof typeof DIR_LABEL;

/** 보기 네 개가 곧 비교할 분수들이다 */
function compare(dir: Dir, texts: string[]): Built {
  const sorted = [...texts].sort((a, b) => valueOf(a) - valueOf(b));
  const answer = dir === 'max' ? sorted[sorted.length - 1] : sorted[0];
  return {
    prompt: `${DIR_LABEL[dir]} 분수를 고르세요`,
    answer,
    solved: sorted.join(' < '),
    wrong: texts.filter((t) => t !== answer),
  };
}

function compareSameDen(dir: Dir, den: number, form: string): Built {
  if (form === 'p') return compare(dir, shuffle(range(1, den - 1)).slice(0, CHOICES).map((n) => frac(n, den)));
  // 가분수 · 대분수가 섞인 것: 1 보다 큰 것 셋(가분수와 대분수가 하나씩은 있게) + 아무거나 하나
  const over = shuffle(range(den + 1, den * 3 - 1).filter((n) => n % den !== 0)).slice(0, 3);
  const rest = pickOne(range(1, den * 3 - 1).filter((n) => n % den !== 0 && !over.includes(n)));
  const show = (n: number, asMixed: boolean) =>
    asMixed && n > den ? mixed(Math.floor(n / den), n % den, den) : frac(n, den);
  return compare(dir, [show(over[0], true), show(over[1], false), show(over[2], Math.random() < 0.5), show(rest, Math.random() < 0.5)]);
}

function compareUnit(dir: Dir, den: number): Built {
  // 답이 가장 크려면 다른 분모는 모두 더 커야 하고, 가장 작으려면 모두 더 작아야 한다
  const others = dir === 'max' ? range(den + 1, den + 6) : range(Math.max(2, den - 6), den - 1);
  return compare(dir, [den, ...shuffle(others).slice(0, CHOICES - 1)].map((d) => frac(1, d)));
}

function decimal(form: string, n: number): Built {
  const dec = (tenths: number) => (tenths / 10).toFixed(1);
  if (form === 'to') {
    const answer = dec(n);
    return {
      caption: '소수로 나타내면?',
      prompt: `${frac(n, 10)} = ?`,
      answer,
      solved: `${frac(n, 10)} = ${answer}`,
      wrong: [String(n), `1.${n}`, ...(n > 1 ? [dec(n - 1)] : []), ...(n < 9 ? [dec(n + 1)] : []), dec(10 - n), dec(n + 20)],
    };
  }
  if (form === 'from') {
    const answer = frac(n, 10);
    return {
      caption: '분수로 나타내면?',
      prompt: `${dec(n)} = ?`,
      answer,
      solved: `${dec(n)} = ${answer}`,
      wrong: [
        ...(n > 1 ? [frac(1, n), frac(n - 1, 10)] : []),
        ...(n < 9 ? [frac(n + 1, 10)] : []),
        frac(10 - n, 10),
        frac(1, 2),
        frac(3, 10),
        frac(4, 10),
      ],
    };
  }
  const answer = dec(n);
  const [tens, ones] = [Math.floor(n / 10), n % 10];
  return {
    prompt: `0.1이 ${n}개인 수는?`,
    answer,
    solved: `0.1이 ${n}개 → ${answer}`,
    wrong: [String(n), `${ones}.${tens}`, dec(n + 10), dec(n + 1), dec(n - 1), `0.${ones}`],
  };
}

function fractionOf(total: number, num: number, den: number): Built {
  const one = total / den;
  const answer = one * num;
  return {
    caption: '얼마일까요?',
    prompt: `${total}의 ${frac(num, den)}`,
    answer: String(answer),
    solved: `${total}의 ${frac(num, den)} = ${answer}`,
    // 한 묶음만 센 것, 남은 묶음을 센 것, 하나 더 · 덜 센 것
    wrong: [one, total - answer, answer + one, answer - one, answer + 1, answer - 1, answer + 2].map(String),
  };
}

const KIND_LABEL = { proper: '진분수', improper: '가분수', mixed: '대분수' } as const;
type Kind = keyof typeof KIND_LABEL;

function example(kind: Kind, den: number): string {
  const num = pickOne(range(1, den - 1));
  if (kind === 'proper') return frac(num, den);
  if (kind === 'mixed') return mixed(pickOne([1, 2, 3]), num, den);
  return frac(den * pickOne([1, 2]) + num, den);
}

function kindOf(kind: Kind, den: number): Built {
  const answer = example(kind, den);
  const others = shuffle((Object.keys(KIND_LABEL) as Kind[]).filter((k) => k !== kind));
  const wrong: string[] = [];
  // 다른 두 종류를 번갈아, 분모도 여러 가지로 (넉넉히 만들어 두고 값이 같은 것은 choicesOf 가 뺀다)
  for (let i = 0; i < 12; i += 1) wrong.push(example(others[i % 2], pickOne(range(3, 9))));
  return {
    prompt: `${josa(KIND_LABEL[kind], '을/를')} 고르세요`,
    answer,
    solved: `${answer} → ${KIND_LABEL[kind]}`,
    wrong,
  };
}

function toMixed(top: number, den: number): Built {
  const whole = Math.floor(top / den);
  const num = top % den;
  const answer = mixed(whole, num, den);
  return {
    caption: '대분수로 나타내면?',
    prompt: `${frac(top, den)} = ?`,
    answer,
    solved: `${frac(top, den)} = ${answer}`,
    wrong: [
      // 몫을 하나 크게 · 작게, 몫과 나머지를 바꿔 쓴 것, 나머지를 잘못 센 것
      mixed(whole + 1, num, den),
      ...(whole > 1 ? [mixed(whole - 1, num, den)] : []),
      ...(whole < den ? [mixed(num, whole, den)] : []),
      ...(num + 1 < den ? [mixed(whole, num + 1, den)] : []),
      ...(num > 1 ? [mixed(whole, num - 1, den)] : []),
      mixed(whole, num, den + 1),
      mixed(whole + 2, num, den),
    ],
  };
}

function toImproper(whole: number, num: number, den: number): Built {
  const top = whole * den + num;
  const answer = frac(top, den);
  return {
    caption: '가분수로 나타내면?',
    prompt: `${mixed(whole, num, den)} = ?`,
    answer,
    solved: `${mixed(whole, num, den)} = ${answer}`,
    wrong: [
      // 자연수와 분자를 그냥 더한 것, 붙여 쓴 것, 하나 잘못 센 것
      frac(whole + num, den),
      frac(whole * 10 + num, den),
      frac(top + 1, den),
      frac(top - 1, den),
      frac(top + den, den),
      frac(top + 2, den),
    ],
  };
}

/* --------------------------------- 밖에서 --------------------------------- */

function build(key: string): Built {
  const [form, ...args] = key.split(':');
  const n = args.map(Number);
  switch (form as FractionForm) {
    case 'frpic':
      return picture(n[0], n[1]);
    case 'frcmp':
      return compareSameDen(args[0] as Dir, n[1], args[2]);
    case 'frunit':
      return compareUnit(args[0] as Dir, n[1]);
    case 'frdec':
      return decimal(args[0], n[1]);
    case 'frof':
      return fractionOf(n[0], n[1], n[2]);
    case 'frkind':
      return kindOf(args[0] as Kind, n[1]);
    case 'frmix':
      return toMixed(n[0], n[1]);
    case 'frimp':
      return toImproper(n[0], n[1], n[2]);
  }
}

let seq = 0;

export function buildFractionQuestion(set: FractionSet, key: string): MathQuestion {
  seq += 1;
  const { caption, prompt, answer, solved, wrong, figure } = build(key);
  return {
    id: `f${seq}_${key}`,
    key,
    set,
    op: 'frac',
    left: 0,
    right: 0,
    product: 0,
    table: 0,
    kind: 'basic',
    prompt,
    correctAnswer: answer,
    solved,
    choices: choicesOf(answer, wrong),
    ...(caption ? { caption } : {}),
    ...(figure ? { figure } : {}),
  };
}

/** 오답일 때 보여 줄 힌트 */
export function fractionHint(key: string): string {
  const [form, ...args] = key.split(':');
  const n = args.map(Number);
  switch (form as FractionForm) {
    case 'frpic':
      return '전체 칸 수가 분모(아래), 색칠한 칸 수가 분자(위)예요';
    case 'frcmp':
      return args[2] === 'p' ? '분모가 같으면 분자가 클수록 커요' : '모두 가분수나 모두 대분수로 바꿔서 비교해 봐요';
    case 'frunit':
      return '분자가 1이면 분모가 클수록 한 조각이 작아져요';
    case 'frdec':
      return args[0] === 'count' ? '0.1이 10개면 1이에요' : `${frac(1, 10)}은 0.1이에요`;
    case 'frof':
      return `${eul(n[0])} 똑같이 ${n[2]}묶음으로 나눈 것 중 ${n[1]}묶음이에요`;
    case 'frkind':
      return '진분수는 분자가 분모보다 작고, 가분수는 같거나 커요. 대분수는 자연수와 진분수로 돼 있어요';
    case 'frmix':
      return `${n[0]} ÷ ${n[1]}의 몫이 자연수, 나머지가 분자가 돼요`;
    case 'frimp':
      return `${n[2]} × ${n[0]} = ${n[2] * n[0]}에 ${eul(n[1])} 더하면 분자가 돼요`;
  }
}

/** 선생님 화면의 "자주 틀리는 문제"에 보일 이름 */
export function fractionLabel(key: string): string {
  const [form, ...args] = key.split(':');
  const n = args.map(Number);
  switch (form as FractionForm) {
    case 'frpic':
      return `색칠한 부분 ${frac(n[0], n[1])}`;
    case 'frcmp':
      return `${DIR_LABEL[args[0] as Dir]} 분수 (분모 ${n[1]}${args[2] === 'm' ? ', 가 · 대분수' : ''})`;
    case 'frunit':
      return `${DIR_LABEL[args[0] as Dir]} 단위분수 ${frac(1, n[1])}`;
    case 'frdec':
      if (args[0] === 'to') return `${frac(n[1], 10)} → 소수`;
      return args[0] === 'from' ? `0.${n[1]} → 분수` : `0.1이 ${n[1]}개`;
    case 'frof':
      return `${n[0]}의 ${frac(n[1], n[2])}`;
    case 'frkind':
      return `${KIND_LABEL[args[0] as Kind]} 찾기`;
    case 'frmix':
      return `${frac(n[0], n[1])} → 대분수`;
    case 'frimp':
      return `${mixed(n[0], n[1], n[2])} → 가분수`;
    default:
      return key;
  }
}
