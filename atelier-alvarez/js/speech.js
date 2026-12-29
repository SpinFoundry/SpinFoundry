/**
 * L'Atelier des Sons — Human Voice Studio Storage + French Speech Fallback + CC0 Wooden Chimes
 *
 * Supports recording & storing offline (IndexedDB):
 *  - Every phoneme sound:  key "sound:<ID>"   (e.g. "sound:M", "sound:CH")
 *  - Every vocabulary word: key "word:<ID>"   (e.g. "word:moto", "word:lune")
 *  - Every guide phrase:   key "phrase:<ID>"  (e.g. "phrase:oeil", "phrase:bravo")
 *
 * Features:
 *  - Plays Papa/Maman's recorded clip seamlessly when present, with zero robot voice.
 *  - Optional "humanOnly" mode (disables TTS fallback entirely).
 *  - Full voice pack Export / Import (.json) to copy recordings from phone to tablet!
 */

import { SOUNDS } from './curriculum.js';

export const GUIDE_PHRASES = [
  { id: 'oeil',   label: 'Mon petit œil…',  text: 'Mon petit œil voit ce qui commence par', tip: 'Dites-le doucement avec une voix curieuse, en laissant un petit suspense à la fin.' },
  { id: 'touche', label: 'Touche le son…',  text: 'Touche le son',                          tip: 'Court et chaleureux : « Touche le son… »' },
  { id: 'comme',  label: 'Comme dans…',     text: 'Comme dans',                             tip: 'Pour relier une lettre à son mot : « Comme dans… »' },
  { id: 'bravo',  label: 'Bravo !',         text: 'Bravo !',                                tip: 'Enthousiaste et joyeux : « Bravo ! » ou « Super ! »' },
  { id: 'cest',   label: 'Ça, c’est…',      text: 'Ça, c’est',                              tip: 'Bienveillant en cas d’erreur : « Ça, c’est… »' },
  { id: 'ecoute', label: 'Écoute encore !', text: 'Écoute encore !',                        tip: 'Doux et encourageant : « Écoute encore ! »' }
];

export const PHONEME_TIPS = {
  A:       'Ouvert et clair : « aaaa »',
  I:       'Souriant et fin : « iiii »',
  O:       'Bien rond : « oooo »',
  U:       'Lèvres en avant : « uuuu »',
  E_ACUTE: 'Clair et court : « ééé »',
  M:       'Lèvres fermées qui vibrent : « mmmmm » (pas « aime »)',
  L:       'Langue derrière les dents : « lllll » (pas « elle »)',
  S:       'Comme le serpent : « sssss » (pas « esse »)',
  F:       'Souffle doux : « fffff » (pas « effe »)',
  R:       'Doux dans la gorge : « rrrrr » (pas « erre »)',
  V:       'Comme le vent qui vibre : « vvvvv » (pas « vé »)',
  N:       'Son nasal doux : « nnnnn » (pas « enne »)',
  Z:       'Comme l’abeille : « zzzzz » (pas « zède »)',
  OU:      'Comme le loup : « ouuuu » (un seul son vert)',
  CH:      'Comme chut : « chhhh » (un seul son vert)',
  ON:      'Rond et nasal : « onnnn » (un seul son vert)',
  AN:      'Ouvert et nasal : « annnn » (un seul son vert)',
  P:       'Tout petit souffle sec : « p’ » (pas « pé »)',
  T:       'Tout petit claquement sec : « t’ » (pas « té »)',
  B:       'Court et doux : « b’ » (pas « bé »)',
  D:       'Court et doux : « d’ » (pas « dé »)'
};

const SAMPLE_URLS = {
  marimba: '/atelier-alvarez/audio/marimba-c4.mp3',
  glock: '/atelier-alvarez/audio/glock-c6.mp3',
  woodblock: '/atelier-alvarez/audio/woodblock.mp3'
};

const DB_NAME = 'spinfoundry_alvarez_voices_v2';
const DB_STORE = 'clips';
const LEGACY_DB_NAME = 'spinfoundry_alvarez_voices_v1';

let audioCtx = null;
let masterGain = null;
const rawSamples = new Map();
const decodedSamples = new Map();
const customClips = new Map(); // clipKey -> { blob, url }
let fetchPromise = null;
let activeHtmlAudio = null;

let currentVolume = 0.9;
let isMuted = false;
let humanOnlyMode = false;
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
        } catch (_) {}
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
    } catch (_) {}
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
  if (isMuted) stopSpeaking();
}

export function setHumanOnlyMode(enabled) {
  humanOnlyMode = Boolean(enabled);
}

export function getHumanOnlyMode() {
  return humanOnlyMode;
}

// ===========================================================================
// CC0 ACOUSTIC WOODEN CHIMES
// ===========================================================================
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
// SPEECH PLAYBACK (PREFERS PAPA/MAMAN RECORDINGS, FALLS BACK TO FRENCH TTS)
// ===========================================================================
function refreshFrenchVoice() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || !voices.length) return preferredFrenchVoice;

  const fr = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('fr'));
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
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch (_) {}
    activeHtmlAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export function playClip(clipKey, { interrupt = true } = {}) {
  return new Promise((resolve) => {
    if (isMuted) {
      resolve(false);
      return;
    }
    const entry = customClips.get(clipKey);
    if (!entry || !entry.url) {
      resolve(false);
      return;
    }
    if (interrupt) stopSpeaking();

    const audio = new Audio(entry.url);
    audio.volume = currentVolume;
    activeHtmlAudio = audio;

    const finish = (ok) => {
      if (activeHtmlAudio === audio) activeHtmlAudio = null;
      resolve(ok);
    };

    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.play().catch(() => finish(false));
  });
}

export function speakFrench(text, { rate = 0.88, pitch = 1.06, interrupt = true } = {}) {
  return new Promise((resolve) => {
    if (isMuted || humanOnlyMode || typeof window === 'undefined' || !window.speechSynthesis || !text) {
      resolve();
      return;
    }
    if (interrupt) stopSpeaking();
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

export async function speakPhoneme(soundId, { interrupt = true } = {}) {
  if (isMuted) return;
  const key = `sound:${soundId}`;
  if (customClips.has(key)) {
    const ok = await playClip(key, { interrupt });
    if (ok) return;
  }
  const s = SOUNDS[soundId];
  const spoken = s ? s.ttsPhoneme : String(soundId || '').toLowerCase();
  return speakFrench(spoken, { rate: 0.78, pitch: 1.08, interrupt });
}

export async function speakWord(wordId, fallbackSpoken, { interrupt = true, rate = 0.86 } = {}) {
  if (isMuted) return;
  const key = `word:${wordId}`;
  if (customClips.has(key)) {
    const ok = await playClip(key, { interrupt });
    if (ok) return;
  }
  return speakFrench(fallbackSpoken || wordId, { rate, interrupt });
}

export async function speakPhrase(phraseId, fallbackText, { interrupt = true, rate = 0.9 } = {}) {
  if (isMuted) return;
  const key = `phrase:${phraseId}`;
  if (customClips.has(key)) {
    const ok = await playClip(key, { interrupt });
    if (ok) return;
  }
  const meta = GUIDE_PHRASES.find((p) => p.id === phraseId);
  return speakFrench(fallbackText || (meta ? meta.text : ''), { rate, interrupt });
}

// ===========================================================================
// INDEXEDDB VOICE STORAGE + EXPORT / IMPORT VOICE PACK (.JSON)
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

function setMemoryClip(clipKey, blob) {
  const prev = customClips.get(clipKey);
  if (prev && prev.url) URL.revokeObjectURL(prev.url);
  customClips.set(clipKey, { blob, url: URL.createObjectURL(blob) });
}

async function migrateLegacyPhonemes(db) {
  try {
    const legacyDb = await new Promise((resolve, reject) => {
      const req = indexedDB.open(LEGACY_DB_NAME, 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!legacyDb.objectStoreNames.contains('phonemes')) {
      legacyDb.close();
      return;
    }
    const entries = await new Promise((resolve) => {
      const found = [];
      const tx = legacyDb.transaction('phonemes', 'readonly');
      const cur = tx.objectStore('phonemes').openCursor();
      cur.onsuccess = (e) => {
        const c = e.target.result;
        if (c) {
          if (c.value instanceof Blob) found.push([`sound:${c.key}`, c.value]);
          c.continue();
        } else {
          resolve(found);
        }
      };
      cur.onerror = () => resolve(found);
    });
    legacyDb.close();

    for (const [k, blob] of entries) {
      if (!customClips.has(k)) {
        setMemoryClip(k, blob);
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(blob, k);
      }
    }
  } catch (_) {}
}

export async function loadCustomVoices() {
  try {
    const db = await openVoiceDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          if (cursor.value instanceof Blob) {
            setMemoryClip(cursor.key, cursor.value);
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => resolve();
    });
    await migrateLegacyPhonemes(db);
    db.close();
    return customClips.size;
  } catch (_) {
    return customClips.size;
  }
}

export function hasClip(clipKey) {
  return customClips.has(clipKey);
}

export function listClipKeys() {
  return Array.from(customClips.keys());
}

export async function saveClip(clipKey, blob) {
  setMemoryClip(clipKey, blob);
  try {
    const db = await openVoiceDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(blob, clipKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (_) {}
}

export async function deleteClip(clipKey) {
  const prev = customClips.get(clipKey);
  if (prev && prev.url) URL.revokeObjectURL(prev.url);
  customClips.delete(clipKey);

  try {
    const db = await openVoiceDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(clipKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

export function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus'
  ];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function exportVoicePack() {
  const clips = {};
  for (const [key, entry] of customClips.entries()) {
    if (entry && entry.blob) {
      clips[key] = await blobToDataUrl(entry.blob);
    }
  }
  return {
    app: 'atelier-alvarez',
    version: 1,
    exportedAt: new Date().toISOString(),
    count: Object.keys(clips).length,
    clips
  };
}

export async function importVoicePack(pack) {
  if (!pack || typeof pack !== 'object' || !pack.clips || typeof pack.clips !== 'object') {
    throw new Error('Fichier de pack voix invalide');
  }
  let imported = 0;
  for (const [key, dataUrl] of Object.entries(pack.clips)) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:audio/')) continue;
    const blob = await dataUrlToBlob(dataUrl);
    await saveClip(key, blob);
    imported += 1;
  }
  return imported;
}

if (typeof window !== 'undefined') {
  preloadChimes();
  loadCustomVoices();
}
