/**
 * L'Atelier des Sons — Pure Adaptive Pedagogical Engine (Céline Alvarez)
 * Calibrated for a 3 years & 4 months child:
 *  - Module 1 (Mon Petit Œil): starts with 2 highly contrasted objects -> adapts 2 -> 3 -> 4
 *  - Module 2 (Lettres Rugueuses): trace + "Montre-moi le son..." -> adapts 2 -> 3 -> 4 tiles
 *  - Module 3 (Mes Premiers Mots): level 1 (2 sounds) -> level 2 (3 sounds) -> level 3 (4 sounds/digraphs)
 *    Silent letters are pre-placed in grey automatically so they never block encoding!
 */

import {
  SOUNDS,
  WORDS,
  getSoundsForBaskets,
  getWordsForBaskets
} from './curriculum.js';

function shuffle(arr, rng = Math.random) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createAdaptiveTracker(options = {}) {
  const minLevel = options.minLevel ?? 1;
  const maxLevel = options.maxLevel ?? 3;
  const level = Math.max(minLevel, Math.min(maxLevel, options.level ?? minLevel));
  return {
    level,
    minLevel,
    maxLevel,
    autoDifficulty: options.autoDifficulty !== undefined ? Boolean(options.autoDifficulty) : true,
    winStreak: 0,
    failStreak: 0,
    mistakesOnCurrent: 0
  };
}

export function recordOutcome(tracker, isCorrect) {
  if (isCorrect) {
    const clean = tracker.mistakesOnCurrent === 0;
    tracker.mistakesOnCurrent = 0;
    tracker.failStreak = 0;
    tracker.winStreak = clean ? tracker.winStreak + 1 : 1;

    let leveledUp = false;
    const needed = tracker.level === tracker.minLevel ? 2 : 3;
    if (tracker.autoDifficulty && tracker.level < tracker.maxLevel && tracker.winStreak >= needed) {
      tracker.level += 1;
      tracker.winStreak = 0;
      leveledUp = true;
    }
    return { status: 'won', clean, leveledUp, level: tracker.level };
  }

  tracker.winStreak = 0;
  tracker.mistakesOnCurrent += 1;
  tracker.failStreak += 1;

  let leveledDown = false;
  if (tracker.autoDifficulty && tracker.level > tracker.minLevel && (tracker.mistakesOnCurrent >= 2 || tracker.failStreak >= 2)) {
    tracker.level -= 1;
    tracker.failStreak = 0;
    tracker.mistakesOnCurrent = 0;
    leveledDown = true;
  }
  return { status: 'oops', leveledDown, level: tracker.level, mistakesOnCurrent: tracker.mistakesOnCurrent };
}

/**
 * MODULE 1 — "Mon Petit Œil" (Oral Phonemic Awareness)
 * Generates 2, 3, or 4 object cards whose initial sounds are ALL DISTINCT!
 */
export function buildOeilRound(enabledBaskets, level = 1, lastWordId = null, rng = Math.random) {
  const choiceCount = Math.max(2, Math.min(4, level + 1)); // level 1 -> 2, level 2 -> 3, level 3 -> 4
  let pool = getWordsForBaskets(enabledBaskets).filter((w) => SOUNDS[w.onset]);
  if (pool.length < choiceCount) {
    pool = WORDS.filter((w) => SOUNDS[w.onset]);
  }

  const candidates = pool.filter((w) => w.id !== lastWordId);
  const target = shuffle(candidates.length ? candidates : pool, rng)[0];

  // Pick distractors with STRICTLY DIFFERENT onset phonemes so there is zero ambiguity
  const usedOnsets = new Set([target.onset]);
  const distractors = [];
  for (const w of shuffle(pool, rng)) {
    if (distractors.length >= choiceCount - 1) break;
    if (!usedOnsets.has(w.onset)) {
      usedOnsets.add(w.onset);
      distractors.push(w);
    }
  }

  // Fallback across full bank if a single basket was selected
  if (distractors.length < choiceCount - 1) {
    for (const w of shuffle(WORDS, rng)) {
      if (distractors.length >= choiceCount - 1) break;
      if (SOUNDS[w.onset] && !usedOnsets.has(w.onset)) {
        usedOnsets.add(w.onset);
        distractors.push(w);
      }
    }
  }

  const choices = shuffle([target, ...distractors], rng);
  const sound = SOUNDS[target.onset];

  return {
    target,
    sound,
    choices
  };
}

/**
 * MODULE 2 — "Les Lettres Rugueuses" (3-Period Montessori Lesson)
 * Picks a focus sound to trace + builds a recognition quiz of 2, 3, or 4 colored tiles.
 */
export function buildRugueuseRound(enabledBaskets, level = 1, lastSoundId = null, rng = Math.random) {
  const choiceCount = Math.max(2, Math.min(4, level + 1));
  let pool = getSoundsForBaskets(enabledBaskets);
  if (pool.length < choiceCount) {
    pool = Object.values(SOUNDS);
  }

  const candidates = pool.filter((s) => s.id !== lastSoundId);
  const target = shuffle(candidates.length ? candidates : pool, rng)[0];

  const distractors = shuffle(pool.filter((s) => s.id !== target.id), rng).slice(0, choiceCount - 1);
  const choices = shuffle([target, ...distractors], rng);

  // Find a matching example word card for visual anchoring
  const exampleWordObj =
    WORDS.find((w) => w.onset === target.id) ||
    WORDS.find((w) => w.tokens.some((tok) => tok.soundId === target.id)) ||
    WORDS[0];

  return {
    target,
    exampleWord: exampleWordObj,
    choices
  };
}

/**
 * MODULE 3 — "Mes Premiers Mots" (Mobile Colored Alphabet Encoding)
 * Selects a word at the appropriate level (1: 2 sounds, 2: 3 sounds, 3: 4 sounds/digraphs).
 * Silent letters (role === 'silent') are pre-filled in grey automatically!
 */
export function buildWordEncodingRound(enabledBaskets, level = 1, lastWordId = null, rng = Math.random) {
  const enabledSet = new Set(enabledBaskets && enabledBaskets.length ? enabledBaskets : [1, 2]);
  const encodable = WORDS.filter((w) => w.encodeLevel !== null);

  // Prefer words at current level whose baskets are mostly enabled
  let pool = encodable.filter((w) => w.encodeLevel === level && enabledSet.has(w.basket));
  if (pool.length === 0) {
    pool = encodable.filter((w) => w.encodeLevel === level);
  }
  if (pool.length === 0) {
    pool = encodable;
  }

  const candidates = pool.filter((w) => w.id !== lastWordId);
  const wordObj = shuffle(candidates.length ? candidates : pool, rng)[0];

  // Build slot descriptors: active slots need child input, silent letters are pre-placed in grey!
  const slots = wordObj.tokens.map((tok, index) => ({
    index,
    grapheme: tok.t,
    role: tok.role,
    soundId: tok.soundId || null,
    prefilled: tok.role === 'silent',
    filled: tok.role === 'silent'
  }));

  const requiredTokens = wordObj.tokens.filter((tok) => tok.role !== 'silent');
  const distractorCount = level === 1 ? 1 : 2;

  const existingGraphemes = new Set(requiredTokens.map((t) => t.t));
  const soundPool = shuffle(Object.values(SOUNDS), rng);
  const distractors = [];

  for (const s of soundPool) {
    if (distractors.length >= distractorCount) break;
    if (!existingGraphemes.has(s.grapheme)) {
      existingGraphemes.add(s.grapheme);
      distractors.push({
        tileId: `dist_${s.id}_${distractors.length}`,
        grapheme: s.grapheme,
        role: s.role,
        soundId: s.id,
        used: false
      });
    }
  }

  const trayTiles = shuffle([
    ...requiredTokens.map((tok, idx) => ({
      tileId: `req_${idx}_${tok.t}`,
      grapheme: tok.t,
      role: tok.role,
      soundId: tok.soundId || null,
      used: false
    })),
    ...distractors
  ], rng);

  return {
    word: wordObj,
    slots,
    trayTiles
  };
}
