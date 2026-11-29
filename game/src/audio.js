// SNACK CLASH — synthesized sound effects, no audio files.
// Every sound is built from WebAudio oscillators and filtered noise at
// play time, so the game ships zero audio assets and loads nothing.
let audioCtx = null;
let muted = false;

/** Create the shared AudioContext on the first user gesture. Silent when unavailable. */
export function initAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
}

/** Mute or unmute all effects. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** True when the player muted the effects. */
export function isMuted() {
  return muted;
}

function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
  if (!audioCtx || muted) return;
  try {
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

function noiseBurst(duration, volume, filterFreq, delay = 0) {
  if (!audioCtx || muted) return;
  try {
    const t0 = audioCtx.currentTime + delay;
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(t0);
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

/** A light jab landing: short thud. */
export function playJab() {
  noiseBurst(0.07, 0.5, 900);
  tone(180, 90, 0.08, 'sine', 0.35);
}

/** A heavy kick landing: deep thump with a crack. */
export function playHeavy() {
  noiseBurst(0.12, 0.7, 600);
  tone(120, 45, 0.16, 'sine', 0.6);
}

/** A blocked hit: metallic clink. */
export function playBlock() {
  tone(1400, 900, 0.06, 'square', 0.12);
  tone(2100, 1600, 0.05, 'square', 0.08, 0.02);
}

/** A jump: quick rising sweep. */
export function playJump() {
  tone(280, 520, 0.12, 'sine', 0.12);
}

/** A sweep knocking a fighter down: low whoosh. */
export function playSweep() {
  noiseBurst(0.16, 0.45, 500);
  tone(220, 70, 0.14, 'triangle', 0.3);
}

/** A special move firing: bright zap. */
export function playSpecial() {
  tone(900, 2400, 0.18, 'sawtooth', 0.16);
  noiseBurst(0.14, 0.3, 3200);
}

/** A round starting: two-note bell. */
export function playRoundStart() {
  tone(660, 660, 0.12, 'triangle', 0.25);
  tone(880, 880, 0.2, 'triangle', 0.25, 0.12);
}

/** A knockout: falling boom and a low gong. */
export function playKnockout() {
  noiseBurst(0.35, 0.8, 400);
  tone(220, 40, 0.5, 'sine', 0.6);
  tone(440, 110, 0.4, 'triangle', 0.2, 0.1);
}

/** A menu click. */
export function playClick() {
  tone(700, 700, 0.05, 'square', 0.1);
}
