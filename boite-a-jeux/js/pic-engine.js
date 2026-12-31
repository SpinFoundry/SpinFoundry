/**
 * La Boîte à Jeux — Le Goûter de Pic (Pure Deterministic Engine — V2)
 *
 * Core Montessori Pedagogical Invariants:
 *  1. Fixed dotation: ALWAYS 6 berries total (berryIds 0..5 = branch + optional preplaced), never lost/duplicated.
 *  2. 36 distinct starting rounds (g1..g36) spanning the 20 unique target permutations possible for sum = 6:
 *       - N1 (g1..g12)  : 3 bowls -> 7 unique permutations of {1,2,3} & {2,2,2} + 5 with 1 pre-placed berry
 *       - N2 (g13..g24) : 3 bowls -> 3 new {1,1,4} permutations + 9 rounds with distinct pre-placed berry starts
 *       - N3 (g25..g36) : 4 bowls -> 10 unique permutations of {1,1,1,3} & {1,1,2,2} + 2 with 1 pre-placed berry
 *     Every single one of g1..g36 has a strictly unique starting state `(targets, preplaced)`!
 *  3. Level advances strictly by template index (g13, g25) — progression NEVER blocks!
 *  4. Close condition: branch is empty AND every bowl holds exact pebble count.
 *  5. Help tier flag ('none' | 8 | 16 | 24) ONLY affects the stamp border (solid vs dashed)
 *     in the 36-slot Cabane — never changes rewards, level, or content.
 */

export const TOTAL_BERRIES = 6;
export const TOTAL_TEMPLATES = 36;
export const STORAGE_KEY_PIC = 'spinfoundry_pic_v1';

/**
 * 36 strictly distinct rounds g1..g36 (20 unique target vectors, 36 unique starting states!).
 * Every template sums strictly to 6 berries total (`branch + preplaced === 6`).
 * g1..g8 start with completely empty bowls; repeated target patterns add 1 pre-placed berry
 * in a distinct bowl so the child compares what is already served vs still needed!
 */
export const TEMPLATES = [
  // N1 (g1..g12) — 3 bowls: 7 unique target vectors (g1..g7 empty bowls) + 5 with 1 pre-placed berry
  { id: 'g1',  level: 1, targets: [1, 2, 3], preplaced: [] },
  { id: 'g2',  level: 1, targets: [2, 2, 2], preplaced: [] },
  { id: 'g3',  level: 1, targets: [3, 2, 1], preplaced: [] },
  { id: 'g4',  level: 1, targets: [2, 1, 3], preplaced: [] },
  { id: 'g5',  level: 1, targets: [1, 3, 2], preplaced: [] },
  { id: 'g6',  level: 1, targets: [3, 1, 2], preplaced: [] },
  { id: 'g7',  level: 1, targets: [2, 3, 1], preplaced: [] },
  { id: 'g8',  level: 1, targets: [2, 2, 2], preplaced: [0] },
  { id: 'g9',  level: 1, targets: [1, 2, 3], preplaced: [2] },
  { id: 'g10', level: 1, targets: [3, 2, 1], preplaced: [0] },
  { id: 'g11', level: 1, targets: [2, 2, 2], preplaced: [1] },
  { id: 'g12', level: 1, targets: [2, 1, 3], preplaced: [0] },

  // N2 (g13..g24) — 3 bowls: introduces cardinality 4 ({1,1,4}) + rich pre-placed variations
  { id: 'g13', level: 2, targets: [1, 1, 4], preplaced: [] },
  { id: 'g14', level: 2, targets: [2, 3, 1], preplaced: [1] },
  { id: 'g15', level: 2, targets: [4, 1, 1], preplaced: [] },
  { id: 'g16', level: 2, targets: [1, 3, 2], preplaced: [1] },
  { id: 'g17', level: 2, targets: [1, 4, 1], preplaced: [] },
  { id: 'g18', level: 2, targets: [3, 1, 2], preplaced: [0] },
  { id: 'g19', level: 2, targets: [1, 1, 4], preplaced: [2] },
  { id: 'g20', level: 2, targets: [2, 1, 3], preplaced: [2] },
  { id: 'g21', level: 2, targets: [4, 1, 1], preplaced: [0] },
  { id: 'g22', level: 2, targets: [3, 2, 1], preplaced: [1] },
  { id: 'g23', level: 2, targets: [1, 4, 1], preplaced: [1] },
  { id: 'g24', level: 2, targets: [1, 2, 3], preplaced: [1] },

  // N3 (g25..g36) — 4 bowls: all 10 unique permutations of {1,1,1,3} & {1,1,2,2} + 2 with pre-placed berry
  { id: 'g25', level: 3, targets: [1, 1, 1, 3], preplaced: [] },
  { id: 'g26', level: 3, targets: [1, 2, 1, 2], preplaced: [] },
  { id: 'g27', level: 3, targets: [3, 1, 1, 1], preplaced: [] },
  { id: 'g28', level: 3, targets: [2, 1, 2, 1], preplaced: [] },
  { id: 'g29', level: 3, targets: [1, 3, 1, 1], preplaced: [] },
  { id: 'g30', level: 3, targets: [1, 1, 2, 2], preplaced: [] },
  { id: 'g31', level: 3, targets: [1, 1, 3, 1], preplaced: [] },
  { id: 'g32', level: 3, targets: [2, 2, 1, 1], preplaced: [] },
  { id: 'g33', level: 3, targets: [2, 1, 1, 2], preplaced: [] },
  { id: 'g34', level: 3, targets: [1, 2, 2, 1], preplaced: [] },
  { id: 'g35', level: 3, targets: [3, 1, 1, 1], preplaced: [0] },
  { id: 'g36', level: 3, targets: [1, 1, 1, 3], preplaced: [3] }
];

export function createDefaultProgress() {
  return {
    nextIndex: 0,
    stamps: {}, // { g1: { assisted: false, tier: 'none' }, ... }
    replayOrder: []
  };
}

export function loadPicProgress(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (!storage) return createDefaultProgress();
    const raw = storage.getItem(STORAGE_KEY_PIC);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw);
    return {
      nextIndex: Math.max(0, Math.round(Number(parsed.nextIndex) || 0)),
      stamps: parsed.stamps && typeof parsed.stamps === 'object' ? parsed.stamps : {},
      replayOrder: Array.isArray(parsed.replayOrder) ? parsed.replayOrder : []
    };
  } catch (_) {
    return createDefaultProgress();
  }
}

export function savePicProgress(progress, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (storage) storage.setItem(STORAGE_KEY_PIC, JSON.stringify(progress));
  } catch (_) {}
}

function buildShuffledReplayOrder(rng = Math.random) {
  const arr = Array.from({ length: TOTAL_TEMPLATES }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Resolve which template g1..g36 should play for `progress.nextIndex`.
 * For indices 0..35, plays g1..g36 strictly in order; beyond 36, replays in a fresh order.
 */
export function getTemplateForIndex(progress, rng = Math.random) {
  const idx = Math.max(0, Math.round(Number(progress.nextIndex) || 0));
  if (idx < TOTAL_TEMPLATES) {
    return TEMPLATES[idx];
  }
  const cyclePos = idx % TOTAL_TEMPLATES;
  if (!Array.isArray(progress.replayOrder) || progress.replayOrder.length !== TOTAL_TEMPLATES || cyclePos === 0) {
    progress.replayOrder = buildShuffledReplayOrder(rng);
  }
  return TEMPLATES[progress.replayOrder[cyclePos]];
}

/**
 * Create a fresh playable round state for a given template.
 * Total berries is ALWAYS strictly 6 (`branch` + optional `preplaced` bowls).
 */
export function createRoundState(template) {
  const preplaced = Array.isArray(template.preplaced) ? template.preplaced : [];
  const berries = Array.from({ length: TOTAL_BERRIES }, (_, id) => {
    if (id < preplaced.length) {
      return {
        id,
        zone: 'bowl',
        slot: id,
        bowlIdx: preplaced[id],
        order: id
      };
    }
    return {
      id,
      zone: 'branch',
      slot: id,
      bowlIdx: -1,
      order: id
    };
  });

  return {
    template,
    berries,
    selectedBerryId: null,
    lastPlacedBerryId: null,
    firstTouchBowl: template.targets.map(() => false),
    orderCounter: TOTAL_BERRIES,
    helpTier: 'none', // 'none' | 8 | 16 | 24
    closed: false
  };
}

export function getBranchBerries(round) {
  return round.berries
    .filter((b) => b.zone === 'branch')
    .sort((a, b) => a.slot - b.slot);
}

export function getBowlBerries(round, bowlIdx) {
  return round.berries
    .filter((b) => b.zone === 'bowl' && b.bowlIdx === bowlIdx)
    .sort((a, b) => a.order - b.order);
}

export function getBasketBerries(round) {
  return round.berries
    .filter((b) => b.zone === 'basket')
    .sort((a, b) => a.order - b.order);
}

/**
 * Place a specific berry into a target bowl.
 * Returns { moved, firstContactForBowl }.
 */
export function moveBerryToBowl(round, berryId, bowlIdx) {
  if (round.closed) return { moved: false, firstContactForBowl: false };
  if (bowlIdx < 0 || bowlIdx >= round.template.targets.length) {
    return { moved: false, firstContactForBowl: false };
  }
  const berry = round.berries.find((b) => b.id === berryId);
  if (!berry) return { moved: false, firstContactForBowl: false };
  if (berry.zone === 'bowl' && berry.bowlIdx === bowlIdx) {
    return { moved: false, firstContactForBowl: false };
  }

  round.orderCounter += 1;
  berry.zone = 'bowl';
  berry.bowlIdx = bowlIdx;
  berry.order = round.orderCounter;
  round.selectedBerryId = null;
  round.lastPlacedBerryId = berry.id;

  let firstContactForBowl = false;
  if (!round.firstTouchBowl[bowlIdx]) {
    round.firstTouchBowl[bowlIdx] = true;
    firstContactForBowl = true;
  }

  return { moved: true, firstContactForBowl };
}

/**
 * Move a berry into the wheelbarrow basket ("moins").
 */
export function moveBerryToBasket(round, berryId) {
  if (round.closed) return { moved: false };
  const berry = round.berries.find((b) => b.id === berryId);
  if (!berry || berry.zone === 'basket') return { moved: false };

  round.orderCounter += 1;
  berry.zone = 'basket';
  berry.bowlIdx = -1;
  berry.order = round.orderCounter;
  if (round.selectedBerryId === berry.id) round.selectedBerryId = null;
  if (round.lastPlacedBerryId === berry.id) round.lastPlacedBerryId = null;

  return { moved: true };
}

/**
 * Return the most recent berry from the basket back up onto a free slot on the branch ("plus").
 */
export function returnBasketBerryToBranch(round) {
  if (round.closed) return { moved: false, berryId: null };
  const inBasket = getBasketBerries(round);
  if (inBasket.length === 0) return { moved: false, berryId: null };

  const berry = inBasket[inBasket.length - 1];
  const usedSlots = new Set(getBranchBerries(round).map((b) => b.slot));
  let freeSlot = berry.slot;
  if (usedSlots.has(freeSlot) || freeSlot < 0 || freeSlot >= TOTAL_BERRIES) {
    for (let s = 0; s < TOTAL_BERRIES; s++) {
      if (!usedSlots.has(s)) {
        freeSlot = s;
        break;
      }
    }
  }

  berry.zone = 'branch';
  berry.bowlIdx = -1;
  berry.slot = freeSlot;
  round.selectedBerryId = null;

  return { moved: true, berryId: berry.id };
}

/**
 * Evaluate the two contractual end-of-round conditions:
 *  - isSolved: branch is empty AND every bowl matches its pebble count exactly
 *  - isUnclosed: branch is empty AND at least one bowl is wrong (spoon lifts silently!)
 */
export function evaluateRound(round) {
  const branchCount = getBranchBerries(round).length;
  if (branchCount > 0) {
    return { isSolved: false, isUnclosed: false };
  }

  const allExact = round.template.targets.every(
    (target, idx) => getBowlBerries(round, idx).length === target
  );

  return {
    isSolved: allExact,
    isUnclosed: !allExact
  };
}

/**
 * Record completion of a template in the 36-slot Cabane.
 * Each template occupies exactly 1 slot (never duplicated).
 * Always increments nextIndex so progression NEVER blocks (assisted or unassisted!).
 * If a template is later replayed without help, upgrade its dashed stamp to solid!
 */
export function recordTemplateStamp(progress, templateId, helpTier, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const assisted = helpTier !== 'none';
  const prev = progress.stamps[templateId];
  if (!prev) {
    progress.stamps[templateId] = { assisted, tier: helpTier };
  } else if (prev.assisted && !assisted) {
    progress.stamps[templateId] = { assisted: false, tier: 'none' };
  }
  progress.nextIndex = (progress.nextIndex || 0) + 1;
  savePicProgress(progress, storage);
}
