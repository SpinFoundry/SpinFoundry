import assert from 'node:assert/strict';
import {
  INSTRUMENTS,
  createEchoState,
  generateSequence,
  startNextRound,
  submitTap,
  setManualLevel
} from '../js/echo-engine.js';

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
