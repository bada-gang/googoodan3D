/**
 * 헛간 밤 미니 게임 '쥐를 쫓아라!' 화면: 시작(오늘 밤 남은 기회) → 준비(로딩) → 게임 → 결과(+전체 랭킹, 기회가 남았으면 [한 번 더]).
 * 준비: 그림 풀기 · 캐릭터 뛰는 옆모습 찍기를 게임 전에 끝낸다 (chaseAssets — 게임 중 렉 줄이기).
 * 느린 태블릿을 생각해: 게임 캔버스는 화면 배율 1배, 가장자리 어둡게 · 달빛은 위에 겹친 캔버스에 크기가 바뀔 때만 한 번 (2026-11 사용자 결정).
 * 성능 확인: 주소에 ?fps (게임 화면 오른쪽 위에 fps).
 * 헛간의 쥐(scenes/barn/NightMouse)를 누르면 열린다 (uiStore overlay 'mouseChase').
 * 규칙은 chaseGame.ts, 그리기는 drawChase.ts, 숫자는 config/mouseChase, 저장은 state/game/mouseChaseSlice.
 */
import { useEffect, useRef, useState } from 'react';
import { ASSETS } from '@/config/assets';
import { MOUSE_CHASE } from '@/config/mouseChase';
import { useGameStore } from '@/state/gameStore';
import type { MouseChaseResult } from '@/state/game/mouseChaseSlice';
import { useUiStore } from '@/state/uiStore';
import { characterOf } from '@/types/game';
import { audio } from '@/audio/sfx';
import { iconUrl } from '../../common/icons';
import { GameButton, Icon, OverlayShell } from '../../common/ui';
import { askMath } from '../../mathFlow';
import { KeyHint, useKeys } from '../../common/keyboard';
import { ChaseGame } from './chaseGame';
import { chaseImage, chaseSprites, preloadChase, prepareChase } from './chaseAssets';
import { ChaseRanking } from './ChaseRanking';
import { PastSeasonRanking } from './PastSeasonRanking';
import { drawChase, drawChaseShade, type ChaseCamera, type ChaseImages } from './drawChase';

type Screen = 'intro' | 'loading' | 'play' | 'result';

/** ?fps: 게임 화면에 fps 를 보인다 (빠른 그리기 적용 전후 비교, 2026-11) */
const SHOW_FPS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fps');

/** 설명 속 버튼 이름 색: 올라가기는 초록, 방향 바꾸기는 파랑. 게임 화면의 두 버튼도 같은 색 (사용자 요청) */
const UP_COLOR = '#3f8f3c';
const TURN_COLOR = '#2f6fb3';
/** 게임 버튼 바탕: 위는 조금 밝게 → 아래는 설명 글씨 색 (다른 게임 버튼처럼 볼록해 보이게) */
const UP_BUTTON = `linear-gradient(180deg, #62b35c 0%, ${UP_COLOR} 100%)`;
const TURN_BUTTON = `linear-gradient(180deg, #5596d6 0%, ${TURN_COLOR} 100%)`;

/** 시작 카운트다운: 3 · 2 · 1 · 시작! 한 칸 길이 (ms) */
const COUNT_STEP_MS = 800;

/** 끝난 뒤 결과 화면으로 넘어가기까지 (미끄러지는 모습을 보여 준다) */
const RESULT_DELAY_MS = 900;

export function MouseChaseOverlay(): React.ReactElement {
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const pushToast = useUiStore((s) => s.pushToast);
  // 이번 시즌 내 최고 기록 (랭킹이 초기화되면 0 부터). 기록 · 랭킹 문서가 바뀌면 다시 센다
  useGameStore((s) => s.mouseChase);
  useGameStore((s) => s.mouseChaseBoard);
  const best = useGameStore.getState().mouseChaseSeasonBest();
  const topRecord = useGameStore((s) => s.mouseChaseTopRecord);
  // 메달은 하룻밤에 한 번 (이번 밤에 이미 받았으면 1등 기록이어도 메달 없음)
  const gotMedal = useGameStore((s) => s.mouseChaseMedal);
  // 전체 1등 기록이 확인되는 순간 팡파레 (전설의 연어를 낚았을 때와 같은 곡)
  useEffect(() => {
    if (topRecord) audio.play('fanfare', 'salmon');
  }, [topRecord]);
  // 오늘 밤 남은 기회 (밤마다 MOUSE_CHASE.playsPerNight 번). night · plays 가 바뀌면 다시 센다
  useGameStore((s) => s.mouseChase.night);
  useGameStore((s) => s.mouseChase.plays);
  const left = Math.max(0, MOUSE_CHASE.playsPerNight - useGameStore.getState().mouseChasePlaysTonight());
  const [screen, setScreen] = useState<Screen>('intro');
  const characterId = useGameStore((s) => characterOf(s.profile));
  // 시작 화면을 여는 순간 게임 그림 준비를 시작한다 (버튼을 누를 때쯤이면 거의 끝나 있다)
  useEffect(() => preloadChase(characterId), [characterId]);
  // 시작 화면을 열 때 랭킹 문서를 한 번 새로 읽는다: 이번 시즌 번호(선생님이 초기화했는지)와 결과 화면 랭킹에 쓴다 (문서 하나)
  useEffect(() => {
    void useGameStore.getState().loadMouseChaseBoard(true).catch(() => undefined);
  }, []);
  // 준비가 끝나기 전에 창을 닫으면 게임으로 넘어가지 않는다
  // (개발 모드는 화면을 붙였다 뗐다 다시 붙이므로, 붙을 때마다 true 로 되돌린다)
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<MouseChaseResult | null>(null);
  /** 지난 시즌 랭킹 창 (결과 화면 위) */
  const [pastOpen, setPastOpen] = useState(false);

  const start = () => {
    if (!useGameStore.getState().startMouseChase()) {
      pushToast({ text: '오늘 밤 기회를 다 썼어요. 다음 밤에 또 와요', tone: 'info' });
      closeOverlay();
      return;
    }
    // 준비(로딩) → 게임. 이미 준비돼 있으면 바로 넘어간다
    setScreen('loading');
    void prepareChase(characterId).then(() => alive.current && setScreen('play'));
  };

  const finish = (finalScore: number) => {
    const outcome = useGameStore.getState().finishMouseChase(finalScore);
    setScore(finalScore);
    setResult(outcome);
    setScreen('result');
  };

  // PC 키보드: 시작 · 결과 화면에서 Enter · 스페이스 (결과는 닫기, Esc 는 OverlayShell)
  useKeys(
    {
      Enter: () => (screen === 'intro' ? start() : closeOverlay()),
      Space: () => (screen === 'intro' ? start() : closeOverlay()),
    },
    // 지난 시즌 랭킹 창이 열려 있으면 그 창이 키를 받는다 (Enter 로 결과 화면까지 닫히지 않게)
    (screen === 'intro' || screen === 'result') && !useUiStore.getState().math && !pastOpen,
  );

  if (screen === 'play') return <ChasePlay onEnd={finish} />;
  if (screen === 'loading') {
    return (
      <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[rgba(14,18,34,0.7)]">
        <p className="font-game animate-pulse text-[2.2rem] text-white drop-shadow">쥐를 쫓을 준비 중…</p>
      </div>
    );
  }

  if (screen === 'result' && result) {
    // 전체 1등 기록을 새로 세웠는지는 랭킹에 넣은 뒤에 안다 (null: 확인 중)
    return (
      // 창 안의 [닫기] 하나만 (아래 빨간 [닫기]는 숨긴다)
      <>
        <OverlayShell title={MOUSE_CHASE.name} onClose={closeOverlay} hideClose>
          <div className="mx-auto flex w-[min(460px,86vw)] flex-col items-center gap-3">
            {/* 제목 간판에서 조금 띄운다 */}
            <p className="font-game mt-3 text-[2.2rem] text-ink">
              쥐를 <span className="text-berry">{score}칸</span> 쫓았어요!
            </p>
            {topRecord ? (
              <p className="font-game text-center text-[1.4rem] text-leaf-dark">
                {gotMedal ? '최고 기록 달성! 메달을 받았어요.' : '최고 기록 달성! 메달은 하룻밤에 한 번만 받아요.'}
              </p>
            ) : (
              <p className="font-game text-[1.4rem] text-ink-soft">내 최고 기록 <span style={{ color: TURN_COLOR }}>{best}칸</span></p>
            )}
            <ChaseRanking onShowPast={() => setPastOpen(true)} />
            {/* 오늘 밤 기회가 남았으면 [한 번 더] — 쥐에게 다시 가지 않아도 된다. 두 버튼은 보통 크기 (랭킹이 잘 보이게),
                랭킹과 조금 띄우고, [닫기] 는 시작 화면의 [닫기] 와 같은 빨강 */}
            <div className="mt-3 flex items-center justify-center gap-3">
              {useGameStore.getState().canChaseMouse() && (
                <GameButton tone="leaf" onClick={start}>
                  한 번 더 (남은 기회 {left}번)
                </GameButton>
              )}
              <GameButton tone="berry" onClick={closeOverlay}>
                닫기
              </GameButton>
            </div>
          </div>
        </OverlayShell>
        {pastOpen && <PastSeasonRanking onClose={() => setPastOpen(false)} />}
      </>
    );
  }

  return (
    <OverlayShell
      title={MOUSE_CHASE.name}
      onClose={closeOverlay}
      // '쫓아내러 가기'는 아래 [닫기] 와 같은 줄에, 둘을 가운데로
      centerFooter
      footer={
        // 아래 [닫기] 와 같은 크기
        <GameButton tone="gold" onClick={start}>
          쫓아내러 가기
        </GameButton>
      }
    >
      <div className="mx-auto flex w-[min(620px,90vw)] flex-col items-center gap-4 text-center">
        {/* 쥐 그림과 이야기를 흰 상자 안에 */}
        <div className="flex w-fit flex-col items-center gap-2 rounded-2xl border-4 border-[var(--color-ink)] bg-white/85 px-8 py-4">
          <Icon src={iconUrl(ASSETS.mouseChase.mouseRun)} size={110} alt="" />
          <p className="font-game text-[1.7rem] leading-snug text-ink">
            밤마다 헛간에 쥐가 들어와요.
            <br />
            건초 더미를 올라 쥐를 쫓아내요!
          </p>
        </div>
        {/* 설명은 한 줄씩 (줄바꿈 없이). 두 버튼 이름은 색을 달리한다 */}
        <ul className="font-game flex flex-col gap-1.5 text-left text-[1.6rem] leading-snug whitespace-nowrap text-ink-soft">
          <li>
            · 같은 쪽이면 <span style={{ color: UP_COLOR }}>[올라가기]</span>, 반대쪽이면{' '}
            <span style={{ color: TURN_COLOR }}>[방향 바꾸기]</span>
          </li>
          <li>· 시간 막대가 다 줄기 전에 계속 올라가요</li>
          <li>· {MOUSE_CHASE.questionEvery}칸마다 문제! 한 번에 맞히면 시간이 가득 차요</li>
        </ul>
        {/* 오늘 밤 남은 기회 (내 최고 기록은 시작 화면에서 뺐다 — 사용자 요청, 결과 화면에만) */}
        <p className="font-game text-[1.6rem] text-ink">
          오늘 밤 남은 기회 : <span className="tabular-nums text-berry">{left}번</span>
        </p>
      </div>
    </OverlayShell>
  );
}

/** 게임 화면: 캔버스 + 시간 막대 · 칸 수 + 버튼 두 개 */
function ChasePlay({ onEnd }: { onEnd: (score: number) => void }): React.ReactElement {
  const characterId = useGameStore((s) => characterOf(s.profile));
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLCanvasElement>(null);
  const fpsText = useRef<HTMLSpanElement>(null);
  const scoreText = useRef<HTMLSpanElement>(null);
  const game = useRef(new ChaseGame());
  const ended = useRef(false);

  // 시작 카운트다운 3 · 2 · 1 · 시작! (그동안 누르기는 무시). 끝나도 첫 번째로 누를 때까지 시간 막대는 줄지 않는다 (chaseGame 'ready')
  const [count, setCount] = useState<number | null>(3);
  const counting = useRef(true);
  useEffect(() => {
    // 게임 화면이 다 덮는 동안 뒤의 3D 마을은 그리지 않는다 (태블릿이 두 화면을 함께 그리지 않게, uiStore worldPaused)
    useUiStore.getState().setWorldPaused(true);
    // 미니 게임 배경음: 마을 음악을 1초 동안 줄이고 Chase! 를 1초 동안 키운다 (카운트다운 3.2초 안에 끝난다). 끝나면 마을 배경음으로 돌아간다
    audio.setBgmTrack('minigame', { out: 1, in: 1 });
    audio.startBgm();
    let n = 3;
    audio.play('countdown');
    const id = window.setInterval(() => {
      n -= 1;
      if (n > 0) {
        setCount(n);
        audio.play('countdown');
      } else if (n === 0) {
        setCount(0);
        counting.current = false;
        audio.play('countdown', 'go');
      } else {
        setCount(null);
        window.clearInterval(id);
      }
    }, COUNT_STEP_MS);
    return () => {
      window.clearInterval(id);
      audio.setBgmTrack('village');
      useUiStore.getState().setWorldPaused(false);
    };
  }, []);

  const now = () => performance.now() / 1000;

  const tap = (turn: boolean) => {
    if (counting.current) return;
    const g = game.current;
    const result = g.tap(turn, now());
    // 오르는 소리: 마을(풀밭) 발소리 (사용자 요청). 걷는 발소리보다 크게 (audio climb)
    if (result === 'step') audio.play('climb');
    if (result === 'slip') audio.play('wrong');
    if (result === 'quiz') {
      audio.play('climb');
      void askMath('MINIGAME', '쥐가 멈췄어요! 한 번에 맞히면 쥐가 깜짝 놀라요').then((outcome) => {
        const perfect = outcome.correct && outcome.wrongAttempts === 0;
        g.answer(perfect, now());
        // 경험치는 주지 않는다 (2026-11 사용자 요청 — 미니 게임 보상은 기록 경쟁뿐). 학습 기록은 문제 풀이 쪽(askMath)에서 그대로 남는다
      });
    }
  };

  // PC 키보드: 왼쪽 버튼(방향 바꾸기) ← · A, 오른쪽 버튼(올라가기) → · D · ↑ · W.
  // 누르고 있어 반복되는 키는 무시한다 (한 번에 여러 칸 올라가다 미끄러지지 않게, ui/common/keyboard)
  useKeys({
    ArrowLeft: () => tap(true),
    KeyA: () => tap(true),
    ArrowRight: () => tap(false),
    KeyD: () => tap(false),
    ArrowUp: () => tap(false),
    KeyW: () => tap(false),
  });

  // 그리기 · 시간 흐름
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const g = el.getContext('2d');
    if (!g) return;
    // 그림은 준비 단계에서 이미 풀어 둔 것 (chaseAssets)
    const images: ChaseImages = {
      wall: chaseImage(ASSETS.mouseChase.wall),
      bale: chaseImage(ASSETS.mouseChase.bale),
      mouseRun: chaseImage(ASSETS.mouseChase.mouseRun),
      mouseScared: chaseImage(ASSETS.mouseChase.mouseScared),
      // 뛰는 옆모습을 못 찍었으면 고르기 그림 (정면)
      player: chaseImage(ASSETS.portraits[characterId]),
      playerRun: null,
    };
    void chaseSprites(characterId).then((sprites) => {
      if (sprites) images.playerRun = sprites.frames;
    });
    const first = game.current.columns;
    const camera: ChaseCamera = { index: 0, column: (first[0] + first[4]) / 2 };
    // 개발 중에만: 콘솔에서 게임 상태를 볼 수 있게 (시험용)
    if (import.meta.env.DEV) (window as unknown as { __googooChase?: ChaseGame }).__googooChase = game.current;
    // 화면 배율 1배 (느린 태블릿에서 매 프레임 칠할 픽셀을 줄인다 — 1.5배보다 절반 이하)
    const dpr = 1;
    const shadeCanvas = shade.current;
    const shadeG = shadeCanvas ? shadeCanvas.getContext('2d') : null;
    let fpsFrames = 0;
    let fpsSince = now();
    let last = now();
    let frame = 0;
    const loop = () => {
      const t = now();
      const dt = Math.min(0.05, t - last);
      last = t;
      const state = game.current;
      if (state.tick(dt, t)) audio.play('wrong');
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
        // 가장자리 어둡게 · 달빛은 위에 겹친 캔버스에 크기가 바뀔 때만 한 번 그린다 (매 프레임 화면 전체를 칠하지 않게)
        if (shadeG && shadeCanvas) {
          shadeCanvas.width = el.width;
          shadeCanvas.height = el.height;
          shadeG.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawChaseShade(shadeG, w, h);
        }
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawChase(g, w, h, state, camera, images, t, dt, !shadeG);
      // 시간 막대: 너비 대신 잘라 보이기 (너비를 바꾸면 매 프레임 화면 배치를 다시 계산한다)
      if (bar.current) {
        bar.current.style.clipPath = `inset(0 ${100 - state.time}% 0 0)`;
        bar.current.style.background = state.time > 30 ? '#8ed486' : '#f2756a';
      }
      if (SHOW_FPS && fpsText.current) {
        fpsFrames += 1;
        if (t - fpsSince >= 1) {
          fpsText.current.textContent = `쥐 쫓기 ${Math.round(fpsFrames / (t - fpsSince))} fps`;
          fpsFrames = 0;
          fpsSince = t;
        }
      }
      if (scoreText.current) scoreText.current.textContent = `${state.score}칸`;
      if (state.phase === 'over' && !ended.current) {
        ended.current = true;
        window.setTimeout(() => onEnd(state.score), RESULT_DELAY_MS);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [characterId, onEnd]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[rgba(14,18,34,0.7)] p-[2%]">
      <div className="relative flex h-full max-h-[760px] w-[min(520px,94vw)] flex-col gap-3">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border-4 border-[var(--color-ink)]">
          <canvas ref={canvas} className="block h-full w-full" />
          {/* 가장자리 어둡게 · 달빛 덮개 (크기가 바뀔 때만 그림) */}
          <canvas ref={shade} className="pointer-events-none absolute inset-0 h-full w-full" />
          {SHOW_FPS && (
            <span ref={fpsText} className="absolute top-10 right-5 rounded bg-black/60 px-2 font-mono text-[0.9rem] text-white">
              … fps
            </span>
          )}
          {/* 시간 막대 · 칸 수 */}
          <div className="absolute inset-x-4 top-4 h-4 overflow-hidden rounded-full border-2 border-[var(--color-ink)] bg-black/40">
            <div ref={bar} className="h-full rounded-full" style={{ width: '100%', background: '#8ed486' }} />
          </div>
          <span ref={scoreText} className="font-game absolute top-10 left-5 text-[2rem] text-white drop-shadow">
            0칸
          </span>
          {/* 카운트다운: 숫자가 크게 튀어나온다 (key 로 숫자마다 다시 튀게) */}
          {count !== null && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
              <span key={count} className="font-game animate-pop-in text-[7rem] leading-none text-white drop-shadow-[0_6px_0_rgba(74,58,47,0.9)]">
                {count > 0 ? count : '시작!'}
              </span>
            </div>
          )}
        </div>
        {/* 버튼: 손가락을 대는 순간 반응하게 (onPointerDown) */}
        <div className="flex gap-3">
          {[
            { turn: true, label: '방향 바꾸기', key: '← A' },
            { turn: false, label: '올라가기', key: '→ D' },
          ].map(({ turn, label, key }) => (
            <button
              key={label}
              type="button"
              onPointerDown={(event) => {
                event.preventDefault();
                tap(turn);
              }}
              // 설명 글씨와 같은 색 (올라가기 초록 · 방향 바꾸기 파랑), 진한 바탕이라 글씨는 흰색
              className="btn-game font-game min-h-[84px] flex-1 text-[1.6rem] text-white select-none active:translate-y-[3px]"
              style={{ background: turn ? TURN_BUTTON : UP_BUTTON, textShadow: '0 2px 0 rgba(0,0,0,0.25)' }}
            >
              <KeyHint label={key} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
