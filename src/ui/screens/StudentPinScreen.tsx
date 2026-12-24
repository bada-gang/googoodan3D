/**
 * 학생 비밀번호 화면 (2026-12 사용자 요청). 선생님 화면에서 그 반이 쓰기로 했을 때만, 이름을 고른 뒤 나온다.
 *  - 비밀번호가 없는 학생(처음 · 선생님이 초기화): 숫자 4자리를 정하고 한 번 더 눌러 확인한다
 *  - 있는 학생: 눌러서 맞히면 들어간다
 *
 * 반 비밀번호와 같은 정도의 잠금이다: 친구 이름으로 들어가는 장난을 막는 것이고, 서버에 그대로 저장한다 (types/game).
 * 저장하지 못하면(인터넷 문제 등) 그대로 들여보낸다 — 이 화면 때문에 수업이 멈추면 안 된다. 다음에 다시 정하게 된다.
 */
import { useState } from 'react';
import { repositories } from '@/data';
import type { PlayerProfile } from '@/types/game';
import { GameButton } from '../common/ui';
import { PinPad } from '../common/PinPad';
import { ScreenShell } from './ProfileSelectScreen';
import { audio } from '@/audio/sfx';

/** 저장을 기다리는 가장 긴 시간. 인터넷이 끊기면 저장이 끝나지 않고 기다리기만 한다 (연결되면 알아서 올라간다) */
const SAVE_WAIT_MS = 4000;

type Step = 'enter' | 'choose' | 'confirm';

export function StudentPinScreen({
  profile,
  onPass,
  onBack,
}: {
  profile: PlayerProfile;
  onPass: () => void;
  onBack: () => void;
}): React.ReactElement {
  const [step, setStep] = useState<Step>(profile.pin ? 'enter' : 'choose');
  const [chosen, setChosen] = useState('');
  const [saving, setSaving] = useState(false);

  const pass = () => {
    audio.play('correct');
    onPass();
  };

  const save = async (pin: string) => {
    setSaving(true);
    try {
      const wait = new Promise<void>((resolve) => window.setTimeout(resolve, SAVE_WAIT_MS));
      await Promise.race([repositories().player.setPin(profile.id, pin), wait]);
    } catch (error) {
      console.error('[pin] 비밀번호를 저장하지 못했습니다. 다음에 다시 정합니다.', error);
    }
    pass();
  };

  const complete = (digits: string): string | null => {
    if (step === 'enter') {
      if (digits !== profile.pin) return '비밀번호가 달라요. 다시 눌러 주세요';
      pass();
      return null;
    }
    if (step === 'choose') {
      setChosen(digits);
      setStep('confirm');
      return null;
    }
    if (digits !== chosen) {
      setStep('choose');
      return '처음 누른 것과 달라요. 처음부터 다시 정해요';
    }
    void save(digits);
    return null;
  };

  const label =
    step === 'enter'
      ? '내 비밀번호를 눌러 주세요'
      : step === 'choose'
        ? '나만의 비밀번호 숫자 4개를 정해요'
        : '똑같이 한 번 더 눌러 주세요';

  return (
    <ScreenShell title={profile.displayName}>
      <div className="flex flex-col items-center gap-4">
        <PinPad label={label} busy={saving} onComplete={complete} />
        <GameButton disabled={saving} onClick={onBack}>
          이름 다시 고르기
        </GameButton>
      </div>
    </ScreenShell>
  );
}
