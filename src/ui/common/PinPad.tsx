/**
 * 숫자 비밀번호 판: 큰 숫자 버튼으로 PIN_LENGTH 자리를 누른다 (2학년이 태블릿 자판 없이 누르게).
 * 자리 수를 다 누르면 바로 onComplete 를 부른다. 틀렸으면 안내 글자를 돌려받아 흔들고 칸을 비운다.
 * 쓰는 곳: 반 비밀번호(screens/ClassSelectScreen), 학생 비밀번호(screens/StudentPinScreen)
 */
import { useRef, useState } from 'react';
import { PIN_LENGTH } from '@/types/game';
import { audio } from '@/audio/sfx';

/** 다 누른 칸을 잠깐 보여 준 뒤 비운다 (ms) */
const CLEAR_DELAY_MS = 250;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinPad({
  label,
  busy = false,
  onComplete,
}: {
  label: string;
  /** 저장 · 확인하는 중이라 누르지 못한다 */
  busy?: boolean;
  /** 틀렸으면 보여 줄 안내 글자, 맞았으면 null */
  onComplete: (digits: string) => string | null;
}): React.ReactElement {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  /** 틀릴 때마다 바뀌어 흔들기 애니메이션을 다시 튼다 */
  const [shake, setShake] = useState(0);
  // 빠르게 연달아 눌러도 자리 수를 넘기거나 두 번 확인하지 않게, 지금 값을 바로 읽는다
  const typed = useRef('');

  const set = (next: string) => {
    typed.current = next;
    setDigits(next);
  };

  const press = (digit: string) => {
    if (busy || typed.current.length >= PIN_LENGTH) return;
    audio.play('tap');
    setError(null);
    const next = typed.current + digit;
    set(next);
    if (next.length < PIN_LENGTH) return;
    window.setTimeout(() => {
      const wrong = onComplete(next);
      if (wrong !== null) {
        audio.play('wrong');
        setError(wrong);
        setShake((n) => n + 1);
      }
      set('');
    }, CLEAR_DELAY_MS);
  };

  const erase = () => {
    if (busy || typed.current.length >= PIN_LENGTH) return;
    audio.play('tap');
    set(typed.current.slice(0, -1));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="font-game text-center text-[1.5rem] text-ink">{label}</p>

      <div key={shake} className={['flex gap-3', shake > 0 ? 'animate-shake-soft' : ''].join(' ')}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <div
            key={i}
            className={[
              'panel-paper flex h-[64px] w-[58px] items-center justify-center',
              error ? 'ring-4 ring-[var(--color-berry)]' : i === digits.length ? 'ring-4 ring-[var(--color-gold)]' : '',
            ].join(' ')}
          >
            {i < digits.length && <span className="h-5 w-5 rounded-full bg-[var(--color-ink)]" />}
          </div>
        ))}
      </div>

      <p className="font-game min-h-[1.6rem] text-[1.2rem] text-[var(--color-berry)]">{error ?? ''}</p>

      <div className={['grid grid-cols-3 gap-3', busy ? 'opacity-50' : ''].join(' ')}>
        {KEYS.map((key) => (
          <button key={key} type="button" onClick={() => press(key)} className="btn-game h-[64px] w-[96px] text-[2rem]">
            {key}
          </button>
        ))}
        <button type="button" onClick={erase} className="btn-game h-[64px] w-[96px] whitespace-nowrap !px-0 text-[1.2rem]">
          지우기
        </button>
        <button type="button" onClick={() => press('0')} className="btn-game h-[64px] w-[96px] text-[2rem]">
          0
        </button>
        <span />
      </div>
    </div>
  );
}
