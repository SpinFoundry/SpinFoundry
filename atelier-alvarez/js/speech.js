/**
 * L'Atelier des Sons — French Phoneme Voice + CC0 Wooden Chimes + Parent Voice Recorder
 *
 * Key Céline Alvarez principle:
 *  - Pronounces pure PHONEME SOUNDS (never alphabet names like "aime", "elle", "bé").
 *  - Supports optional 1-tap Parent Voice Recording per phoneme (saved offline in IndexedDB)
 *    so a 3-year-old can hear Papa or Maman's real warm voice!
 *  - Pairs speech with studio-recorded CC0 wooden chimes (Versilian VCSL).
 */

import { SOUNDS } from './curriculum.js';

const SAMPLE_URLS = {
  marimba: '/atelier-alvarez/audio/marimba-c4.mp3',
  glock: '/atelier-alvarez/audio/glock-c6.mp3',
  woodblock: '/atelier-alvarez/audio/woodblock.mp3'
};

const DB_NAME = 'spinfoundry_alvarez_voices_v1';
const DB_STORE = 'phonemes';

let audioCtx = null;
let masterGain = null;
const rawSamples = new Map();
const decodedSamples = new Map();
const customVoiceUrls = new Map(); // soundId -> objectURL
let fetchPromise = null;

let currentVolume = 0.9;
let isMuted = false;
let preferredFrenchVoice = null;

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

export function preloadChimes() {
  if (!fetchPromise) {
    fetchPromise = Promise.all(
      Object.entries(SAMPLE_URLS).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          rawSamples.set(key, await res.arrayBuffer());
        } catch (_) {
          // Offline fallback handled cleanly
        }
      })
    );
  }
  return fetchPromise;
}

async function decodePending(ctx) {
  for (const [key, arr] of rawSamples.entries()) {
    if (decodedSamples.has(key)) continue;
    try {
      const buf = await ctx.decodeAudioData(arr.slice(0));
      decodedSamples.set(key, buf);
    } catch (_) {
      // Ignore
    }
  }
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    try {
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(masterGain);
      s.start(0);
    } catch (_) {}
    preloadChimes().then(() => decodePending(ctx)).catch(() => {});
  }
  refreshFrenchVoice();
}

export function setVolume(v) {
  currentVolume = Math.max(0, Math.min(1, Number(v) || 0));
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : currentVolume, audioCtx.currentTime, 0.02);
  }
}

export function setMuted(m) {
  isMuted = Boolean(m);
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : currentVolume, audioCtx.currentTime, 0.02);
  }
  if (isMuted && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function playSample(key, semitones = 0, delay = 0, gain = 0.65) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const when = ctx.currentTime + delay;
  const buf = decodedSamples.get(key);

  if (buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.pow(2, semitones / 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, when);
    src.connect(g);
    g.connect(masterGain);
    src.start(when);
    return;
  }

  // Fallback sine chime
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  const base = key === 'glock' ? 1046.5 : 440;
  osc.frequency.setValueAtTime(base * Math.pow(2, semitones / 12), when);
  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(gain * 0.35, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.25);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(when);
  osc.stop(when + 0.28);
}

export function playWoodClick(pitch = 0) {
  playSample('woodblock', pitch, 0, 0.68);
}

export function playSandSparkle(step = 0) {
  const pentatonic = [0, 2, 4, 7, 9, 12];
  playSample('marimba', 12 + pentatonic[step % pentatonic.length], 0, 0.24);
}

export function playSoftOops() {
  playSample('marimba', 4, 0, 0.45);
  playSample('marimba', 0, 0.12, 0.48);
}

export function playWinChime(leveledUp = false) {
  [12, 16, 19, 24].forEach((s, i) => playSample('marimba', s, i * 0.085, 0.56));
  playSample('glock', 0, 0.28, 0.48);
  if (leveledUp) {
    playSample('glock', 4, 0.42, 0.42);
    playSample('glock', 7, 0.54, 0.42);
  }
}

export function playPop(idx = 0) {
  const pent = [0, 2, 4, 7, 9];
  playSample('glock', pent[idx % pent.length], 0, 0.3);
}

// ===========================================================================
// FRENCH SPEECH SYNTHESIS (fr-FR) + OPTIONAL PARENT RECORDINGS
// ===========================================================================
function refreshFrenchVoice() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || !voices.length) return preferredFrenchVoice;

  const fr = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('fr'));
  // Prefer natural warm French female/neural voices when available
  preferredFrenchVoice =
    fr.find((v) => /amelie|audrey|denise|celine|julie|hortense|thomas|google français/i.test(v.name)) ||
    fr.find((v) => v.lang.toLowerCase() === 'fr-fr') ||
    fr[0] ||
    null;

  return preferredFrenchVoice;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = refreshFrenchVoice;
  refreshFrenchVoice();
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export function speakFrench(text, { rate = 0.88, pitch = 1.06, interrupt = true } = {}) {
  return new Promise((resolve) => {
    if (isMuted || typeof window === 'undefined' || !window.speechSynthesis || !text) {
      resolve();
      return;
    }
    if (interrupt) {
      window.speechSynthesis.cancel();
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = rate;
    u.pitch = pitch;
    u.volume = currentVolume;
    const voice = refreshFrenchVoice();
    if (voice) u.voice = voice;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    try {
      window.speechSynthesis.speak(u);
    } catch (_) {
      resolve();
    }
  });
}

/**
 * Play a phoneme sound!
 * Uses Papa/Maman's custom recorded voice if present in IndexedDB,
 * otherwise uses carefully tuned French TTS phoneme pronunciation (never the letter name!).
 */
export async function speakPhoneme(soundId, { interrupt = true } = {}) {
  if (isMuted) return;
  const customUrl = customVoiceUrls.get(soundId);
  if (customUrl) {
    if (interrupt) stopSpeaking();
    return new Promise((resolve) => {
      const audio = new Audio(customUrl);
      audio.volume = currentVolume;
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
    });
  }

  const s = SOUNDS[soundId];
  const spoken = s ? s.ttsPhoneme : String(soundId || '').toLowerCase();
  return speakFrench(spoken, { rate: 0.78, pitch: 1.08, interrupt });
}

// ===========================================================================
// INDEXEDDB STORAGE FOR OPTIONAL "VOIX DE PAPA / MAMAN" RECORDINGS
// ===========================================================================
function openVoiceDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('No IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCustomVoices() {
  try {
    const db = await openVoiceDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const req = store.openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          const blob = cursor.value;
          if (blob instanceof Blob) {
            customVoiceUrls.set(cursor.key, URL.createObjectURL(blob));
          }
          cursor.continue();
        } else {
          resolve(customVoiceUrls.size);
        }
      };
      req.onerror = () => resolve(0);
    });
  } catch (_) {
    return 0;
  }
}

export function hasCustomVoice(soundId) {
  return customVoiceUrls.has(soundId);
}

export async function saveCustomVoice(soundId, blob) {
  const prev = customVoiceUrls.get(soundId);
  if (prev) URL.revokeObjectURL(prev);
  customVoiceUrls.set(soundId, URL.createObjectURL(blob));

  try {
    const db = await openVoiceDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(blob, soundId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    // Kept in memory for current session
  }
}

export async function deleteCustomVoice(soundId) {
  const prev = customVoiceUrls.get(soundId);
  if (prev) URL.revokeObjectURL(prev);
  customVoiceUrls.delete(soundId);

  try {
    const db = await openVoiceDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(soundId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (_) {}
}

if (typeof window !== 'undefined') {
  preloadChimes();
  loadCustomVoices();
}
