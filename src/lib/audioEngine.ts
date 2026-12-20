/**
 * Original Web Audio API helper for:
 * 1. Gentle optional chime/music-box melody preview (no copyrighted audio)
 * 2. Soft twinkling SFX for scene transitions, portrait lock-in, and heart bursts
 */

let sharedCtx: AudioContext | null = null;
let musicTimer: number | null = null;
let musicPlaying = false;
let stepIndex = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

// Gentle pentatonic music-box chord progression (original, airy, romantic)
const CHIME_NOTES = [
  523.25, 659.25, 783.99, 987.77, // Cmaj7
  880.0, 659.25, 783.99, 659.25,
  440.0, 523.25, 659.25, 783.99, // Am7
  659.25, 587.33, 523.25, 493.88,
  349.23, 440.0, 523.25, 659.25, // Fmaj7
  783.99, 659.25, 523.25, 440.0,
  392.0, 493.88, 587.33, 783.99, // Gadd9
  659.25, 587.33, 493.88, 523.25,
];

function playMusicBoxNote(freq: number, gainPeak = 0.045, duration = 1.6) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  overGain.gain.setValueAtTime(0.0001, now);
  overGain.gain.exponentialRampToValueAtTime(gainPeak * 0.22, now + 0.02);
  overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.65);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + duration + 0.05);
  overtone.stop(now + duration + 0.05);
}

export function startChimeMelody() {
  if (musicPlaying) return;
  getAudioContext();
  musicPlaying = true;
  const tick = () => {
    if (!musicPlaying) return;
    const freq = CHIME_NOTES[stepIndex % CHIME_NOTES.length];
    playMusicBoxNote(freq, stepIndex % 4 === 0 ? 0.048 : 0.032, stepIndex % 4 === 0 ? 2.1 : 1.45);
    if (stepIndex % 8 === 0) {
      playMusicBoxNote(freq * 0.5, 0.028, 2.8);
    }
    stepIndex += 1;
    musicTimer = window.setTimeout(tick, 440);
  };
  tick();
}

export function stopChimeMelody() {
  musicPlaying = false;
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}

export function playSoftPop(pitch = 660) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.38, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.04, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playRevealChord() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((n, idx) => {
    window.setTimeout(() => playMusicBoxNote(n, 0.035, 1.9), idx * 95);
  });
}

export function playHeartBurstChime() {
  const notes = [587.33, 739.99, 880, 1174.66];
  notes.forEach((n, idx) => {
    window.setTimeout(() => playMusicBoxNote(n, 0.032, 0.9), idx * 55);
  });
}
