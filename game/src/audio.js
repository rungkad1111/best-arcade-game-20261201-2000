// WebAudio synth SFX for NOVA HARVEST: no audio files, everything is
// synthesised in the browser. Pickup blips climb a pitch ladder with the
// combo; the dash is a filtered noise whoosh; a hull loss is a low thud;
// a graze is a bright chime; a wave clear is a rising arpeggio.
// Every call is guarded: with no AudioContext (headless screenshots) or
// while muted, nothing happens and nothing throws.

let ctx = null;
let muted = false;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, gainValue, when = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  } catch {
    // Audio is decoration: never let it break the game.
  }
}

function noise(duration, filterFreq, gainValue) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  } catch {
    // Audio is decoration: never let it break the game.
  }
}

// The pickup blip climbs a semitone ladder with the combo: x1 is 523 Hz,
// x8 is up a fifth and a half.
export function playPickup(combo) {
  const steps = Math.min(Math.max(combo - 1, 0), 7);
  tone(523 * Math.pow(2, steps / 12), 0.12, 'sine', 0.16);
  tone(1046 * Math.pow(2, steps / 12), 0.09, 'triangle', 0.06);
}

export function playDash() {
  noise(0.18, 900, 0.22);
}

export function playHit() {
  tone(110, 0.3, 'sawtooth', 0.22);
  noise(0.25, 300, 0.18);
}

export function playGraze() {
  tone(1318, 0.1, 'sine', 0.1);
  tone(1760, 0.14, 'sine', 0.08, 0.05);
}

export function playSmash() {
  tone(220, 0.16, 'square', 0.14);
  noise(0.14, 1200, 0.14);
}

export function playWaveClear() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.12, i * 0.07));
}

export function playGameOver() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.12, i * 0.14));
}
