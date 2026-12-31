/**
 * La Boîte à Jeux — Le Goûter de Pic Tactile Audio Engine
 * Strictly honors §9 of the specification:
 *  - Every berry placement OR removal plays the EXACT SAME warm wooden "toc"
 *    (no pitch ramp, no counting, no praise, no correction).
 *  - Error / unclosed round: COMPLETE SILENCE (never a buzzer, never a descending note).
 *  - Zero voice, zero spoken words, zero counting aloud.
 *  - Solved round: gentle 3-note bell chime + soft hedgehog sniffing foley.
 *  - Flairage table tap: soft joyful hedgehog giggle.
 *  - Respects shared Boîte à Jeux Parent Drawer volume & mute settings; 100% playable muted.
 */

import { getAudioSettings } from './audio.js';

let ctx = null;
let noiseBuf = null;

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
  const len = Math.floor(ac.sampleRate * 0.35);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockPicAudio() {
  ensureCtx();
}

/**
 * Identical warm wooden "toc" (fixed pitch, zero ordinal variation) for every berry action.
 */
export function playBerryToc() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.2 * g, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.072);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/**
 * Gentle 3-note bell chime when lids close on a solved round (C5 -> E5 -> G5).
 */
export function playRoundBell() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    const t = now + i * 0.16;
    const osc = ac.createOscillator();
    const harmonic = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, t);

    const hGain = ac.createGain();
    hGain.gain.setValueAtTime(0.16, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.18 * g, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(ac.destination);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 0.55);
    harmonic.stop(t + 0.55);
  });
}

/**
 * Soft hedgehog sniffing foley (*sniff-sniff*) during the end-of-round Flairage!
 */
export function playHedgehogSniff() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [0, 0.14].forEach((off) => {
    const t = now + off;
    const src = ac.createBufferSource();
    src.buffer = ensureNoiseBuffer(ac);

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, t);
    bp.Q.setValueAtTime(3.2, t);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.09 * g, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
    src.stop(t + 0.1);
  });
}

/**
 * Soft playful hedgehog giggle when the child taps the wooden table during Flairage!
 */
export function playHedgehogGiggle() {
  const g = getMasterGain();
  if (g <= 0.001) return;
  const ac = ensureCtx();
  if (!ac) return;

  const now = ac.currentTime;
  [659.25, 783.99, 987.77].forEach((freq, i) => {
    const t = now + i * 0.065;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.05);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.14 * g, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  });
}
