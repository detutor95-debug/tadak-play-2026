let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // 오디오 재생 실패 무시
  }
}

export const soundFx = {
  correct(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.08, 'triangle', 0.09, 0);
    playTone(880, 0.12, 'triangle', 0.08, 0.05);
  },
  typo(enabled: boolean) {
    if (!enabled) return;
    playTone(210, 0.14, 'sawtooth', 0.05, 0);
    playTone(170, 0.16, 'sawtooth', 0.05, 0.07);
  },
  smash(enabled: boolean) {
    if (!enabled) return;
    playTone(320, 0.08, 'square', 0.06, 0);
    playTone(523.25, 0.12, 'triangle', 0.09, 0.04);
  },
  launch(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.1, 'sine', 0.07, 0);
    playTone(554.37, 0.1, 'sine', 0.07, 0.07);
    playTone(659.25, 0.15, 'sine', 0.08, 0.14);
  },
  fanfare(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.12, 'triangle', 0.09, 0);
    playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
    playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.11, 0.32);
  },
  keyTap(enabled: boolean) {
    if (!enabled) return;
    playTone(720, 0.03, 'sine', 0.025, 0);
  },
};
