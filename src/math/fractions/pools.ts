/**
 * 분수 묶음의 문제 목록 (초등 3학년, 2022 개정 교육과정 [4수01-09] ~ [4수01-12]).
 * 문제 하나 = 열쇠 글자 하나. "모양:값:값…" 꼴이고, 학습 기록도 이 열쇠로 쌓는다 — 뜻이 바뀌면 안 된다.
 * 고르는 묶음 하나에 모양이 둘 들어 있기도 하다 (FORMS): frcmp = frcmp + frunit, frmix = frmix + frimp.
 *
 *  3-1  frpic  색칠한 부분        frpic:분자:분모
 *       frcmp  분모가 같은 비교   frcmp:max|min:분모:p|m   (p 진분수끼리, m 가분수 · 대분수가 섞인 것 — 3-2)
 *       frunit 단위분수 비교      frunit:max|min:답의 분모
 *       frdec  분수와 소수        frdec:to|from:분자  (7/10 ↔ 0.7),  frdec:count:개수  (0.1이 26개 → 2.6)
 *  3-2  frof   분수만큼           frof:전체:분자:분모
 *       frkind 진 · 가 · 대분수   frkind:proper|improper|mixed:분모
 *       frmix  가분수 → 대분수    frmix:분자:분모
 *       frimp  대분수 → 가분수    frimp:자연수:분자:분모
 */
import type { FractionSet } from '@/config/curriculum';

/** 색칠한 부분: 가장 많이 나누는 수 */
const PIC_MAX_DEN = 10;
/** 분수만큼: 전체 개수의 한도 (손으로 묶어 볼 만한 수) */
const OF_MAX_TOTAL = 40;
/** 대분수의 자연수 부분 한도 */
const MAX_WHOLE = 4;

/** 문제 모양: 열쇠의 맨 앞 글자 */
export type FractionForm = FractionSet | 'frunit' | 'frimp';

/** 묶음마다 들어 있는 모양. 둘이면 반반 낸다 */
const FORMS: Record<FractionSet, readonly FractionForm[]> = {
  frpic: ['frpic'],
  frcmp: ['frcmp', 'frunit'],
  frdec: ['frdec'],
  frof: ['frof'],
  frkind: ['frkind'],
  frmix: ['frmix', 'frimp'],
};

type Args = (string | number)[];

function build(form: FractionForm): Args[] {
  const list: Args[] = [];
  const add = (...args: Args) => list.push(args);
  switch (form) {
    case 'frpic':
      for (let den = 2; den <= PIC_MAX_DEN; den += 1) for (let num = 1; num < den; num += 1) add(num, den);
      break;
    case 'frcmp':
      for (const dir of ['max', 'min']) {
        // 진분수 네 개가 나오려면 분모가 5 이상
        for (let den = 5; den <= 12; den += 1) add(dir, den, 'p');
        for (let den = 3; den <= 9; den += 1) add(dir, den, 'm');
      }
      break;
    case 'frunit':
      for (let den = 2; den <= 8; den += 1) add('max', den);
      for (let den = 5; den <= 12; den += 1) add('min', den);
      break;
    case 'frdec':
      for (let n = 1; n <= 9; n += 1) {
        add('to', n);
        add('from', n);
      }
      for (let n = 11; n <= 99; n += 1) if (n % 10 !== 0) add('count', n);
      break;
    case 'frof':
      for (let den = 2; den <= 9; den += 1)
        for (let one = 2; one <= 9 && den * one <= OF_MAX_TOTAL; one += 1)
          for (let num = 1; num < den; num += 1) add(den * one, num, den);
      break;
    case 'frkind':
      for (const kind of ['proper', 'improper', 'mixed']) for (let den = 3; den <= 9; den += 1) add(kind, den);
      break;
    case 'frmix':
      for (let den = 2; den <= 9; den += 1)
        for (let whole = 1; whole <= MAX_WHOLE; whole += 1)
          for (let num = 1; num < den; num += 1) add(whole * den + num, den);
      break;
    case 'frimp':
      for (let den = 2; den <= 9; den += 1)
        for (let whole = 1; whole <= MAX_WHOLE; whole += 1)
          for (let num = 1; num < den; num += 1) add(whole, num, den);
      break;
  }
  return list;
}

const pools = new Map<FractionForm, string[]>();

/** 한 모양의 모든 문제 열쇠 (한 번 만들어 두고 쓴다) */
function formKeys(form: FractionForm): string[] {
  let keys = pools.get(form);
  if (!keys) {
    keys = build(form).map((args) => [form, ...args].join(':'));
    pools.set(form, keys);
  }
  return keys;
}

/** 묶음의 모든 문제 열쇠 */
export function fractionKeys(set: FractionSet): string[] {
  return FORMS[set].flatMap(formKeys);
}

/**
 * 이번 문제를 고를 범위. 한 묶음에 모양이 다른 문제가 섞여 있으면 모양부터 고른다 — 가짓수가 많은 모양만 나오지 않게.
 * (크기 비교: 분모가 같은 것 · 단위분수 반반, 가분수 ↔ 대분수: 두 방향 반반,
 *  분모가 같은 비교 안에서는 진분수끼리 60% · 가분수와 대분수 40%, 분수와 소수: 세 모양 똑같이)
 */
export function drawFractionKeys(set: FractionSet): string[] {
  const forms = FORMS[set];
  const form = forms[Math.floor(Math.random() * forms.length)];
  const keys = formKeys(form);
  if (form === 'frcmp') {
    const kind = Math.random() < 0.6 ? 'p' : 'm';
    return keys.filter((k) => k.endsWith(`:${kind}`));
  }
  if (form === 'frdec') {
    const kind = ['to', 'from', 'count'][Math.floor(Math.random() * 3)];
    return keys.filter((k) => k.startsWith(`frdec:${kind}:`));
  }
  return keys;
}
