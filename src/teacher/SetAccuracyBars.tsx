/** 문제 묶음별 정답률 막대: 나눗셈 · 뺄셈, 분수 (config/curriculum 의 PROBLEM_GROUPS). 반 전체 · 학생 상세가 함께 쓴다 */
import { PROBLEM_GROUPS, PROBLEM_SET_LABEL } from '@/config/curriculum';
import type { SetAccuracy } from './summary';
import { AccuracyBar } from './ui';

export function SetAccuracyBars({ rows }: { rows: SetAccuracy[] }): React.ReactElement {
  return (
    <>
      {PROBLEM_GROUPS.map((group) => (
        <div key={group.label}>
          <h3 className="font-game mt-5 text-[1.1rem] text-ink">{group.label} 정답률</h3>
          <div className="mt-3 flex flex-col gap-2">
            {rows
              .filter((row) => group.sets.includes(row.set))
              .map((row) => (
                <AccuracyBar
                  key={row.set}
                  label={PROBLEM_SET_LABEL[row.set]}
                  labelClass="w-44"
                  value={row.accuracy}
                  attempts={row.attempts}
                />
              ))}
          </div>
        </div>
      ))}
    </>
  );
}
