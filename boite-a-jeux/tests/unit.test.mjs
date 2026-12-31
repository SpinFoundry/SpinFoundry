import assert from 'node:assert/strict';
import {
  INSTRUMENTS,
  createEchoState,
  generateSequence,
  startNextRound,
  submitTap,
  setManualLevel
} from '../js/echo-engine.js';
import {
  TOTAL_BERRIES,
  TOTAL_TEMPLATES,
  TEMPLATES,
  createDefaultProgress,
  getTemplateForIndex,
  createRoundState,
  getBranchBerries,
  getBowlBerries,
  getBasketBerries,
  moveBerryToBowl,
  moveBerryToBasket,
  returnBasketBerryToBranch,
  evaluateRound,
  recordTemplateStamp
} from '../js/pic-engine.js';

function makeSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Sequence generation rules
{
  const rng = makeSeededRng(101);
  let prev = ['boom'];
  for (let i = 0; i < 20; i++) {
    const seq = generateSequence(1, prev, rng);
    assert.equal(seq.length, 1);
    assert.notEqual(seq[0], prev[0], 'Length-1 rounds should alternate instruments');
    prev = seq;
  }

  let prev3 = ['boom', 'tchak', 'ding'];
  for (let i = 0; i < 30; i++) {
    const seq = generateSequence(4, prev3, rng);
    assert.equal(seq.length, 4);
    assert.ok(new Set(seq).size >= 2, 'Length 3+ must use at least 2 distinct instruments');
    for (let j = 2; j < seq.length; j++) {
      assert.ok(!(seq[j] === seq[j - 1] && seq[j - 1] === seq[j - 2]), 'Never 3 identical instruments in a row');
    }
    prev3 = seq;
  }
}

// 2. Automatic level up on clean streaks (Level 1 -> Level 2 after 2 clean wins, Level 2 -> Level 3 after 3 clean wins)
{
  const rng = makeSeededRng(7);
  const state = createEchoState({ level: 1, autoDifficulty: true });

  // Win #1 at Level 1
  const r1 = startNextRound(state, rng);
  assert.equal(r1.sequence.length, 1);
  const res1 = submitTap(state, r1.sequence[0]);
  assert.equal(res1.status, 'round-won');
  assert.equal(res1.leveledUp, false);
  assert.equal(state.level, 1);

  // Win #2 at Level 1 -> auto level up to Level 2!
  const r2 = startNextRound(state, rng);
  const res2 = submitTap(state, r2.sequence[0]);
  assert.equal(res2.status, 'round-won');
  assert.equal(res2.leveledUp, true);
  assert.equal(state.level, 2);
  assert.equal(state.stars, 2);

  // 3 clean wins at Level 2 -> auto level up to Level 3!
  for (let w = 0; w < 3; w++) {
    const r = startNextRound(state, rng);
    assert.equal(r.sequence.length, 2);
    const step1 = submitTap(state, r.sequence[0]);
    assert.equal(step1.status, 'step-ok');
    const step2 = submitTap(state, r.sequence[1]);
    assert.equal(step2.status, 'round-won');
    assert.equal(step2.leveledUp, w === 2);
  }
  assert.equal(state.level, 3);
}

// 3. Gentle retry on first 2 mistakes, automatic step down on 3rd failed attempt
{
  const rng = makeSeededRng(99);
  const state = createEchoState({ level: 3, autoDifficulty: true });
  const r = startNextRound(state, rng);
  const wrong = INSTRUMENTS.find((id) => id !== r.sequence[0]);

  const miss1 = submitTap(state, wrong);
  assert.equal(miss1.status, 'retry');
  assert.equal(miss1.attemptsRemaining, 2);
  assert.equal(state.level, 3, '1st mistake gently retries the same sequence');
  assert.ok(miss1.retryStepMs > r.stepMs, 'Retry plays slightly slower to help');

  const miss2 = submitTap(state, wrong);
  assert.equal(miss2.status, 'retry');
  assert.equal(miss2.attemptsRemaining, 1);
  assert.equal(state.level, 3, '2nd mistake still retries the same sequence');
  assert.ok(miss2.retryStepMs >= miss1.retryStepMs, '2nd retry is at least as gentle');

  const miss3 = submitTap(state, wrong);
  assert.equal(miss3.status, 'level-down');
  assert.equal(miss3.previousLevel, 3);
  assert.equal(miss3.newLevel, 2);
  assert.equal(state.level, 2, '3rd mistake automatically steps down to Level 2');
}

// 4. Manual difficulty mode does not auto-level up or down
{
  const rng = makeSeededRng(55);
  const state = createEchoState({ level: 2, autoDifficulty: false });
  const r = startNextRound(state, rng);
  const wrong = INSTRUMENTS.find((id) => id !== r.sequence[0]);

  submitTap(state, wrong);
  submitTap(state, wrong);
  const miss3 = submitTap(state, wrong);
  assert.equal(miss3.status, 'retry');
  assert.equal(state.level, 2);

  setManualLevel(state, 4);
  assert.equal(state.level, 4);
}

console.log('All Echo Musical engine tests passed!');

// ============================================================================
// LE GOÛTER DE PIC — PURE ENGINE UNIT TESTS
// ============================================================================

// 5. Fixed dotation = 6 berries, target sum = 6, 36 distinct starting rounds (20 unique target vectors)
{
  assert.equal(TEMPLATES.length, TOTAL_TEMPLATES, 'Must contain exactly 36 templates g1..g36');
  const uniqueTargets = new Set();
  const uniqueStartingStates = new Set();

  for (let i = 0; i < TEMPLATES.length; i++) {
    const tpl = TEMPLATES[i];
    assert.equal(tpl.id, `g${i + 1}`, `Template index ${i} must have id g${i + 1}`);
    const targetSum = tpl.targets.reduce((acc, v) => acc + v, 0);
    assert.equal(targetSum, TOTAL_BERRIES, `${tpl.id}: sum of pebble targets must equal 6`);

    const expectedLevel = i < 12 ? 1 : i < 24 ? 2 : 3;
    assert.equal(tpl.level, expectedLevel, `${tpl.id}: expected level ${expectedLevel}`);
    assert.equal(tpl.targets.length, expectedLevel === 3 ? 4 : 3, `${tpl.id}: bowl count mismatch`);

    const round = createRoundState(tpl);
    assert.equal(round.berries.length, TOTAL_BERRIES, `${tpl.id}: total berry dotation must equal 6`);
    const branchCount = getBranchBerries(round).length;
    const preplacedCount = tpl.targets.reduce((acc, _, bIdx) => acc + getBowlBerries(round, bIdx).length, 0);
    assert.equal(branchCount + preplacedCount, TOTAL_BERRIES, `${tpl.id}: branch + preplaced must equal 6`);
    assert.ok(branchCount >= 1, `${tpl.id}: round must never start with an empty branch`);

    uniqueTargets.add(tpl.targets.join(','));
    uniqueStartingStates.add(`${tpl.targets.join(',')}|${(tpl.preplaced || []).join(',')}`);
  }

  assert.equal(uniqueTargets.size, 20, 'Combinatorial optimum: 20 unique target distributions across N1-N3');
  assert.equal(uniqueStartingStates.size, 36, 'All 36 rounds must have strictly distinct starting states');
}

// 6. evaluateRound across all 3 contractual states (in-progress, unclosed, solved)
{
  const g1 = TEMPLATES[0]; // targets: [1, 2, 3], preplaced: []
  const round = createRoundState(g1);

  // State 1: In-progress (branch non-empty)
  assert.deepEqual(evaluateRound(round), { isSolved: false, isUnclosed: false });

  // Place 6 berries wrongly as [2, 2, 2] -> State 2: Unclosed (branch empty, wrong bowl)
  moveBerryToBowl(round, 0, 0);
  moveBerryToBowl(round, 1, 0);
  moveBerryToBowl(round, 2, 1);
  moveBerryToBowl(round, 3, 1);
  moveBerryToBowl(round, 4, 2);
  moveBerryToBowl(round, 5, 2);
  assert.equal(getBranchBerries(round).length, 0);
  assert.deepEqual(evaluateRound(round), { isSolved: false, isUnclosed: true });

  // Remove 1 berry from bowl 0 -> basket ("moins") -> still unclosed while branch is empty
  const rem = moveBerryToBasket(round, 1);
  assert.equal(rem.moved, true);
  assert.equal(getBasketBerries(round).length, 1);
  assert.deepEqual(evaluateRound(round), { isSolved: false, isUnclosed: true });

  // Return basket berry to branch ("plus") -> back to in-progress (branch non-empty)
  const ret = returnBasketBerryToBranch(round);
  assert.equal(ret.moved, true);
  assert.equal(ret.berryId, 1);
  assert.equal(getBranchBerries(round).length, 1);
  assert.deepEqual(evaluateRound(round), { isSolved: false, isUnclosed: false });

  // Move that berry into bowl 2 -> [1, 2, 3] exact & branch empty -> State 3: Solved!
  moveBerryToBowl(round, 1, 2);
  assert.deepEqual(evaluateRound(round), { isSolved: true, isUnclosed: false });
}

// 7. Free-slot lookup when returning multiple berries from basket to branch (no slot collisions!)
{
  const g9 = TEMPLATES[8]; // targets: [1, 2, 3], preplaced: [2] (berry 0 starts in bowl 2, slots 1..5 on branch)
  const round = createRoundState(g9);
  assert.equal(getBranchBerries(round).length, 5);
  assert.equal(getBowlBerries(round, 2).length, 1);

  // Move pre-placed berry 0 AND branch berry 2 into basket, then return both to branch
  moveBerryToBasket(round, 0);
  moveBerryToBasket(round, 2);
  assert.equal(getBasketBerries(round).length, 2);

  const r1 = returnBasketBerryToBranch(round);
  const r2 = returnBasketBerryToBranch(round);
  assert.equal(r1.moved, true);
  assert.equal(r2.moved, true);
  assert.equal(getBasketBerries(round).length, 0);

  const branch = getBranchBerries(round);
  assert.equal(branch.length, TOTAL_BERRIES);
  const uniqueSlots = new Set(branch.map((b) => b.slot));
  assert.equal(uniqueSlots.size, TOTAL_BERRIES, 'Returned berries must occupy 6 distinct branch slots 0..5');
}

// 8. recordTemplateStamp & nextIndex anti-blocking progression (assisted & unassisted + replay past g36)
{
  const memoryStore = new Map();
  const fakeStorage = {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => memoryStore.set(k, String(v))
  };

  const progress = createDefaultProgress();
  assert.equal(getTemplateForIndex(progress).id, 'g1');

  // Assisted completion (tier 16) MUST still advance nextIndex and set assisted=true (dashed stamp)
  recordTemplateStamp(progress, 'g1', 16, fakeStorage);
  assert.equal(progress.nextIndex, 1, 'Assisted round must still advance nextIndex');
  assert.deepEqual(progress.stamps.g1, { assisted: true, tier: 16 });
  assert.equal(getTemplateForIndex(progress).id, 'g2');

  // Unassisted completion records solid stamp (assisted=false)
  recordTemplateStamp(progress, 'g2', 'none', fakeStorage);
  assert.equal(progress.nextIndex, 2);
  assert.deepEqual(progress.stamps.g2, { assisted: false, tier: 'none' });

  // Replaying g1 cleanly later upgrades its dashed stamp to solid!
  recordTemplateStamp(progress, 'g1', 'none', fakeStorage);
  assert.deepEqual(progress.stamps.g1, { assisted: false, tier: 'none' });

  // Progression past g36 loops seamlessly in a fresh shuffled order of all 36 templates
  progress.nextIndex = 36;
  const rng = makeSeededRng(123);
  const seenReplay = new Set();
  for (let i = 0; i < TOTAL_TEMPLATES; i++) {
    progress.nextIndex = 36 + i;
    seenReplay.add(getTemplateForIndex(progress, rng).id);
  }
  assert.equal(seenReplay.size, TOTAL_TEMPLATES, 'Shuffled replay past g36 must cover all 36 templates');
}

console.log('All Le Goûter de Pic engine tests passed!');
