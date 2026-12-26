let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainValue = 0.05,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function playOrderOpenSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 0.09, 'triangle', 0.045, 0);
  playTone(680, 0.11, 'triangle', 0.04, 0.06);
}

export function playProfitSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 'sine', 0.05, 0);
  playTone(659.25, 0.12, 'sine', 0.05, 0.08);
  playTone(783.99, 0.2, 'sine', 0.055, 0.16);
}

export function playLossSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(320, 0.14, 'sawtooth', 0.03, 0);
  playTone(240, 0.22, 'triangle', 0.04, 0.1);
}
