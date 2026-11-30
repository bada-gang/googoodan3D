/**
 * PC 키보드 조작 — 마굿간 미니 게임 '쥐를 쫓아라!'에서만 쓴다 (사용자 요청: 태블릿은 터치로 되는데 PC 는 클릭이라 불편).
 * 다른 버튼 · 창은 키보드를 쓰지 않는다 (사용자 요청으로 되돌림).
 *
 *  - useKeys: 화면이 떠 있는 동안 키를 받는다. 글자 입력칸에서 친 키 · 누르고 있어 반복되는 키는 무시한다
 *  - KeyHint: 버튼 귀퉁이의 작은 키 표시 ("← A", "1"). 마우스를 쓰는 기기(PC)에서만 보인다 — 태블릿에는 안 보인다
 *
 * 쥐 쫓기 키: 방향 바꾸기 ← · A, 올라가기 → · D · ↑ · W, 시작 · 닫기 Enter · 스페이스 (mouseChase/MouseChaseOverlay),
 * 게임 중 곱셈 문제 1~4 (MathQuestionOverlay — 쥐 쫓기 문제일 때만)
 */
import { useEffect, useRef } from 'react';

/** 마우스를 쓰는 기기인가 (키 표시를 보여 줄지). 터치 태블릿은 false */
export function usesKeyboard(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target;
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

/**
 * 키 → 할 일. 열쇠는 event.code ('KeyA', 'ArrowLeft', 'Space', 'Digit1') 또는 event.key ('Escape', 'Enter').
 * 할 일이 true 가 아닌 값을 돌려주면 그 키의 기본 동작(스크롤 등)을 막는다.
 */
export function useKeys(map: Record<string, (event: KeyboardEvent) => void>, enabled = true): void {
  const latest = useRef(map);
  latest.current = map;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || isTyping(event)) return;
      const action = latest.current[event.code] ?? latest.current[event.key];
      if (!action) return;
      event.preventDefault();
      action(event);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}

/** 버튼 귀퉁이의 키 표시. PC 에서만 */
export function KeyHint({ label, className = '' }: { label: string; className?: string }): React.ReactElement | null {
  if (!usesKeyboard()) return null;
  return (
    <span
      aria-hidden
      className={[
        // 버튼 글씨의 그림자가 물려 오지 않게 그림자 없음 (쥐 쫓기 버튼 글씨에 그림자가 있다 — 사용자: 잘 안 보인다)
        'font-body pointer-events-none absolute rounded-md border-2 border-[var(--color-ink)] bg-white/90 px-1.5 text-[0.85rem] leading-[1.35] font-bold text-ink [text-shadow:none]',
        className || 'top-1 left-1',
      ].join(' ')}
    >
      {label}
    </span>
  );
}
