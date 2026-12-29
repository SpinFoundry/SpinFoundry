import assert from 'node:assert/strict';
import { SOUNDS, WORDS, COLOR_ROLES } from '../js/curriculum.js';
import {
  createAdaptiveTracker,
  recordOutcome,
  buildOeilRound,
  buildRugueuseRound,
  buildWordEncodingRound
} from '../js/alvarez-engine.js';

function seeded(seed = 17) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Verify exact Céline Alvarez color coding invariants
assert.equal(COLOR_ROLES.vowel.label, 'Voyelles');
assert.equal(COLOR_ROLES.consonant.label, 'Consonnes');
assert.equal(COLOR_ROLES.digraph.label, 'Digrammes');
assert.equal(COLOR_ROLES.silent.label, 'Muettes');

assert.equal(SOUNDS.A.role, 'vowel');
assert.equal(SOUNDS.M.role, 'consonant');
assert.equal(SOUNDS.OU.role, 'digraph');
assert.equal(SOUNDS.CH.role, 'digraph');

// 2. Module 1 ("Mon Petit Œil") always produces distinct onset phonemes
{
  const rng = seeded(1);
  for (let lv = 1; lv <= 3; lv++) {
    const r = buildOeilRound([1, 2], lv, null, rng);
    assert.equal(r.choices.length, lv + 1);
    const onsets = new Set(r.choices.map((w) => w.onset));
    assert.equal(onsets.size, r.choices.length, 'All choices in Module 1 must have distinct initial sounds');
  }
}

// 3. Module 2 ("Lettres Rugueuses") generates unique sound tiles
{
  const rng = seeded(2);
  const r = buildRugueuseRound([1, 2, 4], 2, null, rng);
  assert.equal(r.choices.length, 3);
  assert.ok(r.choices.some((s) => s.id === r.target.id));
  assert.ok(r.target.strokes.length >= 1);
}

// 4. Module 3 ("Mes Premiers Mots") pre-fills silent letters in grey
{
  const rng = seeded(3);
  const luneWord = WORDS.find((w) => w.id === 'lune');
  assert.equal(luneWord.tokens[3].role, 'silent', 'Final E of LUNE must be grey/silent');

  const r = buildWordEncodingRound([1, 2, 4], 1, null, rng);
  const silentSlots = r.slots.filter((s) => s.role === 'silent');
  silentSlots.forEach((s) => assert.equal(s.filled, true, 'Silent letters must be pre-filled in grey'));
}

// 5. Adaptive tracker auto-scales up on clean streaks and down on 2 mistakes
{
  const t = createAdaptiveTracker({ level: 1, minLevel: 1, maxLevel: 3, autoDifficulty: true });
  assert.equal(recordOutcome(t, true).leveledUp, false);
  assert.equal(recordOutcome(t, true).leveledUp, true);
  assert.equal(t.level, 2);

  assert.equal(recordOutcome(t, false).leveledDown, false);
  assert.equal(recordOutcome(t, false).leveledDown, true);
  assert.equal(t.level, 1);
}

console.log('All Atelier Alvarez engine tests passed!');
