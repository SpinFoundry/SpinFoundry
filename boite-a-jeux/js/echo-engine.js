/**
 * La Boîte à Jeux — Adaptive Echo Musical Engine (Pure Deterministic Logic)
 * Calibrated specifically for a 3-year-old:
 *  - Starts gently with 1 sound so the rule is understood instantly without words.
 *  - Automatically increases difficulty after a clean streak.
 *  - Never punishes; gently replays slightly slower on a single oops.
 *  - Automatically steps down a level if the child struggles twice, keeping play joyful.
 */

export const INSTRUMENTS = ['boom', 'tchak', 'ding'];

export const INSTRUMENT_META = {
  boom: {
    id: 'boom',
    name: 'Tambour grave',
    soundLabel: 'BOOM !',
    color: '#F25C43',
    keyHint: '1'
  },
  tchak: {
    id: 'tchak',
    name: 'Tambour moyen',
    soundLabel: 'TCHAK !',
    color: '#0EA5E9',
    keyHint: '2'
  },
  ding: {
    id: 'ding',
    name: 'Cloche',
    soundLabel: 'DING !',
    color: '#F59E0B',
    keyHint: '3'
  }
};

export const LEVELS = {
  1: { level: 1, length: 1, stepMs: 780, noteMs: 480, streakToAdvance: 2, label: '1 son · Tout doux' },
  2: { level: 2, length: 2, stepMs: 760, noteMs: 460, streakToAdvance: 3, label: '2 sons · Facile' },
  3: { level: 3, length: 3, stepMs: 720, noteMs: 440, streakToAdvance: 3, label: '3 sons · Malin' },
  4: { level: 4, length: 4, stepMs: 680, noteMs: 410, streakToAdvance: 3, label: '4 sons · Champion' },
  5: { level: 5, length: 5, stepMs: 630, noteMs: 380, streakToAdvance: Infinity, label: '5 sons · Maestro' }
};

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;
export const MAX_ATTEMPTS_BEFORE_STEP_DOWN = 3;
export const ROUNDS_PER_STAR = 3;

export function clampLevel(level) {
  const n = Math.round(Number(level) || MIN_LEVEL);
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, n));
}

export function getLevelConfig(level) {
  return LEVELS[clampLevel(level)];
}

function sequencesEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function pickRandom(list, rng) {
  const idx = Math.floor(rng() * list.length);
  return list[Math.min(idx, list.length - 1)];
}

/**
 * Generate a musical, age-appropriate sequence of `length` notes.
 * - Length 1: avoids repeating the previous single note so the child hears all 3 instruments.
 * - Length 2: ~80% varied pair, ~20% playful double-tap.
 * - Length 3+: never 3 identical instruments in a row, always uses >= 2 distinct instruments.
 * - Avoids duplicating `previousSequence` back-to-back.
 */
export function generateSequence(length, previousSequence = [], rng = Math.random) {
  const len = Math.max(1, Math.min(MAX_LEVEL, Math.round(length)));

  if (len === 1) {
    const last = previousSequence[0];
    const pool = last ? INSTRUMENTS.filter((id) => id !== last) : INSTRUMENTS;
    return [pickRandom(pool, rng)];
  }

  for (let attempt = 0; attempt < 16; attempt++) {
    const seq = [];
    for (let i = 0; i < len; i++) {
      let pool = INSTRUMENTS;

      if (len === 2 && i === 1) {
        // Mostly distinct sounds (80%), occasionally a fun double-tap (20%)
        if (rng() < 0.8) {
          pool = INSTRUMENTS.filter((id) => id !== seq[0]);
        }
      } else if (i >= 2 && seq[i - 1] === seq[i - 2]) {
        // Never 3 identical sounds in a row
        pool = INSTRUMENTS.filter((id) => id !== seq[i - 1]);
      }

      seq.push(pickRandom(pool, rng));
    }

    const distinctCount = new Set(seq).size;
    const validVariety = len <= 2 || distinctCount >= 2;
    const notSameAsPrevious = !sequencesEqual(seq, previousSequence);

    if (validVariety && notSameAsPrevious) {
      return seq;
    }
  }

  // Deterministic safe fallback
  const fallback = [];
  for (let i = 0; i < len; i++) {
    fallback.push(INSTRUMENTS[(i + (previousSequence[0] === 'boom' ? 1 : 0)) % INSTRUMENTS.length]);
  }
  return fallback;
}

/**
 * Create a fresh Echo game engine state.
 */
export function createEchoState(options = {}) {
  const level = clampLevel(options.level ?? MIN_LEVEL);
  return {
    level,
    autoDifficulty: options.autoDifficulty !== undefined ? Boolean(options.autoDifficulty) : true,
    sequence: [],
    previousSequence: [],
    inputIndex: 0,
    winStreak: 0,
    failStreak: 0,
    attemptsOnCurrent: 0,
    stars: Math.max(0, Math.round(Number(options.stars) || 0)),
    starProgress: Math.max(0, Math.min(ROUNDS_PER_STAR - 1, Math.round(Number(options.starProgress) || 0))),
    bestLevel: clampLevel(Math.max(level, Number(options.bestLevel) || level)),
    roundsCompleted: Math.max(0, Math.round(Number(options.roundsCompleted) || 0)),
    celebrationCounter: 0
  };
}

/**
 * Start a new round at the current level, producing a fresh sequence.
 */
export function startNextRound(state, rng = Math.random) {
  const cfg = getLevelConfig(state.level);
  const seq = generateSequence(cfg.length, state.sequence.length ? state.sequence : state.previousSequence, rng);

  state.previousSequence = state.sequence.slice();
  state.sequence = seq;
  state.inputIndex = 0;
  state.attemptsOnCurrent = 0;

  return {
    level: state.level,
    sequence: seq.slice(),
    stepMs: cfg.stepMs,
    noteMs: cfg.noteMs
  };
}

/**
 * Evaluate a single instrument tap by the child.
 * Returns an explicit outcome object driving UI, sound, and animation:
 *  - status: 'step-ok' | 'round-won' | 'retry' | 'level-down'
 */
export function submitTap(state, instrumentId) {
  if (!state.sequence || state.sequence.length === 0) {
    return { status: 'ignored' };
  }

  const expected = state.sequence[state.inputIndex];

  if (instrumentId === expected) {
    const matchedIndex = state.inputIndex;
    state.inputIndex += 1;

    if (state.inputIndex < state.sequence.length) {
      return {
        status: 'step-ok',
        matchedIndex,
        remaining: state.sequence.length - state.inputIndex
      };
    }

    // Completed the full sequence!
    // Fair shared star economy: 3 musical rounds = 1 full Toybox Star (matches Garage's 3-repair effort!)
    const cleanFirstTry = state.attemptsOnCurrent === 0;
    state.roundsCompleted += 1;
    state.starProgress = (state.starProgress || 0) + 1;
    let earnedStar = false;
    if (state.starProgress >= ROUNDS_PER_STAR) {
      state.stars += 1;
      state.starProgress = 0;
      earnedStar = true;
    }
    state.failStreak = 0;

    if (cleanFirstTry) {
      state.winStreak += 1;
    } else {
      state.winStreak = 1;
    }

    let leveledUp = false;
    const cfg = getLevelConfig(state.level);
    if (state.autoDifficulty && state.level < MAX_LEVEL && state.winStreak >= cfg.streakToAdvance) {
      state.level += 1;
      state.winStreak = 0;
      leveledUp = true;
    }

    if (state.level > state.bestLevel) {
      state.bestLevel = state.level;
    }

    const celebrationIndex = state.celebrationCounter;
    state.celebrationCounter += 1;

    return {
      status: 'round-won',
      matchedIndex,
      cleanFirstTry,
      leveledUp,
      earnedStar,
      starProgress: earnedStar ? ROUNDS_PER_STAR : state.starProgress,
      newLevel: state.level,
      stars: state.stars,
      celebrationIndex
    };
  }

  // Wrong tap — always gentle, never game over
  state.inputIndex = 0;
  state.winStreak = 0;
  state.attemptsOnCurrent += 1;
  state.failStreak += 1;

  // Give the child 3 full attempts on a sequence before stepping down a level
  if (state.autoDifficulty && state.level > MIN_LEVEL && state.attemptsOnCurrent >= MAX_ATTEMPTS_BEFORE_STEP_DOWN) {
    const previousLevel = state.level;
    state.level = Math.max(MIN_LEVEL, state.level - 1);
    state.failStreak = 0;
    state.attemptsOnCurrent = 0;

    return {
      status: 'level-down',
      expected,
      tapped: instrumentId,
      previousLevel,
      newLevel: state.level
    };
  }

  // Otherwise gently replay the same sequence, slightly slower to help!
  const cfg = getLevelConfig(state.level);
  const slowdown = Math.min(1.28, 1 + state.attemptsOnCurrent * 0.12);

  return {
    status: 'retry',
    expected,
    tapped: instrumentId,
    attemptsOnCurrent: state.attemptsOnCurrent,
    attemptsRemaining: Math.max(0, MAX_ATTEMPTS_BEFORE_STEP_DOWN - state.attemptsOnCurrent),
    retryStepMs: Math.round(cfg.stepMs * slowdown),
    retryNoteMs: Math.round(cfg.noteMs * Math.min(1.2, slowdown)),
    hintExpected: state.level === MIN_LEVEL && state.attemptsOnCurrent >= 2
  };
}

/**
 * Manually set level from Parent Panel.
 */
export function setManualLevel(state, level) {
  state.level = clampLevel(level);
  state.winStreak = 0;
  state.failStreak = 0;
  state.attemptsOnCurrent = 0;
  if (state.level > state.bestLevel) {
    state.bestLevel = state.level;
  }
  return state.level;
}
