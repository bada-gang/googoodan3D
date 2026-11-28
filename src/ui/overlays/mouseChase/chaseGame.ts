/**
 * '쥐를 쫓아라!' 게임 규칙 (화면 없이 숫자만). 그리기는 drawChase.ts, 화면 흐름은 MouseChaseOverlay.tsx.
 *
 * 건초 더미가 한 칸씩 왼쪽이나 오른쪽으로 비껴 쌓여 있다 (steps[i] = i 번째 칸의 가로 칸 번호).
 * 캐릭터는 한 방향(facing)을 보고 있고, '올라가기'는 보는 쪽으로 한 칸, '방향 바꾸기'는 돌아서 한 칸 오른다.
 * 다음 칸이 그쪽에 없으면 미끄러져 끝. 시간 막대가 0이 되어도 끝. 정해진 칸마다 문제를 낸다.
 */
import { MOUSE_CHASE } from '@/config/mouseChase';

export type ChasePhase = 'ready' | 'play' | 'quiz' | 'over';
export type ChaseEnd = 'slip' | 'timeout' | null;

/** 한 번에 미리 쌓아 두는 칸 수 (모자라면 더 쌓는다) */
const BUILD_AHEAD = 60;

export class ChaseGame {
  /** 칸마다 가로 칸 번호 */
  readonly columns: number[] = [0];
  /** 지금 서 있는 칸 */
  index = 0;
  /** 보는 쪽 (+1 오른쪽, -1 왼쪽) */
  facing: 1 | -1 = 1;
  time: number = MOUSE_CHASE.time.start;
  phase: ChasePhase = 'ready';
  end: ChaseEnd = null;
  /** 마지막으로 오른 시각 (그리기: 깡충 뛰기) */
  steppedAt = -1;
  /** 문제를 맞혀 쥐가 놀란 시각 (그리기) */
  scaredAt = -1;
  /** 끝난 시각 (그리기: 미끄러지는 모습) */
  endedAt = -1;

  constructor() {
    this.build();
    this.facing = this.direction(1);
  }

  get score(): number {
    return this.index;
  }

  /** i 번째 칸이 앞 칸에서 어느 쪽으로 비껴 있나 */
  direction(i: number): 1 | -1 {
    return this.columns[i] > this.columns[i - 1] ? 1 : -1;
  }

  private build(): void {
    let dir: 1 | -1 = this.columns.length > 1 ? this.direction(this.columns.length - 1) : 1;
    while (this.columns.length < this.index + BUILD_AHEAD) {
      if (Math.random() < MOUSE_CHASE.turnChance) dir = dir === 1 ? -1 : 1;
      this.columns.push(this.columns[this.columns.length - 1] + dir);
    }
  }

  /** 버튼 하나 누름. turn 이면 돌아서 오른다. 문제를 낼 때면 'quiz' */
  tap(turn: boolean, now: number): 'step' | 'slip' | 'quiz' | 'ignored' {
    if (this.phase === 'quiz' || this.phase === 'over') return 'ignored';
    if (this.phase === 'ready') this.phase = 'play';
    if (turn) this.facing = this.facing === 1 ? -1 : 1;
    if (this.direction(this.index + 1) !== this.facing) {
      this.phase = 'over';
      this.end = 'slip';
      this.endedAt = now;
      return 'slip';
    }
    this.index += 1;
    this.steppedAt = now;
    this.time = Math.min(MOUSE_CHASE.time.start, this.time + MOUSE_CHASE.time.refillPerStep);
    this.build();
    if (this.index % MOUSE_CHASE.questionEvery === 0) {
      this.phase = 'quiz';
      return 'quiz';
    }
    return 'step';
  }

  /** 시간 흐름 (초). 시간이 다 되면 true */
  tick(dt: number, now: number): boolean {
    if (this.phase !== 'play') return false;
    const { drainBase, drainPerStep } = MOUSE_CHASE.time;
    this.time -= dt * (drainBase + this.index * drainPerStep);
    if (this.time > 0) return false;
    this.time = 0;
    this.phase = 'over';
    this.end = 'timeout';
    this.endedAt = now;
    return true;
  }

  /** 문제 결과: 한 번에 맞히면 시간 가득 + 쥐가 놀람, 아니면 시간이 줄어든다 */
  answer(perfect: boolean, now: number): void {
    if (this.phase !== 'quiz') return;
    const { start, wrongPenalty, wrongFloor } = MOUSE_CHASE.time;
    if (perfect) {
      this.time = start;
      this.scaredAt = now;
    } else {
      this.time = Math.max(wrongFloor, this.time - wrongPenalty);
    }
    this.phase = 'play';
  }
}
