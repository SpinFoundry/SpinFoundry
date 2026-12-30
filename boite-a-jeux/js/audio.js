/**
 * La Boîte à Jeux — Studio Acoustic Sample Engine (CC0 VCSL) + Web Audio Fallback
 * Uses real studio-recorded acoustic percussion samples (CC0 Public Domain,
 * self-hosted offline in /boite-a-jeux/audio/) decoded into Web Audio AudioBuffers
 * for zero-latency playback, organic micro-humanization, and gentle master compression.
 * Automatically falls back to pure Web Audio synthesis if a sample is still loading.
 */

const SAMPLE_URLS = {
  boom: '/boite-a-jeux/audio/boom.mp3',
  tchak: '/boite-a-jeux/audio/tchak.mp3',
  ding: '/boite-a-jeux/audio/ding.mp3',
  marimba: '/boite-a-jeux/audio/marimba-c4.mp3',
  glock: '/boite-a-jeux/audio/glock-c6.mp3',
  woodblock: '/boite-a-jeux/audio/woodblock.mp3'
};

let audioCtx = null;
let compressor = null;
let masterGain = null;
let noiseBuffer = null;

const rawArrayBuffers = new Map();
const decodedBuffers = new Map();
let fetchPromise = null;
let decodePromise = null;

let currentVolume = 0.88;
let isMuted = false;
let voiceEnabled = true;
let lastVoiceMs = 0;

export function setVoiceEnabled(enabled) {
  voiceEnabled = Boolean(enabled);
}

export function speakWord(text, { force = false, minGapMs = 650 } = {}) {
  if (!voiceEnabled || isMuted || currentVolume <= 0.001) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const now = performance.now();
  if (!force && now - lastVoiceMs < minGapMs) return;
  lastVoiceMs = now;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = 0.94;
    u.pitch = 1.12;
    u.volume = Math.min(1, currentVolume * 0.95);
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const fr = voices.find((v) => /fr/i.test(v.lang) && /natural|google|amelie|thomas|hortense|denise/i.test(v.name))
      || voices.find((v) => /^fr/i.test(v.lang));
    if (fr) u.voice = fr;
    window.speechSynthesis.speak(u);
  } catch (_) {
    // Gracefully ignore when SpeechSynthesis is unavailable
  }
}

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();

    // Gentle master dynamics compressor keeps rapid toddler tapping warm and clip-free
    compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.16;

    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : currentVolume;

    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

/**
 * Fetch all MP3 bytes eagerly (safe even before first user gesture),
 * and decode into Web Audio buffers once an AudioContext is available.
 */
export function preloadAudio() {
  if (!fetchPromise) {
    fetchPromise = Promise.all(
      Object.entries(SAMPLE_URLS).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          rawArrayBuffers.set(key, arr);
        } catch (_) {
          // Offline or blocked: fallback synth handles playback seamlessly
        }
      })
    );
  }

  if (audioCtx && !decodePromise) {
    decodePromise = fetchPromise.then(() => decodePendingBuffers(audioCtx));
  }

  return fetchPromise;
}

async function decodePendingBuffers(ctx) {
  const tasks = [];
  for (const [key, arr] of rawArrayBuffers.entries()) {
    if (decodedBuffers.has(key)) continue;
    tasks.push(
      ctx.decodeAudioData(arr.slice(0))
        .then((buf) => {
          decodedBuffers.set(key, buf);
        })
        .catch(() => {})
    );
  }
  await Promise.all(tasks);
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  // Tiny silent tick unlocks iOS Safari reliably
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(compressor);
    source.start(0);
  } catch (_) {
    // Ignore
  }
  // Kick off decoding of fetched CC0 studio samples
  preloadAudio().then(() => decodePendingBuffers(ctx)).catch(() => {});
}

export function setVolume(vol) {
  currentVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : currentVolume, audioCtx.currentTime, 0.02);
  }
}

export function setMuted(muted) {
  isMuted = Boolean(muted);
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : currentVolume, audioCtx.currentTime, 0.02);
  }
}

export function getAudioSettings() {
  return {
    volume: currentVolume,
    muted: isMuted,
    samplesLoaded: decodedBuffers.size,
    samplesTotal: Object.keys(SAMPLE_URLS).length
  };
}

/**
 * Play a decoded acoustic sample with optional pitch shift (in semitones) & natural micro-humanization
 */
function playSample(key, when, { gain = 1, semitones = 0, humanize = 0 } = {}) {
  const ctx = getAudioContext();
  const buf = decodedBuffers.get(key);
  if (!ctx || !buf) return false;

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const jitter = humanize ? (Math.random() - 0.5) * 2 * humanize : 0;
  src.playbackRate.value = Math.pow(2, (semitones + jitter) / 12);

  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);

  src.connect(g);
  g.connect(compressor);
  src.start(when);
  return true;
}

// ===========================================================================
// FALLBACK PURE WEB AUDIO SYNTHESIZER (used only if a sample isn't decoded yet)
// ===========================================================================
function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

function synthBoomFallback(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.9 * gainScale, when);
  out.connect(compressor);

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(148, when);
  osc.frequency.exponentialRampToValueAtTime(52, when + 0.14);
  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(0.92, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.44);
  osc.connect(g);
  g.connect(out);
  osc.start(when);
  osc.stop(when + 0.46);
}

function synthTchakFallback(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.85 * gainScale, when);
  out.connect(compressor);

  const tom = ctx.createOscillator();
  const tg = ctx.createGain();
  tom.type = 'triangle';
  tom.frequency.setValueAtTime(310, when);
  tom.frequency.exponentialRampToValueAtTime(180, when + 0.09);
  tg.gain.setValueAtTime(0.001, when);
  tg.gain.linearRampToValueAtTime(0.55, when + 0.004);
  tg.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
  tom.connect(tg);
  tg.connect(out);
  tom.start(when);
  tom.stop(when + 0.18);

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2400, when);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.68, when);
  ng.gain.exponentialRampToValueAtTime(0.001, when + 0.13);
  noise.connect(bp);
  bp.connect(ng);
  ng.connect(out);
  noise.start(when);
  noise.stop(when + 0.15);
}

function synthDingFallback(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.72 * gainScale, when);
  out.connect(compressor);
  [1046.5, 2093.0, 2793.8].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.45 / (idx + 1), when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.8 / (idx * 0.5 + 1));
    osc.connect(g);
    g.connect(out);
    osc.start(when);
    osc.stop(when + 0.85);
  });
}

function synthToneFallback(ctx, freq, when, duration = 0.24, volume = 0.24) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(volume, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(g);
  g.connect(compressor);
  osc.start(when);
  osc.stop(when + duration + 0.03);
}

/**
 * Play a musical note using the real CC0 Marimba (root C4 = 261.63Hz) or Glockenspiel (root C6 = 1046.5Hz)
 */
function playAcousticNote(instrument, semitonesFromRoot, when, gain = 0.72) {
  if (playSample(instrument, when, { gain, semitones: semitonesFromRoot })) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) return;
  const baseFreq = instrument === 'glock' ? 1046.5 : 261.63;
  const freq = baseFreq * Math.pow(2, semitonesFromRoot / 12);
  synthToneFallback(ctx, freq, when, 0.28, gain * 0.34);
}

// ===========================================================================
// PUBLIC GAME AUDIO API
// ===========================================================================

export function playInstrument(id, opts = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  const when = ctx.currentTime + (opts.delay || 0);
  const gainScale = opts.gain ?? 1;

  if (id === 'boom') {
    if (!playSample('boom', when, { gain: 1.05 * gainScale, humanize: 0.22 })) {
      synthBoomFallback(ctx, when, gainScale);
    }
  } else if (id === 'tchak') {
    if (!playSample('tchak', when, { gain: 0.98 * gainScale, humanize: 0.25 })) {
      synthTchakFallback(ctx, when, gainScale);
    }
  } else if (id === 'ding') {
    if (!playSample('ding', when, { gain: 0.92 * gainScale, humanize: 0.1 })) {
      synthDingFallback(ctx, when, gainScale);
    }
  }
}

/**
 * Gentle, cozy acoustic wooden marimba "oups" (soft descending 2-note interval, never harsh!)
 */
export function playGentleOops() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  // Soft wooden E4 -> C4 (cozy & encouraging)
  playAcousticNote('marimba', 4, t, 0.52);
  playAcousticNote('marimba', 0, t + 0.13, 0.55);
}

/**
 * Friendly, clearly distinct "fresh easier sequence" musical cue (G5 -> E5 -> C5 wooden cascade + soft bell)
 * Signals unmistakably that we are switching to a new, shorter melody — warm & encouraging!
 */
export function playLevelDownCue() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  playSample('woodblock', t, { gain: 0.45, semitones: 2 });
  playAcousticNote('marimba', 19, t + 0.08, 0.55); // G5
  playAcousticNote('marimba', 16, t + 0.21, 0.55); // E5
  playAcousticNote('marimba', 12, t + 0.34, 0.62); // C5
  playAcousticNote('glock', -5, t + 0.46, 0.36);   // warm G5 sparkle
}

/**
 * Subtle warm wooden cue when switching to the child's turn ("À toi !")
 */
export function playTurnCue() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  // Gentle C5 -> E5 on acoustic marimba
  playAcousticNote('marimba', 12, t, 0.36);
  playAcousticNote('marimba', 16, t + 0.08, 0.4);
}

/**
 * Playful acoustic bubble / balloon pop sound (cute pitch-blip + tiny glock sparkle!)
 */
export function playPop(pitchOffset = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  // Classic tactile cartoon bubble pop
  const base = 380 + (pitchOffset % 5) * 70;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 2.5, t + 0.06);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.28, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
  osc.connect(g);
  g.connect(compressor);
  osc.start(t);
  osc.stop(t + 0.08);

  // Tiny cheerful acoustic glockenspiel sparkle on every pop!
  const pentatonic = [0, 2, 4, 7, 9];
  playAcousticNote('glock', pentatonic[pitchOffset % pentatonic.length], t + 0.015, 0.25);
}

/**
 * Crisp real wooden knock for the surprise mystery box on the toy shelf
 */
export function playMysteryWiggle() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  if (!playSample('woodblock', t, { gain: 0.72, semitones: -2 })) {
    synthToneFallback(ctx, 440, t, 0.09, 0.22);
  }
  if (!playSample('woodblock', t + 0.11, { gain: 0.78, semitones: 3 })) {
    synthToneFallback(ctx, 587.33, t + 0.11, 0.11, 0.22);
  }
}

/**
 * 6 joyful studio-acoustic celebration fanfares matching each visual celebration!
 */
export function playCelebration(styleIndex = 0, leveledUp = false) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  const variant = ((styleIndex % 6) + 6) % 6;

  if (variant === 0) {
    // 0: Warm Marimba + Sparkling Glockenspiel fanfare (C5 - E5 - G5 - C6!)
    const notes = [12, 16, 19, 24];
    notes.forEach((semi, i) => playAcousticNote('marimba', semi, t + i * 0.095, 0.68));
    playAcousticNote('glock', 0, t + 0.3, 0.55);
  } else if (variant === 1) {
    // 1: Bubbly pops + joyful glockenspiel chord
    [0, 2, 4].forEach((n, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const f = 430 + i * 120;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.1);
      osc.frequency.exponentialRampToValueAtTime(f * 2.0, t + i * 0.1 + 0.065);
      g.gain.setValueAtTime(0.001, t + i * 0.1);
      g.gain.linearRampToValueAtTime(0.24, t + i * 0.1 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.085);
      osc.connect(g);
      g.connect(compressor);
      osc.start(t + i * 0.1);
      osc.stop(t + i * 0.1 + 0.095);
    });
    playAcousticNote('glock', -5, t + 0.32, 0.48); // G5
    playAcousticNote('glock', 0, t + 0.42, 0.58);  // C6
  } else if (variant === 2) {
    // 2: Silly rocket slide-whistle whoosh + acoustic glockenspiel star chord!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(1240, t + 0.4);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    osc.connect(g);
    g.connect(compressor);
    osc.start(t);
    osc.stop(t + 0.46);

    playAcousticNote('glock', 0, t + 0.42, 0.55); // C6
    playAcousticNote('glock', 4, t + 0.52, 0.55); // E6
  } else if (variant === 3) {
    // 3: Bouncy wooden marimba polka melody!
    const seq = [
      { s: 14, d: 0.0 },  // D5
      { s: 16, d: 0.09 }, // E5
      { s: 19, d: 0.18 }, // G5
      { s: 16, d: 0.27 }, // E5
      { s: 24, d: 0.38 }  // C6
    ];
    seq.forEach((n) => playAcousticNote('marimba', n.s, t + n.d, 0.65));
    playAcousticNote('glock', 0, t + 0.38, 0.45);
  } else if (variant === 4) {
    // 4: Twinkling acoustic glockenspiel fireworks cascade
    const notes = [-8, -5, -1, 0, 4]; // E5, G5, B5, C6, E6
    notes.forEach((semi, i) => playAcousticNote('glock', semi, t + i * 0.075, 0.52));
  } else {
    // 5: Real acoustic drum-and-bell mini parade!
    playSample('boom', t, { gain: 0.62 });
    playAcousticNote('marimba', 12, t + 0.09, 0.58);
    playSample('tchak', t + 0.19, { gain: 0.58 });
    playAcousticNote('marimba', 19, t + 0.28, 0.62);
    playSample('ding', t + 0.39, { gain: 0.68 });
  }

  // Extra sparkling glockenspiel glissando when automatically leveling up!
  if (leveledUp) {
    [-5, -1, 2, 7].forEach((semi, i) => {
      playAcousticNote('glock', semi, t + 0.6 + i * 0.075, 0.42);
    });
  }
}

// Kick off background fetch immediately on module load
if (typeof window !== 'undefined') {
  preloadAudio();
}
