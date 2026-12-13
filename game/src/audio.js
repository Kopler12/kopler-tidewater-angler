// Procedural WebAudio soundscape: no audio files, everything is synthesised.
// Gentle lake ambience (filtered noise + occasional bird chirps) sits under
// one-shot effects for casting, splashing, bites, reeling and catches.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}
export function isMuted() { return muted; }

// Must be called from a user gesture at least once.
export function unlockAudio() {
  if (!ensureContext() || ambienceStarted) return;
  ambienceStarted = true;
  startLakeAmbience();
  scheduleBirdChirp();
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startLakeAmbience() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
}

function scheduleBirdChirp() {
  setTimeout(() => {
    if (!muted && ctx) chirp(2100 + Math.random() * 900);
    scheduleBirdChirp();
  }, 5000 + Math.random() * 9000);
}

function tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.18, delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, volume, type = 'bandpass', delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(seconds + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.4), t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
  source.stop(t0 + seconds + 0.05);
}

function chirp(base) {
  tone(base, base * 1.35, 0.12, 'sine', 0.05);
  tone(base * 1.2, base * 0.9, 0.16, 'sine', 0.045, 0.14);
}

export const sfx = {
  cast()   { noiseBurst(0.45, 2400, 0.10); tone(700, 1500, 0.35, 'sine', 0.03); },
  splash(big = false) {
    noiseBurst(big ? 0.7 : 0.4, big ? 900 : 1400, big ? 0.30 : 0.16, 'lowpass');
    tone(big ? 220 : 340, 90, 0.3, 'sine', 0.10);
  },
  nibble() { tone(880, 660, 0.09, 'sine', 0.06); },
  bite()   { tone(1320, 1320, 0.12, 'square', 0.07); tone(1760, 1760, 0.16, 'square', 0.07, 0.13); },
  hook()   { noiseBurst(0.25, 3000, 0.12); tone(500, 1100, 0.18, 'triangle', 0.10); },
  reelClick() { tone(1900, 1700, 0.03, 'square', 0.025); },
  tensionWarn() { tone(240, 210, 0.14, 'sawtooth', 0.06); },
  snap()   { noiseBurst(0.2, 3800, 0.22, 'highpass'); tone(900, 140, 0.4, 'sawtooth', 0.10, 0.03); },
  escape() { tone(620, 300, 0.45, 'triangle', 0.10); },
  coin()   { tone(1568, 1568, 0.09, 'square', 0.05); tone(2093, 2093, 0.22, 'square', 0.05, 0.09); },
  buy()    { tone(1047, 1047, 0.1, 'triangle', 0.1); tone(1319, 1319, 0.1, 'triangle', 0.1, 0.1); tone(1568, 1568, 0.25, 'triangle', 0.1, 0.2); },
  denied() { tone(220, 180, 0.22, 'square', 0.06); },
  click()  { tone(740, 620, 0.06, 'triangle', 0.07); },
  catchJingle(rarity) {
    const notes = [523, 659, 784, 1047, 1319, 1568];
    const count = 3 + rarity;
    for (let i = 0; i < count; i++) tone(notes[i], notes[i], 0.32, 'triangle', 0.13, i * 0.11);
    if (rarity >= 3) tone(2093, 2093, 0.6, 'sine', 0.10, count * 0.11);
  },
  questDone() { tone(784, 784, 0.14, 'triangle', 0.12); tone(988, 988, 0.14, 'triangle', 0.12, 0.13); tone(1175, 1175, 0.34, 'triangle', 0.12, 0.26); },
};
