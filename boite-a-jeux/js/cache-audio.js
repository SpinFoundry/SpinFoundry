/**
 * La Boîte à Jeux — Cache-Cache au Jardin (100% Procedural Web Audio API, Offline)
 *  - Zero voice, zero external files
 *  - Anti-cacophony guard (single active voice + 260ms minimum lock)
 *  - Spotting chirp, Lulu perplexity, placement rustle, bump-out soft pop,
 *    finale sneeze, and warm garden chime when all animals are revealed!
 */

import { getAudioSettings } from './audio.js';

const MIN_TRIGGER_GAP_MS = 260;

let ctx = null;
let noiseBuf = null;
let lastSoundMs = 0;
let activeNodes = [];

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
  const len = Math.floor(ac.sampleRate * 0.6);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    ch[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

function stopActiveVoice() {
  activeNodes.forEach((n) => {
    try { n.stop(); } catch (_) {}
    try { n.disconnect(); } catch (_) {}
  });
  activeNodes = [];
}

function canTrigger(force = false) {
  const now = performance.now();
  if (!force && now - lastSoundMs < MIN_TRIGGER_GAP_MS) {
    return false;
  }
  lastSoundMs = now;
  stopActiveVoice();
  return true;
}

export function unlockCacheAudio() {
  ensureCtx();
}

export function stopCacheAudio() {
  stopActiveVoice();
}

export function playChirp() {
  const g = getMasterGain();
  if (g <= 0.001 || !canTrigger(true)) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const bp = ac.createBiquadFilter();
  const gain = ac.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(740, now + 0.13);
  osc.frequency.exponentialRampToValueAtTime(490, now + 0.28);

  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(640, now);
  bp.Q.setValueAtTime(2.0, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.28 * g, now + 0.02);
  gain.gain.setValueAtTime(0.24 * g, now + 0.2);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);

  osc.connect(bp);
  bp.connect(gain);
  gain.connect(ac.destination);

  osc.start(now);
  osc.stop(now + 0.3);
  activeNodes = [osc, bp, gain];
}

export function playPerplex() {
  const g = getMasterGain();
  if (g <= 0.001 || !canTrigger(false)) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const created = [];
  [0, 0.12].forEach((offset) => {
    const t = now + offset;
    const src = ac.createBufferSource();
    src.buffer = ensureNoiseBuffer(ac);

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.Q.setValueAtTime(2.4, t);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.22 * g, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ac.destination);

    src.start(t);
    src.stop(t + 0.065);
    created.push(src, bp, gain);
  });
  activeNodes = created;
}

export function playRustle() {
  const g = getMasterGain();
  if (g <= 0.001 || !canTrigger(false)) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = ensureNoiseBuffer(ac);

  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1200, now);
  bp.Q.setValueAtTime(1.6, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.18 * g, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

  src.connect(bp);
  bp.connect(gain);
  gain.connect(ac.destination);

  src.start(now);
  src.stop(now + 0.16);
  activeNodes = [src, bp, gain];
}

/** Gentle woody pop when an animal bumps/swaps out of an occupied hiding spot. */
export function playBumpOut() {
  const g = getMasterGain();
  if (g <= 0.001 || !canTrigger(false)) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.16 * g, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.12);
  activeNodes = [osc, gain];
}

export function playSneeze() {
  const g = getMasterGain();
  if (g <= 0.001 || !canTrigger(true)) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const oGain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.09);

  oGain.gain.setValueAtTime(0.001, now);
  oGain.gain.exponentialRampToValueAtTime(0.18 * g, now + 0.025);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  osc.connect(oGain);
  oGain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.11);

  const src = ac.createBufferSource();
  src.buffer = ensureNoiseBuffer(ac);

  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2400, now + 0.095);
  bp.frequency.exponentialRampToValueAtTime(620, now + 0.28);
  bp.Q.setValueAtTime(1.5, now + 0.095);

  const nGain = ac.createGain();
  nGain.gain.setValueAtTime(0.001, now + 0.095);
  nGain.gain.exponentialRampToValueAtTime(0.26 * g, now + 0.115);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);

  src.connect(bp);
  bp.connect(nGain);
  nGain.connect(ac.destination);
  src.start(now + 0.095);
  src.stop(now + 0.3);

  activeNodes = [osc, oGain, src, bp, nGain];
}

/** Soft joyful 3-note wooden chime when ALL hidden animals have popped out (READY_NEXT). */
export function playFinaleChime() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [523.25, 659.25, 783.99].forEach((f, i) => {
    const t = now + 0.26 + i * 0.11;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.15 * g, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.38);
  });
}
