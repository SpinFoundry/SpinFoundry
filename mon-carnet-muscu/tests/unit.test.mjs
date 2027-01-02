import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_PLANS,
  BUREAU_PAUSE_ROUTINE,
  CARDIO_LIBRE_CATALOG,
  LONGEVITY_TESTS_CATALOG,
  PERF_TESTS_CATALOG,
  PERF_TEST_IDS,
  cloneDefaultPlans,
  hydratePlanDefaults,
  mergeExerciseVariant,
  pickInitialVariant,
  findPlanExercise,
  getCanonicalExerciseKey,
  normalizeSetRecord,
  parseSessionMeta,
  getSetRir
} from '../js/plans.js';

import {
  estimate1RM,
  getEffectiveLoadKg,
  getSetTonnage,
  detectExerciseStep,
  detectSuspectedWarmupSetIndex,
  setUserBodyweightKg,
  analyzeExerciseProgression,
  getPreviousExerciseData,
  computeExerciseUnitPerf,
  computeSessionPerfScore,
  computeChronologicalSessionInsights,
  computeHistoryPulse,
  computeCardioStatus,
  computeWeeklyGoals,
  computeTimeSeriesBuckets,
  computeWeekdayDistribution,
  buildOverloadContext,
  computeExerciseOverloadAlert,
  computeCrossSessionRecoveryAlert,
  computeMonthlyReport,
  formatMonthlyReportText,
  getLocalCalendarDaysBetween,
  evaluateLongevitySnapshot,
  computePerformanceTestsSummary,
  computeSymmetrySummary,
  computeAnatomyMapData,
  fitQuadraticCurve,
  computeDoseResponseAnalysis,
  computeMotivationDashboard,
  getExerciseSystemicClass,
  computeExerciseRepDecayProfile,
  computeAdaptiveRestRecommendation,
  predictNextSetTargets
} from '../js/engine.js';

import {
  buildTimedSteps,
  advanceTimedStateForElapsed
} from '../js/audio.js';

import {
  buildRingTileHtml,
  buildDonutHtml,
  buildWeekdaysSvgHtml,
  buildMuscleRadarSvg,
  buildAnatomyBodySvg,
  buildPerformanceTestsHtml,
  buildDoseResponseSvgHtml,
  buildMotivationDashboardHtml
} from '../js/charts.js';

import {
  parseHeartRateMeasurement,
  getHeartRateZone,
  computeHrSessionMetrics
} from '../js/ble-hr.js';

import {
  getEffectiveUserId,
  isQuotaExceededError,
  loadUserLocalCache,
  saveUserLocalCache,
  saveActiveWorkoutStorage,
  syncCloudState
} from '../js/sync.js';

import {
  buildJsonBackupPayload,
  mergeJsonBackupIntoState
} from '../js/backup.js';

import {
  onRequestGet,
  onRequestPost,
  onRequestDelete,
  onRequestOptions
} from '../../functions/api/workouts.js';

import {
  onRequestGet as liveGet,
  onRequestPost as livePost
} from '../../functions/api/live.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, '..');

/* ═══════════════════════════════════════════════
   1. PLANS & VERSIONED MIGRATIONS
   ═══════════════════════════════════════════════ */
test('plans.js — Hip Thrust ordered before Leg Ext/Curl, Ext Rot in Socle, Dips neutral variant', () => {
  const plans = cloneDefaultPlans();
  const bExos = plans.B.exercises;
  const htIdx = bExos.findIndex((e) => e.id === 'b_hip_thrust_opt');
  const extIdx = bExos.findIndex((e) => e.id === 'b_leg_ext');
  const curlIdx = bExos.findIndex((e) => e.id === 'b_leg_curl');
  assert.ok(htIdx >= 0 && htIdx < extIdx && htIdx < curlIdx, 'Hip Thrust must precede Leg Ext and Leg Curl');
  assert.equal(bExos[htIdx].priority, 'Socle');
  assert.equal(bExos[htIdx].block, 'BLOC B2');

  const extRot = bExos.find((e) => e.id === 'b_ext_rot_opt');
  assert.ok(extRot);
  assert.equal(extRot.priority, 'Socle');
  assert.equal(extRot.repMin, 12);
  assert.equal(extRot.repMax, 15);

  const dips = bExos.find((e) => e.id === 'b_assisted_dip');
  assert.ok(Array.isArray(dips.variants));
  const neutralVar = dips.variants.find((v) => v.id === 'b_neutral_chest_press');
  assert.ok(neutralVar, 'Convergente neutre variant must exist on b_assisted_dip');
  assert.equal(neutralVar.isAssisted, false);

  const resolvedNeutral = findPlanExercise(plans, 'b_neutral_chest_press');
  assert.equal(resolvedNeutral.isAssisted, false);
});

test('plans.js — hydratePlanDefaults migrates to v10 (Pec Deck A, Superset B6 Option, assisted lbs, restSec, dead_hang 40-60s) & respects user deletions', () => {
  const plans = cloneDefaultPlans();
  hydratePlanDefaults(plans);
  assert.equal(plans.migrationVersion, 10);
  assert.equal(plans.B.exercises.find((e) => e.id === 'b_assisted_pullup').weightUnit, 'lbs');
  assert.equal(plans.B.exercises.find((e) => e.id === 'b_assisted_dip').weightUnit, 'lbs');
  assert.equal(plans.B.exercises.find((e) => e.id === 'b_pec_deck').priority, 'Option');

  // Séance A: Pec Deck (3x10-15) right before Triceps + realistic restSec + updated notes/dead_hang
  const pecAIdx = plans.A.exercises.findIndex((e) => e.id === 'a_pec_deck');
  const triAIdx = plans.A.exercises.findIndex((e) => e.id === 'a_triceps_rope');
  assert.ok(pecAIdx >= 0 && pecAIdx === triAIdx - 1, 'a_pec_deck must sit directly before a_triceps_rope');
  assert.equal(plans.A.exercises[pecAIdx].repMin, 10);
  assert.equal(plans.A.exercises[pecAIdx].repMax, 15);
  assert.equal(plans.A.exercises.find((e) => e.id === 'a_incline_press').restSec, 120);
  assert.equal(plans.A.exercises.find((e) => e.id === 'a_suitcase_carry_opt').note, 'Optionnel · 20–28 kg');
  const dhA = plans.A.exercises.find((e) => e.id === 'a_dead_hang');
  assert.equal(dhA.repMin, 40);
  assert.equal(dhA.repMax, 60);

  // Séance B: Superset B6 Oiseau / Pec Deck + shared alias across A/B/lib
  const revIdx = plans.B.exercises.findIndex((e) => e.id === 'b_reverse_pec');
  const pecBIdx = plans.B.exercises.findIndex((e) => e.id === 'b_pec_deck');
  assert.ok(revIdx >= 0 && pecBIdx === revIdx + 1, 'b_pec_deck must follow b_reverse_pec');
  assert.equal(plans.B.exercises[revIdx].block, 'SUPERSET B6');
  assert.equal(plans.B.exercises[pecBIdx].block, 'SUPERSET B6');
  assert.equal(getCanonicalExerciseKey('a_pec_deck'), getCanonicalExerciseKey('b_pec_deck'));
  assert.equal(getCanonicalExerciseKey('a_pec_deck'), getCanonicalExerciseKey('lib_pec_fly'));
  assert.equal(getCanonicalExerciseKey('lib_calf_raise'), 'b_calf_raise_opt');
  const dhB = plans.B.exercises.find((e) => e.id === 'b_dead_hang');
  assert.equal(dhB.repMin, 40);
  assert.equal(dhB.repMax, 60);

  // normalizeSetRecord migrates lib_calf_raise -> b_calf_raise_opt and heals 0kg on fixedWeight 6kg KB moves
  const normCalf = normalizeSetRecord({ id: 'nc1', session_id: 's1', exercise_id: 'lib_calf_raise', set_number: 1, weight_kg: 40, reps: 15, created_at: '2026-12-28T10:00:00Z' });
  assert.equal(normCalf.exercise_id, 'b_calf_raise_opt');
  const normBuh = normalizeSetRecord({ id: 'nb1', session_id: 's1', exercise_id: 'm_05b_kb_bottoms_up_hold', set_number: 1, weight_kg: 0, reps: 25, created_at: '2026-12-30T10:00:00Z' });
  assert.equal(normBuh.weight_kg, 6);
  const normCossack = normalizeSetRecord({ id: 'nco1', session_id: 's1', exercise_id: 'm_06_cossack_squat', set_number: 1, weight_kg: 0, reps: 8, created_at: '2026-12-30T10:00:00Z' });
  assert.equal(normCossack.weight_kg, 6);

  // Cardio watts in weight_kg MUST never count toward tonnage (even with null planExo)
  assert.equal(getSetTonnage({ exercise_id: 'a_cardio_stairs_opt', weight_kg: 112, reps: 15, is_warmup: 0 }, null), 0);
  assert.equal(getSetTonnage({ exercise_id: 'b_cardio_stairs_opt', weight_kg: 104, reps: 12, is_warmup: 0 }, findPlanExercise(plans, 'b_cardio_stairs_opt')), 0);

  const calf = plans.B.exercises.find((e) => e.id === 'b_calf_raise_opt');
  assert.ok(calf, 'Machine mollets must exist in Séance B');
  assert.equal(calf.priority, 'Option');
  assert.equal(calf.chain, 'jambes');

  // Athletic Séance Maison: 24 cards total (2 warmup + 15 active incl. #5 TEST PERF & #12b Push-ups + 7 decompression)
  assert.equal(plans.M.exercises.length, 24);
  assert.equal(PERF_TESTS_CATALOG.length, 3);
  assert.equal(PERF_TEST_IDS.has('m_test_pushups_max'), true);

  // Slot #5 · TEST right after #4 KB Halo
  const haloIdx = plans.M.exercises.findIndex((e) => e.id === 'm_05_kb_halo');
  const testIdx = plans.M.exercises.findIndex((e) => e.id === 'm_test_pushups_max');
  assert.ok(haloIdx >= 0 && testIdx === haloIdx + 1, '#5 TEST PERF must sit right after #4 KB Halo');
  const testSlot = plans.M.exercises[testIdx];
  assert.equal(testSlot.priority, 'Option');
  assert.equal(testSlot.keepInRush, true);
  assert.equal(testSlot.isMaxTest, true);
  assert.equal(testSlot.autoRotateVariants, true);
  assert.deepEqual(testSlot.variants.map((v) => v.id), ['m_test_pushups_max', 'm_test_wall_sit_max', 'm_test_plank_max']);

  // Slot #7: Chaise au mur <-> Split Squat Bulgare
  const legSlot = plans.M.exercises.find((e) => e.id === 'm_07_wall_sit');
  assert.ok(legSlot && legSlot.autoRotateVariants === true);
  assert.deepEqual(legSlot.variants.map((v) => v.id), ['m_07_wall_sit', 'm_07b_bulgarian_split_squat']);
  const bulg = findPlanExercise(plans, 'm_07b_bulgarian_split_squat');
  assert.equal(bulg.sets, 3);
  assert.equal(bulg.perSide, true);
  assert.equal(bulg.fixedWeight, true);
  assert.equal(bulg.defaultWeight, 6);

  // Slot #10: Pont fessier unilatéral <-> Hamstring Walkouts
  const gluteSlot = plans.M.exercises.find((e) => e.id === 'm_09b_glute_bridge');
  assert.ok(gluteSlot && gluteSlot.autoRotateVariants === true && gluteSlot.sets === 3 && gluteSlot.perSide === true);
  assert.deepEqual(gluteSlot.variants.map((v) => v.id), ['m_09b_glute_bridge', 'm_10b_hamstring_walkout']);

  // Slot #11: Dead Bug pressé <-> Bird-Dog Hold <-> Hollow Body Hold
  const coreSlot = plans.M.exercises.find((e) => e.id === 'm_09c_dead_bug');
  assert.ok(coreSlot && coreSlot.autoRotateVariants === true && coreSlot.sets === 3);
  assert.deepEqual(coreSlot.variants.map((v) => v.id), ['m_09c_dead_bug', 'm_11b_bird_dog_hold', 'm_11c_hollow_body_hold']);
  const bd = findPlanExercise(plans, 'm_11b_bird_dog_hold');
  assert.equal(bd.isTimed, true);
  assert.equal(bd.perSide, true);
  assert.equal(bd.maxSec, 45);
  assert.equal(bd.sets, 3);
  const hb = findPlanExercise(plans, 'm_11c_hollow_body_hold');
  assert.equal(hb.isTimed, true);
  assert.equal(hb.perSide, false);
  assert.equal(hb.maxSec, 60);
  assert.equal(hb.sets, 3);

  // Slot #12b: Pompes tempo (3-1-1) <-> Pieds surélevés right after Scapular Push-ups
  const scapIdx = plans.M.exercises.findIndex((e) => e.id === 'm_12_scapular_pushups');
  const pushIdx = plans.M.exercises.findIndex((e) => e.id === 'm_12d_tempo_pushups');
  assert.ok(scapIdx >= 0 && pushIdx === scapIdx + 1, '#12b Push-ups must sit right after Scapular Push-ups');
  const pushSlot = plans.M.exercises[pushIdx];
  assert.equal(pushSlot.priority, 'Socle');
  assert.equal(pushSlot.sets, 3);
  assert.equal(pushSlot.autoRotateVariants, true);
  assert.deepEqual(pushSlot.variants.map((v) => v.id), ['m_12d_tempo_pushups', 'm_12e_decline_pushups']);

  // Slot #1: Band Pull-Apart horizontal <-> diagonale (X)
  const bandSlot = plans.M.exercises.find((e) => e.id === 'm_01_band_pull_apart');
  assert.ok(bandSlot && bandSlot.autoRotateVariants === true);
  assert.deepEqual(bandSlot.variants.map((v) => v.id), ['m_01_band_pull_apart', 'm_03_pull_apart_x']);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_03_pull_apart_x'), false);

  // Slot #4: KB Halo <-> KB Bottoms-Up Hold
  const kbSlot = plans.M.exercises.find((e) => e.id === 'm_05_kb_halo');
  assert.ok(kbSlot && kbSlot.autoRotateVariants === true);
  assert.deepEqual(kbSlot.variants.map((v) => v.id), ['m_05_kb_halo', 'm_05b_kb_bottoms_up_hold']);
  const buh = findPlanExercise(plans, 'm_05b_kb_bottoms_up_hold');
  assert.equal(buh.isTimed, true);
  assert.equal(buh.perSide, true);
  assert.equal(buh.fixedWeight, true);
  assert.equal(buh.maxSec, 45);
  assert.equal(buh.defaultWeight, 6);
  assert.equal(buh.chain, 'epaules');

  // Slot #8: Shin Box 90/90 <-> Fire Hydrant
  const hipSlot = plans.M.exercises.find((e) => e.id === 'm_09_shin_box');
  assert.ok(hipSlot && hipSlot.autoRotateVariants === true);
  assert.deepEqual(hipSlot.variants.map((v) => v.id), ['m_09_shin_box', 'm_10_fire_hydrant']);

  // Slot #13 (Option): Pseudo-Planche <-> L-Sit <-> Corbeau
  const skillSlot = plans.M.exercises.find((e) => e.id === 'm_12b_pseudo_planche_lean');
  assert.ok(skillSlot && skillSlot.priority === 'Option' && skillSlot.autoRotateVariants === true);
  assert.deepEqual(skillSlot.variants.map((v) => v.id), ['m_12b_pseudo_planche_lean', 'm_12c_lsit', 'm_11b_crow_pose']);
  const lsit = findPlanExercise(plans, 'm_12c_lsit');
  assert.equal(lsit.sets, 3);
  assert.equal(lsit.maxSec, 30);
  assert.equal(lsit.chain, 'gainage');

  const bridgeIdx = plans.M.exercises.findIndex((e) => e.id === 'm_09b_glute_bridge');
  const deadBugIdx = plans.M.exercises.findIndex((e) => e.id === 'm_09c_dead_bug');
  assert.ok(bridgeIdx >= 0 && deadBugIdx === bridgeIdx + 1, 'Dead Bug must sit right after #9 Pont fessier');
  const deadBug = plans.M.exercises[deadBugIdx];
  assert.equal(deadBug.priority, 'Socle');
  assert.equal(deadBug.perSide, true);
  assert.equal(deadBug.isBodyweight, true);
  assert.equal(deadBug.chain, 'gainage');

  // Incremental migration from v5 with old standalone cards & a custom user exercise
  const plansV5 = cloneDefaultPlans();
  plansV5.migrationVersion = 5;
  plansV5.M.exercises = [
    { id: 'm_e2_moulin', name: 'Moulin tibétain' },
    { id: 'm_01_band_pull_apart', name: 'Band Pull-Apart' },
    { id: 'm_03_pull_apart_x', name: 'Pull-Apart X' },
    { id: 'm_05_kb_halo', name: 'Kettlebell Halo' },
    { id: 'm_09_shin_box', name: 'Shin Box' },
    { id: 'm_10_fire_hydrant', name: 'Fire Hydrant' },
    { id: 'm_09b_glute_bridge', name: 'Pont fessier' },
    { id: 'm_09c_dead_bug', name: 'Dead Bug' },
    { id: 'm_11b_crow_pose', name: 'Corbeau' },
    { id: 'm_12b_pseudo_planche_lean', name: 'Pseudo-Planche Lean' },
    { id: 'm_12c_lsit', name: 'L-Sit' },
    { id: 'm_custom_test', name: 'Exo perso Maison', chain: 'gainage', sets: 2, repMin: 10, repMax: 12, restSec: 30 }
  ];
  hydratePlanDefaults(plansV5);
  assert.equal(plansV5.migrationVersion, 10);
  assert.equal(plansV5.M.exercises.some((e) => e.id === 'm_03_pull_apart_x'), false);
  assert.equal(plansV5.M.exercises.some((e) => e.id === 'm_10_fire_hydrant'), false);
  assert.equal(plansV5.M.exercises.some((e) => e.id === 'm_11b_crow_pose'), false);
  assert.equal(plansV5.M.exercises.some((e) => e.id === 'm_12c_lsit'), false);
  assert.ok(plansV5.M.exercises.some((e) => e.id === 'm_custom_test'), 'Custom user exercise must be preserved');
  assert.ok(plansV5.M.exercises.some((e) => e.id === 'm_05_kb_halo' && e.variants.some((v) => v.id === 'm_05b_kb_bottoms_up_hold')));
  assert.ok(plansV5.M.exercises.some((e) => e.id === 'm_test_pushups_max'), 'v5->v9 migration must insert #5 TEST PERF');
  assert.ok(plansV5.M.exercises.some((e) => e.id === 'm_12d_tempo_pushups'), 'v5->v9 migration must insert #12b Push-ups');
  assert.equal(plansV5.M.exercises.some((e) => e.id === 'm_06_cossack_squat'), false, 'Deleted slot must stay omitted');

  // Incremental migration from v8 inserts Pec Deck in A & Superset B6 in B and aligns restSec/notes
  const plansV8 = cloneDefaultPlans();
  plansV8.migrationVersion = 8;
  plansV8.A.exercises = plansV8.A.exercises.filter((e) => e.id !== 'a_pec_deck');
  plansV8.B.exercises = plansV8.B.exercises.filter((e) => e.id !== 'b_pec_deck');
  plansV8.B.exercises.find((e) => e.id === 'b_reverse_pec').block = 'BLOC B6';
  plansV8.A.exercises.find((e) => e.id === 'a_dead_hang').repMin = 20;
  plansV8.A.exercises.find((e) => e.id === 'a_dead_hang').repMax = 30;
  plansV8.A.exercises.find((e) => e.id === 'a_suitcase_carry_opt').note = 'Optionnel · 12–20 kg';
  hydratePlanDefaults(plansV8);
  assert.equal(plansV8.migrationVersion, 10);
  assert.equal(plansV8.B.exercises.find((e) => e.id === 'b_assisted_dip').weightUnit, 'lbs');
  assert.equal(plansV8.B.exercises.find((e) => e.id === 'b_pec_deck').priority, 'Option');
  assert.equal(plansV8.A.exercises.findIndex((e) => e.id === 'a_pec_deck'), plansV8.A.exercises.findIndex((e) => e.id === 'a_triceps_rope') - 1);
  assert.equal(plansV8.B.exercises.find((e) => e.id === 'b_reverse_pec').block, 'SUPERSET B6');
  assert.equal(plansV8.B.exercises.find((e) => e.id === 'b_pec_deck').block, 'SUPERSET B6');
  assert.equal(plansV8.A.exercises.find((e) => e.id === 'a_dead_hang').repMin, 40);
  assert.equal(plansV8.A.exercises.find((e) => e.id === 'a_suitcase_carry_opt').note, 'Optionnel · 20–28 kg');

  const thor = plans.M.exercises.find((e) => e.id === 'm_18_thoracic_ext');
  assert.equal(thor.priority, 'Socle');
  assert.ok(BUREAU_PAUSE_ROUTINE.steps.length >= 10);
  assert.ok(CARDIO_LIBRE_CATALOG.some((c) => c.id === 'cardio_libre_vo2_z5'));
  assert.equal(LONGEVITY_TESTS_CATALOG.length, 6);

  // User deletes Hip Thrust, Machine mollets, Pec Deck A/B, Pont fessier, Dead Bug, Skill slot, #5 TEST PERF & #12b Push-ups at v9
  plans.A.exercises = plans.A.exercises.filter((e) => e.id !== 'a_pec_deck');
  plans.B.exercises = plans.B.exercises.filter((e) => e.id !== 'b_hip_thrust_opt' && e.id !== 'b_calf_raise_opt' && e.id !== 'b_pec_deck');
  plans.M.exercises = plans.M.exercises.filter((e) => e.id !== 'm_09b_glute_bridge' && e.id !== 'm_09c_dead_bug' && e.id !== 'm_12b_pseudo_planche_lean' && e.id !== 'm_test_pushups_max' && e.id !== 'm_12d_tempo_pushups');

  hydratePlanDefaults(plans);
  assert.equal(plans.A.exercises.some((e) => e.id === 'a_pec_deck'), false);
  assert.equal(plans.B.exercises.some((e) => e.id === 'b_hip_thrust_opt'), false);
  assert.equal(plans.B.exercises.some((e) => e.id === 'b_calf_raise_opt'), false);
  assert.equal(plans.B.exercises.some((e) => e.id === 'b_pec_deck'), false);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_09b_glute_bridge'), false);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_09c_dead_bug'), false);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_12b_pseudo_planche_lean'), false);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_test_pushups_max'), false);
  assert.equal(plans.M.exercises.some((e) => e.id === 'm_12d_tempo_pushups'), false);
});

test('plans.js — pickInitialVariant rotates autoRotateVariants slots and leaves gym slots fixed', () => {
  const plans = cloneDefaultPlans();
  const kbSlot = plans.M.exercises.find((e) => e.id === 'm_05_kb_halo');
  const skillSlot = plans.M.exercises.find((e) => e.id === 'm_12b_pseudo_planche_lean');
  const gymSlot = plans.A.exercises.find((e) => e.id === 'a_incline_press');

  // No history -> variants[0], no rotation label
  const none = pickInitialVariant(kbSlot, [], []);
  assert.equal(none.variant.id, 'm_05_kb_halo');
  assert.equal(none.rotatedFromLabel, null);

  // After Halo -> rotates to Bottoms-Up Hold
  const s1 = { id: 'r1', started_at: '2026-12-20T10:00:00Z', ended_at: '2026-12-20T10:30:00Z' };
  const s2 = { id: 'r2', started_at: '2026-12-24T10:00:00Z', ended_at: '2026-12-24T10:30:00Z' };
  const s3 = { id: 'r3', started_at: '2026-12-27T10:00:00Z', ended_at: '2026-12-27T10:30:00Z' };

  const afterHalo = pickInitialVariant(kbSlot, [s1], [
    { session_id: 'r1', exercise_id: 'm_05_kb_halo', is_warmup: 0, created_at: s1.ended_at }
  ]);
  assert.equal(afterHalo.variant.id, 'm_05b_kb_bottoms_up_hold');
  assert.equal(afterHalo.rotatedFromLabel, 'Halo 6 kg');

  // After Bottoms-Up Hold -> rotates back to Halo
  const afterBuh = pickInitialVariant(kbSlot, [s1, s2], [
    { session_id: 'r1', exercise_id: 'm_05_kb_halo', is_warmup: 0, created_at: s1.ended_at },
    { session_id: 'r2', exercise_id: 'm_05b_kb_bottoms_up_hold', is_warmup: 0, created_at: s2.ended_at }
  ]);
  assert.equal(afterBuh.variant.id, 'm_05_kb_halo');
  assert.equal(afterBuh.rotatedFromLabel, 'Bottoms-Up Hold');

  // 3-variant rotation on #13: Pseudo-Planche -> L-Sit -> Corbeau -> Pseudo-Planche
  assert.equal(pickInitialVariant(skillSlot, [s1], [
    { session_id: 'r1', exercise_id: 'm_12b_pseudo_planche_lean', is_warmup: 0, created_at: s1.ended_at }
  ]).variant.id, 'm_12c_lsit');
  assert.equal(pickInitialVariant(skillSlot, [s1, s2], [
    { session_id: 'r1', exercise_id: 'm_12b_pseudo_planche_lean', is_warmup: 0, created_at: s1.ended_at },
    { session_id: 'r2', exercise_id: 'm_12c_lsit', is_warmup: 0, created_at: s2.ended_at }
  ]).variant.id, 'm_11b_crow_pose');
  assert.equal(pickInitialVariant(skillSlot, [s1, s2, s3], [
    { session_id: 'r1', exercise_id: 'm_12b_pseudo_planche_lean', is_warmup: 0, created_at: s1.ended_at },
    { session_id: 'r2', exercise_id: 'm_12c_lsit', is_warmup: 0, created_at: s2.ended_at },
    { session_id: 'r3', exercise_id: 'm_11b_crow_pose', is_warmup: 0, created_at: s3.ended_at }
  ]).variant.id, 'm_12b_pseudo_planche_lean');

  // Non-rotating gym slot stays on variants[0]
  const gymPick = pickInitialVariant(gymSlot, [s1], [
    { session_id: 'r1', exercise_id: 'a_flat_press', is_warmup: 0, created_at: s1.ended_at }
  ]);
  assert.equal(gymPick.variant.id, 'a_incline_press');
  assert.equal(gymPick.rotatedFromLabel, null);

  // mergeExerciseVariant carries full variant override fields
  const merged = mergeExerciseVariant(kbSlot, kbSlot.variants[1]);
  assert.equal(merged.id, 'm_05b_kb_bottoms_up_hold');
  assert.equal(merged.isTimed, true);
  assert.equal(merged.maxSec, 45);
});

test('perf tests (#5 TEST PERF) — fatigue-aware rotation, overload alerts, progression PR, summary & SVG sparklines', () => {
  const plans = cloneDefaultPlans();
  const testSlot = plans.M.exercises.find((e) => e.id === 'm_test_pushups_max');
  const now = new Date('2026-12-30T10:00:00Z').getTime();

  // 1. Fresh state rotates strictly: Pompes -> Chaise -> Planche -> Pompes
  const freshCtx = buildOverloadContext([], [], plans, now);
  const s1 = { id: 'pt1', name: 'Maison', started_at: new Date(now - 5 * 86400e3).toISOString(), ended_at: new Date(now - 5 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'M' }) };
  const s2 = { id: 'pt2', name: 'Maison', started_at: new Date(now - 2 * 86400e3).toISOString(), ended_at: new Date(now - 2 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'M' }) };
  assert.equal(pickInitialVariant(testSlot, [], [], freshCtx).variant.id, 'm_test_pushups_max');
  assert.equal(pickInitialVariant(testSlot, [s1], [{ session_id: 'pt1', exercise_id: 'm_test_pushups_max', is_warmup: 0, reps: 25, created_at: s1.ended_at }], freshCtx).variant.id, 'm_test_wall_sit_max');
  assert.equal(pickInitialVariant(testSlot, [s1, s2], [
    { session_id: 'pt1', exercise_id: 'm_test_pushups_max', is_warmup: 0, reps: 25, created_at: s1.ended_at },
    { session_id: 'pt2', exercise_id: 'm_test_wall_sit_max', is_warmup: 0, reps: 90, created_at: s2.ended_at }
  ], freshCtx).variant.id, 'm_test_plank_max');

  // 2. Fatigue-aware smart rotation: Gym Dips 18h ago -> skips Pompes max -> picks Chaise max
  const sGymShoulder = { id: 'gs1', name: 'Séance B', started_at: new Date(now - 19 * 3600e3).toISOString(), ended_at: new Date(now - 18 * 3600e3).toISOString(), notes: JSON.stringify({ plan: 'B' }) };
  const ctxShoulder = buildOverloadContext([sGymShoulder], [{ id: 'g1', session_id: 'gs1', exercise_id: 'b_assisted_dip', weight_kg: 20, reps: 10, is_warmup: 0, created_at: sGymShoulder.ended_at }], plans, now);
  const adapted = pickInitialVariant(testSlot, [], [], ctxShoulder);
  assert.equal(adapted.variant.id, 'm_test_wall_sit_max');
  assert.ok(adapted.adaptedReason && adapted.adaptedReason.includes('Pompes'));

  // 3. Overload alert when user manually forces Pompes max or #12b Push-ups after Dips (< 36h)
  const forcedAlert = computeExerciseOverloadAlert(ctxShoulder, 'm_test_pushups_max', findPlanExercise(plans, 'm_test_pushups_max'));
  assert.ok(forcedAlert);
  assert.equal(forcedAlert.suggestedVariantId, 'm_test_plank_max');
  assert.equal(forcedAlert.suggestSkip, true);

  const declineAlert = computeExerciseOverloadAlert(ctxShoulder, 'm_12e_decline_pushups', findPlanExercise(plans, 'm_12e_decline_pushups'));
  assert.ok(declineAlert);
  assert.equal(declineAlert.suggestedVariantId, 'm_12d_tempo_pushups');
  assert.equal(declineAlert.suggestSkip, true);

  // 3b. 3-variant rotation on #11 Core: Dead Bug -> Bird-Dog Hold -> Hollow Body -> Dead Bug
  const coreSlot = plans.M.exercises.find((e) => e.id === 'm_09c_dead_bug');
  assert.equal(pickInitialVariant(coreSlot, [s1], [{ session_id: 'pt1', exercise_id: 'm_09c_dead_bug', is_warmup: 0, reps: 10, created_at: s1.ended_at }]).variant.id, 'm_11b_bird_dog_hold');
  assert.equal(pickInitialVariant(coreSlot, [s1, s2], [
    { session_id: 'pt1', exercise_id: 'm_09c_dead_bug', is_warmup: 0, reps: 10, created_at: s1.ended_at },
    { session_id: 'pt2', exercise_id: 'm_11b_bird_dog_hold', is_warmup: 0, reps: 30, created_at: s2.ended_at }
  ]).variant.id, 'm_11c_hollow_body_hold');

  // 4. Both Pecs & Legs < 36h -> adapts to Planche max
  const sGymBoth = { id: 'gs2', name: 'Séance A', started_at: new Date(now - 19 * 3600e3).toISOString(), ended_at: new Date(now - 18 * 3600e3).toISOString(), notes: JSON.stringify({ plan: 'A' }) };
  const ctxBoth = buildOverloadContext([sGymBoth], [
    { id: 'gb1', session_id: 'gs2', exercise_id: 'a_incline_press', weight_kg: 50, reps: 10, is_warmup: 0, created_at: sGymBoth.ended_at },
    { id: 'gb2', session_id: 'gs2', exercise_id: 'a_leg_press', weight_kg: 120, reps: 10, is_warmup: 0, created_at: sGymBoth.ended_at }
  ], plans, now);
  assert.equal(pickInitialVariant(testSlot, [], [], ctxBoth).variant.id, 'm_test_plank_max');

  // 5. Progression PR advice + summary + SVG card HTML + anatomy mapping
  const testSets = [
    { id: 't1', session_id: 'pt1', exercise_id: 'm_test_pushups_max', set_number: 1, weight_kg: 0, reps: 30, is_warmup: 0, created_at: s1.ended_at },
    { id: 't2', session_id: 'pt2', exercise_id: 'm_test_pushups_max', set_number: 1, weight_kg: 0, reps: 34, is_warmup: 0, created_at: s2.ended_at },
    { id: 't3', session_id: 'pt2', exercise_id: 'm_test_wall_sit_max', set_number: 1, weight_kg: 0, reps: 125, is_warmup: 0, created_at: s2.ended_at }
  ];
  const adv = analyzeExerciseProgression([s1, s2], testSets, plans, 'm_test_pushups_max');
  assert.equal(adv.status, 'Test PR');
  assert.equal(adv.showBanner, false);
  assert.equal(adv.prevBest, 34);
  assert.ok(adv.reason.includes('40 reps'));

  const sum = computePerformanceTestsSummary([s1, s2], testSets);
  assert.equal(sum.testedCount, 2);
  assert.equal(sum.goldCount, 1);
  const pushups = sum.tests.find((t) => t.id === 'm_test_pushups_max');
  assert.equal(pushups.pr, 34);
  assert.equal(pushups.delta, 4);
  assert.equal(pushups.tier, 'silver');
  const wallSit = sum.tests.find((t) => t.id === 'm_test_wall_sit_max');
  assert.equal(wallSit.tier, 'gold');

  const html = buildPerformanceTestsHtml(sum);
  assert.ok(html.includes('data-open-perf-exo="m_test_pushups_max"') && html.includes('<svg') && html.includes('2m05'));

  const an = computeAnatomyMapData([s2], [
    ...testSets,
    { id: 't4', session_id: 'pt2', exercise_id: 'm_07b_bulgarian_split_squat', set_number: 1, weight_kg: 6, reps: 10, is_warmup: 0, created_at: s2.ended_at },
    { id: 't5', session_id: 'pt2', exercise_id: 'm_10b_hamstring_walkout', set_number: 1, weight_kg: 0, reps: 8, is_warmup: 0, created_at: s2.ended_at },
    { id: 't6', session_id: 'pt2', exercise_id: 'm_11b_bird_dog_hold', set_number: 1, weight_kg: 0, reps: 30, is_warmup: 0, created_at: s2.ended_at },
    { id: 't7', session_id: 'pt2', exercise_id: 'm_11c_hollow_body_hold', set_number: 1, weight_kg: 0, reps: 30, is_warmup: 0, created_at: s2.ended_at },
    { id: 't8', session_id: 'pt2', exercise_id: 'm_12d_tempo_pushups', set_number: 1, weight_kg: 0, reps: 10, is_warmup: 0, created_at: s2.ended_at }
  ], plans, { period: 'all', scope: 'all', nowMs: now });
  assert.ok(an.byId.chest.volumeSets >= 2 && an.byId.triceps.volumeSets >= 1.4 && an.byId.hamstrings.volumeSets >= 1.3 && an.byId.core.volumeSets >= 2.5);
});

test('plans.js — safety guardrails flags (noProgress, fixedWeight, maxSec)', () => {
  const plans = cloneDefaultPlans();
  const halo = findPlanExercise(plans, 'm_05_kb_halo');
  const stretch = findPlanExercise(plans, 'm_15_child_pose');
  const sidePlank = findPlanExercise(plans, 'a_side_plank');
  const deadHang = findPlanExercise(plans, 'b_dead_hang');

  assert.equal(halo.fixedWeight, true);
  assert.equal(stretch.noProgress, true);
  assert.equal(sidePlank.maxSec, 45);
  assert.equal(deadHang.maxSec, 60);
});

/* ═══════════════════════════════════════════════
   2. SPORTS SCIENCE ENGINE
   ═══════════════════════════════════════════════ */
test('engine.js — normalized session deltaPct ignores skipped options & Single Leg switch', () => {
  const plans = cloneDefaultPlans();
  const baseDate = new Date('2026-11-01T10:00:00Z').getTime();
  const sessions = [
    { id: 's1', name: 'Séance A', started_at: new Date(baseDate).toISOString(), duration_seconds: 3600, notes: JSON.stringify({ plan: 'A', options: true }) },
    { id: 's2', name: 'Séance A', started_at: new Date(baseDate + 7 * 86400e3).toISOString(), duration_seconds: 3000, notes: JSON.stringify({ plan: 'A', options: false }) }
  ];
  const sets = [
    // Session 1: Incline Press 50x10 (x3) + Leg Press 120x12 (x3) + Optional Preacher Curl 25x12 (x3)
    { id: '1', session_id: 's1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '2', session_id: 's1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '3', session_id: 's1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '4', session_id: 's1', exercise_id: 'a_leg_press', set_number: 1, weight_kg: 120, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '5', session_id: 's1', exercise_id: 'a_leg_curl_opt', set_number: 1, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '6', session_id: 's1', exercise_id: 'a_leg_curl_opt', set_number: 2, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    // Session 2: Incline Press improved to 52.5x10 (x3), switched to Single Leg Press 60x12, skipped Leg Curl Option
    { id: '7', session_id: 's2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 52.5, reps: 10, is_warmup: 0, created_at: sessions[1].started_at },
    { id: '8', session_id: 's2', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 52.5, reps: 10, is_warmup: 0, created_at: sessions[1].started_at },
    { id: '9', session_id: 's2', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 52.5, reps: 10, is_warmup: 0, created_at: sessions[1].started_at },
    { id: '10', session_id: 's2', exercise_id: 'a_leg_press_single', set_number: 1, weight_kg: 60, reps: 12, is_warmup: 0, created_at: sessions[1].started_at }
  ];

  const { insights } = computeChronologicalSessionInsights(plans, sessions, sets);
  const s2Info = insights.get('s2');
  assert.ok(s2Info.deltaPct !== null && s2Info.deltaPct > 0, `Expected positive deltaPct on improved common exercise, got ${s2Info.deltaPct}`);
});

test('engine.js — 14-day A↔B cadence does NOT trigger reprise when B was done 7 days ago', () => {
  const plans = cloneDefaultPlans();
  const now = Date.now();
  const sessions = [
    { id: 'sa1', name: 'Séance A', started_at: new Date(now - 14 * 86400e3).toISOString(), duration_seconds: 3000, notes: JSON.stringify({ plan: 'A' }) },
    { id: 'sb1', name: 'Séance B', started_at: new Date(now - 7 * 86400e3).toISOString(), duration_seconds: 3000, notes: JSON.stringify({ plan: 'B' }) }
  ];
  const sets = [
    { id: '1', session_id: 'sa1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '2', session_id: 'sa1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '3', session_id: 'sa1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sessions[0].started_at },
    { id: '4', session_id: 'sb1', exercise_id: 'b_hip_thrust_opt', set_number: 1, weight_kg: 80, reps: 12, is_warmup: 0, created_at: sessions[1].started_at }
  ];

  const advice = analyzeExerciseProgression(sessions, sets, plans, 'a_incline_press');
  assert.notEqual(advice.status, 'Reprise douce', 'Normal 1x/week A/B alternation must not trigger reprise');
  assert.equal(advice.status, 'Prêt à monter');
  assert.equal(advice.suggestedReps, 10, 'Reps should reset to repMin when weight increases');
  assert.ok(advice.suggestedWeight > 50, 'Weight should increase above 50 kg');
});

test('engine.js — drop-set does NOT satisfy allHitMax and exoFeel pain freezes weight', () => {
  const plans = cloneDefaultPlans();
  const now = Date.now();
  const ex = findPlanExercise(plans, 'a_incline_press');

  // Drop set: 50x12, 50x12, 45x12
  const sDrop = [{ id: 'sd1', name: 'Séance A', started_at: new Date(now - 3 * 86400e3).toISOString(), duration_seconds: 3000, notes: JSON.stringify({ plan: 'A' }) }];
  const dropSets = [
    { id: '1', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: '2', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: '3', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at }
  ];
  const dropAdvice = analyzeExerciseProgression(sDrop, dropSets, plans, 'a_incline_press', ex);
  assert.notEqual(dropAdvice.status, 'Prêt à monter', 'Drop-set must not trigger load increase');

  // Bonus "+ Série" set: 50x12, 50x12, 50x12, 50x9 (4th extra set!) MUST still trigger "Prêt à monter"
  const bonusSets = [
    { id: 'b1', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'b2', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'b3', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'b4', session_id: 'sd1', exercise_id: 'a_incline_press', set_number: 4, weight_kg: 50, reps: 9, is_warmup: 0, created_at: sDrop[0].started_at }
  ];
  const bonusAdvice = analyzeExerciseProgression(sDrop, bonusSets, plans, 'a_incline_press', ex);
  assert.equal(bonusAdvice.status, 'Prêt à monter', 'Extra "+ Série" volume must not punish progression detection');

  // Assisted "+ Série" (3x10 + 4th bonus set at 7 reps) -> ready to reduce counterweight
  const dipEx = findPlanExercise(plans, 'b_assisted_dip');
  const dipBonusSets = [
    { id: 'db1', session_id: 'sd1', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 20, reps: 10, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'db2', session_id: 'sd1', exercise_id: 'b_assisted_dip', set_number: 2, weight_kg: 20, reps: 10, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'db3', session_id: 'sd1', exercise_id: 'b_assisted_dip', set_number: 3, weight_kg: 20, reps: 10, is_warmup: 0, created_at: sDrop[0].started_at },
    { id: 'db4', session_id: 'sd1', exercise_id: 'b_assisted_dip', set_number: 4, weight_kg: 20, reps: 7, is_warmup: 0, created_at: sDrop[0].started_at }
  ];
  const dipBonusAdvice = analyzeExerciseProgression(sDrop, dipBonusSets, plans, 'b_assisted_dip', dipEx);
  assert.equal(dipBonusAdvice.status, 'Prêt à monter', 'Assisted extra set must not block progression');

  // getSetTonnage includes assisted exercises using effective bodyweight (BW - counterweight in kg or lbs)
  setUserBodyweightKg(90);
  const dipKg = { ...dipEx, weightUnit: 'kg' };
  assert.equal(getSetTonnage({ weight_kg: 20, reps: 10, is_warmup: 0 }, dipKg), 700);
  assert.equal(getSetTonnage({ weight_kg: 0, reps: 10, is_warmup: 0 }, dipKg), 900);
  assert.equal(getSetTonnage({ weight_kg: 95, reps: 10, is_warmup: 0 }, dipKg), 0);
  assert.equal(getSetTonnage({ weight_kg: 20, reps: 10, is_warmup: 1 }, dipKg), 0);
  // Default b_assisted_dip is lbs: 20 lbs = 9.07 kg -> 80.9 kg effective -> 809 kg tonnage
  assert.equal(getSetTonnage({ weight_kg: 20, reps: 10, is_warmup: 0 }, dipEx), 809);
  assert.equal(getSetTonnage({ weight_kg: 210, reps: 10, is_warmup: 0 }, dipEx), 0);

  // Pain feel on clean 50x12x3
  const sPain = [{
    id: 'sp1', name: 'Séance A', started_at: new Date(now - 3 * 86400e3).toISOString(), duration_seconds: 3000,
    notes: JSON.stringify({ plan: 'A', exoFeel: { a_incline_press: 'pain' } })
  }];
  const cleanSets = [
    { id: '1', session_id: 'sp1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sPain[0].started_at },
    { id: '2', session_id: 'sp1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sPain[0].started_at },
    { id: '3', session_id: 'sp1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 12, is_warmup: 0, created_at: sPain[0].started_at }
  ];
  const painAdvice = analyzeExerciseProgression(sPain, cleanSets, plans, 'a_incline_press', ex);
  assert.equal(painAdvice.status, 'Vigilance');
  assert.equal(painAdvice.badgeType, 'warn');
  assert.ok(painAdvice.suggestedWeight < 50, 'Pain feel must recommend lighter weight');
});

test('engine.js — noProgress, fixedWeight, maxSec, and assisted deload', () => {
  const plans = cloneDefaultPlans();
  const now = Date.now();
  const s1 = { id: 'm1', name: 'Maison', started_at: new Date(now - 2 * 86400e3).toISOString(), duration_seconds: 1200, notes: JSON.stringify({ plan: 'M' }) };

  // noProgress stretch
  const stAdvice = analyzeExerciseProgression(
    [s1],
    [{ id: '1', session_id: 'm1', exercise_id: 'm_15_child_pose', set_number: 1, weight_kg: 0, reps: 60, is_warmup: 0, created_at: s1.started_at }],
    plans,
    'm_15_child_pose'
  );
  assert.equal(stAdvice.showBanner, false);
  assert.equal(stAdvice.status, 'Mobilité');

  // fixedWeight KB Halo (6 kg)
  const kbAdvice = analyzeExerciseProgression(
    [s1],
    [
      { id: '2', session_id: 'm1', exercise_id: 'm_05_kb_halo', set_number: 1, weight_kg: 6, reps: 6, is_warmup: 0, created_at: s1.started_at },
      { id: '3', session_id: 'm1', exercise_id: 'm_05_kb_halo', set_number: 2, weight_kg: 6, reps: 6, is_warmup: 0, created_at: s1.started_at }
    ],
    plans,
    'm_05_kb_halo'
  );
  assert.equal(kbAdvice.showBanner, false);
  assert.equal(kbAdvice.suggestedWeight, 6);

  // maxSec Side Plank (cap 45s)
  const spAdvice = analyzeExerciseProgression(
    [s1],
    [
      { id: '4', session_id: 'm1', exercise_id: 'a_side_plank', set_number: 1, weight_kg: 0, reps: 45, is_warmup: 0, created_at: s1.started_at },
      { id: '5', session_id: 'm1', exercise_id: 'a_side_plank', set_number: 2, weight_kg: 0, reps: 45, is_warmup: 0, created_at: s1.started_at },
      { id: '6', session_id: 'm1', exercise_id: 'a_side_plank', set_number: 3, weight_kg: 0, reps: 45, is_warmup: 0, created_at: s1.started_at }
    ],
    plans,
    'a_side_plank'
  );
  assert.equal(spAdvice.status, 'Plafond atteint');
  assert.equal(spAdvice.showBanner, false);

  // isAssisted deload when assistance rises over 3 sessions (e.g. 20 -> 28 -> 35 kg)
  const bSessions = [0, 1, 2].map((i) => ({
    id: 'bd' + i,
    name: 'Séance B',
    started_at: new Date(now - (20 - i * 7) * 86400e3).toISOString(),
    duration_seconds: 3000,
    notes: JSON.stringify({ plan: 'B' })
  }));
  const bSets = [
    { id: 'd1', session_id: 'bd0', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 20, reps: 10, is_warmup: 0, created_at: bSessions[0].started_at },
    { id: 'd2', session_id: 'bd1', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 28, reps: 8, is_warmup: 0, created_at: bSessions[1].started_at },
    { id: 'd3', session_id: 'bd2', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 35, reps: 7, is_warmup: 0, created_at: bSessions[2].started_at }
  ];
  const dipAdvice = analyzeExerciseProgression(bSessions, bSets, plans, 'b_assisted_dip');
  assert.equal(dipAdvice.status, 'Fatigue / Deload');
  assert.equal(dipAdvice.badgeType, 'warn');
});

test('engine.js — weekly goals calibrated for 1-2x/wk & cardio status & buckets', () => {
  const plans = cloneDefaultPlans();
  const now = new Date();
  const s1 = { id: 'w1', name: 'Séance A', started_at: now.toISOString(), duration_seconds: 3600, notes: JSON.stringify({ plan: 'A' }) };
  const s2 = { id: 'w2', name: 'Maison', started_at: now.toISOString(), duration_seconds: 1200, notes: JSON.stringify({ plan: 'M' }) };
  const sets = [
    { id: 'c1', session_id: 'w1', exercise_id: 'a_cardio_stairs_opt', set_number: 1, weight_kg: 110, reps: 12, is_warmup: 0, created_at: s1.started_at }
  ];

  const goals = computeWeeklyGoals([s1, s2], sets, plans, now);
  assert.equal(goals.gymFloor, 1);
  assert.equal(goals.maisonFloor, 1);
  assert.equal(goals.cardioFloor, 10);
  assert.equal(goals.gymCount, 1);
  assert.equal(goals.maisonCount, 1);
  assert.equal(goals.cardioQualified, true);

  const cardio = computeCardioStatus([s1], sets, plans, now.getTime());
  assert.equal(cardio.status, 'ok');
  assert.equal(cardio.lastCardioMin, 12);

  const buckets = computeTimeSeriesBuckets([s1, s2], sets, plans, { granularity: 'week', scope: 'all', nowMs: now.getTime() });
  assert.equal(buckets.length, 12);
  assert.equal(buckets[buckets.length - 1].sessions, 2);

  const weekdays = computeWeekdayDistribution([s1, s2], 'all');
  assert.equal(weekdays.length, 7);
  assert.equal(weekdays.reduce((a, d) => a + d.count, 0), 2);
});

test('engine.js — overload & frequency alerts (épaule droite, L5-S1, poignets, coudes, volume 7j)', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2026-12-27T10:00:00Z').getTime();

  // Case 1: Séance B done 18h ago with Assisted Dips & Hip Thrust + Hammer Curl
  const sB = {
    id: 'ov_b',
    name: 'Séance B',
    started_at: new Date(now - 19 * 3600e3).toISOString(),
    ended_at: new Date(now - 18 * 3600e3).toISOString(),
    duration_seconds: 3600,
    notes: JSON.stringify({ plan: 'B' })
  };
  const bSets = [
    { id: 'ov1', session_id: 'ov_b', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 20, reps: 10, is_warmup: 0, created_at: sB.ended_at },
    { id: 'ov2', session_id: 'ov_b', exercise_id: 'b_hip_thrust_opt', set_number: 1, weight_kg: 90, reps: 12, is_warmup: 0, created_at: sB.ended_at },
    { id: 'ov3', session_id: 'ov_b', exercise_id: 'a_hammer_curl', set_number: 1, weight_kg: 14, reps: 12, is_warmup: 0, created_at: sB.ended_at }
  ];

  const ctx1 = buildOverloadContext([sB], bSets, plans, now);

  // Maison Crow Pose / Pseudo-Planche Lean (< 24h after Dips) -> danger + suggestSkip
  const pplAlert = computeExerciseOverloadAlert(ctx1, 'm_12b_pseudo_planche_lean', findPlanExercise(plans, 'm_12b_pseudo_planche_lean'));
  assert.ok(pplAlert);
  assert.equal(pplAlert.severity, 'danger');
  assert.equal(pplAlert.suggestSkip, true);

  // Leg Press (< 24h after Hip Thrust) -> danger + suggests Single Leg Press
  const lpAlert = computeExerciseOverloadAlert(ctx1, 'a_leg_press', findPlanExercise(plans, 'a_leg_press'));
  assert.ok(lpAlert);
  assert.equal(lpAlert.severity, 'danger');
  assert.equal(lpAlert.suggestedVariantId, 'a_leg_press_single');

  // Zottman Curl (< 36h after Hammer Curl) -> warn + suggests Cable Biceps Curl
  const zAlert = computeExerciseOverloadAlert(ctx1, 'b_zottman_curl', findPlanExercise(plans, 'b_zottman_curl'));
  assert.ok(zAlert);
  assert.equal(zAlert.severity, 'warn');
  assert.equal(zAlert.suggestedVariantId, 'b_cable_biceps_curl');

  // Mobility decompression stretch (#15 Child Pose) -> NEVER warns
  const stretchAlert = computeExerciseOverloadAlert(ctx1, 'm_15_child_pose', findPlanExercise(plans, 'm_15_child_pose'));
  assert.equal(stretchAlert, null);

  // Idle cross-session alerts
  const gymIdle = computeCrossSessionRecoveryAlert(ctx1, 'gym');
  assert.ok(gymIdle && gymIdle.severity === 'danger');
  const maisonIdle = computeCrossSessionRecoveryAlert(ctx1, 'maison');
  assert.ok(maisonIdle && maisonIdle.title.includes('Rush'));

  // Case 2: Recent shoulder pain 4 days ago -> Dips recommends Convergente neutre
  const sPain = {
    id: 'ov_pain',
    name: 'Séance A',
    started_at: new Date(now - 4 * 86400e3).toISOString(),
    ended_at: new Date(now - 4 * 86400e3).toISOString(),
    duration_seconds: 3000,
    notes: JSON.stringify({ plan: 'A', exoFeel: { a_incline_press: 'pain' } })
  };
  const ctxPain = buildOverloadContext([sPain], [], plans, now);
  const dipPainAlert = computeExerciseOverloadAlert(ctxPain, 'b_assisted_dip', findPlanExercise(plans, 'b_assisted_dip'));
  assert.ok(dipPainAlert);
  assert.equal(dipPainAlert.severity, 'danger');
  assert.equal(dipPainAlert.suggestedVariantId, 'b_neutral_chest_press');

  // Case 3: Normal well-spaced schedule (5 days ago) -> NO false alerts!
  const sNormal = {
    id: 'ov_ok',
    name: 'Séance A',
    started_at: new Date(now - 5 * 86400e3).toISOString(),
    ended_at: new Date(now - 5 * 86400e3).toISOString(),
    duration_seconds: 3000,
    notes: JSON.stringify({ plan: 'A' })
  };
  const okSets = [
    { id: 'ok1', session_id: 'ov_ok', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sNormal.ended_at },
    { id: 'ok2', session_id: 'ov_ok', exercise_id: 'a_leg_press', set_number: 1, weight_kg: 120, reps: 12, is_warmup: 0, created_at: sNormal.ended_at }
  ];
  const ctxOk = buildOverloadContext([sNormal], okSets, plans, now);
  assert.equal(computeExerciseOverloadAlert(ctxOk, 'b_assisted_dip', findPlanExercise(plans, 'b_assisted_dip')), null);
  assert.equal(computeExerciseOverloadAlert(ctxOk, 'm_12b_pseudo_planche_lean', findPlanExercise(plans, 'm_12b_pseudo_planche_lean')), null);
  assert.equal(computeCrossSessionRecoveryAlert(ctxOk, 'gym'), null);
  assert.equal(computeCrossSessionRecoveryAlert(ctxOk, 'maison'), null);
});

test('engine.js — computeMonthlyReport aggregates attendance, top progressions, cardio efficiency, pain & text', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2026-12-27T12:00:00Z');
  const sessions = [
    // Baseline in Nov 2026
    { id: 'm_nov', name: 'Séance A', started_at: '2026-11-24T10:00:00Z', duration_seconds: 3000, notes: JSON.stringify({ plan: 'A', sauna: true }) },
    // Dec 2026: A, B, M
    { id: 'm_d1', name: 'Séance A', started_at: '2026-12-05T10:00:00Z', duration_seconds: 3600, notes: JSON.stringify({ plan: 'A', sauna: true, cardioBpm: { 'a_cardio_stairs_opt:1': 125 } }) },
    { id: 'm_d2', name: 'Séance B', started_at: '2026-12-12T10:00:00Z', duration_seconds: 3300, notes: JSON.stringify({ plan: 'B', sauna: false, exoFeel: { b_assisted_dip: 'pain' } }) },
    { id: 'm_d3', name: 'Maison', started_at: '2026-12-19T10:00:00Z', duration_seconds: 1500, notes: JSON.stringify({ plan: 'M' }) }
  ];
  const sets = [
    { id: 'ms1', session_id: 'm_nov', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: '2026-11-24T10:10:00Z' },
    { id: 'ms2', session_id: 'm_d1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 55, reps: 10, is_warmup: 0, created_at: '2026-12-05T10:10:00Z' },
    { id: 'ms3', session_id: 'm_d1', exercise_id: 'a_cardio_stairs_opt', set_number: 1, weight_kg: 125, reps: 12, is_warmup: 0, created_at: '2026-12-05T10:50:00Z' },
    { id: 'ms4', session_id: 'm_d2', exercise_id: 'b_assisted_dip', set_number: 1, weight_kg: 20, reps: 10, is_warmup: 0, created_at: '2026-12-12T10:15:00Z' },
    { id: 'ms5', session_id: 'm_d3', exercise_id: 'm_09b_glute_bridge', set_number: 1, weight_kg: 0, reps: 15, is_warmup: 0, created_at: '2026-12-19T10:15:00Z' }
  ];

  const rep = computeMonthlyReport(sessions, sets, plans, 2026, 11, now); // Dec = 11
  assert.equal(rep.monthLabel, 'Décembre 2026');
  assert.equal(rep.current.totalSessions, 3);
  assert.equal(rep.current.countA, 1);
  assert.equal(rep.current.countB, 1);
  assert.equal(rep.current.countM, 1);
  assert.equal(rep.current.cardioTotalMin, 12);
  assert.equal(rep.current.avgEfficiency, 1);
  assert.equal(rep.deltas.sessions, 2);
  assert.equal(rep.topProgressions.length, 1);
  assert.equal(rep.topProgressions[0].exerciseId, 'a_incline_press');
  assert.ok(rep.topProgressions[0].deltaPct > 0);
  assert.equal(rep.painSummary.length, 1);
  assert.ok(rep.tips.some((t) => t.includes('Vigilance articulaire')));

  const txt = formatMonthlyReportText(rep);
  assert.ok(txt.includes('Décembre 2026') && txt.includes('1 W/bpm'));
});

test('engine.js — Chantier A & C: pain auto-clear, band/carry feel, local calendar days, Longevity & Symmetry', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2026-12-27T18:00:00Z').getTime();

  // Yesterday 20:00 -> today 18:00 must be 1 local calendar day (not 0)
  const yestEvening = new Date(2026, 11, 26, 20, 0, 0).toISOString();
  const todayAfternoon = new Date(2026, 11, 27, 18, 0, 0).getTime();
  assert.equal(getLocalCalendarDaysBetween(yestEvening, todayAfternoon), 1);

  // Pain 6 days ago on a_incline_press followed by clean session 2 days ago -> recentPain auto-clears!
  const sOldPain = {
    id: 'p_old', name: 'Séance A', started_at: new Date(now - 6 * 86400e3).toISOString(), ended_at: new Date(now - 6 * 86400e3).toISOString(),
    duration_seconds: 3000, notes: JSON.stringify({ plan: 'A', exoFeel: { a_incline_press: 'pain' } })
  };
  const sNewClean = {
    id: 'p_clean', name: 'Séance A', started_at: new Date(now - 2 * 86400e3).toISOString(), ended_at: new Date(now - 2 * 86400e3).toISOString(),
    duration_seconds: 3000, notes: JSON.stringify({ plan: 'A' })
  };
  const setsClear = [
    { id: 'pc1', session_id: 'p_old', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sOldPain.ended_at },
    { id: 'pc2', session_id: 'p_clean', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sNewClean.ended_at }
  ];
  const ctxClear = buildOverloadContext([sOldPain, sNewClean], setsClear, plans, now);
  assert.equal(ctxClear.shoulderHigh.recentPain, null, 'Pain alert must clear after a newer clean session');

  // Band pain on b_ext_rot_opt freezes progression
  const sBandPain = {
    id: 'bp_1', name: 'Séance B', started_at: new Date(now - 3 * 86400e3).toISOString(),
    duration_seconds: 3000, notes: JSON.stringify({ plan: 'B', exoFeel: { b_ext_rot_opt: 'pain' } })
  };
  const bpSets = [
    { id: 'b1', session_id: 'bp_1', exercise_id: 'b_ext_rot_opt', set_number: 1, weight_kg: 2, reps: 15, is_warmup: 0, created_at: sBandPain.started_at },
    { id: 'b2', session_id: 'bp_1', exercise_id: 'b_ext_rot_opt', set_number: 2, weight_kg: 2, reps: 15, is_warmup: 0, created_at: sBandPain.started_at }
  ];
  const bandAdvice = analyzeExerciseProgression([sBandPain], bpSets, plans, 'b_ext_rot_opt');
  assert.equal(bandAdvice.status, 'Vigilance');
  assert.equal(bandAdvice.suggestedWeight, 1);

  // Longevity Passport evaluation
  const snap = evaluateLongevitySnapshot({
    date: '2026-12-27T10:00:00Z',
    values: { dead_hang_sec: 62, carry_pct_bw: 30, srt_score: 7 }
  }, 90);
  assert.equal(snap.measuredCount, 3);
  assert.equal(snap.greenCount, 2);
  assert.equal(snap.goldCount, 1);

  // L/R Symmetry summary
  const sym = computeSymmetrySummary([
    { id: 'sy1', started_at: new Date(now - 5 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'A', exoSym: { a_side_plank: 'r_weak', a_pallof_press: 'eq' } }) },
    { id: 'sy2', started_at: new Date(now - 1 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'A', exoSym: { a_side_plank: 'eq' } }) }
  ], plans, 90, now);
  assert.equal(sym.totalTagged, 3);
  assert.equal(sym.balancedCount, 2);
  assert.equal(sym.rightWeakCount, 1);
  assert.equal(sym.balancedPct, 67);
});

test('ble-hr.js — GATT 0x2A37 parser (8-bit/16-bit), HR zones & aerobic decoupling', () => {
  // 8-bit packet: flags=0x00, bpm=134
  const buf8 = new ArrayBuffer(2);
  const dv8 = new DataView(buf8);
  dv8.setUint8(0, 0x00);
  dv8.setUint8(1, 134);
  assert.equal(parseHeartRateMeasurement(dv8), 134);

  // 16-bit packet: flags=0x01, bpm=162 (little endian)
  const buf16 = new ArrayBuffer(3);
  const dv16 = new DataView(buf16);
  dv16.setUint8(0, 0x01);
  dv16.setUint16(1, 162, true);
  assert.equal(parseHeartRateMeasurement(dv16), 162);

  // Out-of-range BPM rejected
  dv8.setUint8(1, 12);
  assert.equal(parseHeartRateMeasurement(dv8), null);
  dv8.setUint8(1, 250);
  assert.equal(parseHeartRateMeasurement(dv8), null);

  // Zone 2 check (185 max HR -> Z2 is 111..138 bpm)
  assert.equal(getHeartRateZone(130, 185).zone, 2);
  assert.equal(getHeartRateZone(130, 185).isZone2, true);
  assert.equal(getHeartRateZone(165, 185).zone, 4);

  // Session metrics & decoupling drift (10 samples over 90s: first half 130, second half 136.5 -> +5%)
  const t0 = 1000000;
  const samples = [
    ...Array.from({ length: 5 }, (_, i) => ({ ts: t0 + i * 10000, bpm: 130 })),
    ...Array.from({ length: 5 }, (_, i) => ({ ts: t0 + (i + 5) * 10000, bpm: 137 }))
  ];
  const m = computeHrSessionMetrics(samples, 185);
  assert.equal(m.currentBpm, 137);
  assert.equal(m.minBpm, 130);
  assert.equal(m.maxBpm, 137);
  assert.equal(m.avgBpm, 134);
  assert.equal(m.zone2Pct, 100);
  assert.ok(m.decouplingPct > 4 && m.decouplingPct < 6, `Expected ~5.4% drift, got ${m.decouplingPct}`);
});

test('engine.js + charts.js — computeAnatomyMapData & buildAnatomyBodySvg (volume & freshness)', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2026-12-29T10:00:00Z').getTime();
  const sRecent = {
    id: 'an_1', name: 'Séance A',
    started_at: new Date(now - 13 * 3600e3).toISOString(),
    ended_at: new Date(now - 12 * 3600e3).toISOString(),
    duration_seconds: 3600, notes: JSON.stringify({ plan: 'A' })
  };
  const sMid = {
    id: 'an_2', name: 'Séance B',
    started_at: new Date(now - 37 * 3600e3).toISOString(),
    ended_at: new Date(now - 36 * 3600e3).toISOString(),
    duration_seconds: 3600, notes: JSON.stringify({ plan: 'B' })
  };
  const sets = [
    { id: 'as1', session_id: 'an_1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sRecent.ended_at },
    { id: 'as2', session_id: 'an_1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sRecent.ended_at },
    { id: 'as3', session_id: 'an_2', exercise_id: 'b_calf_raise_opt', set_number: 1, weight_kg: 40, reps: 15, is_warmup: 0, created_at: sMid.ended_at },
    { id: 'as4', session_id: 'an_2', exercise_id: 'm_12c_lsit', set_number: 1, weight_kg: 0, reps: 12, is_warmup: 0, created_at: sMid.ended_at },
    { id: 'as5', session_id: 'an_2', exercise_id: 'm_09c_dead_bug', set_number: 1, weight_kg: 0, reps: 10, is_warmup: 0, created_at: sMid.ended_at },
    { id: 'as6', session_id: 'an_2', exercise_id: 'm_05b_kb_bottoms_up_hold', set_number: 1, weight_kg: 6, reps: 25, is_warmup: 0, created_at: sMid.ended_at }
  ];

  const data = computeAnatomyMapData([sRecent, sMid], sets, plans, { period: 'all', scope: 'all', nowMs: now });
  assert.equal(data.byId.chest.volumeSets, 2);
  assert.equal(data.byId.chest.freshness, 'fatigued');
  assert.equal(data.byId.shoulders.freshness, 'fatigued');
  assert.ok(data.byId.shoulders.volumeSets >= 2.8);
  assert.ok(data.byId.forearms.volumeSets >= 1.2);
  assert.equal(data.byId.calves.volumeSets, 1);
  assert.equal(data.byId.calves.freshness, 'recovering');
  assert.equal(data.byId.core.volumeSets, 2.4);
  assert.equal(data.byId.core.freshness, 'recovering');
  assert.equal(data.byId.quads.volumeSets, 1);
  assert.equal(data.byId.quads.freshness, 'recovering');
  assert.equal(data.joints.rightShoulder.status, 'fatigued');

  const svgVol = buildAnatomyBodySvg(data, 'volume', 'chest');
  assert.ok(svgVol.includes('<svg') && svgVol.includes('data-muscle-region="chest"') && svgVol.includes('L5-S1'));
  const svgFresh = buildAnatomyBodySvg(data, 'freshness', null);
  assert.ok(svgFresh.includes('rgba(239, 68, 68, 0.82)') && svgFresh.includes('rgba(245, 158, 11, 0.78)'));
});

/* ═══════════════════════════════════════════════
   3. AUDIO & TIMED SEQUENCES
   ═══════════════════════════════════════════════ */
test('audio.js — buildTimedSteps & advanceTimedStateForElapsed', () => {
  const steps = buildTimedSteps({
    name: 'Chevalier servant',
    perSide: true,
    phases: [
      { label: 'Neutre', sec: 30 },
      { label: 'Rétroversion', sec: 30 }
    ]
  }, 0, 60);
  // prep (3s) + side1 Neutre (30s) + side1 Rétro (30s) + switch (6s) + side2 Neutre (30s) + side2 Rétro (30s) = 6 steps
  assert.equal(steps.length, 6);
  assert.equal(steps[0].kind, 'prep');
  assert.equal(steps[1].badge, 'JAMBE 1 · NEUTRE');
  assert.equal(steps[3].kind, 'switch');
  assert.equal(steps[4].badge, 'JAMBE 2 · NEUTRE');

  const start = 100000;
  const state = {
    steps,
    stepIndex: 0,
    phaseStartTime: start,
    phaseEndTime: start + steps[0].sec * 1000
  };
  const res = advanceTimedStateForElapsed(state, start + 5000);
  assert.equal(res.completed, false);
  assert.equal(state.stepIndex, 1);
  assert.equal(res.advanced, 1);

  const done = advanceTimedStateForElapsed(state, start + 300000);
  assert.equal(done.completed, true);
});

/* ═══════════════════════════════════════════════
   4. PURE SVG CHART BUILDERS
   ═══════════════════════════════════════════════ */
test('charts.js — SVG builders return valid markup for data and empty states', () => {
  const ring = buildRingTileHtml('Salle', 'cible 1–2', '1/2', 0.5, 'var(--ok)', false);
  assert.ok(ring.includes('<svg') && ring.includes('1/2'));

  assert.ok(buildDonutHtml(0, 0, 0).includes('Aucune séance'));
  const donut = buildDonutHtml(3, 2, 1);
  assert.ok(donut.includes('<svg') && donut.includes('>6<'));

  const wd = buildWeekdaysSvgHtml([
    { label: 'Lun', count: 2 }, { label: 'Mar', count: 0 }, { label: 'Mer', count: 1 },
    { label: 'Jeu', count: 0 }, { label: 'Ven', count: 1 }, { label: 'Sam', count: 0 }, { label: 'Dim', count: 0 }
  ]);
  assert.ok(wd.includes('<svg') && wd.includes('Lun'));

  assert.equal(buildMuscleRadarSvg({ poussee: 0 }), '');
  const radar = buildMuscleRadarSvg({ poussee: 6, tirage: 8, jambes: 5, bras: 3, epaules: 4, gainage: 2 });
  assert.ok(radar.includes('<svg') && radar.includes('<polygon'));
});

/* ═══════════════════════════════════════════════
   5. SYNC LOGIC (PENDING UPSERTS, LWW, TOMBSTONES)
   ═══════════════════════════════════════════════ */
test('sync.js — syncCloudState pushes offline edits, merges newer remote edits, honors tombstones', async () => {
  assert.equal(getEffectiveUserId('Florian!'), 'usr_florian_');
  assert.equal(getEffectiveUserId(''), 'anonymous_default');

  const posted = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    if (!opts.method || opts.method === 'GET') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sessions: [
            // Session edited locally (already exists remotely with older updatedAt)
            { id: 'sess_edit', name: 'Old Name', started_at: '2026-12-01T10:00:00Z', duration_seconds: 1800, notes: JSON.stringify({ plan: 'A', updatedAt: 1000 }) },
            // Session edited on another device (newer updatedAt)
            { id: 'sess_remote_win', name: 'Remote Updated', started_at: '2026-12-02T10:00:00Z', duration_seconds: 2400, notes: JSON.stringify({ plan: 'B', updatedAt: 5000 }) },
            // Session deleted on another device (tombstoned in remote planConfig)
            { id: 'sess_deleted', name: 'Zombie', started_at: '2026-12-03T10:00:00Z', duration_seconds: 1200, notes: JSON.stringify({ plan: 'M' }) }
          ],
          sets: [
            { id: 'st_rw', session_id: 'sess_remote_win', exercise_id: 'b_leg_curl', set_number: 1, weight_kg: 45, reps: 12, is_warmup: 0, created_at: '2026-12-02T10:15:00Z' },
            { id: 'st_z', session_id: 'sess_deleted', exercise_id: 'm_01_pull_apart', set_number: 1, weight_kg: 1, reps: 15, is_warmup: 0, created_at: '2026-12-03T10:15:00Z' }
          ],
          planConfig: {
            v: 2,
            plans: cloneDefaultPlans(),
            deletedTombstones: ['sess_deleted'],
            updatedAt: 2000
          }
        })
      };
    }
    if (opts.method === 'POST') {
      posted.push(JSON.parse(opts.body));
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
    return { ok: true, status: 200, json: async () => ({ success: true }) };
  };

  try {
    const merged = await syncCloudState('usr_florian', {
      plans: cloneDefaultPlans(),
      sessions: [
        { id: 'sess_edit', name: 'Local Edited Name', started_at: '2026-12-01T10:00:00Z', duration_seconds: 1900, notes: JSON.stringify({ plan: 'A', updatedAt: 9000 }) },
        { id: 'sess_remote_win', name: 'Local Stale Name', started_at: '2026-12-02T10:00:00Z', duration_seconds: 2400, notes: JSON.stringify({ plan: 'B', updatedAt: 1000 }) },
        { id: 'sess_deleted', name: 'Zombie Local', started_at: '2026-12-03T10:00:00Z', duration_seconds: 1200, notes: JSON.stringify({ plan: 'M' }) }
      ],
      allSets: [
        { id: 'st_e1', session_id: 'sess_edit', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 55, reps: 10, is_warmup: 0, created_at: '2026-12-01T10:10:00Z' },
        { id: 'st_rw_old', session_id: 'sess_remote_win', exercise_id: 'b_leg_curl', set_number: 1, weight_kg: 40, reps: 10, is_warmup: 0, created_at: '2026-12-02T10:15:00Z' }
      ],
      pendingDeletes: [],
      pendingUpserts: ['sess_edit', 'sess_remote_win'],
      deletedTombstones: [],
      theme: 'dark',
      accent: '#3b82f6',
      planUpdatedAt: 2000,
      planDirty: false
    });

    assert.equal(posted.some((p) => p.session?.id === 'sess_edit'), true, 'Newer offline edit must be uploaded');
    assert.equal(posted.some((p) => p.session?.id === 'sess_remote_win'), false, 'Stale offline edit in pendingUpserts must NOT overwrite newer remote D1 session');
    assert.deepEqual(merged.pendingUpserts, []);
    assert.equal(merged.sessions.some((s) => s.id === 'sess_deleted'), false, 'Tombstoned session must not resurrect');
    const rw = merged.sessions.find((s) => s.id === 'sess_remote_win');
    assert.equal(rw.name, 'Remote Updated', 'Newer remote edit must win via updatedAt');
    const rwSet = merged.allSets.find((st) => st.session_id === 'sess_remote_win');
    assert.equal(rwSet.weight_kg, 45, 'Remote sets must replace stale local sets on LWW');
  } finally {
    globalThis.fetch = origFetch;
  }
});

/* ═══════════════════════════════════════════════
   6. CLOUDFLARE PAGES FUNCTION API HARDENING
   ═══════════════════════════════════════════════ */
function makeMockD1(existingOwnerById = {}, storedSettingsByUser = {}) {
  const executed = [];
  return {
    executed,
    prepare(sql) {
      return {
        sql,
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async first() {
          if (sql.includes('SELECT user_id FROM workout_sessions')) {
            const owner = existingOwnerById[this.args[0]];
            return owner ? { user_id: owner } : null;
          }
          if (sql.includes('FROM workout_user_settings')) {
            return storedSettingsByUser[this.args[0]] || null;
          }
          return null;
        },
        async all() {
          return { results: [] };
        }
      };
    },
    async batch(stmts) {
      stmts.forEach((s) => executed.push({ sql: s.sql, args: s.args }));
      return [];
    }
  };
}

test('workouts.js API — validation, anonymous transfer, 409 isolation, CORS', async () => {
  // CORS check
  const optRes = await onRequestOptions({
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' }
    })
  });
  assert.equal(optRes.headers.get('Access-Control-Allow-Origin'), 'https://spinfoundry.pages.dev');
  assert.equal(optRes.headers.get('Vary'), 'Origin');

  // Invalid session.id -> 400
  const db1 = makeMockD1();
  const badRes = await onRequestPost({
    env: { DB: db1 },
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({ session: { id: '' }, sets: [] })
    })
  });
  assert.equal(badRes.status, 400);

  // Transfer anonymous_default -> usr_florian -> 200 with UPDATE
  const db2 = makeMockD1({ sess_anon: 'anonymous_default' });
  const claimRes = await onRequestPost({
    env: { DB: db2 },
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({
        session: { id: 'sess_anon', name: 'Séance A', started_at: '2026-12-01T10:00:00Z' },
        sets: [{ exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10 }]
      })
    })
  });
  assert.equal(claimRes.status, 200);
  assert.ok(db2.executed.some((q) => q.sql.includes('UPDATE workout_sessions')));

  // Cross-user conflict -> 409
  const db3 = makeMockD1({ sess_other: 'usr_alice' });
  const conflictRes = await onRequestPost({
    env: { DB: db3 },
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({
        session: { id: 'sess_other', name: 'Hijack', started_at: '2026-12-01T10:00:00Z' },
        sets: []
      })
    })
  });
  assert.equal(conflictRes.status, 409);

  // Optional PIN auth: 401 without PIN, 200 with valid X-Workout-Pin, pinHash redacted from GET
  const fakeHash = 'a'.repeat(64);
  const dbPin = makeMockD1({}, {
    usr_florian: {
      default_rest_seconds: 90,
      custom_gemini_key: JSON.stringify({ v: 2, pinHash: fakeHash, theme: 'dark' }),
      updated_at: '2026-12-27'
    }
  });
  const unauthRes = await onRequestGet({
    env: { DB: dbPin },
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      headers: { 'X-User-Id': 'usr_florian' }
    })
  });
  assert.equal(unauthRes.status, 401);

  const authRes = await onRequestGet({
    env: { DB: dbPin },
    request: new Request('https://spinfoundry.pages.dev/api/workouts', {
      headers: { 'X-User-Id': 'usr_florian', 'X-Workout-Pin': fakeHash }
    })
  });
  assert.equal(authRes.status, 200);
  const authJson = await authRes.json();
  assert.equal(authJson.planConfig.hasPin, true);
  assert.equal(authJson.planConfig.pinHash, undefined, 'pinHash must never leak in GET response');

  // Mass-delete ?all=true removed -> returns 400
  const delAllRes = await onRequestDelete({
    env: { DB: dbPin },
    request: new Request('https://spinfoundry.pages.dev/api/workouts?all=true', {
      method: 'DELETE',
      headers: { 'X-User-Id': 'usr_florian', 'X-Workout-Pin': fakeHash }
    })
  });
  assert.equal(delAllRes.status, 400);
});

/* ═══════════════════════════════════════════════
   7. DOM ID INTEGRITY (NO DUPLICATES, NO MISSING IDS ACROSS APP + VIEWS)
   ═══════════════════════════════════════════════ */
test('DOM integrity — zero duplicate IDs in index.html and all app.js + views $() IDs exist', () => {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const sources = [
    fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8'),
    fs.readFileSync(path.join(APP_DIR, 'js/views/plan-view.js'), 'utf8'),
    fs.readFileSync(path.join(APP_DIR, 'js/views/history-view.js'), 'utf8'),
    fs.readFileSync(path.join(APP_DIR, 'js/views/stats-view.js'), 'utf8')
  ];

  const seen = new Set();
  const duplicates = [];
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    const id = m[1];
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  assert.deepEqual(duplicates, [], `Duplicate IDs in index.html: ${duplicates.join(', ')}`);

  const dynamicIds = new Set();
  for (const src of sources) {
    for (const m of src.matchAll(/\bid="([a-zA-Z0-9_-]+)"/g)) {
      dynamicIds.add(m[1]);
    }
  }

  const missing = [];
  for (const src of sources) {
    for (const m of src.matchAll(/\$\('([a-zA-Z0-9_-]+)'\)/g)) {
      const id = m[1];
      if (!seen.has(id) && !dynamicIds.has(id)) {
        missing.push(id);
      }
    }
  }
  assert.deepEqual(missing, [], `Missing DOM IDs referenced in app/views: ${missing.join(', ')}`);
});

/* ═══════════════════════════════════════════════
   8. v40 REGRESSIONS: BACKUP ROUND-TRIP, LBS/TARE, FATIGUE DROP-OFF, WARMUP HINT, Z2 EFF & /api/live FIFO
   ═══════════════════════════════════════════════ */
test('backup.js — JSON export/import preserves bodyweightKg, longevityTests & bureauPauses non-destructively', () => {
  const plans = cloneDefaultPlans();
  const exported = buildJsonBackupPayload({
    theme: 'light',
    accent: '#10b981',
    bodyweightKg: 88.5,
    longevityTests: [{ id: 'long_1', date: '2027-01-01T10:00:00Z', bodyweightKg: 88.5, values: { balance_eyes_closed: 28 } }],
    bureauPauses: [{ id: 'bp_1', date: '2027-01-01T15:00:00Z', durationSec: 240 }],
    plans,
    sessions: [{ id: 's_imp', name: 'Séance A', started_at: '2027-01-01T12:00:00Z', duration_seconds: 3600, notes: '{"plan":"A"}' }],
    allSets: [{ id: 'st_imp', session_id: 's_imp', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, created_at: '2027-01-01T12:10:00Z' }]
  });

  const merged = mergeJsonBackupIntoState({
    theme: 'dark',
    accent: '#3b82f6',
    bodyweightKg: 90,
    plans: cloneDefaultPlans(),
    sessions: [],
    allSets: [],
    longevityTests: [],
    bureauPauses: [{ id: 'bp_existing', date: '2026-12-29T15:00:00Z', durationSec: 240 }],
    deletedTombstones: ['s_imp'],
    pendingDeletes: ['s_imp']
  }, exported);

  assert.equal(merged.bodyweightKg, 88.5);
  assert.equal(merged.theme, 'light');
  assert.equal(merged.longevityTests.length, 1);
  assert.equal(merged.longevityTests[0].values.balance_eyes_closed, 28);
  assert.equal(merged.bureauPauses.length, 2, 'Existing & imported bureau pauses must be merged');
  assert.equal(merged.sessions.length, 1);
  assert.equal(merged.deletedTombstones.includes('s_imp'), false, 'Imported session must be cleared from tombstones');
});

test('engine.js — lbs assisted conversion, tareKg sled load, fatigue drop-off coaching, warmup detection & Z2 efficiency', () => {
  const plans = cloneDefaultPlans();
  setUserBodyweightKg(90);

  // 1. Assisted dips in lbs: 78 lbs ≈ 35.4 kg assist -> 54.6 kg effective; 48 lbs ≈ 21.8 kg -> 68.2 kg effective
  const dipExo = findPlanExercise(plans, 'b_assisted_dip');
  assert.equal(dipExo.weightUnit, 'lbs');
  const eff78 = getEffectiveLoadKg(78, dipExo);
  const eff48 = getEffectiveLoadKg(48, dipExo);
  assert.ok(eff78 > 53 && eff78 < 56, `Expected ~54.6 kg effective at 78 lbs, got ${eff78}`);
  assert.ok(eff48 > 67 && eff48 < 69, `Expected ~68.2 kg effective at 48 lbs, got ${eff48}`);
  assert.ok(getSetTonnage({ exercise_id: 'b_assisted_dip', weight_kg: 78, reps: 10, is_warmup: 0 }, dipExo) > 540);

  // 2. Tare sled weight on leg press: 30 kg plates + 45 kg sled = 75 kg effective
  const pressWithTare = { ...findPlanExercise(plans, 'a_leg_press'), tareKg: 45 };
  assert.equal(getEffectiveLoadKg(30, pressWithTare), 75);
  assert.equal(getSetTonnage({ exercise_id: 'a_leg_press', weight_kg: 30, reps: 10, is_warmup: 0 }, pressWithTare), 750);

  // 3. Intra-session rep drop-off coaching on repeated 50×11/9/7 (-36%)
  const now = new Date('2027-01-02T10:00:00Z').getTime();
  const s1 = { id: 'fd1', name: 'Séance A', started_at: new Date(now - 9 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const s2 = { id: 'fd2', name: 'Séance A', started_at: new Date(now - 2 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const dropSets = [
    { id: 'd1', session_id: 'fd1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: s1.started_at },
    { id: 'd2', session_id: 'fd1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 9, is_warmup: 0, created_at: s1.started_at },
    { id: 'd3', session_id: 'fd1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 7, is_warmup: 0, created_at: s1.started_at },
    { id: 'd4', session_id: 'fd2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 11, is_warmup: 0, created_at: s2.started_at },
    { id: 'd5', session_id: 'fd2', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 10, is_warmup: 0, created_at: s2.started_at },
    { id: 'd6', session_id: 'fd2', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 7, is_warmup: 0, created_at: s2.started_at }
  ];
  const dropAdv = analyzeExerciseProgression([s1, s2], dropSets, plans, 'a_incline_press');
  assert.equal(dropAdv.status, 'Gestion fatigue');
  assert.equal(dropAdv.showBanner, true);
  assert.equal(dropAdv.suggestedReps, 10);

  // 4. Soft warmup detection catches 60×20 before 70×17 and 108×16 before 66×12
  assert.equal(detectSuspectedWarmupSetIndex({
    repMax: 12,
    sets: [
      { weight_kg: '60', reps: '20', done: true, warmup: false },
      { weight_kg: '70', reps: '17', done: true, warmup: false }
    ]
  }), 0);
  assert.equal(detectSuspectedWarmupSetIndex({
    isAssisted: true,
    repMax: 10,
    sets: [
      { weight_kg: '108', reps: '16', done: true, warmup: false },
      { weight_kg: '66', reps: '12', done: true, warmup: false }
    ]
  }), 0);
  assert.equal(detectSuspectedWarmupSetIndex({
    repMax: 12,
    sets: [
      { weight_kg: '50', reps: '11', done: true, warmup: false },
      { weight_kg: '50', reps: '10', done: true, warmup: false }
    ]
  }), -1);

  // 5. Weekly goals progressive Z2 target + aerobic efficiency (W/bpm)
  const sc1 = { id: 'c1', name: 'Séance B', started_at: new Date(now - 5 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'B', cardioBpm: { 'b_cardio_stairs_opt:1': 129 } }) };
  const sc2 = { id: 'c2', name: 'Séance A', started_at: new Date(now - 1 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'A', cardioBpm: { 'a_cardio_stairs_opt:1': 120 } }) };
  const cSets = [
    { id: 'cs1', session_id: 'c1', exercise_id: 'b_cardio_stairs_opt', set_number: 1, weight_kg: 112, reps: 10, is_warmup: 0, created_at: sc1.started_at },
    { id: 'cs2', session_id: 'c2', exercise_id: 'a_cardio_stairs_opt', set_number: 1, weight_kg: 120, reps: 12, is_warmup: 0, created_at: sc2.started_at }
  ];
  const wg = computeWeeklyGoals([sc1, sc2], cSets, plans, now);
  assert.equal(wg.cardioProgressiveTarget, 30);
  assert.ok(wg.cardioEfficiency && wg.cardioEfficiency.latestEff === 1);
  assert.ok(wg.cardioEfficiency.deltaPct > 0);
});

test('functions/api/live.js — FIFO multi-command queue, partial ack & PIN auth', async () => {
  const rows = new Map();
  const fakeHash = 'b'.repeat(64);
  const mockDb = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes('workout_user_settings')) {
                return args[0] === 'usr_pin'
                  ? { custom_gemini_key: JSON.stringify({ v: 2, pinHash: fakeHash }) }
                  : null;
              }
              if (sql.includes('workout_live_state')) {
                return rows.get(args[0]) || null;
              }
              return null;
            },
            async run() {
              if (sql.includes('INSERT INTO workout_live_state')) {
                const [uid, stJson, cmdJson, upd] = args;
                const prev = rows.get(uid) || {};
                if (sql.includes('state_json = excluded.state_json')) {
                  rows.set(uid, { state_json: stJson, pending_cmd_json: cmdJson, updated_at: upd });
                } else {
                  rows.set(uid, {
                    state_json: prev.state_json || stJson,
                    pending_cmd_json: cmdJson,
                    updated_at: prev.updated_at || upd
                  });
                }
              }
              return { success: true };
            }
          };
        },
        async run() { return { success: true }; }
      };
    }
  };

  // PIN required -> 401
  const rUnauth = await liveGet({
    env: { DB: mockDb },
    request: new Request('https://spinfoundry.pages.dev/api/live', { headers: { 'X-User-Id': 'usr_pin' } })
  });
  assert.equal(rUnauth.status, 401);

  // Watch enqueues 2 rapid commands -> both preserved in FIFO queue
  await livePost({
    env: { DB: mockDb },
    request: new Request('https://spinfoundry.pages.dev/api/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({ command: { id: 'cmd_1', type: 'complete_set', workoutId: 'w1', exIdx: 0, sIdx: 0 } })
    })
  });
  await livePost({
    env: { DB: mockDb },
    request: new Request('https://spinfoundry.pages.dev/api/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({ command: { id: 'cmd_2', type: 'skip_rest', workoutId: 'w1' } })
    })
  });

  const getRes = await liveGet({
    env: { DB: mockDb },
    request: new Request('https://spinfoundry.pages.dev/api/live', { headers: { 'X-User-Id': 'usr_florian' } })
  });
  assert.equal(getRes.status, 200);
  const getData = await getRes.json();
  assert.equal(getData.commands.length, 2);
  assert.equal(getData.command.id, 'cmd_1');

  // PWA acknowledges only cmd_1 -> cmd_2 stays queued!
  const ackRes = await livePost({
    env: { DB: mockDb },
    request: new Request('https://spinfoundry.pages.dev/api/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'usr_florian' },
      body: JSON.stringify({ state: { active: true, workoutId: 'w1' }, ackCommandIds: ['cmd_1'] })
    })
  });
  const ackData = await ackRes.json();
  assert.equal(ackData.commands.length, 1);
  assert.equal(ackData.command.id, 'cmd_2');
});

test('sync.js — localStorage QuotaExceededError is surfaced (never swallowed silently)', () => {
  const prevLS = globalThis.localStorage;
  try {
    const quotaErr = new Error('Quota exceeded');
    quotaErr.name = 'QuotaExceededError';
    assert.equal(isQuotaExceededError(quotaErr), true);
    assert.equal(isQuotaExceededError(new Error('Other')), false);

    globalThis.localStorage = {
      setItem() { throw quotaErr; },
      removeItem() {},
      getItem() { return null; }
    };

    const cacheRes = saveUserLocalCache('florian', { plans: cloneDefaultPlans(), sessions: [], allSets: [] });
    assert.equal(cacheRes.ok, false);
    assert.equal(cacheRes.quotaExceeded, true);

    const activeRes = saveActiveWorkoutStorage({ id: 'w1', exercises: [] }, 'florian');
    assert.equal(activeRes.ok, false);
    assert.equal(activeRes.quotaExceeded, true);
  } finally {
    if (prevLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLS;
  }
});

/* ═══════════════════════════════════════════════
   9. v41 ANALYTICS: DOSE-RESPONSE (MEV/MRV) & MOTIVATION DASHBOARD
   ═══════════════════════════════════════════════ */
test('engine.js + charts.js — Dose-Response quadratic fit, calibration guardrail & reliable multi-month curve', () => {
  const plans = cloneDefaultPlans();
  setUserBodyweightKg(90);

  // 1. Exact inverted-U parabola y = -0.08*(x - 10)^2 + 2.5 -> peak at x=10, roots at 10 ± sqrt(31.25) ≈ 4.4 & 15.6
  const synthPts = [4, 6, 8, 10, 12, 14, 16].map((x) => ({
    x,
    y: -0.08 * (x - 10) * (x - 10) + 2.5
  }));
  const fit = fitQuadraticCurve(synthPts);
  assert.ok(fit && fit.isInvertedU);
  assert.equal(fit.peakX, 10);
  assert.ok(fit.mevX >= 4.2 && fit.mevX <= 4.6, `Expected MEV ~4.4, got ${fit.mevX}`);
  assert.ok(fit.mrvX >= 15.4 && fit.mrvX <= 15.8, `Expected MRV ~15.6, got ${fit.mrvX}`);
  assert.equal(fit.r2, 1);

  // 2. Short 3-week history -> stays honestly in Calibration mode (no fake oracle MEV/MRV)
  const now = new Date('2027-01-02T10:00:00Z').getTime();
  const shortSess = [0, 7, 14].map((dAgo, i) => ({
    id: `sh_${i}`,
    name: 'Séance A',
    started_at: new Date(now - dAgo * 86400e3).toISOString(),
    duration_seconds: 3600,
    notes: '{"plan":"A"}'
  }));
  const shortSets = shortSess.flatMap((s, i) => [1, 2, 3].map((sn) => ({
    id: `shs_${i}_${sn}`,
    session_id: s.id,
    exercise_id: 'a_incline_press',
    set_number: sn,
    weight_kg: 50 + (2 - i) * 2.5,
    reps: 10,
    is_warmup: 0,
    created_at: s.started_at
  })));
  const drCal = computeDoseResponseAnalysis(shortSess, shortSets, plans, { group: 'poussee', windowWeeks: 4, nowMs: now });
  assert.equal(drCal.maturity, 'calibration');
  assert.equal(drCal.estimatedMav, null);
  assert.ok(drCal.currentWeeklySets > 0);
  assert.ok(drCal.caveat.includes('pas un oracle'));
  const svgCal = buildDoseResponseSvgHtml(drCal, 0);
  assert.ok(svgCal.includes('<svg') && svgCal.includes('Repère MAV'));

  // 3. 16-week multi-volume history -> reaches 'reliable' maturity with valid scatter points & SVG
  const longSess = [];
  const longSets = [];
  let load = 50;
  for (let w = 15; w >= 0; w--) {
    const ts = new Date(now - w * 7 * 86400e3).toISOString();
    const sid = `lg_${w}`;
    // Vary weekly push volume across mesocycles: 4 sets (low) -> 10 sets (sweet spot) -> 16 sets (high)
    const setsThisWeek = w >= 11 ? 4 : (w >= 5 ? 10 : 16);
    const gain = w >= 11 ? 0.3 : (w >= 5 ? 1.8 : -0.4);
    load = Math.max(45, load + gain);
    longSess.push({ id: sid, name: 'Séance A', started_at: ts, duration_seconds: 3900, notes: '{"plan":"A"}' });
    for (let sn = 1; sn <= setsThisWeek; sn++) {
      longSets.push({
        id: `lgs_${w}_${sn}`,
        session_id: sid,
        exercise_id: 'a_incline_press',
        set_number: sn,
        weight_kg: Math.round(load * 2) / 2,
        reps: 10,
        is_warmup: 0,
        created_at: ts
      });
    }
  }
  const drRel = computeDoseResponseAnalysis(longSess, longSets, plans, { group: 'poussee', windowWeeks: 4, nowMs: now });
  assert.equal(drRel.maturity, 'reliable');
  assert.ok(drRel.points.length >= 10);
  assert.ok(drRel.fit && drRel.fit.isInvertedU, 'Multi-cycle low/sweet/high data should produce inverted-U curve');
  const svgRel = buildDoseResponseSvgHtml(drRel, drRel.points.length - 1);
  assert.ok(svgRel.includes('<polyline') && svgRel.includes('MAV'));
});

test('engine.js + charts.js — Motivation Dashboard (ACWR, Relative Strength, Density, Consistency & Milestones)', () => {
  const plans = cloneDefaultPlans();
  setUserBodyweightKg(90);
  const now = new Date('2027-01-02T10:00:00Z').getTime();
  const sess = [];
  const sets = [];
  // 4 consecutive weeks with 2 sessions/week (8 sessions)
  for (let w = 3; w >= 0; w--) {
    for (let j = 0; j < 2; j++) {
      const daysAgo = w * 7 + (j === 0 ? 4 : 1);
      const ts = new Date(now - daysAgo * 86400e3).toISOString();
      const sid = `m_${w}_${j}`;
      sess.push({ id: sid, name: j === 0 ? 'Séance A' : 'Séance B', started_at: ts, duration_seconds: 3600, notes: JSON.stringify({ plan: j === 0 ? 'A' : 'B' }) });
      const rowW = 100 + (3 - w) * 5;
      for (let sn = 1; sn <= 3; sn++) {
        sets.push({
          id: `ms_${w}_${j}_${sn}`,
          session_id: sid,
          exercise_id: j === 0 ? 'a_horiz_row' : 'b_hip_thrust_opt',
          set_number: sn,
          weight_kg: j === 0 ? rowW : 80 + (3 - w) * 5,
          reps: 12,
          is_warmup: 0,
          created_at: new Date(new Date(ts).getTime() + sn * 120000).toISOString()
        });
      }
    }
  }
  const dash = computeMotivationDashboard(sess, sets, plans, { nowMs: now, bodyweightKg: 90 });
  assert.equal(dash.acwr.zone, 'optimal');
  assert.ok(dash.acwr.ratio >= 0.8 && dash.acwr.ratio <= 1.3);
  assert.ok(dash.relStrength.composite > 1.2, `Expected relative strength > 1.2×BW, got ${dash.relStrength.composite}`);
  assert.ok(dash.density.avgKgPerMin > 0);
  assert.equal(dash.consistency.bestStreakWeeks, 4);
  assert.equal(dash.consistency.pct, 100);
  assert.ok(dash.milestone.totalTonnageKg > 20000);
  assert.ok(dash.milestone.unlocked && dash.milestone.next);
  assert.ok(dash.momentum.topRiser && dash.momentum.topRiser.gainPct > 0);

  const html = buildMotivationDashboardHtml(dash);
  assert.ok(html.includes('ACWR') && html.includes('Force relative') && html.includes('Palier atteint'));
});

/* ═══════════════════════════════════════════════
   10. v42 ERGONOMICS: ADAPTIVE REST HALF-LIFE & 1-TAP PREDICTIVE SETS
   ═══════════════════════════════════════════════ */
test('engine.js — Adaptive Rest Timer (systemic class, RIR, historical collapse) & 1-Tap Predictive Pre-fill', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2027-01-02T12:00:00Z').getTime();

  // Historical sessions with Florian's exact 11/9/7 collapse on Incline Press & 12/10/8 on Leg Press
  const s1 = { id: 'ar1', name: 'Séance A', started_at: new Date(now - 14 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const s2 = { id: 'ar2', name: 'Séance A', started_at: new Date(now - 7 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const histSets = [
    // Incline Press: 12/9/7 then 11/9/7 -> median S1->S2 ~0.79, S2->S3 ~0.78, overall drop ~39%
    { id: 'h1', session_id: 'ar1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 12, is_warmup: 0, created_at: s1.started_at },
    { id: 'h2', session_id: 'ar1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 9, is_warmup: 0, created_at: s1.started_at },
    { id: 'h3', session_id: 'ar1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 7, is_warmup: 0, created_at: s1.started_at },
    { id: 'h4', session_id: 'ar2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 11, is_warmup: 0, created_at: s2.started_at },
    { id: 'h5', session_id: 'ar2', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 50, reps: 9, is_warmup: 0, created_at: s2.started_at },
    { id: 'h6', session_id: 'ar2', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 50, reps: 7, is_warmup: 0, created_at: s2.started_at },
    // Leg Press collapsing at 90s: 12/9/8 (-33%)
    { id: 'h7', session_id: 'ar1', exercise_id: 'a_leg_press', set_number: 1, weight_kg: 30, reps: 12, is_warmup: 0, created_at: s1.started_at },
    { id: 'h8', session_id: 'ar1', exercise_id: 'a_leg_press', set_number: 2, weight_kg: 30, reps: 9, is_warmup: 0, created_at: s1.started_at },
    { id: 'h9', session_id: 'ar1', exercise_id: 'a_leg_press', set_number: 3, weight_kg: 30, reps: 8, is_warmup: 0, created_at: s1.started_at },
    // Hammer curl stable 12/12/12
    { id: 'h10', session_id: 'ar1', exercise_id: 'a_hammer_curl', set_number: 1, weight_kg: 12, reps: 12, is_warmup: 0, created_at: s1.started_at },
    { id: 'h11', session_id: 'ar1', exercise_id: 'a_hammer_curl', set_number: 2, weight_kg: 12, reps: 12, is_warmup: 0, created_at: s1.started_at },
    { id: 'h12', session_id: 'ar1', exercise_id: 'a_hammer_curl', set_number: 3, weight_kg: 12, reps: 12, is_warmup: 0, created_at: s1.started_at }
  ];

  // 1. Systemic classes
  assert.equal(getExerciseSystemicClass({ exerciseId: 'a_leg_press', chain: 'jambes' }).id, 'compound_heavy');
  assert.equal(getExerciseSystemicClass({ exerciseId: 'a_hammer_curl', chain: 'bras' }).id, 'isolation');

  // 2. Adaptive rest: Leg press set at 90s with 33% collapse slides to 120-150s (135s!)
  const legPressExo = {
    exerciseId: 'a_leg_press',
    chain: 'jambes',
    restSec: 90,
    sets: [
      { weight_kg: '30', reps: '12', done: true, warmup: false },
      { weight_kg: '30', reps: '12', done: false, warmup: false }
    ]
  };
  const restPress = computeAdaptiveRestRecommendation(legPressExo, 0, [s1, s2], histSets);
  assert.ok(restPress.seconds >= 120 && restPress.seconds <= 150, `Expected 120-150s on collapsing leg press, got ${restPress.seconds}s`);

  // Adding RIR 0 bumps rest further (capped at 180s)
  const restPressRir0 = computeAdaptiveRestRecommendation(legPressExo, 0, [s1, s2], histSets, { rir: 0 });
  assert.ok(restPressRir0.seconds > restPress.seconds && restPressRir0.seconds <= 180);

  // Stable isolation stays at 60s, RIR 0 bumps to 75s
  const curlExo = {
    exerciseId: 'a_hammer_curl',
    chain: 'bras',
    restSec: 60,
    sets: [
      { weight_kg: '12', reps: '12', done: true, warmup: false },
      { weight_kg: '12', reps: '12', done: false, warmup: false }
    ]
  };
  assert.equal(computeAdaptiveRestRecommendation(curlExo, 0, [s1, s2], histSets).seconds, 60);
  assert.equal(computeAdaptiveRestRecommendation(curlExo, 0, [s1, s2], histSets, { rir: 0 }).seconds, 75);

  // Warmup set gets short recovery (45-60s)
  const warmupExo = {
    exerciseId: 'a_incline_press',
    chain: 'poussee',
    restSec: 120,
    sets: [{ weight_kg: '20', reps: '15', done: true, warmup: true }]
  };
  const restWarmup = computeAdaptiveRestRecommendation(warmupExo, 0, [s1, s2], histSets);
  assert.ok(restWarmup.seconds >= 30 && restWarmup.seconds <= 60);

  // 3. 1-Tap Predictive Set Pre-fill on Incline Press: S1 (50x11) -> predicts S2 = 9 reps; S2 (50x9) -> predicts S3 = 7 reps
  const decayInc = computeExerciseRepDecayProfile([s1, s2], histSets, 'a_incline_press');
  assert.equal(decayInc.sampleSessions, 2);
  assert.ok(decayInc.overallDropPct >= 35);

  const incExo = {
    exerciseId: 'a_incline_press',
    chain: 'poussee',
    repMin: 10,
    repMax: 12,
    sets: [
      { weight_kg: '50', reps: '11', done: true, warmup: false },
      { weight_kg: '50', reps: '11', done: false, warmup: false },
      { weight_kg: '50', reps: '11', done: false, warmup: false }
    ]
  };
  // Anti-anchoring progressive nudge: raw decay 9 -> nudges up to repMin (10); raw decay 7 -> nudges +1 to 8!
  const pred2 = predictNextSetTargets(incExo, 0, [s1, s2], histSets);
  assert.equal(pred2.nextIdx, 1);
  assert.equal(pred2.source, 'history');
  assert.equal(pred2.predictedReps, 10);

  incExo.sets[1].reps = '9';
  incExo.sets[1].done = true;
  const pred3 = predictNextSetTargets(incExo, 1, [s1, s2], histSets);
  assert.equal(pred3.nextIdx, 2);
  assert.equal(pred3.predictedReps, 8);
  assert.ok(pred3.label.includes('Cible +1'));

  // Respects userEditedReps (never overwrites manual edit)
  incExo.sets[2].reps = '10';
  incExo.sets[2].userEditedReps = true;
  const predLocked = predictNextSetTargets(incExo, 1, [s1, s2], histSets);
  assert.equal(predLocked.predictedReps, 10);
});

/* ═══════════════════════════════════════════════
   11. v43 AUDIT REGRESSIONS (LOTS A, B, C) & CORE COVERAGE
   ═══════════════════════════════════════════════ */
test('v43 Lot A — stepKg ignores back-off drops, RIR persisted in meta & corrupt localStorage backed up', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2027-01-02T14:00:00Z').getTime();

  // #4: Back-off session 100/90/90 x 12 must NOT derive step=10kg or trigger false nearCap!
  const sb1 = { id: 'bo1', name: 'Séance A', started_at: new Date(now - 10 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const sb2 = { id: 'bo2', name: 'Séance A', started_at: new Date(now - 3 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const backoffSets = [
    { id: 'b1', session_id: 'bo1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 100, reps: 12, is_warmup: 0, created_at: sb1.started_at },
    { id: 'b2', session_id: 'bo1', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 90, reps: 12, is_warmup: 0, created_at: sb1.started_at },
    { id: 'b3', session_id: 'bo1', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 90, reps: 12, is_warmup: 0, created_at: sb1.started_at },
    { id: 'b4', session_id: 'bo2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 100, reps: 12, is_warmup: 0, created_at: sb2.started_at },
    { id: 'b5', session_id: 'bo2', exercise_id: 'a_incline_press', set_number: 2, weight_kg: 90, reps: 12, is_warmup: 0, created_at: sb2.started_at },
    { id: 'b6', session_id: 'bo2', exercise_id: 'a_incline_press', set_number: 3, weight_kg: 90, reps: 12, is_warmup: 0, created_at: sb2.started_at }
  ];
  const adv = analyzeExerciseProgression([sb1, sb2], backoffSets, plans, 'a_incline_press');
  assert.equal(adv.stepKg, 2.5, 'Back-off drop must never produce a 10 kg step');
  assert.notEqual(adv.status, 'Prêt à tenter', 'Back-off sets at 90 kg must not satisfy nearCap at 100 kg');

  // #2: setRir round-trip through parseSessionMeta & getSetRir
  const rirSess = {
    id: 'rs1',
    name: 'Séance A',
    notes: JSON.stringify({ plan: 'A', setRir: { 'a_incline_press:1': 2, 'a_incline_press:2': 1, 'a_incline_press:3': 0 } })
  };
  const rirMeta = parseSessionMeta(rirSess);
  assert.equal(getSetRir(rirMeta, { exercise_id: 'a_incline_press', set_number: 1 }), 2);
  assert.equal(getSetRir(rirMeta, { exercise_id: 'a_incline_press', set_number: 2 }), 1);
  assert.equal(getSetRir(rirMeta, { exercise_id: 'a_incline_press', set_number: 3 }), 0);

  // #3: Corrupt localStorage is preserved under __corrupt_<ts> instead of silently discarded
  const prevLS = globalThis.localStorage;
  try {
    const store = new Map();
    store.set('spinfoundry_mcm_cache_v2__usr_florian', '{BROKEN_JSON_DATA');
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    };
    const loaded = loadUserLocalCache('florian');
    assert.ok(loaded.corruptBackupKey && loaded.corruptBackupKey.includes('__corrupt_'));
    assert.equal(store.get(loaded.corruptBackupKey), '{BROKEN_JSON_DATA');
  } finally {
    if (prevLS === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLS;
  }
});

test('v43 Lot B — bounded mobility rest, Pec Deck shoulder sets, MRV legs, severe 14d pain & mastery rotation', () => {
  const plans = cloneDefaultPlans();
  const now = new Date('2027-01-02T14:00:00Z').getTime();

  // #5: Short mobility/band rest must NEVER inflate to 45-90s
  const elephant = findPlanExercise(plans, 'm_17_elephant_walk');
  const extRot = findPlanExercise(plans, 'b_ext_rot_opt');
  const cossack = findPlanExercise(plans, 'm_06_cossack_squat');
  assert.equal(computeAdaptiveRestRecommendation({ ...elephant, sets: [{ reps: '10', done: true }] }, 0, [], []).seconds, elephant.restSec);
  assert.equal(computeAdaptiveRestRecommendation({ ...extRot, sets: [{ reps: '15', done: true }] }, 0, [], []).seconds, extRot.restSec);
  assert.equal(computeAdaptiveRestRecommendation({ ...cossack, sets: [{ reps: '6', done: true }] }, 0, [], []).seconds, cossack.restSec);

  // #7 & #6: Pec Deck counts in shoulderHigh sets7d, and Maison Bulgarian Split Squat contributes to jambes 7d volume
  const sGym = { id: 'sg1', name: 'Séance A', started_at: new Date(now - 20 * 3600e3).toISOString(), ended_at: new Date(now - 19 * 3600e3).toISOString(), notes: '{"plan":"A"}' };
  const sMai = { id: 'sm1', name: 'Maison', started_at: new Date(now - 48 * 3600e3).toISOString(), ended_at: new Date(now - 47 * 3600e3).toISOString(), notes: '{"plan":"M"}' };
  const ovSets = [
    { id: 'o1', session_id: 'sg1', exercise_id: 'a_pec_deck', set_number: 1, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sGym.ended_at },
    { id: 'o2', session_id: 'sg1', exercise_id: 'a_pec_deck', set_number: 2, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sGym.ended_at },
    { id: 'o3', session_id: 'sg1', exercise_id: 'a_pec_deck', set_number: 3, weight_kg: 45, reps: 12, is_warmup: 0, created_at: sGym.ended_at },
    { id: 'o4', session_id: 'sm1', exercise_id: 'm_07b_bulgarian_split_squat', set_number: 1, weight_kg: 6, reps: 10, is_warmup: 0, created_at: sMai.ended_at },
    { id: 'o5', session_id: 'sm1', exercise_id: 'm_07b_bulgarian_split_squat', set_number: 2, weight_kg: 6, reps: 10, is_warmup: 0, created_at: sMai.ended_at },
    { id: 'o6', session_id: 'sm1', exercise_id: 'm_07b_bulgarian_split_squat', set_number: 3, weight_kg: 6, reps: 10, is_warmup: 0, created_at: sMai.ended_at }
  ];
  const ctx = buildOverloadContext([sGym, sMai], ovSets, plans, now);
  assert.equal(ctx.shoulderHigh.sets7d, 3, 'Pec Deck sets must count toward shoulderHigh.sets7d');
  assert.equal(ctx.byChainSets7d.get('jambes'), 3, 'Maison Bulgarian Split Squat must contribute to jambes 7d volume');

  // #8: pain_severe freezes for 14 days even after a newer clean session!
  const sSev = { id: 'sv1', name: 'Séance A', started_at: new Date(now - 12 * 86400e3).toISOString(), ended_at: new Date(now - 12 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'A', exoFeel: { a_incline_press: 'pain_severe' } }) };
  const sNew = { id: 'sv2', name: 'Séance A', started_at: new Date(now - 3 * 86400e3).toISOString(), ended_at: new Date(now - 3 * 86400e3).toISOString(), notes: '{"plan":"A"}' };
  const sevSets = [
    { id: 'svs1', session_id: 'sv1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sSev.ended_at },
    { id: 'svs2', session_id: 'sv2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 45, reps: 10, is_warmup: 0, created_at: sNew.ended_at }
  ];
  const ctxSev = buildOverloadContext([sSev, sNew], sevSets, plans, now);
  assert.ok(ctxSev.shoulderHigh.recentPain && ctxSev.shoulderHigh.recentPain.severe === true);
  const sevAlert = computeExerciseOverloadAlert(ctxSev, 'a_incline_press', findPlanExercise(plans, 'a_incline_press'));
  assert.ok(sevAlert && sevAlert.severity === 'danger' && sevAlert.title.includes('14 j'));

  // #10: Mastery-aware rotation holds variant when previous session was hard/pain
  const coreSlot = plans.M.exercises.find((e) => e.id === 'm_09c_dead_bug');
  const sHardCore = { id: 'hc1', name: 'Maison', started_at: new Date(now - 3 * 86400e3).toISOString(), ended_at: new Date(now - 3 * 86400e3).toISOString(), notes: JSON.stringify({ plan: 'M', exoFeel: { m_09c_dead_bug: 'hard' } }) };
  const holdPick = pickInitialVariant(coreSlot, [sHardCore], [
    { session_id: 'hc1', exercise_id: 'm_09c_dead_bug', is_warmup: 0, reps: 8, created_at: sHardCore.ended_at }
  ]);
  assert.equal(holdPick.variant.id, 'm_09c_dead_bug', 'Must hold on current variant after hard/pain execution');
  assert.ok(holdPick.adaptedReason && holdPick.adaptedReason.includes('Consolidation'));

  // #11: Preliminary Dose-Response (7 weeks) must NEVER claim personal MEV/MAV/MRV bounds
  const premSess = [];
  const premSets = [];
  for (let w = 6; w >= 0; w--) {
    const ts = new Date(now - w * 7 * 86400e3).toISOString();
    const sid = `pr_${w}`;
    const nSets = w >= 4 ? 4 : (w >= 2 ? 10 : 16);
    premSess.push({ id: sid, name: 'Séance A', started_at: ts, duration_seconds: 3600, notes: '{"plan":"A"}' });
    for (let sn = 1; sn <= nSets; sn++) {
      premSets.push({ id: `prs_${w}_${sn}`, session_id: sid, exercise_id: 'a_incline_press', set_number: sn, weight_kg: 50 + (w === 3 ? 5 : 0), reps: 10, is_warmup: 0, created_at: ts });
    }
  }
  const drPrem = computeDoseResponseAnalysis(premSess, premSets, plans, { group: 'poussee', windowWeeks: 4, nowMs: now });
  assert.notEqual(drPrem.maturity, 'reliable');
  assert.equal(drPrem.estimatedMav, null, 'Preliminary maturity must not publish personal MAV/MEV/MRV bounds');
});

test('v43 Lot C — Core engine coverage (computeSessionPerfScore, computeHistoryPulse, computeExerciseUnitPerf, getPreviousExerciseData)', () => {
  const plans = cloneDefaultPlans();
  setUserBodyweightKg(90);
  const now = new Date('2027-01-02T14:00:00Z').getTime();

  const sA1 = { id: 'c_a1', name: 'Séance A', started_at: new Date(now - 9 * 86400e3).toISOString(), duration_seconds: 3600, notes: JSON.stringify({ plan: 'A', sauna: true }) };
  const sA2 = { id: 'c_a2', name: 'Séance A', started_at: new Date(now - 2 * 86400e3).toISOString(), duration_seconds: 3600, notes: JSON.stringify({ plan: 'A', sauna: false }) };
  const sets = [
    { id: 'cs1', session_id: 'c_a1', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 50, reps: 10, is_warmup: 0, created_at: sA1.started_at },
    { id: 'cs2', session_id: 'c_a2', exercise_id: 'a_incline_press', set_number: 1, weight_kg: 55, reps: 10, is_warmup: 0, created_at: sA2.started_at }
  ];

  const incEx = findPlanExercise(plans, 'a_incline_press');
  assert.ok(computeExerciseUnitPerf(incEx, [sets[1]]) > computeExerciseUnitPerf(incEx, [sets[0]]));
  assert.ok(computeSessionPerfScore(plans, [sets[1]]) > computeSessionPerfScore(plans, [sets[0]]));

  const prev = getPreviousExerciseData([sA1, sA2], sets, plans, 'a_incline_press');
  assert.equal(prev.lastSets.length, 1);
  assert.equal(prev.lastSets[0].weight_kg, 55);

  const { insights, prevScoreByPlan } = computeChronologicalSessionInsights(plans, [sA1, sA2], sets);
  const pulse = computeHistoryPulse([sA1, sA2], insights, prevScoreByPlan);
  assert.equal(pulse.streakWeeks >= 1, true);
  assert.ok(pulse.saunaSummary.includes('1 / 2'));

  // Regression guard: stats-view.js renderMonthlySummaryCard must reference real computeMonthlyReport keys (no tonnageKg/cardioMinutes/activeWeeks/pullPushRatio/prCount)
  const statsViewSrc = fs.readFileSync(path.join(APP_DIR, 'js/views/stats-view.js'), 'utf8');
  for (const staleKey of ['c.tonnageKg', 'c.cardioMinutes', 'c.activeWeeks}', 'rep.elapsedWeeks', 'c.pullPushRatio', 'c.prCount']) {
    assert.equal(statsViewSrc.includes(staleKey), false, `Stale monthly key ${staleKey} found in stats-view.js`);
  }
  assert.ok(statsViewSrc.includes('c.tonnage') && statsViewSrc.includes('c.cardioTotalMin') && statsViewSrc.includes('c.activeWeeksCount') && statsViewSrc.includes('rep.weeksInScope'));
});
