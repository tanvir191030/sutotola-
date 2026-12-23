'use client';

const SOUND_STORAGE_KEY = 'sutotola_sound_v1';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function readSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota / privacy errors
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Audio playback blocked before user interaction
  }
}

/** Gentle warm two-note chime when a stranger matches */
export function playMatchSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.16, 'sine', 0.06, 0); // C5
  playTone(659.25, 0.22, 'sine', 0.065, 0.11); // E5
}

/** Soft subtle pop when an incoming chat message arrives */
export function playMessageSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.11, 'sine', 0.045, 0); // D5
}

/** Subtle wooden tap for mini-game moves or card draws */
export function playGameSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.08, 'triangle', 0.04, 0);
}
