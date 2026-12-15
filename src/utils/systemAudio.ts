import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    startTime: number;
    duration: number;
    peakGain: number;
    filterFreq?: number;
  }
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freqStart, opts.startTime);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, opts.startTime + opts.duration);
  }

  gain.gain.setValueAtTime(0.0001, opts.startTime);
  gain.gain.linearRampToValueAtTime(opts.peakGain, opts.startTime + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

  if (opts.filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq, opts.startTime);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(opts.startTime);
  osc.stop(opts.startTime + opts.duration + 0.02);
}

/**
 * Clean holographic confirmation chime for completing quests / accepting urgent quests.
 */
export function playQuestCompleteSfx() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 659.25, // E5
      startTime: now,
      duration: 0.11,
      peakGain: 0.11,
    });
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: 987.77, // B5
      startTime: now + 0.075,
      duration: 0.14,
      peakGain: 0.1,
    });
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 1318.51, // E6
      startTime: now + 0.15,
      duration: 0.24,
      peakGain: 0.085,
    });
  } catch {
    // Ignore audio context failures silently
  }
}

/**
 * Epic synthetic Solo Leveling ascension chord for Level-Up / Raid Clear.
 */
export function playLevelUpSfx() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // C5 E5 G5 B5 C6

    notes.forEach((freq, idx) => {
      scheduleTone(ctx, {
        type: idx === notes.length - 1 ? 'triangle' : 'sine',
        freqStart: freq,
        startTime: now + idx * 0.075,
        duration: idx === notes.length - 1 ? 0.55 : 0.22,
        peakGain: idx === notes.length - 1 ? 0.13 : 0.095,
      });
    });

    // Shimmering harmonic swell at peak
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 1567.98, // G6
      startTime: now + 0.3,
      duration: 0.55,
      peakGain: 0.06,
    });
  } catch {
    // Ignore audio context failures silently
  }
}

/**
 * Short sci-fi alarm tone for Penalty Zone & System Error alerts.
 */
export function playAlarmSfx() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    scheduleTone(ctx, {
      type: 'sawtooth',
      freqStart: 420,
      freqEnd: 300,
      startTime: now,
      duration: 0.16,
      peakGain: 0.09,
      filterFreq: 1100,
    });
    scheduleTone(ctx, {
      type: 'sawtooth',
      freqStart: 360,
      freqEnd: 230,
      startTime: now + 0.2,
      duration: 0.22,
      peakGain: 0.1,
      filterFreq: 950,
    });
  } catch {
    // Ignore audio context failures silently
  }
}

/**
 * Subtle holographic micro-click for stat allocation.
 */
export function playStatClickSfx() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 880,
      freqEnd: 1174.66,
      startTime: now,
      duration: 0.08,
      peakGain: 0.07,
    });
  } catch {
    // Ignore audio context failures silently
  }
}

export type HapticFeedbackKind = 'quest' | 'levelup' | 'alarm' | 'light';

/**
 * Triggers native Capacitor Haptics on Android/iOS, falling back to navigator.vibrate on mobile web.
 */
export function triggerHaptic(kind: HapticFeedbackKind) {
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'quest') {
        void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      } else if (kind === 'levelup') {
        void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      } else if (kind === 'alarm') {
        void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
      } else {
        void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      }
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (kind === 'quest') navigator.vibrate(28);
      else if (kind === 'levelup') navigator.vibrate([40, 45, 70, 45, 110]);
      else if (kind === 'alarm') navigator.vibrate([85, 60, 85]);
      else navigator.vibrate(14);
    }
  } catch {
    // Ignore unsupported platforms
  }
}

export function triggerSystemFeedback(
  kind: HapticFeedbackKind,
  prefs: { soundEnabled: boolean; hapticsEnabled: boolean }
) {
  if (prefs.soundEnabled) {
    if (kind === 'quest') playQuestCompleteSfx();
    else if (kind === 'levelup') playLevelUpSfx();
    else if (kind === 'alarm') playAlarmSfx();
    else playStatClickSfx();
  }
  if (prefs.hapticsEnabled) {
    triggerHaptic(kind);
  }
}
