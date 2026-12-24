/**
 * 문제 팝업 (곱셈구구 · 나눗셈 · 뺄셈 · 분수). (명세 15, 19, 55, 56, 57)
 *
 * - 시험지가 아니라 게임 세계의 종이 카드처럼 보이게 한다.
 * - 문제는 아주 크게, 선택지는 2×2 큰 버튼.
 * - 오답이어도 잃는 것은 없다. 다만 두 번 틀리면 정답을 알려주고 새 문제로 넘어간다. (요청 2)
 * - 틀리면 2.5초 동안 보기를 못 누른다 (마구 찍기 막기, config/balance WRONG_COOLDOWN_SECONDS).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { WRONG_COOLDOWN_SECONDS } from '@/config/balance';
import { particle } from '@/config/josa';
import { hintFor } from '@/math/questionGenerator';
import { useUiStore } from '@/state/uiStore';
import { cancelMath, completeMath, retryWithNewQuestion, submitAnswer } from '../mathFlow';
import { starIcon } from '../common/icons';
import { GameButton, Icon } from '../common/ui';
import { KeyHint, useKeys } from '../common/keyboard';
import { MathText } from '../common/MathText';
import { PartsPicture } from '../common/PartsPicture';

type Phase = 'asking' | 'correct' | 'failed';

export function MathQuestionOverlay(): React.ReactElement | null {
  const request = useUiStore((s) => s.math);
  const [phase, setPhase] = useState<Phase>('asking');
  const [wrongChoices, setWrongChoices] = useState<string[]>([]);
  const [shaking, setShaking] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  /** 틀린 뒤 잠깐 못 누르는 중 (마구 찍기 막기) */
  const [cooling, setCooling] = useState(0);
  const coolTimer = useRef<number | undefined>(undefined);

  const questionId = request?.question.id;

  useEffect(() => {
    setPhase('asking');
    setWrongChoices([]);
    setShaking(null);
    setChosen(null);
    window.clearTimeout(coolTimer.current);
    setCooling(0);
  }, [questionId]);

  useEffect(() => () => window.clearTimeout(coolTimer.current), []);

  const startCooldown = () => {
    window.clearTimeout(coolTimer.current);
    setCooling((n) => n + 1);
    coolTimer.current = window.setTimeout(() => setCooling(0), WRONG_COOLDOWN_SECONDS * 1000);
  };
  const locked = cooling > 0;

  const hint = useMemo(() => (request ? hintFor(request.question) : ''), [request]);

  // 쥐 쫓기 게임 중 문제만 PC 키보드로: 1~4 로 답 고르기, 두 번 틀린 뒤 Enter 로 새 문제 (ui/common/keyboard).
  // 다른 문제는 키보드를 쓰지 않는다 (사용자 요청)
  const inChase = useUiStore((s) => s.overlay === 'mouseChase');
  useKeys(
    {
      ...Object.fromEntries(
        (request?.question.choices ?? []).flatMap((choice, i) => {
          const choose = () => pick(choice);
          return [
            [`Digit${i + 1}`, choose],
            [`Numpad${i + 1}`, choose],
          ];
        }),
      ),
      Enter: () => {
        if (phase === 'failed' && !locked) retryWithNewQuestion();
      },
    },
    inChase && !!request,
  );

  if (!request) return null;
  const { question, title } = request;

  const pick = (value: string) => {
    if (phase !== 'asking' || locked || wrongChoices.includes(value)) return;
    const result = submitAnswer(value);
    if (result === 'correct') {
      setChosen(value);
      setPhase('correct');
      // 짧게 유지한다 (0.5~1초). (명세 56)
      window.setTimeout(() => completeMath(), 820);
      return;
    }
    setWrongChoices((prev) => [...prev, value]);
    setShaking(value);
    window.setTimeout(() => setShaking(null), 430);
    // 틀리면 잠깐 아무것도 못 누른다: 힌트(또는 정답)를 읽는 시간. 찍으면 오히려 느려진다
    startCooldown();
    // 두 번 틀렸다. 답을 알려주고, 학생이 누를 때 새 문제를 받는다.
    // 자동으로 넘기지 않는다 — 정답을 읽을 시간이 필요하다.
    if (result === 'failed') setPhase('failed');
  };

  const solved = question.solved;
  const shown = phase === 'asking' ? question.prompt : solved;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center p-[2%]">
      <div className="absolute inset-0 bg-[rgba(48,38,30,0.5)]" />

      <div className="panel-wood animate-pop-in relative flex w-[760px] flex-col items-center gap-3 px-7 pt-9 pb-6">
        {/* 상황 안내 (게임 행동과 이어져 있음을 보여준다) */}
        <p className="font-game text-center text-[1.35rem] leading-tight text-ink-soft">{title}</p>

        {/* 문제 — 맞혔거나 답을 알려줄 때는 완성된 식을 보여 준다 */}
        <div className="panel-paper relative flex w-full flex-col items-center justify-center gap-3 px-6 py-6">
          {question.caption && phase === 'asking' && (
            <p className="font-game text-center text-[1.6rem] leading-none text-ink">{question.caption}</p>
          )}
          <div className="flex items-center justify-center gap-6">
            {/* 그림 문제는 답을 알려 줄 때도 그림을 남겨 두고 옆에 답을 쓴다 */}
            {question.figure && <PartsPicture figure={question.figure} />}
            {shown && (
              <p
                className={[
                  'font-game text-center leading-none text-ink stroke-ink',
                  // 글로 묻는 문제 · 분수 네 개를 늘어놓은 답은 한 줄에 들어가게 작게
                  question.op === 'frac' && shown.length > 11 ? 'text-[2.9rem]' : 'text-[4.4rem]',
                ].join(' ')}
              >
                <MathText text={shown} />
              </p>
            )}
          </div>
          {phase === 'correct' && <StarBurst leftOnly={!!question.figure} />}
        </div>

        {phase === 'correct' && (
          <p className="font-game animate-pop-in text-[2rem] text-leaf-dark">정답이에요!</p>
        )}

        {phase === 'failed' && (
          <div className="flex flex-col items-center gap-2">
            {/* 꾸짖지 않는다. 답을 알려주고 새 문제로 넘긴다. (명세 57) */}
            <p className="font-game animate-pop-in text-center text-[1.9rem] text-ink">
              정답은{' '}
              <span className="text-berry">
                <MathText text={question.correctAnswer} />
              </span>
              {answerEnding(question.correctAnswer)}. <MathText text={hint} />
            </p>
            <p className="font-game text-center text-[1.25rem] text-ink-soft">
              새 문제를 맞히면 계속할 수 있어요
            </p>
          </div>
        )}

        {phase === 'asking' && (
          <div className="grid w-full grid-cols-2 gap-4">
            {question.choices.map((choice, index) => {
              const isWrong = wrongChoices.includes(choice);
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={isWrong || locked}
                  onClick={() => pick(choice)}
                  className={[
                    'btn-game min-h-[104px] text-[2.8rem]',
                    isWrong ? 'opacity-45' : 'btn-sky',
                    // 잠긴 동안은 흐리게만 (disabled 기본 흐림을 그대로 쓴다)
                    shaking === choice ? 'animate-shake-soft' : '',
                  ].join(' ')}
                >
                  {inChase && <KeyHint label={String(index + 1)} />}
                  <MathText text={choice} />
                </button>
              );
            })}
          </div>
        )}

        {/* 오답 안내: 붉은 번쩍임 없이 부드럽게 (명세 57) */}
        {phase === 'asking' && wrongChoices.length > 0 && (
          <p className="font-game animate-pop-in text-center text-[1.35rem] text-ink-soft">
            한 번 더 생각해 볼까요? <MathText text={hint} />
          </p>
        )}

        {phase === 'failed' && (
          <GameButton tone="gold" big disabled={locked} onClick={retryWithNewQuestion}>
            새 문제 풀기
          </GameButton>
        )}

        {phase !== 'correct' && (
          <button
            type="button"
            onClick={cancelMath}
            className="font-game mt-1 text-[1.1rem] text-ink-soft underline underline-offset-4"
          >
            나중에 할래요
          </button>
        )}
      </div>

      {phase === 'correct' && chosen !== null && <span className="sr-only">{solved}</span>}
    </div>
  );
}

/** 정답 순간의 작은 별 반짝임. 그림 문제는 오른쪽에 답이 있어 왼쪽 별만 (답을 가리지 않게) */
function StarBurst({ leftOnly }: { leftOnly: boolean }): React.ReactElement {
  const all = [
    { left: '6%', top: '12%', size: 40, delay: 0 },
    { left: '86%', top: '18%', size: 32, delay: 90 },
    { left: '18%', top: '68%', size: 28, delay: 150 },
    { left: '76%', top: '70%', size: 36, delay: 60 },
  ];
  const spots = leftOnly ? all.filter((spot) => parseFloat(spot.left) < 50) : all;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {spots.map((spot, index) => (
        <span
          key={index}
          className="animate-pop-in absolute"
          style={{ left: spot.left, top: spot.top, animationDelay: `${spot.delay}ms` }}
        >
          <Icon src={starIcon()} size={spot.size} alt="" />
        </span>
      ))}
    </div>
  );
}

/** "12예요" / "7 … 3이에요": 마지막 수의 받침에 맞춘 끝말 */
function answerEnding(answer: string): string {
  return particle(answer, '이에요/예요');
}
