/**
 * 가축끼리 겹치지 않게 하는 규칙 (2026-12 사용자 요청). 처음 자리 · 돌아다니기 · 쉬러 가기가 모두 이 규칙을 쓴다.
 *
 * 몸을 원으로 본다. 반지름(reach)은 몸 길이의 절반이라 어느 쪽으로 돌아서도 서로 닿지 않는다.
 *  - 처음 자리: 빈자리에만 놓는다 (animalWander 의 settle)
 *  - 걸을 때: 한 걸음마다 물어보고, 겹치게 되는 걸음은 딛지 않는다
 */
export interface Spaced {
  x: number;
  z: number;
  /** 몸 길이의 절반 (penLayout 의 ANIMAL_BODY) */
  reach: number;
}

/** 몸과 몸 사이에 더 두는 틈 (m) */
const GAP = 0.08;

/** 이 자리에 서면 다른 동물과 남는 틈. 0 보다 작으면 겹친다 */
export function clearance(x: number, z: number, self: Spaced, others: Iterable<Spaced>): number {
  let least = Infinity;
  for (const other of others) {
    if (other === self) continue;
    least = Math.min(least, Math.hypot(other.x - x, other.z - z) - other.reach - self.reach - GAP);
  }
  return least;
}

/** 이 자리로 옮기면 겹치게 되는 동물 (없으면 null). 이미 붙어 있어도 멀어지는 쪽으로는 갈 수 있다 */
export function blockerAt<T extends Spaced>(x: number, z: number, self: Spaced, others: Iterable<T>): T | null {
  for (const other of others) {
    if ((other as Spaced) === self) continue;
    const next = Math.hypot(other.x - x, other.z - z);
    if (next >= other.reach + self.reach + GAP) continue;
    if (next > Math.hypot(other.x - self.x, other.z - self.z)) continue;
    return other;
  }
  return null;
}
