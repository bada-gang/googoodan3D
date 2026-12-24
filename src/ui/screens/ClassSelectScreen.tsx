/**
 * 첫 화면: 우리 반 고르기 → (비밀번호가 있는 반이면) 반 비밀번호 누르기.
 * 여러 반이 같은 게임(같은 서버)을 쓰므로 반부터 고르고, 다음 화면에서 그 반 이름만 보여 준다.
 *
 * 학급 목록과 비밀번호는 선생님 화면에서 만든다. 학급이 하나도 없거나 목록을 못 읽으면(서버 규칙 문제 등)
 * 이 화면을 건너뛰고 모든 이름을 보여 준다 — 학급 기능이 생기기 전과 같다. 이 화면 때문에 수업이 멈추면 안 된다.
 *
 * 비밀번호는 2학년이 태블릿 자판 없이 누를 수 있게 큰 숫자판(common/PinPad)으로 받는다. 한 번 맞히면 이 탭을 닫거나
 * 새로 고칠 때까지 같은 반은 다시 묻지 않는다 (선생님이 비밀번호를 바꾸면 다시 묻는다).
 */
import { useEffect, useState } from 'react';
import { GAME_TITLE } from '@/config/strings';
import { repositories } from '@/data';
import type { ClassRoom } from '@/types/game';
import { EmptyNote, GameButton } from '../common/ui';
import { PinPad } from '../common/PinPad';
import { ScreenShell } from './ProfileSelectScreen';
import { audio } from '@/audio/sfx';

const UNLOCKED_KEY = 'googoo3d:class-unlocked';

/** 이번 탭에서 맞힌 반 비밀번호 { classId: password } */
function readUnlocked(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(UNLOCKED_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function rememberUnlocked(room: ClassRoom): void {
  try {
    sessionStorage.setItem(UNLOCKED_KEY, JSON.stringify({ ...readUnlocked(), [room.id]: room.password }));
  } catch {
    // 기억 못 하면 다음에 한 번 더 누르면 된다
  }
}

export function ClassSelectScreen({
  onReady,
}: {
  /** 고른 반. null 이면 반 구분 없이 (학급이 없을 때) */
  onReady: (classRoom: ClassRoom | null, skipped: boolean) => void;
}): React.ReactElement {
  const [classes, setClasses] = useState<ClassRoom[] | null>(null);
  /** 비밀번호를 누르는 중인 반 */
  const [locked, setLocked] = useState<ClassRoom | null>(null);

  useEffect(() => {
    let alive = true;
    void repositories()
      .classes.listClasses()
      .catch((error) => {
        console.warn('[class] 학급 목록을 읽지 못해 반 고르기를 건너뜁니다.', error);
        return [] as ClassRoom[];
      })
      .then((list) => {
        if (!alive) return;
        if (list.length === 0) onReady(null, true);
        else setClasses(list);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (room: ClassRoom) => {
    audio.unlock();
    audio.play('tap');
    if (!room.password || readUnlocked()[room.id] === room.password) onReady(room, false);
    else setLocked(room);
  };

  if (locked) {
    return (
      <PasswordPad
        room={locked}
        onBack={() => setLocked(null)}
        onPass={() => {
          rememberUnlocked(locked);
          onReady(locked, false);
        }}
      />
    );
  }

  return (
    <ScreenShell title={GAME_TITLE}>
      {classes === null ? (
        <EmptyNote>반 목록을 불러오는 중이에요…</EmptyNote>
      ) : (
        <div className="flex w-full flex-col items-center gap-5">
          <p className="font-game text-[1.6rem] text-ink">우리 반을 선택하세요</p>
          <div className="no-scrollbar grid max-h-[400px] w-full grid-cols-3 gap-4 overflow-y-auto px-2 pb-2">
            {classes.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => choose(room)}
                className="panel-paper font-game flex min-h-[84px] items-center justify-center px-4 py-2 text-center text-[1.7rem] leading-tight text-ink transition active:translate-y-[3px]"
              >
                {room.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </ScreenShell>
  );
}

/** 반 비밀번호 누르기 */
function PasswordPad({
  room,
  onPass,
  onBack,
}: {
  room: ClassRoom;
  onPass: () => void;
  onBack: () => void;
}): React.ReactElement {
  const check = (digits: string): string | null => {
    if (digits !== room.password) return '비밀번호가 달라요. 다시 눌러 주세요';
    audio.play('correct');
    onPass();
    return null;
  };
  return (
    <ScreenShell title={room.name}>
      <div className="flex flex-col items-center gap-4">
        <PinPad label="우리 반 비밀번호를 눌러 주세요" onComplete={check} />
        <GameButton onClick={onBack}>다른 반 고르기</GameButton>
      </div>
    </ScreenShell>
  );
}
