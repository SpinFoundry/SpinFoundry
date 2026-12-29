/**
 * La Boîte à Jeux — Pure Web Audio Acoustic Synthesizer
 * Zero external audio files, zero latency, offline-ready.
 * Three unmistakably distinct toddler-friendly instruments:
 *  - boom  : deep warm bass drum (tambour grave)
 *  - tchak : crisp woody mid snare/tom (tambour moyen)
 *  - ding  : bright sparkling golden bell (cloche)
 */

let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;

let currentVolume = 0.85;
let isMuted = false;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : currentVolume;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  // Tiny silent buffer tick helps unlock iOS Safari audio reliably
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(masterGain);
    source.start(0);
  } catch (_) {
    // Ignore if context is not ready yet
  }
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
  return { volume: currentVolume, muted: isMuted };
}

/**
 * Tambour grave — "BOOM"
 * Deep warm punchy kick/djembé with resonant wooden low-end.
 */
function synthBoom(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.95 * gainScale, when);
  out.connect(masterGain);

  // 1. Sub bass body (sine pitch drop)
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(150, when);
  subOsc.frequency.exponentialRampToValueAtTime(52, when + 0.14);
  subOsc.frequency.exponentialRampToValueAtTime(42, when + 0.42);

  subGain.gain.setValueAtTime(0.001, when);
  subGain.gain.linearRampToValueAtTime(0.95, when + 0.008);
  subGain.gain.exponentialRampToValueAtTime(0.001, when + 0.46);

  subOsc.connect(subGain);
  subGain.connect(out);
  subOsc.start(when);
  subOsc.stop(when + 0.48);

  // 2. Warm wooden overtone (triangle)
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(220, when);
  bodyOsc.frequency.exponentialRampToValueAtTime(86, when + 0.11);

  bodyGain.gain.setValueAtTime(0.001, when);
  bodyGain.gain.linearRampToValueAtTime(0.42, when + 0.005);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, when + 0.22);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(out);
  bodyOsc.start(when);
  bodyOsc.stop(when + 0.24);

  // 3. Soft felt mallet skin thump
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(340, when);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.32, when);
  nGain.gain.exponentialRampToValueAtTime(0.001, when + 0.045);

  noise.connect(lpf);
  lpf.connect(nGain);
  nGain.connect(out);
  noise.start(when);
  noise.stop(when + 0.05);
}

/**
 * Tambour moyen — "TCHAK"
 * Crisp, woody mid tom + snappy snare rattle. Unmistakable rhythmic snap!
 */
function synthTchak(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.88 * gainScale, when);
  out.connect(masterGain);

  // 1. Mid woody tom resonance
  const tomOsc = ctx.createOscillator();
  const tomGain = ctx.createGain();
  tomOsc.type = 'triangle';
  tomOsc.frequency.setValueAtTime(320, when);
  tomOsc.frequency.exponentialRampToValueAtTime(185, when + 0.09);

  tomGain.gain.setValueAtTime(0.001, when);
  tomGain.gain.linearRampToValueAtTime(0.58, when + 0.004);
  tomGain.gain.exponentialRampToValueAtTime(0.001, when + 0.17);

  tomOsc.connect(tomGain);
  tomGain.connect(out);
  tomOsc.start(when);
  tomOsc.stop(when + 0.19);

  // 2. Crisp snare "tchak" burst (bandpass noise)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1100, when);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2450, when);
  bp.Q.setValueAtTime(1.1, when);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, when);
  nGain.gain.linearRampToValueAtTime(0.72, when + 0.004);
  nGain.gain.exponentialRampToValueAtTime(0.001, when + 0.13);

  noise.connect(hp);
  hp.connect(bp);
  bp.connect(nGain);
  nGain.connect(out);
  noise.start(when);
  noise.stop(when + 0.15);

  // 3. Tiny wood rim click transient
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'square';
  clickOsc.frequency.setValueAtTime(760, when);
  clickOsc.frequency.exponentialRampToValueAtTime(380, when + 0.02);

  clickGain.gain.setValueAtTime(0.16, when);
  clickGain.gain.exponentialRampToValueAtTime(0.001, when + 0.025);

  clickOsc.connect(clickGain);
  clickGain.connect(out);
  clickOsc.start(when);
  clickOsc.stop(when + 0.03);
}

/**
 * Cloche dorée — "DING"
 * Sparkling, crystalline golden bell with singing harmonic overtones.
 */
function synthDing(ctx, when, gainScale = 1) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.75 * gainScale, when);
  out.connect(masterGain);

  // Classic bright bell partials (C6 base + metallic shimmer)
  const partials = [
    { freq: 1046.5, amp: 0.55, decay: 0.92 }, // C6 fundamental
    { freq: 2093.0, amp: 0.28, decay: 0.62 }, // C7 octave
    { freq: 2793.8, amp: 0.16, decay: 0.42 }, // F7 bell shimmer
    { freq: 4186.0, amp: 0.10, decay: 0.22 }  // C8 strike sparkle
  ];

  partials.forEach(({ freq, amp, decay }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(amp, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);

    osc.connect(g);
    g.connect(out);
    osc.start(when);
    osc.stop(when + decay + 0.03);
  });
}

export function playInstrument(id, opts = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const when = ctx.currentTime + (opts.delay || 0);
  const gainScale = opts.gain ?? 1;

  if (id === 'boom') {
    synthBoom(ctx, when, gainScale);
  } else if (id === 'tchak') {
    synthTchak(ctx, when, gainScale);
  } else if (id === 'ding') {
    synthDing(ctx, when, gainScale);
  }
}

/**
 * Soft warm marimba note helper for melodies & cues
 */
function playMarimbaNote(ctx, freq, when, duration = 0.24, volume = 0.28, type = 'sine') {
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const g = ctx.createGain();
  const g2 = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);

  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freq * 2, when);

  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(volume, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  g2.gain.setValueAtTime(0.0001, when);
  g2.gain.linearRampToValueAtTime(volume * 0.22, when + 0.006);
  g2.gain.exponentialRampToValueAtTime(0.0001, when + duration * 0.55);

  osc.connect(g);
  overtone.connect(g2);
  g.connect(masterGain);
  g2.connect(masterGain);

  osc.start(when);
  overtone.start(when);
  osc.stop(when + duration + 0.03);
  overtone.stop(when + duration + 0.03);
}

/**
 * Gentle, playful "boing-doux" when the toddler taps the wrong instrument.
 * Never harsh or scary!
 */
export function playGentleOops() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, t);
  osc.frequency.exponentialRampToValueAtTime(220, t + 0.14);
  osc.frequency.exponentialRampToValueAtTime(265, t + 0.24);

  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.24, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

  osc.connect(g);
  g.connect(masterGain);
  osc.start(t);
  osc.stop(t + 0.3);
}

/**
 * Subtle warm cue when switching to child's turn
 */
export function playTurnCue() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;
  playMarimbaNote(ctx, 523.25, t, 0.15, 0.14);        // C5
  playMarimbaNote(ctx, 659.25, t + 0.08, 0.2, 0.16);  // E5
}

/**
 * Cute bubble / balloon pop sound (when toddler pops celebration bubbles!)
 */
export function playPop(pitchOffset = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  const base = 360 + (pitchOffset % 5) * 65;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 2.4, t + 0.065);

  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.28, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

  osc.connect(g);
  g.connect(masterGain);
  osc.start(t);
  osc.stop(t + 0.085);
}

/**
 * Playful wooden knock for the "coming soon" surprise box
 */
export function playMysteryWiggle() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;
  playMarimbaNote(ctx, 440, t, 0.1, 0.22, 'triangle');
  playMarimbaNote(ctx, 587.33, t + 0.11, 0.14, 0.22, 'triangle');
}

/**
 * Cheerful, varied celebration fanfares + funny cartoon effects!
 */
export function playCelebration(styleIndex = 0, leveledUp = false) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime;

  const variant = ((styleIndex % 6) + 6) % 6;

  if (variant === 0) {
    // Classic bright xylophone fanfare (C5 - E5 - G5 - C6!)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => playMarimbaNote(ctx, f, t + i * 0.1, 0.34, 0.28));
  } else if (variant === 1) {
    // Bubbly bouncy pops + happy chord
    const pops = [420, 540, 680];
    pops.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.11);
      osc.frequency.exponentialRampToValueAtTime(f * 1.9, t + i * 0.11 + 0.07);
      g.gain.setValueAtTime(0.001, t + i * 0.11);
      g.gain.linearRampToValueAtTime(0.24, t + i * 0.11 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.09);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.1);
    });
    playMarimbaNote(ctx, 783.99, t + 0.34, 0.36, 0.26);
    playMarimbaNote(ctx, 1046.5, t + 0.42, 0.45, 0.28);
  } else if (variant === 2) {
    // Funny rocket cartoon slide-whistle whoosh + star chime!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.48);

    playMarimbaNote(ctx, 1046.5, t + 0.45, 0.35, 0.26);
    playMarimbaNote(ctx, 1318.5, t + 0.55, 0.45, 0.24);
  } else if (variant === 3) {
    // Goofy polka dance melody (G5 - E5 - G5 - C6!)
    const seq = [
      { f: 587.33, d: 0.0 },
      { f: 659.25, d: 0.1 },
      { f: 783.99, d: 0.2 },
      { f: 659.25, d: 0.3 },
      { f: 1046.5, d: 0.42 }
    ];
    seq.forEach((n) => playMarimbaNote(ctx, n.f, t + n.d, 0.28, 0.26));
  } else if (variant === 4) {
    // Twinkling fireworks sparkle cascade
    const notes = [659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((f, i) => playMarimbaNote(ctx, f, t + i * 0.075, 0.4, 0.22));
  } else {
    // Cheerful bouncy drum-and-bell mini parade
    synthBoom(ctx, t, 0.45);
    playMarimbaNote(ctx, 523.25, t + 0.1, 0.2, 0.24);
    synthTchak(ctx, t + 0.2, 0.45);
    playMarimbaNote(ctx, 783.99, t + 0.3, 0.25, 0.26);
    playMarimbaNote(ctx, 1046.5, t + 0.42, 0.42, 0.28);
  }

  // Extra ascending sparkle chime if the child automatically leveled up!
  if (leveledUp) {
    const up = [783.99, 987.77, 1174.66, 1567.98];
    up.forEach((f, i) => playMarimbaNote(ctx, f, t + 0.62 + i * 0.08, 0.32, 0.18));
  }
}
