/**
 * 게임 소리. public/assets/audio 의 음원(무료 공개 음원을 scripts/build-audio.ts 로 줄인 것)을 튼다.
 *
 * - 효과음: 소리를 켤 때(unlock) 미리 불러 둔다. 아직 못 불러왔거나 파일이 없으면 예전 합성음으로 대신한다.
 * - 배경음악: 3분짜리 곡을 통째로 풀면 메모리를 70MB 넘게 먹어서 태블릿에 무겁다.
 *   <audio> 로 조금씩 읽으며(스트리밍) 반복한다. 트랙(마을 · 미니 게임)마다 파일이 하나씩.
 * - 탭이 가려지면 배경음악을 멈췄다가 돌아오면 다시 튼다.
 */

/** 배경음 트랙. 장소에 따라 바뀐다. */
export type BgmTrack = 'village' | 'minigame';

export type SfxName =
  | 'step'
  /** 쥐를 쫓아라! 건초 더미 오르기: 마을(풀밭) 발소리와 같은 파일을 크게 (배경음악에 묻히지 않게, 사용자 요청) */
  | 'climb'
  | 'correct'
  | 'wrong'
  | 'coin'
  | 'harvest'
  | 'place'
  | 'door'
  | 'animal'
  | 'levelUp'
  | 'fanfare'
  /** 낚시 막대를 초록 칸에서 멈췄을 때 손맛: 묵직한 '쿵' + 밝은 '팅' (합성음) */
  | 'reel'
  /** 미니 게임 시작 카운트다운 '삐' (variant 'go' 는 시작! 높은 '삐-') */
  | 'countdown'

  | 'tap';

/**
 * 효과음 파일. 키는 소리 이름 또는 "이름:종류" (발소리 바닥, 동물 종류).
 * 여러 개면 번갈아 튼다 (같은 소리만 반복되면 기계 소리처럼 들린다).
 */
const SFX_FILES: Record<string, string[]> = {
  tap: ['tap'],
  correct: ['correct'],
  wrong: ['wrong'],
  levelUp: ['levelUp'],
  coin: ['coin'],
  harvest: ['harvest'],
  place: ['place'],
  door: ['door'],
  'step:grass': ['step_grass_0', 'step_grass_1', 'step_grass_2'],
  'step:wood': ['step_wood_0', 'step_wood_1', 'step_wood_2'],
  climb: ['step_grass_0', 'step_grass_1', 'step_grass_2'],
  'animal:chicken': ['animal_chicken'],
  'animal:goat': ['animal_goat'],
  'animal:sheep': ['animal_sheep'],
  'animal:cow': ['animal_cow'],
  // 낚시 대어 팡파레 (variant 는 잡은 것)
  'fanfare:salmon': ['fanfare_salmon'],
  'fanfare:crown': ['fanfare_crown'],
  // 낚시 손맛(reel) 속 물 '촤악' — reel 은 합성음과 이 파일을 함께 낸다
  'splash': ['splash'],
};

/** 파일마다 크기 (음원은 모두 같은 크기로 맞춰 두었다. 발소리 · 울음은 작게) */
const SFX_FILE_GAIN: Record<string, number> = {
  step: 0.3,
  // 걷는 발소리(0.3)는 작아서 미니 게임 배경음악에 묻혔다 — 오르는 소리는 크게
  climb: 0.9, // 사용자가 들어 보고 정함
  animal: 0.55,
  // 정답 소리는 자주 나서 조금 작게 (기본보다 15% 작게)
  correct: 0.68,
  // 수확 소리는 자주 나서 작게 (사용자가 들어 보고 정한 크기)
  harvest: 0.54,
  // 장면 이동(집 문 · 마을 ↔ 시장) 소리는 기본보다 25% 작게 (사용자 요청)
  door: 0.6,
};
const SFX_FILE_DEFAULT_GAIN = 0.8;

const AUDIO_URL = 'assets/audio/';
/** 낚싯대 '휙' 길이 (초). 물 '촤악'은 그 70% 지점부터 */
const SWOOSH_SECONDS = 0.26;
/** 마을 배경음악 크기 */
const MUSIC_GAIN = 0.4;

function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

interface ToneOptions {
  freq: number;
  start: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  glideTo?: number;
  /** 소리가 사라지는 모양: 'exp' 는 처음에 빨리 줄어듦(기본), 'linear' 는 고르게 줄어 더 오래 울림 */
  fade?: 'exp' | 'linear';
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxEnabled = true;
  private bgmEnabled = true;
  private track: BgmTrack = 'village';
  /** 불러온 효과음 (파일 이름 → 소리) */
  private buffers = new Map<string, AudioBuffer>();
  /** '휙' 소리에 쓰는 잡음 (처음 한 번 만든다) */
  private noise: AudioBuffer | null = null;
  private loading = false;
  private bgmPlaying = false;
  /** 지금 트는 배경음악 */
  private music: HTMLAudioElement | null = null;
  /** 트랙마다 한 번 만든 <audio> (다시 만들지 않는다) */
  private musics = new Map<BgmTrack, { element: HTMLAudioElement; gain: GainNode }>();
  /** 트랙을 바꾸거나 켜고 끌 때마다 늘린다: 늦게 도착한 예약(페이드 뒤 켜기)이 새 상태를 건드리지 않게 */
  private bgmSwitch = 0;

  /** 사용자 입력 이후에 호출해야 브라우저 정책상 소리가 난다. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.24;
      this.sfxGain.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      // 전체 배경음 (크기는 트랙마다 따로, channel)
      this.bgmGain.gain.value = 1;
      this.bgmGain.connect(this.ctx.destination);
      this.loadSfx();
      // 탭을 가리면 배경음악을 멈추고, 돌아오면 다시 튼다
      document.addEventListener('visibilitychange', () => {
        if (!this.music || !this.bgmPlaying) return;
        if (document.hidden) this.music.pause();
        else void this.music.play().catch(() => undefined);
      });
    } catch (error) {
      console.warn('[audio] 오디오를 켤 수 없습니다.', error);
    }
  }

  setSfxEnabled(on: boolean): void {
    this.sfxEnabled = on;
  }

  setBgmEnabled(on: boolean): void {
    this.bgmEnabled = on;
    if (on) this.startBgm();
    else this.stopBgm();
  }

  private tone({ freq, start, duration, type = 'triangle', gain = 1, glideTo, fade = 'exp' }: ToneOptions): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    if (fade === 'linear') env.gain.linearRampToValueAtTime(0, start + duration);
    else env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** 효과음 파일을 모두 불러 둔다. 작은 파일들이라(모두 합쳐 150KB 쯤) 한 번에 */
  private loadSfx(): void {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    const ctx = this.ctx;
    const names = new Set(Object.values(SFX_FILES).flat());
    for (const name of names) {
      fetch(`${AUDIO_URL}${name}.mp3`)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => this.buffers.set(name, buffer))
        .catch(() => undefined); // 없으면 합성음으로 대신한다
    }
  }

  /**
   * 낚싯대를 확 당기는 '휙': 잡음을 좁은 대역으로 걸러 낮은 소리에서 높은 소리로 빠르게 쓸어 올린다 (바람 가르는 소리).
   * 처음 한 번 만든 잡음을 다시 쓴다. 길이 SWOOSH_SECONDS
   */
  private swoosh(start: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    if (!this.noise) {
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * SWOOSH_SECONDS), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buffer;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.6;
    band.frequency.setValueAtTime(500, start);
    band.frequency.exponentialRampToValueAtTime(3200, start + SWOOSH_SECONDS * 0.8);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(2.6, start + SWOOSH_SECONDS * 0.55);
    env.gain.linearRampToValueAtTime(0.0001, start + SWOOSH_SECONDS);
    source.connect(band).connect(env).connect(this.sfxGain);
    source.start(start);
    source.stop(start + SWOOSH_SECONDS + 0.02);
  }

  /**
   * 꿀벌 날갯짓 '윙윙': 톱니파를 날갯짓 박자(초당 28번)로 떨리게 하고, 크기를 두 번 부풀려 '윙-윙'.
   * 음 높이도 살짝 흔들어(비브라토) 날아다니는 느낌. 거친 소리는 걸러 부드럽게 (약 0.9초)
   */
  private buzz(start: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const end = start + 0.9;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, start);
    // 비브라토
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 7;
    const vibratoDepth = ctx.createGain();
    vibratoDepth.gain.value = 14;
    vibrato.connect(vibratoDepth).connect(osc.frequency);
    // 날갯짓 떨림
    const wings = ctx.createGain();
    wings.gain.value = 0.6;
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 28;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 0.4;
    flutter.connect(flutterDepth).connect(wings.gain);
    // 부드럽게
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 1400;
    // 크기: '윙' 두 번
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(1.5, start + 0.08);
    env.gain.linearRampToValueAtTime(0.5, start + 0.32);
    env.gain.linearRampToValueAtTime(1.5, start + 0.46);
    env.gain.linearRampToValueAtTime(0.0001, end);
    osc.connect(wings).connect(soft).connect(env).connect(this.sfxGain);
    for (const node of [osc, vibrato, flutter]) {
      node.start(start);
      node.stop(end + 0.05);
    }
  }

  /** 불러온 파일 하나를 delay 초 뒤에 튼다 (합성음과 섞을 때). 아직 못 불러왔으면 false */
  private playClip(file: string, gain: number, delay = 0): boolean {
    const buffer = this.buffers.get(file);
    if (!this.ctx || !buffer) return false;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const level = this.ctx.createGain();
    level.gain.value = gain;
    source.connect(level).connect(this.ctx.destination);
    source.start(this.ctx.currentTime + delay);
    return true;
  }

  /** 불러온 파일이 있으면 튼다 */
  private playFile(name: SfxName, variant?: string): boolean {
    if (!this.ctx || !this.sfxGain) return false;
    const files = SFX_FILES[variant ? `${name}:${variant}` : name];
    const loaded = files?.filter((file) => this.buffers.has(file)) ?? [];
    if (loaded.length === 0) return false;
    const file = loaded[Math.floor(Math.random() * loaded.length)];
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffers.get(file)!;
    const gain = this.ctx.createGain();
    gain.gain.value = SFX_FILE_GAIN[name] ?? SFX_FILE_DEFAULT_GAIN;
    // 합성음 기준 크기(sfxGain 0.24)를 파일에는 쓰지 않는다
    source.connect(gain).connect(this.ctx.destination);
    source.start();
    return true;
  }

  /**
   * 효과음. variant 는 발소리 바닥(grass · wood), 동물 종류(chicken · goat · sheep · cow), 팡파레(salmon · crown).
   */
  play(name: SfxName, variant?: string): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    if (this.playFile(name, variant)) return;
    const now = this.ctx.currentTime;

    switch (name) {
      case 'correct':
        // 밝은 3화음 아르페지오
        [72, 76, 79, 84].forEach((note, i) =>
          this.tone({ freq: midiToFreq(note), start: now + i * 0.065, duration: 0.22, gain: 0.7 }),
        );
        break;
      case 'wrong':
        // 부드럽게 내려가는 두 음. 실패음처럼 들리지 않게 한다. (명세 57)
        this.tone({ freq: midiToFreq(69), start: now, duration: 0.18, gain: 0.4, type: 'sine' });
        this.tone({ freq: midiToFreq(66), start: now + 0.11, duration: 0.24, gain: 0.35, type: 'sine' });
        break;
      case 'coin':
        this.tone({ freq: midiToFreq(88), start: now, duration: 0.1, gain: 0.5 });
        this.tone({ freq: midiToFreq(93), start: now + 0.07, duration: 0.16, gain: 0.45 });
        break;
      case 'harvest':
        this.tone({ freq: midiToFreq(74), start: now, duration: 0.14, gain: 0.55 });
        this.tone({ freq: midiToFreq(81), start: now + 0.08, duration: 0.2, gain: 0.5 });
        break;
      case 'place':
        this.tone({ freq: midiToFreq(60), start: now, duration: 0.11, gain: 0.5, type: 'sine' });
        this.tone({ freq: midiToFreq(67), start: now + 0.05, duration: 0.13, gain: 0.35, type: 'sine' });
        break;
      case 'door':
        this.tone({ freq: midiToFreq(55), start: now, duration: 0.3, gain: 0.4, type: 'sine', glideTo: midiToFreq(62) });
        break;
      case 'animal':
        if (variant === 'bee') {
          // 꿀벌은 녹음이 없어 합성음 '윙윙' (2026-11 사용자 요청: 아카시아꽃을 주면 윙윙 — 예전 '웅—'은 작고 짧아 안 들렸다)
          this.buzz(now);
          break;
        }
        this.tone({ freq: midiToFreq(71), start: now, duration: 0.16, gain: 0.4, type: 'sawtooth', glideTo: midiToFreq(76) });
        break;
      case 'levelUp':
      case 'fanfare':
        [67, 72, 76, 79, 84].forEach((note, i) =>
          this.tone({ freq: midiToFreq(note), start: now + i * 0.085, duration: 0.3, gain: 0.6 }),
        );
        break;
      case 'countdown':
        if (variant === 'go') {
          this.tone({ freq: midiToFreq(84), start: now, duration: 0.42, gain: 0.7, type: 'square' });
        } else {
          this.tone({ freq: midiToFreq(72), start: now, duration: 0.16, gain: 0.6, type: 'square' });
        }
        break;
      case 'reel':
        // 낚싯대를 확 당기는 '휙' (합성음, 2026-11 사용자 요청) → 이어서 물고기가 물 밖으로 끌려 나오는 물 '촤악' (파일)
        this.swoosh(now);
        // 아직 파일을 못 불러왔을 때만 예전 '쿵'으로 대신한다 (220 → 90Hz: 태블릿 작은 스피커는 200Hz 아래를 거의 못 낸다)
        if (!this.playClip('splash', 0.7, SWOOSH_SECONDS * 0.7)) {
          this.tone({ freq: 220, start: now + SWOOSH_SECONDS * 0.7, duration: 0.3, gain: 1.45, type: 'sine', glideTo: 90, fade: 'linear' });
        }
        break;
      case 'step':
      case 'climb':
        this.tone({ freq: 140 + Math.random() * 30, start: now, duration: 0.05, gain: 0.18, type: 'sine' });
        break;
      case 'tap':
      default:
        this.tone({ freq: midiToFreq(79), start: now, duration: 0.07, gain: 0.35, type: 'sine' });
        break;
    }
  }

  /* --------------------------------- BGM --------------------------------- */

  /**
   * 배경음악 파일 (scripts/build-audio.ts 로 줄인 것). 둘 다 OpenGameArt CC0.
   * village: 마을 "Apple Cider" — 멈출 때는 일시정지만 해서 다시 틀면 이어서 나온다
   * minigame: 쥐를 쫓아라! "Chase!" (2026-11 사용자가 후보 중 고름) — 판마다 처음부터
   */
  private static readonly MUSIC: Record<BgmTrack, { file: string; restart: boolean; gain: number }> = {
    village: { file: 'bgm_village.mp3', restart: false, gain: MUSIC_GAIN },
    // Chase! 는 곡이 밋밋해 작게 들려서 6dB 크게 (2026-11 사용자 요청 4dB + 2dB, 0.4 × 10^(6/20))
    minigame: { file: 'bgm_minigame.mp3', restart: true, gain: MUSIC_GAIN * 1.995 },
  };

  /**
   * 지금 트랙을 바꾼다. 같은 트랙이면 아무 일도 하지 않는다.
   * fade.out 초 동안 앞 곡을 줄인 뒤(0 이면 바로 멈춤), 새 곡을 fade.in 초 동안 키운다 (기본 1초).
   * 쥐를 쫓아라! 시작: 마을 음악 1초 줄이기 → Chase! 1초 키우기 (사용자 요청 — 3 · 2 · 1 카운트다운 동안)
   */
  setBgmTrack(track: BgmTrack, fade: { out?: number; in?: number } = {}): void {
    if (this.track === track) return;
    const previous = this.track;
    this.track = track;
    const id = ++this.bgmSwitch;
    if (!this.bgmPlaying) return;
    const out = fade.out ?? 0;
    const fadeIn = fade.in ?? 1;
    this.fadeOutTrack(previous, out);
    if (out <= 0) {
      this.playTrack(track, fadeIn);
      return;
    }
    window.setTimeout(() => {
      // 그 사이에 또 바뀌었거나 꺼졌으면 켜지 않는다
      if (id === this.bgmSwitch && this.bgmPlaying) this.playTrack(track, fadeIn);
    }, out * 1000);
  }

  startBgm(): void {
    if (!this.bgmEnabled) return;
    this.unlock();
    if (!this.ctx || !this.bgmGain || this.bgmPlaying) return;
    this.bgmPlaying = true;
    this.bgmSwitch += 1;
    this.playTrack(this.track, 1);
  }

  stopBgm(): void {
    this.bgmPlaying = false;
    this.bgmSwitch += 1;
    for (const { element } of this.musics.values()) element.pause();
    this.music = null;
  }

  /** 트랙의 <audio> 와 크기 조절. 처음 한 번 만들고 다시 쓴다 */
  private channel(track: BgmTrack): { element: HTMLAudioElement; gain: GainNode } | null {
    if (!this.ctx || !this.bgmGain) return null;
    let channel = this.musics.get(track);
    if (!channel) {
      const element = new Audio(`${AUDIO_URL}${AudioEngine.MUSIC[track].file}`);
      element.loop = true;
      element.preload = 'auto';
      // 아이패드는 <audio> 의 volume 을 무시해서, 크기는 WebAudio 쪽에서 줄인다 (트랙마다 따로 — 하나는 줄이고 하나는 키울 수 있게)
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      this.ctx.createMediaElementSource(element).connect(gain).connect(this.bgmGain);
      channel = { element, gain };
      this.musics.set(track, channel);
    }
    return channel;
  }

  /** 곡을 튼다: 툭 튀어나오지 않게 fadeIn 초 동안 커진다 */
  private playTrack(track: BgmTrack, fadeIn: number): void {
    const channel = this.channel(track);
    if (!channel || !this.ctx) return;
    const { restart, gain } = AudioEngine.MUSIC[track];
    if (restart) channel.element.currentTime = 0;
    this.music = channel.element;
    const now = this.ctx.currentTime;
    const level = channel.gain.gain;
    level.cancelScheduledValues(now);
    // 고르게 커진다 (지수 곡선은 끝에 가서야 갑자기 커져 페이드로 들리지 않았다)
    level.setValueAtTime(0, now);
    level.linearRampToValueAtTime(gain, now + Math.max(0.05, fadeIn));
    void channel.element.play().catch(() => undefined);
  }

  /** 곡을 seconds 초 동안 줄이고 멈춘다 (0 이면 바로 멈춤). 멈춘 곳은 그대로라 마을 음악은 다시 틀면 이어서 나온다 */
  private fadeOutTrack(track: BgmTrack, seconds: number): void {
    const channel = this.musics.get(track);
    if (!channel || !this.ctx) return;
    if (this.music === channel.element) this.music = null;
    if (seconds <= 0) {
      channel.element.pause();
      return;
    }
    const now = this.ctx.currentTime;
    const level = channel.gain.gain;
    level.cancelScheduledValues(now);
    // 고르게 줄어든다 (지수 곡선은 처음 0.5초에 거의 다 줄어 2초 페이드로 들리지 않았다)
    level.setValueAtTime(level.value, now);
    level.linearRampToValueAtTime(0, now + seconds);
    // 다 줄어들면 멈춘다 (그 사이에 이 곡을 다시 틀었으면 그대로 둔다)
    window.setTimeout(() => {
      if (this.music !== channel.element) channel.element.pause();
    }, seconds * 1000 + 50);
  }
}

export const audio = new AudioEngine();

// 개발 중 코드를 고치면 이 파일이 다시 실행돼 엔진이 하나 더 생긴다. 예전 엔진의 음악을 멈춰야 노래가 겹치지 않는다
if (import.meta.hot) {
  import.meta.hot.dispose(() => audio.stopBgm());
}
