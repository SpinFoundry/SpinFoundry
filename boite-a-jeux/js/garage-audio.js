/**
 * La Boîte à Jeux — Station de Lavage & Réparation Tactile Audio Engine (V2)
 * Warm, joyful Web Audio foley respecting shared Boîte à Jeux volume/mute settings:
 *  - Soapy sponge scrub & glossy bubble pops
 *  - Air pump whoosh rising in pitch + plump tire boing
 *  - Ratchet wrench clicks + crisp mechanical snap
 *  - Playful, non-punitive mismatched-tool foley (squish, soft air puff, rubber clong)
 *  - Distinct vehicle arrival sounds (fire truck rumble, tractor put-put, rocket space hum)
 *  - Happy vehicle giggle / mini-toot when patted
 *  - Vehicle-specific horns (Fire Truck PIN-PON!, Tractor POUET-POUET!, Rocket 3-2-1 blastoff!)
 */

import { getAudioSettings, playCelebration } from './audio.js';

let ctx = null;
let noiseBuf = null;
let voiceEnabled = true;
let lastVoiceMs = 0;

export function setGarageVoiceEnabled(enabled) {
  voiceEnabled = Boolean(enabled);
}

/**
 * Warm, gentle French toddler spoken cue ("L'éponge !", "La pompe !", "La clé !", "Bravo !")
 * Uses Web Speech API only when available & enabled, never blocks SFX, respects mute & cooldown.
 */
export function speakGarageWord(text, { force = false, alwaysSpeak = false } = {}) {
  if (!voiceEnabled && !alwaysSpeak) return;
  const g = getMasterGain();
  if (g <= 0.001) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const now = performance.now();
  if (!force && now - lastVoiceMs < 700) return;
  lastVoiceMs = now;

  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = 0.94;
    u.pitch = 1.12;
    u.volume = Math.min(1, g * 0.95);
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const fr = voices.find((v) => /fr/i.test(v.lang) && /natural|google|amelie|thomas|hortense|denise/i.test(v.name))
      || voices.find((v) => /^fr/i.test(v.lang));
    if (fr) u.voice = fr;
    window.speechSynthesis.speak(u);
  } catch (_) {
    // Gracefully ignore if browser speech synthesis is unavailable
  }
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getMasterGain() {
  const { volume, muted } = getAudioSettings();
  return muted ? 0 : Math.max(0, Math.min(1, volume));
}

function ensureNoiseBuffer(ac) {
  if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
  const len = Math.floor(ac.sampleRate * 0.5);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockGarageAudio() {
  ensureCtx();
}

export function playScrubBubble(step = 0) {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = ensureNoiseBuffer(ac);

  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400 + (step % 5) * 210, now);
  filter.Q.setValueAtTime(2.0, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.08 * g, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(now);
  src.stop(now + 0.1);

  if (step % 2 === 0) {
    const osc = ac.createOscillator();
    const bg = ac.createGain();
    const base = 420 + (step % 7) * 85;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.075);

    bg.gain.setValueAtTime(0.001, now);
    bg.gain.exponentialRampToValueAtTime(0.11 * g, now + 0.012);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(bg);
    bg.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }
}

export function playTaskSparkle() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const t = now + i * 0.068;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.18 * g, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

export function playPumpStep(step = 1, isFinal = false) {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = ensureNoiseBuffer(ac);

  const hp = ac.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(1000 + step * 320, now);
  hp.frequency.exponentialRampToValueAtTime(2400 + step * 320, now + 0.14);
  hp.Q.setValueAtTime(1.5, now);

  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.001, now);
  ng.gain.exponentialRampToValueAtTime(0.15 * g, now + 0.02);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  src.connect(hp);
  hp.connect(ng);
  ng.connect(ac.destination);
  src.start(now);
  src.stop(now + 0.18);

  const osc = ac.createOscillator();
  const bg = ac.createGain();
  const f0 = 165 + step * 44;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f0, now + 0.04);
  osc.frequency.exponentialRampToValueAtTime(f0 * 1.65, now + 0.19);
  bg.gain.setValueAtTime(0.001, now + 0.04);
  bg.gain.exponentialRampToValueAtTime(0.22 * g, now + 0.065);
  bg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  osc.connect(bg);
  bg.connect(ac.destination);
  osc.start(now + 0.04);
  osc.stop(now + 0.26);

  if (isFinal) {
    setTimeout(playTaskSparkle, 150);
  }
}

export function playWrenchTurn(step = 1, isFinal = false) {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [0, 0.055, 0.11].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(700 + step * 115 + idx * 80, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.036);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.11 * g, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  });

  if (isFinal) {
    setTimeout(playTaskSparkle, 150);
  }
}

/**
 * Playful, educational non-punitive feedback when child experiments with a mismatched tool or taps a defect with bare hands!
 */
export function playPlayfulMismatch(kind = 'generic') {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  if (kind === 'puff') {
    // Funny soft air "pffft!"
    const src = ac.createBufferSource();
    src.buffer = ensureNoiseBuffer(ac);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12 * g, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + 0.18);
    return;
  }

  if (kind === 'boing') {
    // Funny rubbery tire boing-clong!
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16 * g, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.24);
    return;
  }

  if (kind === 'rattle') {
    // Loose metal rattle clink-clank
    [0, 0.075].forEach((off, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 520 : 410, now + off);
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.exponentialRampToValueAtTime(0.13 * g, now + off + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.065);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.07);
    });
    return;
  }

  // Squishy mud splat / gentle nudge
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(290, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.13 * g, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.14);
}

/**
 * Cheerful little thank-you bounce / mini-giggle when child pats a clean/happy vehicle!
 */
export function playVehicleGiggle() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [587.33, 783.99].forEach((freq, i) => {
    const t = now + i * 0.075;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.08);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.15 * g, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  });
}

export function playToolSelect() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(480, now);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.075);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.15 * g, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

/**
 * Differentiated arrival sound per vehicle!
 */
export function playVehicleArrive(vehicleId = 'firetruck') {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  if (vehicleId === 'tractor') {
    // Charming tractor put-put-put!
    [0, 0.11, 0.22, 0.34].forEach((off, idx) => {
      const t = now + off;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, t);
      osc.frequency.setValueAtTime(110 - idx * 8, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
    return;
  }

  if (vehicleId === 'rocket') {
    // Gentle sci-fi space hum gliding in
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.13 * g, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.48);
    return;
  }

  if (vehicleId === 'moto') {
    // Playful motorcycle rev-rev!
    [0, 0.19].forEach((off, idx) => {
      const t = now + off;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, t);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 270 : 210, t + 0.15);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
    return;
  }

  if (vehicleId === 'train') {
    // Charming rhythmic steam locomotive chug-chug-chug!
    [0, 0.13, 0.26, 0.39].forEach((off) => {
      const t = now + off;
      const src = ac.createBufferSource();
      src.buffer = ensureNoiseBuffer(ac);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, t);
      bp.Q.setValueAtTime(1.4, t);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ac.destination);
      src.start(t);
      src.stop(t + 0.11);
    });
    return;
  }

  if (vehicleId === 'excavator' || vehicleId === 'dumptruck' || vehicleId === 'mixer' || vehicleId === 'towtruck' || vehicleId === 'garbagetruck' || vehicleId === 'backhoe') {
    // Deep heavy diesel construction truck rumble!
    [0, 0.14, 0.28].forEach((off, idx) => {
      const t = now + off;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, t);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(86 - idx * 6, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
    return;
  }

  if (vehicleId === 'boat') {
    // Soft deep boat engine rumble + gentle splash
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16 * g, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.48);
    return;
  }

  // Warm engine purr + brake stop (firetruck, ambulance, car, police)
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(185, now);
  osc.frequency.exponentialRampToValueAtTime(102, now + 0.38);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.17 * g, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.45);
}

export function playHornPreview(vehicleId) {
  const g = getMasterGain();
  const ac = ensureCtx();
  if (!ac || g <= 0.001) return;
  const now = ac.currentTime;

  if (vehicleId === 'firetruck' || vehicleId === 'ambulance') {
    const freqs = vehicleId === 'ambulance' ? [698.46, 523.25, 698.46] : [659.25, 493.88];
    freqs.forEach((f, i) => {
      const t = now + i * 0.19;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1500, t);
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  } else if (vehicleId === 'police') {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.36);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18 * g, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (vehicleId === 'boat') {
    // Deep cheerful ship foghorn TOUUUT!
    [130.81, 196.0].forEach((f) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, now);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.15 * g, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    });
  } else if (vehicleId === 'moto') {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(880, now);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.24);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.38);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16 * g, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  } else if (vehicleId === 'car') {
    // Cheerful TUT-TUT car horn!
    [0, 0.19].forEach((off) => {
      const t = now + off;
      [392.0, 493.88].forEach((f) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1250, t);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.12 * g, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });
    });
  } else if (vehicleId === 'excavator') {
    // Playful bright construction site BIP-BIP!
    [0, 0.18].forEach((off) => {
      const t = now + off;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.17 * g, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  } else if (vehicleId === 'dumptruck') {
    // Deep friendly heavy truck air-horn POUET!
    [164.81, 207.65].forEach((f) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, now);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.15 * g, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  } else if (vehicleId === 'mixer') {
    // Cheerful melodic mixer truck horn ROULE!
    [311.13, 392.0, 466.16].forEach((f, i) => {
      const t = now + i * 0.11;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, t);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.13 * g, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  } else if (vehicleId === 'train') {
    // Classic warm steam train whistle TCHOU-TCHOU!
    [0, 0.24].forEach((off, idx) => {
      const t = now + off;
      const dur = idx === 0 ? 0.19 : 0.32;
      [587.33, 739.99, 880.0].forEach((f) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.11 * g, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      });
    });
  } else if (vehicleId === 'garbagetruck' || vehicleId === 'backhoe') {
    // Friendly utility truck BIP-POUET!
    [0, 0.18].forEach((off, idx) => {
      const t = now + off;
      const f = idx === 0 ? 783.99 : 311.13;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1050, t);
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.15 * g, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === 0 ? 0.13 : 0.24));
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  } else if (vehicleId === 'towtruck') {
    // Cheerful two-tone tow-truck air horn TUUUT!
    [0, 0.22].forEach((off, idx) => {
      const t = now + off;
      const freqs = idx === 0 ? [220.0, 277.18] : [261.63, 329.63];
      freqs.forEach((f) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(980, t);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.21);
      });
    });
  } else if (vehicleId === 'tractor') {
    [246.94, 311.13].forEach((f) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.13 * g, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  } else {
    // Rocket playful booster rev beep!
    [523.25, 783.99].forEach((f, i) => {
      const t = now + i * 0.12;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }
}

export function playGarageGoodbyeLullaby() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  // Joyful -> soothing cozy goodbye melody (C5 E5 G5 C6 · G5 E5 C5)
  const notes = [
    { f: 523.25, t: 0.0, d: 0.24 },
    { f: 659.25, t: 0.14, d: 0.24 },
    { f: 783.99, t: 0.28, d: 0.26 },
    { f: 1046.5, t: 0.44, d: 0.42 },
    { f: 783.99, t: 0.78, d: 0.26 },
    { f: 659.25, t: 0.98, d: 0.28 },
    { f: 523.25, t: 1.2, d: 0.65 }
  ];

  notes.forEach(({ f, t, d }) => {
    const start = now + t;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.18 * g, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + d);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + d + 0.04);
  });
}

/**
 * Playful cartoon "boing-ding!" jingle for the adult-triggered "Pause Pipi du Garagiste" screen!
 */
export function playPipiPauseJingle() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  // Comical bouncy tiptoe steps + cheerful ding!
  const steps = [
    { f: 392.0, f2: 493.88, t: 0.0, d: 0.11 },
    { f: 440.0, f2: 587.33, t: 0.13, d: 0.11 },
    { f: 523.25, f2: 783.99, t: 0.26, d: 0.24 }
  ];
  steps.forEach(({ f, f2, t, d }) => {
    const start = now + t;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, start);
    osc.frequency.exponentialRampToValueAtTime(f2, start + d * 0.85);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.18 * g, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + d);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + d + 0.03);
  });
}

/**
 * Cheerful ascending shop-bell chime when the adult reopens the garage!
 */
export function playGarageReopenJingle() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const start = now + i * 0.08;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.17 * g, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.28);
  });
}

export function playVehicleHorn(vehicleId, celebrationIdx = 0) {
  const g = getMasterGain();
  const ac = ensureCtx();
  if (ac && g > 0.001) {
    const now = ac.currentTime;
    if (vehicleId === 'firetruck' || vehicleId === 'ambulance') {
      const notes = vehicleId === 'ambulance'
        ? [698.46, 523.25, 698.46, 523.25]
        : [659.25, 493.88, 659.25, 493.88];
      notes.forEach((f, i) => {
        const t = now + i * 0.23;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, t);
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.15 * g, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.23);
      });
    } else if (vehicleId === 'police') {
      [0, 0.42].forEach((off) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(980, t + 0.2);
        osc.frequency.exponentialRampToValueAtTime(520, t + 0.4);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.19 * g, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.41);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.42);
      });
    } else if (vehicleId === 'boat') {
      [0, 0.42].forEach((off, idx) => {
        const t = now + off;
        const dur = idx === 0 ? 0.34 : 0.48;
        [130.81, 196.0].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(540, t);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        });
      });
    } else if (vehicleId === 'moto') {
      [0, 0.32].forEach((off, idx) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(980, t);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 340 : 480, t + 0.25);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } else if (vehicleId === 'car') {
      [0, 0.22].forEach((off) => {
        const t = now + off;
        [392.0, 493.88].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1300, t);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.13 * g, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.18);
        });
      });
    } else if (vehicleId === 'excavator') {
      [0, 0.2, 0.4].forEach((off) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.18 * g, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } else if (vehicleId === 'dumptruck') {
      [0, 0.34].forEach((off, idx) => {
        const t = now + off;
        const dur = idx === 0 ? 0.25 : 0.42;
        [164.81, 207.65].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(720, t);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        });
      });
    } else if (vehicleId === 'mixer') {
      [311.13, 392.0, 466.16, 622.25].forEach((f, i) => {
        const t = now + i * 0.13;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1200, t);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    } else if (vehicleId === 'train') {
      [0, 0.28].forEach((off, idx) => {
        const t = now + off;
        const dur = idx === 0 ? 0.22 : 0.44;
        [587.33, 739.99, 880.0].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.12 * g, t + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        });
      });
    } else if (vehicleId === 'garbagetruck' || vehicleId === 'backhoe') {
      [0, 0.2, 0.42].forEach((off, idx) => {
        const t = now + off;
        const isBeep = idx < 2;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = isBeep ? 'triangle' : 'sawtooth';
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1050, t);
        osc.frequency.setValueAtTime(isBeep ? 783.99 : 293.66, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (isBeep ? 0.14 : 0.34));
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } else if (vehicleId === 'towtruck') {
      [0, 0.26].forEach((off, idx) => {
        const t = now + off;
        const dur = idx === 0 ? 0.22 : 0.36;
        const freqs = idx === 0 ? [220.0, 277.18] : [261.63, 329.63];
        freqs.forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1040, t);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.15 * g, t + 0.022);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        });
      });
    } else if (vehicleId === 'tractor') {
      [0, 0.28].forEach((offset) => {
        const t = now + offset;
        [246.94, 311.13].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(950, t);
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.exponentialRampToValueAtTime(0.13 * g, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.23);
        });
      });
    } else {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const t = now + i * 0.14;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.17 * g, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
      const tWhoosh = now + 0.44;
      const src = ac.createBufferSource();
      src.buffer = ensureNoiseBuffer(ac);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(300, tWhoosh);
      bp.frequency.exponentialRampToValueAtTime(2200, tWhoosh + 0.55);
      const wg = ac.createGain();
      wg.gain.setValueAtTime(0.001, tWhoosh);
      wg.gain.exponentialRampToValueAtTime(0.24 * g, tWhoosh + 0.08);
      wg.gain.exponentialRampToValueAtTime(0.001, tWhoosh + 0.65);
      src.connect(bp);
      bp.connect(wg);
      wg.connect(ac.destination);
      src.start(tWhoosh);
      src.stop(tWhoosh + 0.7);
    }
  }
  setTimeout(() => playCelebration(celebrationIdx, false), 460);
}
