/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Progression, Stats, PR & History Engine
   ═══════════════════════════════════════════════ */
import {
  getCanonicalExerciseKey,
  findPlanExercise,
  formatBandLabel,
  formatCardioSummary,
  getCardioSetBpm,
  getSetRir,
  parseSessionMeta,
  LONGEVITY_TESTS_CATALOG,
  PERF_TESTS_CATALOG,
  PERF_TEST_IDS,
  CARDIO_EXERCISE_IDS,
  formatDuration,
  getExerciseWeightUnit,
  getExerciseTareKg,
  convertRawWeightToKg
} from './plans.js';

let userBodyweightKg = 90;

export function setUserBodyweightKg(kg) {
  const v = Number(kg);
  if (!Number.isNaN(v) && v >= 35 && v <= 220) {
    userBodyweightKg = Math.round(v * 10) / 10;
  }
}

export function getUserBodyweightKg() {
  return userBodyweightKg;
}

/**
 * Local calendar day difference (fixes "yesterday at 20:00 still shows today at 18:00"
 * and avoids 24h-slice / DST drift).
 */
export function getLocalCalendarDaysBetween(fromVal, toMs = Date.now()) {
  const a = new Date(fromVal);
  const b = new Date(toMs);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  const aDay = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const bDay = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.max(0, Math.round((bDay - aDay) / 86400000));
}

export function estimate1RM(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return w;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

export function getPeriodCutoff(period) {
  const now = new Date();
  if (period === 'week') {
    const d = new Date(now);
    const day = d.getDay();
    const diffToMon = day === 0 ? 6 : day - 1;
    d.setDate(d.getDate() - diffToMon);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (period === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (period === 'year') {
    return new Date(now.getFullYear(), 0, 1);
  }
  return null;
}


export function getEffectiveLoadKg(rawWeight, planExo, bwKg = userBodyweightKg) {
  const baseKg = convertRawWeightToKg(rawWeight, planExo);
  if (planExo?.isAssisted) {
    return Math.max(0, Math.round((bwKg - baseKg) * 10) / 10);
  }
  const tare = getExerciseTareKg(planExo);
  if (baseKg <= 0 && tare <= 0) return 0;
  return Math.round((baseKg + tare) * 10) / 10;
}

export function getSetTonnage(set, planExo) {
  if (set.is_warmup) return 0;
  if (
    planExo?.isCardio
    || planExo?.isMinutes
    || planExo?.chain === 'cardio'
    || CARDIO_EXERCISE_IDS.has(set.exercise_id)
  ) return 0;
  if (planExo?.isTimed || planExo?.isBand) return 0;
  const mult = planExo?.perSide ? 2 : 1;
  if (planExo?.isAssisted) {
    const effectiveLoad = getEffectiveLoadKg(set.weight_kg, planExo);
    return effectiveLoad * (Number(set.reps) || 0) * mult;
  }
  if (planExo?.isBodyweight) return 0;
  const loadKg = getEffectiveLoadKg(set.weight_kg, planExo);
  return loadKg * (Number(set.reps) || 0) * mult;
}

/**
 * Detects whether Set 1 (index 0) looks like an untagged warmup ramp set
 * (e.g. 60×20 before 70×17, or 108 lbs × 16 before 66 lbs × 12 on assisted machine).
 * Returns 0 if Set 1 is suspected warmup, otherwise -1.
 */
export function detectSuspectedWarmupSetIndex(ex) {
  if (!ex || !Array.isArray(ex.sets) || ex.sets.length < 2) return -1;
  if (ex.isTimed || ex.isMinutes || ex.isCardio || ex.isBand || ex.isBodyweight || ex.fixedWeight || ex.noProgress) {
    return -1;
  }
  const s0 = ex.sets[0];
  if (!s0 || s0.warmup || !s0.done) return -1;
  const w0 = parseFloat(s0.weight_kg) || 0;
  const r0 = parseInt(s0.reps, 10) || 0;
  if (w0 <= 0 || r0 <= 0) return -1;

  const laterDone = ex.sets.slice(1).filter((s) => !s.warmup && s.done);
  if (!laterDone.length) return -1;
  const repMax = Number(ex.repMax) || 12;

  if (ex.isAssisted) {
    const minWorkW = Math.min(...laterDone.map((s) => parseFloat(s.weight_kg) || Infinity));
    if (!Number.isFinite(minWorkW) || minWorkW <= 0) return -1;
    if (w0 >= minWorkW * 1.25 && r0 >= Math.max(12, repMax + 2)) return 0;
    return -1;
  }

  const maxWorkW = Math.max(...laterDone.map((s) => parseFloat(s.weight_kg) || 0));
  if (maxWorkW <= 0) return -1;
  if (w0 <= maxWorkW * 0.72 && r0 >= repMax) return 0;
  if (w0 <= maxWorkW * 0.86 && r0 >= Math.max(14, repMax + 3)) return 0;
  return -1;
}

export function getExerciseSessionHistory(sessions, allSets, exerciseId) {
  const sessionMap = new Map();
  sessions.forEach((s) => sessionMap.set(s.id, s));
  const targetKey = getCanonicalExerciseKey(exerciseId);

  const grouped = new Map();
  allSets.forEach((set) => {
    if (getCanonicalExerciseKey(set.exercise_id) !== targetKey || set.is_warmup) return;
    const sess = sessionMap.get(set.session_id);
    if (!sess) return;
    if (!grouped.has(sess.id)) {
      grouped.set(sess.id, { session: sess, sets: [] });
    }
    grouped.get(sess.id).sets.push(set);
  });

  return Array.from(grouped.values()).sort(
    (a, b) => new Date(a.session.started_at) - new Date(b.session.started_at)
  );
}

export function detectExerciseStep(hist, ex) {
  if (Number(ex?.stepKg) > 0) return Number(ex.stepKg);

  // Use ONLY one primary working weight per session (inter-session diffs), never intra-session back-off drops!
  const recent = hist.slice(-8);
  const sessionRefWeights = [];
  recent.forEach((entry) => {
    const ws = (entry.sets || [])
      .filter((s) => !s.is_warmup)
      .map((s) => Number(s.weight_kg) || 0)
      .filter((w) => w > 0);
    if (!ws.length) return;
    const primaryW = ex?.isAssisted ? Math.min(...ws) : Math.max(...ws);
    sessionRefWeights.push(primaryW);
  });

  const lastW = sessionRefWeights.length ? sessionRefWeights[sessionRefWeights.length - 1] : 0;
  const maxSafeStep = (ex?.isAssisted && getExerciseWeightUnit(ex) === 'lbs')
    ? 12
    : (lastW >= 20 ? Math.max(2.5, roundToStep(lastW * 0.1, 0.5)) : 5);

  const diffs = [];
  for (let i = 1; i < sessionRefWeights.length; i++) {
    const diff = Math.round(Math.abs(sessionRefWeights[i] - sessionRefWeights[i - 1]) * 4) / 4;
    if (diff >= 0.5 && diff <= maxSafeStep) diffs.push(diff);
  }
  if (diffs.length > 0) {
    diffs.sort((a, b) => a - b);
    return diffs[Math.floor(diffs.length / 2)];
  }

  if (ex?.isAssisted && getExerciseWeightUnit(ex) === 'lbs') return 6;
  if (ex?.isAssisted) return lastW > 0 && lastW <= 15 ? 2.5 : 5;
  if (ex?.isTimed && ex?.hasWeight) return 2;
  if (ex?.chain === 'jambes') return lastW >= 60 ? 5 : 2.5;
  if (ex?.chain === 'poussee' || ex?.chain === 'tirage') return lastW >= 40 ? 2.5 : 2;
  return lastW >= 10 ? 2 : 1;
}

export function roundToStep(value, step) {
  if (!step || step <= 0) return Math.round(value * 2) / 2;
  return Math.max(0, Math.round(value / step) * step);
}

export function computeLinearSlopePerMonth(samples) {
  if (samples.length < 2) return null;
  const n = samples.length;
  const meanX = samples.reduce((acc, p) => acc + p.tDays, 0) / n;
  const meanY = samples.reduce((acc, p) => acc + p.value, 0) / n;
  let num = 0;
  let den = 0;
  samples.forEach((p) => {
    const dx = p.tDays - meanX;
    num += dx * (p.value - meanY);
    den += dx * dx;
  });
  if (den < 1e-6) return 0;
  return Math.round(((num / den) * 30) * 10) / 10;
}

function getDaysSinceLastGymSession(sessions) {
  let latestTs = 0;
  (sessions || []).forEach((s) => {
    const p = parseSessionMeta(s).plan;
    if (p !== 'A' && p !== 'B') return;
    const ts = new Date(s.started_at).getTime();
    if (!Number.isNaN(ts) && ts > latestTs) latestTs = ts;
  });
  if (!latestTs) return null;
  return Math.max(0, Math.floor((Date.now() - latestTs) / 86400000));
}

export function analyzeExerciseProgression(sessions, allSets, plans, exerciseId, planExoOverride, precomputedHist = null) {
  const ex = planExoOverride || findPlanExercise(plans, exerciseId) || {
    id: exerciseId, sets: 3, repMin: 10, repMax: 12, isAssisted: false, isTimed: false, isBand: false, isBodyweight: false, chain: 'poussee'
  };
  const hist = Array.isArray(precomputedHist) ? precomputedHist : getExerciseSessionHistory(sessions, allSets, exerciseId);
  if (!hist.length) {
    if (ex.isMaxTest) {
      return {
        status: 'Premier test',
        badgeType: 'accent',
        showBanner: false,
        title: '',
        reason: 'Premier test de référence — 1 série max à l’échec technique propre.',
        actionLabel: '',
        suggestedWeight: null,
        suggestedReps: ex.defaultReps || 15,
        prevBest: 0,
        stepKg: 0,
        trendPerMonth: null,
        daysSinceLast: null
      };
    }
    return {
      status: ex.noProgress ? 'Mobilité' : 'Nouveau',
      badgeType: 'accent',
      showBanner: false,
      title: '',
      reason: ex.noProgress
        ? 'Exercice de mobilité / décompression : privilégiez la fluidité et la respiration.'
        : (ex.isBodyweight
            ? 'Première séance : privilégiez la propreté du mouvement.'
            : 'Première séance sur cet exercice : trouvez une charge propre.'),
      actionLabel: '',
      suggestedWeight: null,
      suggestedReps: ex.repMin || 10,
      stepKg: detectExerciseStep([], ex),
      trendPerMonth: null,
      daysSinceLast: null
    };
  }

  const latest = hist[hist.length - 1];
  const lastSets = [...latest.sets].sort((a, b) => a.set_number - b.set_number);
  const latestMeta = parseSessionMeta(latest.session);
  const lastFeel = latestMeta.exoFeel?.[exerciseId]
    || latestMeta.exoFeel?.[getCanonicalExerciseKey(exerciseId)]
    || 'clean';
  const daysSinceLast = getLocalCalendarDaysBetween(latest.session.started_at, Date.now());
  const daysSinceLastGym = getDaysSinceLastGymSession(sessions);
  const isTrueBreak = daysSinceLast >= 21 || (daysSinceLast >= 14 && (daysSinceLastGym === null || daysSinceLastGym >= 14));
  const step = detectExerciseStep(hist, ex);

  if (ex.noProgress) {
    const summaryStr = ex.isTimed
      ? lastSets.map((s) => `${s.reps}s`).join(' / ')
      : lastSets.map((s) => `${s.reps}`).join('/');
    return {
      status: 'Mobilité',
      badgeType: 'accent',
      showBanner: false,
      title: '',
      reason: `Mobilité / décompression : dernière séance ${summaryStr} (privilégiez le contrôle et le confort).`,
      actionLabel: '',
      suggestedWeight: 0,
      suggestedReps: ex.defaultReps || ex.repMin || 60,
      stepKg: 0,
      trendPerMonth: null,
      daysSinceLast
    };
  }

  if (ex.isMaxTest) {
    const spec = PERF_TESTS_CATALOG.find((t) => t.id === exerciseId);
    const fmtScore = (val) => {
      if (ex.isTimed) return val >= 60 ? formatDuration(val) : `${val}s`;
      return `${val} reps`;
    };
    const allScores = [];
    hist.forEach((entry) => entry.sets.forEach((s) => allScores.push(Number(s.reps) || 0)));
    const bestVal = allScores.length ? Math.max(...allScores) : 0;
    const lastVal = Math.max(...lastSets.map((s) => Number(s.reps) || 0));
    let tierTxt = '';
    if (spec) {
      if (bestVal >= spec.gold) tierTxt = ' • 🏆 Palier Or atteint !';
      else if (bestVal >= spec.silver) tierTxt = ` • Cible Or : ${fmtScore(spec.gold)}`;
      else if (bestVal >= spec.bronze) tierTxt = ` • Cible Argent : ${fmtScore(spec.silver)}`;
      else tierTxt = ` • Cible Bronze : ${fmtScore(spec.bronze)}`;
    }
    return {
      status: 'Test PR',
      badgeType: 'accent',
      showBanner: false,
      title: '',
      reason: `Record (PR) : ${fmtScore(bestVal)} • Dernier : ${fmtScore(lastVal)}${tierTxt}`,
      actionLabel: '',
      suggestedWeight: null,
      suggestedReps: bestVal || ex.defaultReps || 15,
      prevBest: bestVal,
      stepKg: 0,
      trendPerMonth: null,
      daysSinceLast
    };
  }

  const recent = hist.slice(-6);
  const t0 = new Date(recent[0].session.started_at).getTime();
  const trendSamples = recent.map((entry) => {
    const tDays = (new Date(entry.session.started_at).getTime() - t0) / 86400000;
    if (ex.isTimed && ex.hasWeight) {
      const bestCarry = Math.max(...entry.sets.map((s) => {
        const w = Number(s.weight_kg) || 0;
        const r = Number(s.reps) || 0;
        return w > 0 ? w * r : r;
      }));
      return { tDays, value: bestCarry };
    }
    if (ex.isTimed || ex.isBodyweight) {
      const bestVal = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
      return { tDays, value: bestVal };
    }
    if (ex.isBand) {
      const bestLvl = Math.max(...entry.sets.map((s) => Math.round(Number(s.weight_kg) || 0)));
      const maxR = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
      return { tDays, value: bestLvl * 10 + maxR * 0.2 };
    }
    if (ex.isAssisted) {
      const bestEff = Math.max(...entry.sets.map((s) => {
        const eff = Math.max(5, getEffectiveLoadKg(s.weight_kg, ex));
        return estimate1RM(eff, s.reps);
      }));
      return { tDays, value: bestEff };
    }
    const best1RM = Math.max(...entry.sets.map((s) => estimate1RM(getEffectiveLoadKg(s.weight_kg, ex), s.reps)));
    return { tDays, value: best1RM };
  });
  const trendPerMonth = computeLinearSlopePerMonth(trendSamples);

  // Weighted timed carries (e.g. Suitcase carry: duration + load)
  if (ex.isTimed && ex.hasWeight) {
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 3);
    const repMin = ex.repMin || 30;
    const repMax = ex.repMax || 40;
    const refWeight = Math.max(...lastSets.map((s) => Number(s.weight_kg) || 0));
    const allHitMax = lastSets.filter((s) => Number(s.reps) >= repMax && Number(s.weight_kg) >= refWeight - 0.01).length >= targetSets;
    const summaryStr = lastSets.map((s) => (Number(s.weight_kg) > 0 ? `${s.weight_kg}kg×${s.reps}s` : `${s.reps}s`)).join(' / ');

    if (lastFeel === 'pain' || lastFeel === 'pain_severe') {
      const safeW = refWeight > 0 ? Math.max(0, roundToStep(refWeight * (lastFeel === 'pain_severe' ? 0.8 : 0.9), step)) : 0;
      return {
        status: lastFeel === 'pain_severe' ? 'Gel 14 j (Douleur)' : 'Vigilance',
        badgeType: 'warn',
        showBanner: true,
        title: lastFeel === 'pain_severe' ? '🛑 Douleur ≥ 4/10 ou irradiation signalée' : 'Gêne signalée la dernière fois',
        reason: 'Allégez la charge et raccourcissez la tenue pour protéger L5-S1 / épaules.',
        actionLabel: safeW > 0 ? `Alléger ${safeW} kg × ${repMin}s` : `Viser ${repMin}s`,
        suggestedWeight: safeW,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    if (isTrueBreak && refWeight > 0) {
      let repriseWeight = roundToStep(refWeight * 0.9, step);
      if (repriseWeight === refWeight) repriseWeight = Math.max(0, refWeight - step);
      return {
        status: 'Reprise douce',
        badgeType: 'warn',
        showBanner: true,
        title: `Reprise après ${daysSinceLast} j`,
        reason: `Charge allégée conseillée (${repriseWeight} kg × ${repMin}s).`,
        actionLabel: `Appliquer ${repriseWeight} kg × ${repMin}s`,
        suggestedWeight: repriseWeight,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    if (lastFeel === 'hard') {
      return {
        status: 'Consolidation',
        badgeType: 'accent',
        showBanner: false,
        title: '',
        reason: `Dernière séance ressentie limite (${summaryStr}) — consolidez avant d'augmenter.`,
        actionLabel: '',
        suggestedWeight: refWeight || null,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    if (allHitMax && refWeight > 0 && !ex.fixedWeight) {
      const newW = roundToStep(refWeight + step, step);
      return {
        status: 'Prêt à monter',
        badgeType: 'ok',
        showBanner: true,
        title: `↑ +${step} kg conseillé`,
        reason: `Plafond ${repMax}s tenu à ${refWeight} kg → passez à ${newW} kg sur ${repMin}s.`,
        actionLabel: `Appliquer ${newW} kg × ${repMin}s`,
        suggestedWeight: newW,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    if (allHitMax) {
      const nextSec = Math.max(...lastSets.map((s) => Number(s.reps) || repMax)) + 5;
      return {
        status: 'Prêt à allonger',
        badgeType: 'ok',
        showBanner: true,
        title: `+5 s conseillé (${nextSec}s)`,
        reason: `Toutes les séries tenues ≥ ${repMax}s la dernière fois.`,
        actionLabel: `Viser ${nextSec}s`,
        suggestedWeight: refWeight,
        suggestedReps: nextSec,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    return {
      status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
      badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: `Dernière séance : ${summaryStr}`,
      actionLabel: '',
      suggestedWeight: refWeight || null,
      suggestedReps: repMin,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Standard timed exercise heuristic (Planche latérale / Dead hang / Maison / Cardio min)
  if (ex.isMinutes) {
    const repMin = ex.repMin || 10;
    const repMax = ex.repMax || 15;
    const totalLastMin = lastSets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0);
    const lastMeta = parseSessionMeta(latest.session);
    const maxWatts = Math.max(0, ...lastSets.map((s) => Math.round(Number(s.weight_kg) || 0)));
    const maxBpm = Math.max(0, ...lastSets.map((s) => getCardioSetBpm(lastMeta, s)));
    const summaryStr = formatCardioSummary(totalLastMin, maxWatts, maxBpm);
    const hitGoal = totalLastMin >= repMin;
    return {
      status: hitGoal ? 'Objectif atteint' : 'À allonger',
      badgeType: hitGoal ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: `Dernier cardio : ${summaryStr} (cible ${repMin}–${repMax} min • ≥ 1×/semaine).`,
      actionLabel: '',
      suggestedWeight: maxWatts > 0 ? maxWatts : 0,
      suggestedReps: Math.max(repMin, Math.min(repMax, totalLastMin || repMin)),
      stepKg: 0,
      trendPerMonth,
      daysSinceLast
    };
  }

  if (ex.isTimed) {
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
    const repMax = ex.repMax || 30;
    const maxCap = ex.maxSec || 90;
    const currentBest = Math.max(...lastSets.map((s) => Number(s.reps) || repMax));
    const allHitMax = lastSets.filter((s) => Number(s.reps) >= repMax).length >= targetSets;
    if (lastFeel === 'pain' || lastFeel === 'pain_severe') {
      return {
        status: lastFeel === 'pain_severe' ? 'Gel 14 j (Douleur)' : 'Vigilance',
        badgeType: 'warn',
        showBanner: true,
        title: lastFeel === 'pain_severe' ? '🛑 Douleur ≥ 4/10 ou irradiation signalée' : 'Gêne signalée la dernière fois',
        reason: 'Gardez une tenue courte et confortable aujourd’hui sans forcer.',
        actionLabel: `Viser ${ex.repMin || 20}s`,
        suggestedWeight: 0,
        suggestedReps: ex.repMin || 20,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (allHitMax && currentBest >= maxCap) {
      return {
        status: 'Plafond atteint',
        badgeType: 'ok',
        showBanner: false,
        title: '',
        reason: `Plafond santé atteint (${currentBest}s) — privilégiez la qualité posturale ou un levier plus exigeant.`,
        actionLabel: '',
        suggestedWeight: 0,
        suggestedReps: maxCap,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (allHitMax && lastFeel === 'clean') {
      const nextSec = Math.min(maxCap, currentBest + 5);
      return {
        status: 'Prêt à allonger',
        badgeType: 'ok',
        showBanner: true,
        title: `+5 s conseillé (${nextSec}s)`,
        reason: `Toutes les séries tenues ≥ ${repMax}s proprement la dernière fois.`,
        actionLabel: `Viser ${nextSec}s`,
        suggestedWeight: 0,
        suggestedReps: nextSec,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }
    return {
      status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
      badgeType: 'accent',
      showBanner: false,
      title: '',
      reason: `Dernière séance : ${lastSets.map((s) => s.reps + 's').join(' / ')}`,
      actionLabel: '',
      suggestedWeight: 0,
      suggestedReps: ex.repMin || 25,
      stepKg: 0,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Bodyweight reps-only exercises (never suggest +kg)
  if (ex.isBodyweight) {
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
    const repMin = ex.repMin || 10;
    const repMax = ex.repMax || 12;
    const repsList = lastSets.map((s) => Number(s.reps) || 0);
    const repsSummary = repsList.join('/');
    const allHitMax = repsList.filter((r) => r >= repMax).length >= targetSets;

    if (lastFeel === 'pain' || lastFeel === 'pain_severe') {
      return {
        status: lastFeel === 'pain_severe' ? 'Gel 14 j (Douleur)' : 'Vigilance',
        badgeType: 'warn',
        showBanner: true,
        title: lastFeel === 'pain_severe' ? '🛑 Douleur ≥ 4/10 ou irradiation signalée' : 'Gêne signalée la dernière fois',
        reason: 'Amplitude douce et contrôlée aujourd’hui, sans forcer le nombre de répétitions.',
        actionLabel: `Viser ${repMin} reps`,
        suggestedWeight: 0,
        suggestedReps: repMin,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }

    if (allHitMax && lastFeel === 'clean') {
      return {
        status: 'Maîtrisé',
        badgeType: 'ok',
        showBanner: false,
        title: '',
        reason: `Plafond validé (${repsSummary} reps) — privilégiez un tempo plus lent ou +1 série.`,
        actionLabel: '',
        suggestedWeight: 0,
        suggestedReps: repMax,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }

    return {
      status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
      badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: `Dernière séance : ${repsSummary} reps.`,
      actionLabel: '',
      suggestedWeight: 0,
      suggestedReps: repMin,
      stepKg: 0,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Elastic band heuristic (1=Rouge, 2=Vert, 3=Bleu, 4=Noir)
  if (ex.isBand) {
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
    const repMin = ex.repMin || 10;
    const repMax = ex.repMax || 12;
    const lastLvl = Math.max(...lastSets.map((s) => Math.round(Number(s.weight_kg) || 0)));
    const repsListBand = lastSets.map((s) => Number(s.reps) || 0);
    const repsSummaryBand = repsListBand.join('/');
    const bandName = formatBandLabel(lastLvl);
    const allHitMaxBand = lastSets.filter((s) => Math.round(Number(s.weight_kg) || 0) >= lastLvl && Number(s.reps) >= repMax).length >= targetSets;

    if (lastFeel === 'pain') {
      const safeLvl = Math.max(1, lastLvl - 1);
      const safeBandName = formatBandLabel(safeLvl);
      return {
        status: 'Vigilance',
        badgeType: 'warn',
        showBanner: true,
        title: 'Gêne signalée la dernière fois',
        reason: `Élastique ${safeBandName} conseillé et amplitude réduite pour protéger l’épaule.`,
        actionLabel: `Passer en ${safeBandName}`,
        suggestedWeight: safeLvl,
        suggestedReps: repMin,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (isTrueBreak && lastLvl > 1) {
      const prevBandName = formatBandLabel(lastLvl - 1);
      return {
        status: 'Reprise douce',
        badgeType: 'warn',
        showBanner: true,
        title: `Reprise après ${daysSinceLast} j`,
        reason: `Élastique ${prevBandName} conseillé pour reprendre en douceur.`,
        actionLabel: `Passer en ${prevBandName}`,
        suggestedWeight: lastLvl - 1,
        suggestedReps: repMin,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (lastFeel === 'hard') {
      return {
        status: 'Consolidation',
        badgeType: 'accent',
        showBanner: false,
        title: '',
        reason: `Ressenti limite en ${bandName} (${repsSummaryBand}) — consolidez avant de changer d'élastique.`,
        actionLabel: '',
        suggestedWeight: lastLvl || 1,
        suggestedReps: repMin,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (allHitMaxBand && lastLvl >= 1 && lastLvl < 4) {
      const nextLvl = lastLvl + 1;
      const nextBandName = formatBandLabel(nextLvl);
      return {
        status: 'Prêt à monter',
        badgeType: 'ok',
        showBanner: true,
        title: `↑ Passer à l’élastique ${nextBandName}`,
        reason: `Plafond validé (${repsSummaryBand} en ${bandName}) • repartez à ${repMin} reps.`,
        actionLabel: `Passer en ${nextBandName} × ${repMin}`,
        suggestedWeight: nextLvl,
        suggestedReps: repMin,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }
    if (allHitMaxBand && lastLvl === 4) {
      return {
        status: 'Maîtrisé',
        badgeType: 'ok',
        showBanner: false,
        title: '',
        reason: `Élastique Noir maîtrisé (${repsSummaryBand} reps).`,
        actionLabel: '',
        suggestedWeight: 4,
        suggestedReps: repMax,
        stepKg: 1,
        trendPerMonth,
        daysSinceLast
      };
    }
    return {
      status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
      badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: `Dernière séance : ${repsSummaryBand}${lastLvl ? ' • élastique ' + bandName : ''}`,
      actionLabel: '',
      suggestedWeight: lastLvl || 1,
      suggestedReps: repMin,
      stepKg: 1,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Fixed-weight equipment (e.g. home KB 6 kg): never suggest +kg
  if (ex.fixedWeight) {
    const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 2);
    const repMin = ex.repMin || 6;
    const repMax = ex.repMax || 8;
    const repsList = lastSets.map((s) => Number(s.reps) || 0);
    const allHitMax = repsList.filter((r) => r >= repMax).length >= targetSets;
    if (lastFeel === 'pain' || lastFeel === 'pain_severe') {
      return {
        status: lastFeel === 'pain_severe' ? 'Gel 14 j (Douleur)' : 'Vigilance',
        badgeType: 'warn',
        showBanner: true,
        title: lastFeel === 'pain_severe' ? '🛑 Douleur ≥ 4/10 ou irradiation signalée' : 'Gêne signalée la dernière fois',
        reason: 'Amplitude strictement contrôlée et volume réduit aujourd’hui.',
        actionLabel: `Viser ${repMin} reps`,
        suggestedWeight: ex.defaultWeight || Number(lastSets[0]?.weight_kg) || 6,
        suggestedReps: repMin,
        stepKg: 0,
        trendPerMonth,
        daysSinceLast
      };
    }
    return {
      status: allHitMax ? 'Maîtrisé' : 'Consolidation',
      badgeType: allHitMax ? 'ok' : 'accent',
      showBanner: false,
      title: '',
      reason: allHitMax
        ? `Maîtrisé à ${ex.defaultWeight || lastSets[0]?.weight_kg || 6} kg (${repsList.join('/')}) — privilégiez un tempo plus lent.`
        : `Dernière séance : ${repsList.join('/')} reps @ ${ex.defaultWeight || lastSets[0]?.weight_kg || 6} kg.`,
      actionLabel: '',
      suggestedWeight: ex.defaultWeight || Number(lastSets[0]?.weight_kg) || 6,
      suggestedReps: repMin,
      stepKg: 0,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Weighted / Assisted exercises
  const unit = getExerciseWeightUnit(ex);
  const targetSets = Array.isArray(ex.sets) ? ex.sets.length : (ex.sets || 3);
  const repMin = ex.repMin || 10;
  const repMax = ex.repMax || 12;
  const lastWeights = lastSets.map((s) => Number(s.weight_kg) || 0);
  const refWeight = ex.isAssisted ? Math.min(...lastWeights) : Math.max(...lastWeights);
  const repsList = lastSets.map((s) => Number(s.reps) || 0);
  const repsSummary = repsList.join('/');

  // Joint safety guard: if last execution felt painful or severe pain/irradiation, freeze weight increase
  if ((lastFeel === 'pain' || lastFeel === 'pain_severe') && refWeight > 0) {
    const isSevere = lastFeel === 'pain_severe';
    const safeWeight = ex.isAssisted
      ? roundToStep(refWeight + step * (isSevere ? 2 : 1), step)
      : Math.max(0, roundToStep(refWeight * (isSevere ? 0.8 : 0.9), step));
    return {
      status: isSevere ? 'Gel 14 j (Douleur)' : 'Vigilance',
      badgeType: 'warn',
      showBanner: true,
      title: isSevere ? '🛑 Douleur ≥ 4/10 ou irradiation signalée' : 'Gêne signalée la dernière fois (≤ 3/10)',
      reason: isSevere
        ? 'Charge gelée 14 jours : privilégiez une variante sans douleur ou consultez un pro de santé en cas d’irradiation.'
        : 'Privilégiez la propreté articulaire (L5-S1 / épaule) avec une charge allégée ou stable.',
      actionLabel: `Alléger à ${safeWeight} ${unit}`,
      suggestedWeight: safeWeight,
      suggestedReps: repMin,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  if (isTrueBreak && refWeight > 0) {
    const rawTarget = ex.isAssisted ? refWeight * 1.1 : refWeight * 0.9;
    let repriseWeight = roundToStep(rawTarget, step);
    if (repriseWeight === refWeight) {
      repriseWeight = ex.isAssisted ? refWeight + step : Math.max(0, refWeight - step);
    }
    return {
      status: 'Reprise douce',
      badgeType: 'warn',
      showBanner: true,
      title: `Reprise après ${daysSinceLast} j`,
      reason: `Charge allégée de ~10 % conseillée pour protéger les tendons.`,
      actionLabel: `Appliquer ${repriseWeight} ${unit}`,
      suggestedWeight: repriseWeight,
      suggestedReps: repMin,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  if (lastFeel === 'hard') {
    return {
      status: 'Consolidation',
      badgeType: 'accent',
      showBanner: false,
      title: '',
      reason: `Ressenti limite la dernière fois (${repsSummary} @ ${refWeight} ${unit}) — consolidez proprement avant de monter.`,
      actionLabel: '',
      suggestedWeight: refWeight,
      suggestedReps: repMin,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  // Require at least `targetSets` working sets at refWeight hitting repMax:
  // still blocks drop-sets on 3 sets, while never penalizing bonus "+ Série" volume!
  const setsAtRefAndMaxCount = lastSets.filter((s) => {
    const w = Number(s.weight_kg) || 0;
    const r = Number(s.reps) || 0;
    const weightOk = ex.isAssisted ? (w <= refWeight + 0.01) : (w >= refWeight - 0.01);
    return weightOk && r >= repMax;
  }).length;
  const allSetsAtRefAndMax = setsAtRefAndMaxCount >= targetSets;

  if (allSetsAtRefAndMax && (refWeight > 0 || !ex.isAssisted)) {
    const newW = ex.isAssisted ? Math.max(0, roundToStep(refWeight - step, step)) : roundToStep(refWeight + step, step);
    // Always reset cleanly to repMin per double-progression safety memo
    const targetR = repMin;
    const sign = ex.isAssisted ? '-' : '+';
    return {
      status: 'Prêt à monter',
      badgeType: 'ok',
      showBanner: true,
      title: `${ex.isAssisted ? '↓' : '↑'} ${sign}${step} ${unit} conseillé`,
      reason: `Plafond validé (${repsSummary} @ ${refWeight} ${unit}) • repartez proprement à ${targetR} reps.`,
      actionLabel: `Appliquer ${newW} ${unit} × ${targetR}`,
      suggestedWeight: newW,
      suggestedReps: targetR,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  if (hist.length >= 2) {
    const prevEntry = hist[hist.length - 2];
    const prevSets = [...prevEntry.sets].sort((a, b) => a.set_number - b.set_number);
    const prevW = ex.isAssisted
      ? Math.min(...prevSets.map((s) => Number(s.weight_kg) || 0))
      : Math.max(...prevSets.map((s) => Number(s.weight_kg) || 0));
    const sameWeight = Math.abs(prevW - refWeight) < 0.01;
    const nearCap = (setsArr, targetW) => {
      const atTarget = setsArr.filter((s) => {
        const w = Number(s.weight_kg) || 0;
        return ex.isAssisted ? (w <= targetW + 0.01) : (w >= targetW - 0.01);
      });
      if (atTarget.length < targetSets) return false;
      const topSets = atTarget.slice(0, targetSets);
      const totalReps = topSets.reduce((a, s) => a + (Number(s.reps) || 0), 0);
      const capTotal = targetSets * repMax;
      return totalReps >= capTotal - 1 && totalReps < capTotal && Number(topSets[0].reps) >= repMax;
    };
    if (sameWeight && nearCap(lastSets, refWeight) && nearCap(prevSets, prevW)) {
      const newW = ex.isAssisted ? Math.max(0, roundToStep(refWeight - step, step)) : roundToStep(refWeight + step, step);
      return {
        status: 'Prêt à tenter',
        badgeType: 'accent',
        showBanner: true,
        title: `Quasi-plafond depuis 2 séances`,
        reason: `À 1 rep du plafond sur ${targetSets} séries @ ${refWeight} ${unit} (${repsSummary}) → tentez ${newW} ${unit} × ${repMin} aujourd’hui.`,
        actionLabel: `Tenter ${newW} ${unit} × ${repMin}`,
        suggestedWeight: newW,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }

    // Intra-session fatigue drop-off detector (e.g. 11/9/7 repeatedly at 50 kg -> -36% drop)
    const hasHighRepDrop = (setsArr) => {
      if (setsArr.length < 3) return false;
      const rFirst = Number(setsArr[0].reps) || 0;
      const rLast = Number(setsArr[setsArr.length - 1].reps) || 0;
      const wFirst = Number(setsArr[0].weight_kg) || 0;
      const wLast = Number(setsArr[setsArr.length - 1].weight_kg) || 0;
      if (Math.abs(wFirst - wLast) > 0.01) return false;
      if (rFirst < repMin || rLast <= 0) return false;
      return ((rFirst - rLast) / rFirst) >= 0.30;
    };
    if (sameWeight && hasHighRepDrop(lastSets) && hasHighRepDrop(prevSets)) {
      const r1 = repsList[0] || repMin;
      const rLast = repsList[repsList.length - 1] || 0;
      const dropPct = Math.round(((r1 - rLast) / Math.max(1, r1)) * 100);
      const pacedRep = Math.max(repMin, r1 - 1);
      return {
        status: 'Gestion fatigue',
        badgeType: 'accent',
        showBanner: true,
        title: `Forte chute de reps (-${dropPct} % entre S1 et S${repsList.length})`,
        reason: `S1 trop proche de l’échec (${repsSummary} @ ${refWeight} ${unit}). Gardez 1–2 reps en réserve sur S1 (ex. ${pacedRep}/${pacedRep}/${Math.max(repMin - 1, pacedRep - 1)}) avec 2 min de repos.`,
        actionLabel: `Cibler ${pacedRep} reps propres`,
        suggestedWeight: refWeight,
        suggestedReps: pacedRep,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }
  }

  if (hist.length >= 3 && trendPerMonth !== null && trendPerMonth <= 0) {
    const last3 = trendSamples.slice(-3);
    const baseVal = last3[0].value;
    const endVal = last3[last3.length - 1].value;
    const dropPct = baseVal > 0 ? ((endVal - baseVal) / baseVal) * 100 : 0;
    if (dropPct <= -5 && (ex.isAssisted || refWeight > step)) {
      const deloadW = ex.isAssisted
        ? roundToStep(refWeight + step, step)
        : roundToStep(refWeight * 0.9, step);
      return {
        status: 'Fatigue / Deload',
        badgeType: 'warn',
        showBanner: true,
        title: `Baisse récente détectée`,
        reason: `Performance en recul sur 3 séances → séance de décharge légère conseillée.`,
        actionLabel: `Deload ${deloadW} ${unit}`,
        suggestedWeight: deloadW,
        suggestedReps: repMin,
        stepKg: step,
        trendPerMonth,
        daysSinceLast
      };
    }
    const nextRepS1 = Math.min(repMax, (repsList[0] || repMin) + 1);
    return {
      status: 'Plateau',
      badgeType: 'warn',
      showBanner: true,
      title: `Plateau sur 3+ séances`,
      reason: `Charge stable (${refWeight} ${unit}) → visez +1 rep sur la série 1 (${nextRepS1} reps).`,
      actionLabel: `Viser ${nextRepS1} reps en S1`,
      suggestedWeight: refWeight,
      suggestedReps: nextRepS1,
      onlyFirstSetRep: true,
      stepKg: step,
      trendPerMonth,
      daysSinceLast
    };
  }

  return {
    status: trendPerMonth > 0 ? 'En progression' : 'Consolidation',
    badgeType: trendPerMonth > 0 ? 'ok' : 'accent',
    showBanner: false,
    title: '',
    reason: `Dernière séance : ${repsSummary} @ ${refWeight} ${unit} • pas détecté ${step} ${unit}.`,
    actionLabel: '',
    suggestedWeight: null,
    suggestedReps: repMin,
    stepKg: step,
    trendPerMonth,
    daysSinceLast
  };
}

export function getPreviousExerciseData(sessions, allSets, plans, exerciseId) {
  const hist = getExerciseSessionHistory(sessions, allSets, exerciseId);
  if (hist.length === 0) {
    return { lastSets: [], lastBpms: [], advice: analyzeExerciseProgression(sessions, allSets, plans, exerciseId) };
  }
  const latest = hist[hist.length - 1];
  const sortedSets = [...latest.sets].sort((a, b) => a.set_number - b.set_number);
  const lastMeta = parseSessionMeta(latest.session);
  const lastBpms = sortedSets.map((s) => getCardioSetBpm(lastMeta, s));
  return {
    lastSets: sortedSets,
    lastBpms,
    advice: analyzeExerciseProgression(sessions, allSets, plans, exerciseId, null, hist),
    lastDate: latest.session.started_at
  };
}

export function getIsoWeekKey(dateObj) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

const DEFAULT_USER_BW_KG = 90;

export function computeExerciseUnitPerf(ex, sets) {
  if (!sets || !sets.length) return 0;
  const mult = ex?.perSide ? 2 : 1;
  if (ex?.isTimed && ex?.hasWeight) {
    return Math.max(...sets.map((s) => {
      const w = Number(s.weight_kg) || 0;
      const r = Number(s.reps) || 0;
      return w > 0 ? w * r : r;
    }));
  }
  if (ex?.isMinutes) {
    const totalMin = sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0);
    const maxW = Math.max(0, ...sets.map((s) => Number(s.weight_kg) || 0));
    return maxW > 0 ? maxW * Math.sqrt(Math.max(1, totalMin)) : totalMin;
  }
  if (ex?.isTimed || ex?.isBodyweight) {
    return sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0) / sets.length;
  }
  if (ex?.isBand) {
    return Math.max(...sets.map((s) => {
      const lvl = Math.max(1, Math.round(Number(s.weight_kg) || 1));
      const r = Number(s.reps) || 0;
      return (lvl * 10 + r * 0.4) * mult;
    }));
  }
  if (ex?.isAssisted) {
    return Math.max(...sets.map((s) => {
      const eff = Math.max(5, getEffectiveLoadKg(s.weight_kg, ex));
      return estimate1RM(eff, s.reps);
    }));
  }
  return Math.max(...sets.map((s) => estimate1RM(getEffectiveLoadKg(s.weight_kg, ex), s.reps)));
}

export function computeSessionPerfScore(plans, sessSets) {
  let score = 0;
  sessSets.forEach((st) => {
    const ex = findPlanExercise(plans, st.exercise_id);
    const mult = ex?.perSide ? 2 : 1;
    const r = Number(st.reps) || 0;
    const w = Number(st.weight_kg) || 0;
    if (ex?.isCardio || ex?.isMinutes || ex?.chain === 'cardio' || CARDIO_EXERCISE_IDS.has(st.exercise_id)) {
      score += r * 12;
    } else if (ex?.isTimed && ex?.hasWeight) {
      score += w > 0 ? getEffectiveLoadKg(w, ex) * r * mult * 0.25 : r * mult * 2;
    } else if (ex?.isTimed) {
      score += r * mult * 2;
    } else if (ex?.isBodyweight) {
      score += 10 * r * mult;
    } else if (ex?.isBand) {
      const lvl = Math.max(1, Math.round(w || 1));
      score += lvl * 5 * r * mult;
    } else if (ex?.isAssisted) {
      const eff = Math.max(5, getEffectiveLoadKg(w, ex));
      score += eff * r;
    } else {
      score += getSetTonnage(st, ex);
    }
  });
  return score;
}

export function computeSessionRealRestStats(sessAllSets) {
  if (!Array.isArray(sessAllSets) || sessAllSets.length < 3) return null;
  const times = sessAllSets
    .map((s) => new Date(s.created_at).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => a - b);
  if (times.length < 3) return null;

  const gaps = [];
  for (let i = 1; i < times.length; i++) {
    const gapSec = (times[i] - times[i - 1]) / 1000;
    if (gapSec >= 10 && gapSec <= 600) gaps.push(gapSec);
  }
  if (gaps.length < 2) return null;

  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return {
    avgRestSec: Math.round(avg),
    sampleCount: gaps.length,
    firstAt: new Date(times[0]).toISOString(),
    lastAt: new Date(times[times.length - 1]).toISOString()
  };
}

export function computeChronologicalSessionInsights(plans, sessions, allSets) {
  const asc = [...sessions].sort((a, b) => new Date(a.started_at) - new Date(b.started_at));
  const insights = new Map();
  const bestByCanon = new Map();
  const exoPerfHistByCanon = new Map();
  const prevScoreByPlan = { A: [], B: [], M: [] };
  let prevGymTime = null;
  let prevAnyTime = null;

  asc.forEach((sess) => {
    const meta = parseSessionMeta(sess);
    const sessAllSets = allSets.filter((st) => st.session_id === sess.id);
    const sessSets = sessAllSets.filter((st) => !st.is_warmup);
    const score = computeSessionPerfScore(plans, sessSets);

    let tonnage = 0;
    const byExo = new Map();
    const byExoAll = new Map();
    sessAllSets.forEach((st) => {
      if (!byExoAll.has(st.exercise_id)) byExoAll.set(st.exercise_id, []);
      byExoAll.get(st.exercise_id).push(st);
    });
    sessSets.forEach((st) => {
      const ex = findPlanExercise(plans, st.exercise_id);
      tonnage += getSetTonnage(st, ex);
      if (!byExo.has(st.exercise_id)) byExo.set(st.exercise_id, []);
      byExo.get(st.exercise_id).push(st);
    });

    const prExerciseIds = new Set();
    const commonDeltas = [];
    byExo.forEach((sets, exId) => {
      const ex = findPlanExercise(plans, exId);
      const canon = getCanonicalExerciseKey(exId);

      // Normalized common-exercise performance comparison vs last 3 occurrences of the same exercise
      if (!ex?.noProgress) {
        const curPerf = computeExerciseUnitPerf(ex, sets);
        const histArr = exoPerfHistByCanon.get(canon) || [];
        if (curPerf > 0 && histArr.length > 0) {
          const baseSlice = histArr.slice(-3);
          const avgBase = baseSlice.reduce((a, b) => a + b, 0) / baseSlice.length;
          if (avgBase > 0) {
            const pct = Math.max(-40, Math.min(40, ((curPerf - avgBase) / avgBase) * 100));
            commonDeltas.push(pct);
          }
        }
        if (curPerf > 0) {
          histArr.push(curPerf);
          exoPerfHistByCanon.set(canon, histArr);
        }
      }

      const rec = bestByCanon.get(canon) || {
        bestWeight: 0,
        best1RM: 0,
        minAssist: Infinity,
        bestSec: 0,
        bestCarryScore: 0,
        bestBand: 0,
        bestBandReps: 0,
        bestBwReps: 0,
        seenCount: 0
      };

      let beatPr = false;
      if (ex?.noProgress) {
        beatPr = false;
      } else if (ex?.isTimed && ex?.hasWeight) {
        const sMaxW = Math.max(...sets.map((s) => Number(s.weight_kg) || 0));
        const sMaxSec = Math.max(...sets.map((s) => Number(s.reps) || 0));
        const sMaxCarry = Math.max(...sets.map((s) => {
          const w = Number(s.weight_kg) || 0;
          const r = Number(s.reps) || 0;
          return w > 0 ? w * r : r;
        }));
        if (rec.seenCount > 0 && (
          sMaxW > rec.bestWeight
          || (sMaxW >= rec.bestWeight && sMaxSec > rec.bestSec)
          || sMaxCarry > rec.bestCarryScore
        )) {
          beatPr = true;
        }
        if (sMaxW > rec.bestWeight) rec.bestWeight = sMaxW;
        if (sMaxSec > rec.bestSec) rec.bestSec = sMaxSec;
        if (sMaxCarry > rec.bestCarryScore) rec.bestCarryScore = sMaxCarry;
      } else if (ex?.isTimed) {
        const sMax = ex?.isMinutes
          ? sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0)
          : Math.max(...sets.map((s) => Number(s.reps) || 0));
        if (rec.seenCount > 0 && sMax > rec.bestSec) beatPr = true;
        if (sMax > rec.bestSec) rec.bestSec = sMax;
      } else if (ex?.isBand) {
        const sMaxLvl = Math.max(...sets.map((s) => Math.round(Number(s.weight_kg) || 0)));
        const sMaxRepsAtTop = Math.max(
          0,
          ...sets
            .filter((s) => Math.round(Number(s.weight_kg) || 0) === sMaxLvl)
            .map((s) => Number(s.reps) || 0)
        );
        if (rec.seenCount > 0 && (
          sMaxLvl > rec.bestBand
          || (sMaxLvl === rec.bestBand && sMaxRepsAtTop > rec.bestBandReps)
        )) {
          beatPr = true;
        }
        if (sMaxLvl > rec.bestBand) {
          rec.bestBand = sMaxLvl;
          rec.bestBandReps = sMaxRepsAtTop;
        } else if (sMaxLvl === rec.bestBand && sMaxRepsAtTop > rec.bestBandReps) {
          rec.bestBandReps = sMaxRepsAtTop;
        }
      } else if (ex?.isBodyweight) {
        const sMaxReps = Math.max(...sets.map((s) => Number(s.reps) || 0));
        if (rec.seenCount > 0 && sMaxReps > rec.bestBwReps) beatPr = true;
        if (sMaxReps > rec.bestBwReps) rec.bestBwReps = sMaxReps;
      } else if (ex?.isAssisted) {
        const sMin = Math.min(...sets.map((s) => Number(s.weight_kg) || 0));
        if (rec.seenCount > 0 && sMin < rec.minAssist) beatPr = true;
        if (sMin < rec.minAssist) rec.minAssist = sMin;
      } else {
        const sMaxW = Math.max(...sets.map((s) => Number(s.weight_kg) || 0));
        const sMax1RM = Math.max(...sets.map((s) => estimate1RM(s.weight_kg, s.reps)));
        if (rec.seenCount > 0 && (sMaxW > rec.bestWeight || sMax1RM > rec.best1RM + 0.4)) {
          beatPr = true;
        }
        if (sMaxW > rec.bestWeight) rec.bestWeight = sMaxW;
        if (sMax1RM > rec.best1RM) rec.best1RM = sMax1RM;
      }
      rec.seenCount++;
      bestByCanon.set(canon, rec);
      if (beatPr) prExerciseIds.add(exId);
    });

    const deltaPct = commonDeltas.length > 0
      ? Math.round(commonDeltas.reduce((a, b) => a + b, 0) / commonDeltas.length)
      : null;

    if ((meta.plan === 'A' || meta.plan === 'B' || meta.plan === 'M') && deltaPct !== null) {
      prevScoreByPlan[meta.plan].push(deltaPct);
    }

    const curTime = new Date(sess.started_at).getTime();
    let gapHours = null;
    let gymGapHours = null;
    if (prevAnyTime !== null && !Number.isNaN(curTime)) {
      gapHours = (curTime - prevAnyTime) / 3600000;
    }
    if ((meta.plan === 'A' || meta.plan === 'B') && !Number.isNaN(curTime)) {
      if (prevGymTime !== null) gymGapHours = (curTime - prevGymTime) / 3600000;
      prevGymTime = curTime;
    }
    if (!Number.isNaN(curTime)) prevAnyTime = curTime;

    const didOptions = meta.options || Array.from(byExo.keys()).some((id) => findPlanExercise(plans, id)?.priority === 'Option');
    const durationMin = Math.max(1, Math.round((sess.duration_seconds || 0) / 60));
    const kgPerMin = Math.round(tonnage / durationMin);
    const realRest = computeSessionRealRestStats(sessAllSets);

    insights.set(sess.id, {
      tonnage,
      score,
      prExerciseIds,
      deltaPct,
      gapHours,
      gymGapHours,
      didOptions,
      kgPerMin,
      realRest,
      byExo,
      byExoAll,
      setsCount: sessSets.length
    });
  });

  return { insights, prevScoreByPlan };
}

export function computeHistoryPulse(sessions, insightsMap, scoresByPlan) {
  const sortedDesc = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
  if (!sortedDesc.length) return null;

  const now = Date.now();
  const last30 = sortedDesc.filter((s) => (now - new Date(s.started_at).getTime()) <= 30 * 86400000);
  const cadenceSrc = last30.length >= 2 ? last30 : sortedDesc.slice(0, 6);
  let avgGapDays = null;
  if (cadenceSrc.length >= 2) {
    let totalGap = 0;
    for (let i = 0; i < cadenceSrc.length - 1; i++) {
      totalGap += (new Date(cadenceSrc[i].started_at) - new Date(cadenceSrc[i + 1].started_at)) / 86400000;
    }
    avgGapDays = Math.round((totalGap / (cadenceSrc.length - 1)) * 10) / 10;
  }

  let rhythmLabel = 'Démarrage';
  let rhythmTone = 'accent';
  if (avgGapDays !== null) {
    if (avgGapDays <= 4.5) { rhythmLabel = '🔥 Rythme 2×/sem'; rhythmTone = 'ok'; }
    else if (avgGapDays <= 8.5) { rhythmLabel = '✅ Rythme 1×/sem'; rhythmTone = 'ok'; }
    else { rhythmLabel = `⏱️ 1 séance / ${avgGapDays} j`; rhythmTone = 'warn'; }
  }

  const weekSet = new Set(sortedDesc.map((s) => getIsoWeekKey(new Date(s.started_at))));
  let streakWeeks = 0;
  const probe = new Date();
  if (!weekSet.has(getIsoWeekKey(probe))) {
    probe.setDate(probe.getDate() - 7);
  }
  while (weekSet.has(getIsoWeekKey(probe))) {
    streakWeeks++;
    probe.setDate(probe.getDate() - 7);
  }

  const latestGymSess = sortedDesc.find((s) => {
    const p = parseSessionMeta(s).plan;
    return p === 'A' || p === 'B';
  });
  const latestGymGapH = latestGymSess ? insightsMap.get(latestGymSess.id)?.gymGapHours : null;
  const shortRecoveryWarning = latestGymGapH !== null && latestGymGapH !== undefined && latestGymGapH < 48;

  const calcPlanTrend = (deltaArr) => {
    if (!deltaArr || !deltaArr.length) return null;
    // Latest normalized common-exercise delta % for this plan (immune to skipped options / variants)
    return deltaArr[deltaArr.length - 1];
  };
  const trendA = calcPlanTrend(scoresByPlan.A);
  const trendB = calcPlanTrend(scoresByPlan.B);
  const trendM = calcPlanTrend(scoresByPlan.M);

  // Sauna metrics strictly scoped to Gym (A/B) sessions
  const gymAsc = [...sortedDesc].reverse().filter((s) => {
    const p = parseSessionMeta(s).plan;
    return p === 'A' || p === 'B';
  });
  const afterSaunaDeltas = [];
  const afterNoSaunaDeltas = [];
  let saunaTotal = 0;
  gymAsc.forEach((s, i) => {
    const m = parseSessionMeta(s);
    if (m.sauna) saunaTotal++;
    if (i < gymAsc.length - 1) {
      const nextDelta = insightsMap.get(gymAsc[i + 1].id)?.deltaPct;
      if (nextDelta !== null && nextDelta !== undefined) {
        if (m.sauna) afterSaunaDeltas.push(nextDelta);
        else afterNoSaunaDeltas.push(nextDelta);
      }
    }
  });

  let saunaSummary = gymAsc.length
    ? `${saunaTotal} / ${gymAsc.length} séances salle avec Sauna`
    : 'Aucune séance salle enregistrée';
  if (afterSaunaDeltas.length >= 3 && afterNoSaunaDeltas.length >= 3) {
    const avgS = Math.round(afterSaunaDeltas.reduce((a, b) => a + b, 0) / afterSaunaDeltas.length);
    const avgN = Math.round(afterNoSaunaDeltas.reduce((a, b) => a + b, 0) / afterNoSaunaDeltas.length);
    saunaSummary = `Perf salle suivante : ${avgS >= 0 ? '+' : ''}${avgS} % après Sauna vs ${avgN >= 0 ? '+' : ''}${avgN} % sans`;
  }

  const daysSinceLast = Math.floor((now - new Date(sortedDesc[0].started_at).getTime()) / 86400000);

  return {
    rhythmLabel,
    rhythmTone,
    avgGapDays,
    streakWeeks,
    shortRecoveryWarning,
    trendA,
    trendB,
    trendM,
    saunaSummary,
    daysSinceLast
  };
}

/**
 * Evaluates whether the user has done at least 10 minutes of Zone 2 cardio
 * within the last 10 days (weekly cardio goal reminder).
 */
export function computeCardioStatus(sessions, allSets, plans, nowMs = Date.now()) {
  const sessionMap = new Map();
  (sessions || []).forEach((s) => sessionMap.set(s.id, s));

  const cardioMinutesBySession = new Map();
  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    const canon = getCanonicalExerciseKey(st.exercise_id);
    const isCardio = canon === 'cardio_z2_shared'
      || canon === 'cardio_stairs_shared'
      || ex?.isCardio
      || ex?.chain === 'cardio'
      || (ex?.isMinutes && /cardio/i.test(ex?.name || ''));
    if (!isCardio) return;

    const mins = ex?.isMinutes ? (Number(st.reps) || 0) : Math.round((Number(st.reps) || 0) / 60);
    if (mins <= 0) return;
    cardioMinutesBySession.set(st.session_id, (cardioMinutesBySession.get(st.session_id) || 0) + mins);
  });

  let latestQualifying = null;
  let latestAny = null;

  cardioMinutesBySession.forEach((totalMin, sessId) => {
    const sess = sessionMap.get(sessId);
    if (!sess) return;
    const ts = new Date(sess.started_at).getTime();
    if (Number.isNaN(ts)) return;
    if (!latestAny || ts > latestAny.ts) {
      latestAny = { ts, iso: sess.started_at, minutes: totalMin, sessionId: sessId };
    }
    if (totalMin >= 10 && (!latestQualifying || ts > latestQualifying.ts)) {
      latestQualifying = { ts, iso: sess.started_at, minutes: totalMin, sessionId: sessId };
    }
  });

  const hasSessions = (sessions || []).length > 0;
  const weekStartMs = getMondayStart(new Date(nowMs)).getTime();
  const doneThisWeek = Boolean(
    latestQualifying && latestQualifying.ts >= weekStartMs
  );

  if (!latestQualifying) {
    return {
      status: hasSessions ? 'overdue' : 'new',
      isDue: hasSessions,
      neverDone: true,
      daysSinceCardio: null,
      lastCardioAt: latestAny?.iso || null,
      lastCardioMin: latestAny?.minutes || 0,
      doneThisWeek: false
    };
  }

  const elapsedDays = (nowMs - latestQualifying.ts) / 86400000;
  const daysSinceCardio = getLocalCalendarDaysBetween(latestQualifying.iso, nowMs);
  const isDue = elapsedDays > 10;
  const status = isDue ? 'overdue' : (daysSinceCardio <= 7 ? 'ok' : 'approaching');

  return {
    status,
    isDue,
    neverDone: false,
    daysSinceCardio,
    lastCardioAt: latestQualifying.iso,
    lastCardioMin: latestQualifying.minutes,
    doneThisWeek
  };
}

function matchesStatsScope(planKey, scope) {
  if (scope === 'gym') return planKey === 'A' || planKey === 'B';
  if (scope === 'M') return planKey === 'M';
  return true;
}

function getMondayStart(dateObj) {
  const d = new Date(dateObj);
  const day = d.getDay();
  const diffToMon = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diffToMon);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Computes current week's motivational ring goals (Salle A/B, Maison, Cardio Z2)
 * plus lifetime cumulative milestones and weekly streak.
 */
export function computeWeeklyGoals(sessions, allSets, plans, nowMs = Date.now()) {
  const nowDate = new Date(nowMs);
  const mondayStart = getMondayStart(nowDate);
  const mondayMs = mondayStart.getTime();
  const nextMonday = new Date(mondayStart);
  nextMonday.setDate(nextMonday.getDate() + 7);
  const nextMondayMs = nextMonday.getTime();

  let gymCount = 0;
  let maisonCount = 0;
  let totalTonnageKg = 0;
  let totalDurationSec = 0;
  const weekSessionIds = new Set();
  const weekSet = new Set();

  (sessions || []).forEach((s) => {
    const ts = new Date(s.started_at).getTime();
    if (Number.isNaN(ts)) return;
    totalDurationSec += Number(s.duration_seconds) || 0;
    const d = new Date(ts);
    weekSet.add(getIsoWeekKey(d));
    if (ts >= mondayMs && ts < nextMondayMs) {
      weekSessionIds.add(s.id);
      const p = parseSessionMeta(s).plan;
      if (p === 'A' || p === 'B') gymCount++;
      else if (p === 'M') maisonCount++;
    }
  });

  let cardioMinutes = 0;
  const fourWeeksAgoMs = nowMs - 28 * 86400000;
  let recent4wCardioMin = 0;
  const sessMap = new Map();
  (sessions || []).forEach((s) => sessMap.set(s.id, s));
  const effSamples = [];

  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    totalTonnageKg += getSetTonnage(st, ex);
    const canon = getCanonicalExerciseKey(st.exercise_id);
    const isCardio = canon === 'cardio_z2_shared'
      || canon === 'cardio_stairs_shared'
      || ex?.isCardio
      || ex?.chain === 'cardio';
    if (isCardio) {
      const mins = ex?.isMinutes ? (Number(st.reps) || 0) : Math.round((Number(st.reps) || 0) / 60);
      if (weekSessionIds.has(st.session_id) && mins > 0) {
        cardioMinutes += mins;
      }
      const sess = sessMap.get(st.session_id);
      if (sess) {
        const ts = new Date(sess.started_at).getTime();
        if (!Number.isNaN(ts) && ts >= fourWeeksAgoMs && mins > 0) {
          recent4wCardioMin += mins;
        }
        const watts = Number(st.weight_kg) || 0;
        const bpm = getCardioSetBpm(parseSessionMeta(sess), st);
        if (watts > 0 && bpm > 0 && !Number.isNaN(ts)) {
          effSamples.push({ ts, eff: Math.round((watts / bpm) * 100) / 100, watts, bpm });
        }
      }
    }
  });

  effSamples.sort((a, b) => a.ts - b.ts);
  let cardioEfficiency = null;
  if (effSamples.length > 0) {
    const latest = effSamples[effSamples.length - 1];
    const prev = effSamples.length > 1 ? effSamples[effSamples.length - 2] : null;
    const deltaPct = prev && prev.eff > 0
      ? Math.round(((latest.eff - prev.eff) / prev.eff) * 100)
      : null;
    cardioEfficiency = {
      latestEff: latest.eff,
      latestWatts: latest.watts,
      latestBpm: latest.bpm,
      deltaPct,
      sampleCount: effSamples.length
    };
  }

  const avgWeeklyCardio4w = recent4wCardioMin / 4;
  const cardioProgressiveTarget = avgWeeklyCardio4w >= 55 ? 90 : (avgWeeklyCardio4w >= 25 ? 60 : 30);

  let streakWeeks = 0;
  const probe = new Date(nowMs);
  if (!weekSet.has(getIsoWeekKey(probe))) {
    probe.setDate(probe.getDate() - 7);
  }
  while (weekSet.has(getIsoWeekKey(probe))) {
    streakWeeks++;
    probe.setDate(probe.getDate() - 7);
  }

  return {
    gymCount,
    gymFloor: 1,
    gymTarget: 2,
    maisonCount,
    maisonFloor: 1,
    maisonTarget: 2,
    cardioMinutes,
    cardioFloor: 10,
    cardioTarget: 15,
    cardioProgressiveTarget,
    cardioQualified: cardioMinutes >= 10,
    cardioEfficiency,
    streakWeeks,
    totalSessions: (sessions || []).length,
    totalTonnageKg: Math.round(totalTonnageKg),
    totalDurationSec
  };
}

/**
 * Aggregates workout frequency, tonnage, duration, and sets by week (12w),
 * month (12m), or year (3+ years) for the general stats bar charts.
 */
export function computeTimeSeriesBuckets(sessions, allSets, plans, options = {}) {
  const { granularity = 'week', scope = 'all', nowMs = Date.now() } = options;
  const now = new Date(nowMs);
  const MONTH_SHORT = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

  const buckets = [];
  const bucketMap = new Map();

  const makeBucket = (key, label, detailLabel) => ({
    key,
    label,
    detailLabel,
    sessions: 0,
    countA: 0,
    countB: 0,
    countM: 0,
    countOther: 0,
    tonnage: 0,
    durationMin: 0,
    sets: 0,
    cardioMin: 0
  });

  const scopedSessions = (sessions || []).filter((s) => matchesStatsScope(parseSessionMeta(s).plan, scope));

  if (granularity === 'week') {
    const curMon = getMondayStart(now);
    for (let i = 11; i >= 0; i--) {
      const startD = new Date(curMon);
      startD.setDate(curMon.getDate() - i * 7);
      const endD = new Date(startD);
      endD.setDate(startD.getDate() + 6);
      const key = getIsoWeekKey(startD);
      const weekNum = key.split('-W')[1] || '';
      const label = `S${weekNum}`;
      const fmtDay = (d) => `${d.getDate()} ${MONTH_SHORT[d.getMonth()].toLowerCase()}.`;
      const detailLabel = `Sem. ${weekNum} (${fmtDay(startD)} – ${fmtDay(endD)})`;
      const b = makeBucket(key, label, detailLabel);
      buckets.push(b);
      bucketMap.set(key, b);
    }
  } else if (granularity === 'month') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const label = MONTH_SHORT[m];
      const detailLabel = `${MONTH_SHORT[m]} ${y}`;
      const b = makeBucket(key, label, detailLabel);
      buckets.push(b);
      bucketMap.set(key, b);
    }
  } else {
    const nowYear = now.getFullYear();
    let minYear = nowYear - 2;
    scopedSessions.forEach((s) => {
      const y = new Date(s.started_at).getFullYear();
      if (!Number.isNaN(y) && y < minYear) minYear = y;
    });
    for (let y = minYear; y <= nowYear; y++) {
      const key = String(y);
      const b = makeBucket(key, key, `Année ${y}`);
      buckets.push(b);
      bucketMap.set(key, b);
    }
  }

  const sessToBucket = new Map();
  scopedSessions.forEach((s) => {
    const d = new Date(s.started_at);
    if (Number.isNaN(d.getTime())) return;
    let key = '';
    if (granularity === 'week') key = getIsoWeekKey(d);
    else if (granularity === 'month') key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    else key = String(d.getFullYear());

    const b = bucketMap.get(key);
    if (!b) return;
    sessToBucket.set(s.id, b);
    b.sessions++;
    b.durationMin += Math.round((Number(s.duration_seconds) || 0) / 60);
    const p = parseSessionMeta(s).plan;
    if (p === 'A') b.countA++;
    else if (p === 'B') b.countB++;
    else if (p === 'M') b.countM++;
    else b.countOther++;
  });

  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    const b = sessToBucket.get(st.session_id);
    if (!b) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    b.sets++;
    b.tonnage += getSetTonnage(st, ex);
    const canon = getCanonicalExerciseKey(st.exercise_id);
    const isCardio = canon === 'cardio_z2_shared'
      || canon === 'cardio_stairs_shared'
      || ex?.isCardio
      || ex?.chain === 'cardio';
    if (isCardio) {
      const mins = ex?.isMinutes ? (Number(st.reps) || 0) : Math.round((Number(st.reps) || 0) / 60);
      if (mins > 0) b.cardioMin += mins;
    }
  });

  buckets.forEach((b) => { b.tonnage = Math.round(b.tonnage); });
  return buckets;
}

/**
 * Distribution of sessions across weekdays (Monday=0 .. Sunday=6).
 */
export function computeWeekdayDistribution(sessions, scope = 'all') {
  const DAYS = [
    { dayIdx: 0, label: 'Lun', short: 'L' },
    { dayIdx: 1, label: 'Mar', short: 'M' },
    { dayIdx: 2, label: 'Mer', short: 'M' },
    { dayIdx: 3, label: 'Jeu', short: 'J' },
    { dayIdx: 4, label: 'Ven', short: 'V' },
    { dayIdx: 5, label: 'Sam', short: 'S' },
    { dayIdx: 6, label: 'Dim', short: 'D' }
  ].map((d) => ({ ...d, count: 0, countA: 0, countB: 0, countM: 0 }));

  (sessions || []).forEach((s) => {
    const p = parseSessionMeta(s).plan;
    if (!matchesStatsScope(p, scope)) return;
    const d = new Date(s.started_at);
    if (Number.isNaN(d.getTime())) return;
    const idx = (d.getDay() + 6) % 7;
    const slot = DAYS[idx];
    slot.count++;
    if (p === 'A') slot.countA++;
    else if (p === 'B') slot.countB++;
    else if (p === 'M') slot.countM++;
  });

  return DAYS;
}

/* ═══════════════════════════════════════════════
   OVERLOAD, FREQUENCY & JOINT-STRESS ALERTS
   ═══════════════════════════════════════════════ */
const SHOULDER_HIGH_IDS = new Set([
  'b_assisted_dip',
  'b_neutral_chest_press',
  'a_incline_press',
  'a_flat_press',
  'a_pec_deck',
  'b_pec_deck',
  'pec_deck_shared',
  'lib_pec_fly',
  'lib_shoulder_press',
  'b_plank_pull',
  'm_11b_crow_pose',
  'm_12b_pseudo_planche_lean',
  'm_12d_tempo_pushups',
  'm_12e_decline_pushups',
  'm_test_pushups_max'
]);
const SHOULDER_PAIN_WATCH_IDS = new Set([
  ...SHOULDER_HIGH_IDS,
  'b_ext_rot_opt',
  'b_reverse_pec',
  'a_pec_deck',
  'b_pec_deck',
  'pec_deck_shared',
  'a_face_pull',
  'a_dead_hang',
  'b_dead_hang',
  'dead_hang_shared',
  'b_assisted_pullup',
  'm_05_kb_halo',
  'm_05b_kb_bottoms_up_hold',
  'm_12c_lsit',
  'm_e2_moulin',
  'm_02_band_dislocates'
]);
const L5S1_HEAVY_IDS = new Set([
  'a_leg_press',
  'a_leg_press_single',
  'b_hip_thrust_opt',
  'a_suitcase_carry_opt',
  'b_leg_curl',
  'a_leg_curl_opt',
  'leg_curl_shared',
  'b_plank_pull',
  'm_11b_crow_pose',
  'm_06_cossack_squat'
]);
const L5S1_PAIN_WATCH_IDS = new Set([
  ...L5S1_HEAVY_IDS,
  'a_side_plank',
  'a_pallof_press',
  'b_leg_ext',
  'm_09b_glute_bridge',
  'm_09c_dead_bug',
  'm_07b_bulgarian_split_squat',
  'm_10b_hamstring_walkout',
  'm_11b_bird_dog_hold',
  'm_11c_hollow_body_hold',
  'm_12b_pseudo_planche_lean',
  'm_12c_lsit',
  'm_test_wall_sit_max',
  'm_test_plank_max',
  'm_17_elephant_walk'
]);
const WRIST_HEAVY_IDS = new Set([
  'm_11_knuckle_raises',
  'm_11b_crow_pose',
  'm_12b_pseudo_planche_lean',
  'm_12c_lsit'
]);
const FOREARM_GRIP_IDS = new Set([
  'b_zottman_curl',
  'a_hammer_curl',
  'a_suitcase_carry_opt',
  'a_dead_hang',
  'b_dead_hang',
  'dead_hang_shared'
]);
const MAISON_LEVERAGE_IDS = new Set([
  'm_11b_crow_pose',
  'm_12b_pseudo_planche_lean'
]);
const CHAIN_SHORT_FR = {
  poussee: 'Poussée',
  tirage: 'Tirage',
  jambes: 'Jambes / Fessiers',
  bras: 'Bras',
  epaules: 'Épaules',
  gainage: 'Gainage'
};

function fmtHoursShort(h) {
  if (h < 1) return '< 1h';
  return `${Math.round(h)}h`;
}

/**
 * Precomputes recent 7-day / 10-day joint-stress, frequency, volume & pain signals
 * for O(1) per-exercise overload alerts during a workout or on the launch screen.
 */
const MAISON_STRENGTH_FULL_WEIGHT_IDS = new Set([
  'm_07b_bulgarian_split_squat',
  'm_12d_tempo_pushups',
  'm_12e_decline_pushups',
  'm_test_pushups_max',
  'm_test_wall_sit_max'
]);

const CHAIN_MRV_ALERT_LIMITS = {
  poussee: 18,
  tirage: 20,
  jambes: 18,
  epaules: 18,
  bras: 16,
  gainage: 18
};

export function buildOverloadContext(sessions, allSets, plans, nowMs = Date.now()) {
  const ctx = {
    nowMs,
    byCanon: new Map(),
    byChainSets7d: new Map(),
    shoulderHigh: { lastHours: null, lastExoName: '', lastPlan: null, count7d: 0, sets7d: 0, recentPain: null },
    l5s1Heavy: { lastHours: null, lastExoName: '', lastPlan: null, count7d: 0, sets7d: 0, recentPain: null },
    wristHeavy: { lastHours: null, lastExoName: '', count7d: 0 },
    forearmGrip: { lastHours: null, lastExoName: '', count7d: 0 },
    lastGymHours: null,
    lastGymPlan: null,
    lastMaisonHours: null,
    maisonCount7d: 0
  };

  const recentSessions = (sessions || [])
    .map((s) => {
      const ts = new Date(s.ended_at || s.started_at).getTime();
      const hoursAgo = Number.isNaN(ts) ? Infinity : (nowMs - ts) / 3600000;
      return { s, ts, hoursAgo, meta: parseSessionMeta(s) };
    })
    .filter((item) => item.hoursAgo >= 0 && item.hoursAgo <= 336) // 14 days window (supports 14d severe pain freeze)
    .sort((a, b) => a.hoursAgo - b.hoursAgo);

  if (!recentSessions.length) return ctx;

  const sessInfoById = new Map();
  recentSessions.forEach((item) => {
    sessInfoById.set(item.s.id, item);
    const p = item.meta.plan;
    if ((p === 'A' || p === 'B') && ctx.lastGymHours === null) {
      ctx.lastGymHours = item.hoursAgo;
      ctx.lastGymPlan = p;
    }
    if (p === 'M') {
      if (ctx.lastMaisonHours === null) ctx.lastMaisonHours = item.hoursAgo;
      if (item.hoursAgo <= 168) ctx.maisonCount7d++;
    }
  });

  // Group non-warmup sets per recent session FIRST so we know which exercises were executed cleanly more recently
  const setsBySession = new Map();
  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    if (!sessInfoById.has(st.session_id)) return;
    if (!setsBySession.has(st.session_id)) setsBySession.set(st.session_id, []);
    setsBySession.get(st.session_id).push(st);
  });

  // Track exercises performed cleanly in newer sessions so an older pain flag auto-clears!
  const clearedPainCanons = new Set();

  recentSessions.forEach((item) => {
    const sessSets = setsBySession.get(item.s.id) || [];
    const exoFeel = item.meta.exoFeel || {};
    const doneCanonsInSess = new Set(sessSets.map((st) => getCanonicalExerciseKey(st.exercise_id)));

    // Check pain flags on this session (sorted most-recent first; severe pain stays frozen 14d without auto-clear)
    Object.entries(exoFeel).forEach(([exId, feel]) => {
      if (feel !== 'pain' && feel !== 'pain_severe') return;
      const isSevere = feel === 'pain_severe';
      if (!isSevere && item.hoursAgo > 240) return; // mild pain lookback stays 10d
      const canon = getCanonicalExerciseKey(exId);
      if (!isSevere && clearedPainCanons.has(canon)) return; // mild pain auto-clears after newer clean session
      const exObj = findPlanExercise(plans, exId);
      const exName = exObj?.name || exId;
      const daysAgo = getLocalCalendarDaysBetween(item.s.ended_at || item.s.started_at, nowMs);
      if ((SHOULDER_PAIN_WATCH_IDS.has(exId) || SHOULDER_PAIN_WATCH_IDS.has(canon)) && !ctx.shoulderHigh.recentPain) {
        ctx.shoulderHigh.recentPain = { daysAgo, exoName: exName, exId, severe: isSevere };
      }
      if ((L5S1_PAIN_WATCH_IDS.has(exId) || L5S1_PAIN_WATCH_IDS.has(canon)) && !ctx.l5s1Heavy.recentPain) {
        ctx.l5s1Heavy.recentPain = { daysAgo, exoName: exName, exId, severe: isSevere };
      }
    });

    // Any exercise performed in this session WITHOUT pain clears older mild pain alerts for that exercise
    doneCanonsInSess.forEach((canon) => {
      const hadPainHere = Object.entries(exoFeel).some(
        ([k, v]) => (v === 'pain' || v === 'pain_severe') && getCanonicalExerciseKey(k) === canon
      );
      if (!hadPainHere) clearedPainCanons.add(canon);
    });

    if (!sessSets.length) return;
    const within7d = item.hoursAgo <= 168;
    const isMaisonSess = item.meta.plan === 'M';
    const seenCanonInSess = new Set();
    let hitShoulder = false;
    let hitL5S1 = false;
    let hitWrist = false;
    let hitForearm = false;

    sessSets.forEach((st) => {
      const exId = st.exercise_id;
      const canon = getCanonicalExerciseKey(exId);
      const exObj = findPlanExercise(plans, exId);
      const exName = exObj?.name || exId;

      // Count gym sets (1.0) AND active athletic Maison sets (0.5, or 1.0 for strength variants) in 7-day chain volume
      const isMaisonEx = isMaisonSess || String(exId).startsWith('m_');
      if (within7d && exObj?.chain && !exObj?.noProgress && !exObj?.isBand && exObj.chain !== 'cardio') {
        const setWeight = isMaisonEx
          ? (MAISON_STRENGTH_FULL_WEIGHT_IDS.has(exId) ? 1 : 0.5)
          : 1;
        const prevVol = ctx.byChainSets7d.get(exObj.chain) || 0;
        ctx.byChainSets7d.set(exObj.chain, Math.round((prevVol + setWeight) * 10) / 10);
      }

      if (!seenCanonInSess.has(canon)) {
        seenCanonInSess.add(canon);
        const cur = ctx.byCanon.get(canon) || { lastHours: null, count7d: 0, sets7d: 0 };
        if (cur.lastHours === null) cur.lastHours = item.hoursAgo;
        if (within7d) cur.count7d++;
        ctx.byCanon.set(canon, cur);
      }
      if (within7d) {
        const cur = ctx.byCanon.get(canon);
        if (cur) cur.sets7d++;
      }

      if (SHOULDER_HIGH_IDS.has(exId) || SHOULDER_HIGH_IDS.has(canon)) {
        if (ctx.shoulderHigh.lastHours === null) {
          ctx.shoulderHigh.lastHours = item.hoursAgo;
          ctx.shoulderHigh.lastExoName = exName;
          ctx.shoulderHigh.lastPlan = item.meta.plan;
        }
        if (within7d) ctx.shoulderHigh.sets7d++;
        hitShoulder = true;
      }
      if (L5S1_HEAVY_IDS.has(exId) || L5S1_HEAVY_IDS.has(canon)) {
        if (ctx.l5s1Heavy.lastHours === null) {
          ctx.l5s1Heavy.lastHours = item.hoursAgo;
          ctx.l5s1Heavy.lastExoName = exName;
          ctx.l5s1Heavy.lastPlan = item.meta.plan;
        }
        if (within7d) ctx.l5s1Heavy.sets7d++;
        hitL5S1 = true;
      }
      if (WRIST_HEAVY_IDS.has(exId) || WRIST_HEAVY_IDS.has(canon)) {
        if (ctx.wristHeavy.lastHours === null) {
          ctx.wristHeavy.lastHours = item.hoursAgo;
          ctx.wristHeavy.lastExoName = exName;
        }
        hitWrist = true;
      }
      if (FOREARM_GRIP_IDS.has(exId) || FOREARM_GRIP_IDS.has(canon)) {
        if (ctx.forearmGrip.lastHours === null) {
          ctx.forearmGrip.lastHours = item.hoursAgo;
          ctx.forearmGrip.lastExoName = exName;
        }
        hitForearm = true;
      }
    });

    if (within7d) {
      if (hitShoulder) ctx.shoulderHigh.count7d++;
      if (hitL5S1) ctx.l5s1Heavy.count7d++;
      if (hitWrist) ctx.wristHeavy.count7d++;
      if (hitForearm) ctx.forearmGrip.count7d++;
    }
  });

  return ctx;
}

/**
 * Evaluates whether a specific exercise carries an over-frequency, short-recovery,
 * or joint-overload risk (épaule droite, L5-S1, poignets/coudes, volume hebdo).
 * Returns null when safe, or the single highest-priority alert object.
 */
export function computeExerciseOverloadAlert(ctx, exerciseId, planExo = null) {
  if (!ctx || !exerciseId) return null;
  const ex = planExo || {};
  const canon = getCanonicalExerciseKey(exerciseId);
  const isCardio = canon === 'cardio_z2_shared' || canon === 'cardio_stairs_shared' || ex.isCardio || ex.chain === 'cardio';
  if (isCardio) return null;

  const isOption = ex.priority === 'Option' || Boolean(ex.altPair);
  const isMaisonExo = String(exerciseId).startsWith('m_');
  const isShoulderHigh = SHOULDER_HIGH_IDS.has(exerciseId) || SHOULDER_HIGH_IDS.has(canon);
  const isShoulderSensitive = isShoulderHigh || exerciseId === 'm_e2_moulin' || exerciseId === 'm_02_band_dislocates';
  const isL5S1Heavy = L5S1_HEAVY_IDS.has(exerciseId) || L5S1_HEAVY_IDS.has(canon);
  const isWristHeavy = WRIST_HEAVY_IDS.has(exerciseId) || WRIST_HEAVY_IDS.has(canon);

  // Mobility/stretches never warn EXCEPT cold ballistic shoulder rotation when shoulder is irritated/loaded
  if (ex.noProgress) {
    if (exerciseId === 'm_e2_moulin') {
      if (ctx.shoulderHigh.recentPain) {
        const p = ctx.shoulderHigh.recentPain;
        return {
          severity: 'danger',
          zone: 'shoulder',
          title: 'Vigilance Épaule droite',
          reason: `Gêne épaule signalée il y a ${p.daysAgo === 0 ? "aujourd'hui" : `${p.daysAgo} j`} (${p.exoName}) — remplacez le moulin par des cercles lents sans amplitude arrière.`,
          suggestSkip: true
        };
      }
      if (ctx.shoulderHigh.lastHours !== null && ctx.shoulderHigh.lastHours < 24) {
        return {
          severity: 'warn',
          zone: 'shoulder',
          title: 'Épaule sollicitée récemment',
          reason: `Épaule chargée il y a ${fmtHoursShort(ctx.shoulderHigh.lastHours)} (${ctx.shoulderHigh.lastExoName}) — limitez fortement l’amplitude arrière à froid.`,
          suggestSkip: false
        };
      }
    }
    return null;
  }

  // 1. Recent joint pain in last 10 days (highest priority)
  if (PERF_TEST_IDS.has(exerciseId)) {
    if (exerciseId === 'm_test_pushups_max') {
      if (ctx.shoulderHigh.recentPain) {
        const p = ctx.shoulderHigh.recentPain;
        const when = p.daysAgo === 0 ? "aujourd'hui" : `il y a ${p.daysAgo} j`;
        return {
          severity: 'danger',
          zone: 'shoulder',
          title: 'Vigilance Épaule droite (Test Pompes)',
          reason: `Gêne épaule signalée ${when} (${p.exoName}) — basculez sur Planche max ou passez ce test aujourd’hui.`,
          suggestedVariantId: ctx.l5s1Heavy.recentPain ? null : 'm_test_plank_max',
          suggestSkip: true
        };
      }
      if (ctx.shoulderHigh.lastHours !== null && ctx.shoulderHigh.lastHours < 36) {
        const hTxt = fmtHoursShort(ctx.shoulderHigh.lastHours);
        return {
          severity: ctx.shoulderHigh.lastHours < 24 ? 'danger' : 'warn',
          zone: 'shoulder',
          title: `Pecs/Épaule chargés il y a ${hTxt}`,
          reason: `Test Pompes moins fiable après ${ctx.shoulderHigh.lastExoName} — basculez sur Planche max ou passez.`,
          suggestedVariantId: ctx.l5s1Heavy.recentPain ? null : 'm_test_plank_max',
          suggestSkip: true
        };
      }
    }
    if (exerciseId === 'm_test_wall_sit_max') {
      if (ctx.l5s1Heavy.recentPain) {
        const p = ctx.l5s1Heavy.recentPain;
        const when = p.daysAgo === 0 ? "aujourd'hui" : `il y a ${p.daysAgo} j`;
        return {
          severity: 'danger',
          zone: 'l5s1',
          title: 'Vigilance L5-S1 (Test Chaise)',
          reason: `Gêne signalée ${when} (${p.exoName}) — passez ce test max aujourd’hui.`,
          suggestedVariantId: null,
          suggestSkip: true
        };
      }
      if (ctx.l5s1Heavy.lastHours !== null && ctx.l5s1Heavy.lastHours < 36) {
        const hTxt = fmtHoursShort(ctx.l5s1Heavy.lastHours);
        const alt = (ctx.shoulderHigh.lastHours !== null && ctx.shoulderHigh.lastHours < 36) || ctx.shoulderHigh.recentPain
          ? 'm_test_plank_max'
          : 'm_test_pushups_max';
        return {
          severity: ctx.l5s1Heavy.lastHours < 24 ? 'danger' : 'warn',
          zone: 'l5s1',
          title: `Jambes / L5-S1 chargés il y a ${hTxt}`,
          reason: `Test Chaise moins fiable après ${ctx.l5s1Heavy.lastExoName} — basculez sur ${alt === 'm_test_plank_max' ? 'Planche max' : 'Pompes max'} ou passez.`,
          suggestedVariantId: alt,
          suggestSkip: true
        };
      }
    }
    if (exerciseId === 'm_test_plank_max' && ctx.l5s1Heavy.recentPain) {
      const p = ctx.l5s1Heavy.recentPain;
      const when = p.daysAgo === 0 ? "aujourd'hui" : `il y a ${p.daysAgo} j`;
      return {
        severity: 'danger',
        zone: 'l5s1',
        title: 'Vigilance L5-S1 (Test Planche)',
        reason: `Gêne lombaire signalée ${when} (${p.exoName}) — passez le test max aujourd’hui.`,
        suggestedVariantId: null,
        suggestSkip: true
      };
    }
    return null;
  }

  if (isShoulderSensitive && ctx.shoulderHigh.recentPain) {
    const p = ctx.shoulderHigh.recentPain;
    const when = p.daysAgo === 0 ? "aujourd'hui" : `il y a ${p.daysAgo} j`;
    const suggestNeutral = exerciseId === 'b_assisted_dip';
    const isMaisonPushup = exerciseId === 'm_12d_tempo_pushups' || exerciseId === 'm_12e_decline_pushups';
    return {
      severity: 'danger',
      zone: 'shoulder',
      title: p.severe ? '🛑 Gel 14 j — Douleur Épaule droite (≥ 4/10)' : 'Vigilance Épaule droite',
      reason: p.severe
        ? `Douleur importante / irradiation signalée ${when} sur ${p.exoName} — charge gelée 14 j : passez cet exercice ou consultez un pro de santé.`
        : `Gêne signalée ${when} sur ${p.exoName} — ${suggestNeutral ? 'basculez sur Convergente neutre' : (isMaisonPushup ? 'passez ce bloc Pompes aujourd’hui' : (MAISON_LEVERAGE_IDS.has(exerciseId) ? 'évitez ce levier lourd aujourd’hui' : 'réduisez la charge et l’amplitude arrière'))}.`,
      suggestedVariantId: suggestNeutral ? 'b_neutral_chest_press' : null,
      suggestSkip: p.severe || isOption || isMaisonPushup
    };
  }
  if (isL5S1Heavy && ctx.l5s1Heavy.recentPain) {
    const p = ctx.l5s1Heavy.recentPain;
    const when = p.daysAgo === 0 ? "aujourd'hui" : `il y a ${p.daysAgo} j`;
    const suggestSingle = exerciseId === 'a_leg_press';
    return {
      severity: 'danger',
      zone: 'l5s1',
      title: p.severe ? '🛑 Gel 14 j — Douleur L5-S1 (≥ 4/10 ou Irrad.)' : 'Vigilance L5-S1',
      reason: p.severe
        ? `Douleur ≥ 4/10 ou irradiation signalée ${when} sur ${p.exoName} — charge gelée 14 j : évitez toute compression lombaire et demandez un avis médical si irradiation.`
        : `Gêne signalée ${when} sur ${p.exoName} — charge allégée, bassin strictement neutre${suggestSingle ? ' ou Single Leg Press' : ''}.`,
      suggestedVariantId: suggestSingle ? 'a_leg_press_single' : null,
      suggestSkip: p.severe || isOption
    };
  }

  // 2. Cross-session shoulder overload (< 36h)
  if (isShoulderHigh && ctx.shoulderHigh.lastHours !== null && ctx.shoulderHigh.lastHours < 36) {
    const hTxt = fmtHoursShort(ctx.shoulderHigh.lastHours);
    const isCritical = ctx.shoulderHigh.lastHours < 24
      && (exerciseId === 'b_assisted_dip' || exerciseId === 'b_plank_pull' || MAISON_LEVERAGE_IDS.has(exerciseId));
    if (MAISON_LEVERAGE_IDS.has(exerciseId)) {
      return {
        severity: isCritical ? 'danger' : 'warn',
        zone: 'shoulder',
        title: `Sur-sollicitation Épaule / Poignets (${hTxt})`,
        reason: `Épaule déjà chargée il y a ${hTxt} (${ctx.shoulderHigh.lastExoName}) — évitez de cumuler ce levier lourd aujourd’hui (gardez #12 Scapular Push-ups ou passez).`,
        suggestSkip: true
      };
    }
    if (exerciseId === 'm_12d_tempo_pushups' || exerciseId === 'm_12e_decline_pushups') {
      return {
        severity: ctx.shoulderHigh.lastHours < 24 ? 'danger' : 'warn',
        zone: 'shoulder',
        title: `Pecs/Épaule chargés il y a ${hTxt}`,
        reason: `Déjà sollicités récemment (${ctx.shoulderHigh.lastExoName}) — passez ce bloc Pompes aujourd’hui ou allégez à 1–2 séries très propres.`,
        suggestedVariantId: exerciseId === 'm_12e_decline_pushups' ? 'm_12d_tempo_pushups' : null,
        suggestSkip: true
      };
    }
    if (exerciseId === 'b_assisted_dip') {
      return {
        severity: isCritical ? 'danger' : 'warn',
        zone: 'shoulder',
        title: `Épaule droite sollicitée il y a ${hTxt}`,
        reason: `Déjà sollicitée récemment (${ctx.shoulderHigh.lastExoName}) — passez en Convergente neutre pour éviter l'extension arrière sous charge.`,
        suggestedVariantId: 'b_neutral_chest_press',
        suggestSkip: false
      };
    }
    return {
      severity: isCritical ? 'danger' : 'warn',
      zone: 'shoulder',
      title: `Épaule sollicitée il y a ${hTxt}`,
      reason: `Contrainte récente (${ctx.shoulderHigh.lastExoName}) — gardez une charge modérée et un plan scapulaire strict.`,
      suggestSkip: isOption
    };
  }

  // 3. Wrist tendon overload (< 36h or >= 3x / 7d)
  if (isWristHeavy) {
    if (ctx.wristHeavy.lastHours !== null && ctx.wristHeavy.lastHours < 36) {
      const hTxt = fmtHoursShort(ctx.wristHeavy.lastHours);
      return {
        severity: 'warn',
        zone: 'wrist',
        title: `Sur-sollicitation Poignets (${hTxt})`,
        reason: `Poignets chargés il y a ${hTxt} (${ctx.wristHeavy.lastExoName}) — laissez 48 h aux tendons fléchisseurs/extenseurs.`,
        suggestSkip: isOption
      };
    }
    if (ctx.wristHeavy.count7d >= 3) {
      return {
        severity: 'warn',
        zone: 'wrist',
        title: `Fréquence Poignets élevée (${ctx.wristHeavy.count7d}× / 7 j)`,
        reason: `Déjà ${ctx.wristHeavy.count7d} séances lourdes sur les poignets cette semaine — privilégiez la récupération.`,
        suggestSkip: isOption
      };
    }
  }

  // 4. Heavy L5-S1 / lower-body short recovery (< 44h)
  if (isL5S1Heavy && !isMaisonExo && ctx.l5s1Heavy.lastHours !== null && ctx.l5s1Heavy.lastHours < 44) {
    const hTxt = fmtHoursShort(ctx.l5s1Heavy.lastHours);
    const suggestSingle = exerciseId === 'a_leg_press';
    return {
      severity: ctx.l5s1Heavy.lastHours < 24 ? 'danger' : 'warn',
      zone: 'l5s1',
      title: `Récupération L5-S1 / Jambes (${hTxt})`,
      reason: `Chaîne basse chargée il y a ${hTxt} (${ctx.l5s1Heavy.lastExoName}) — allégez de 10–15 %${suggestSingle ? ' ou passez en Single Leg Press' : ''}.`,
      suggestedVariantId: suggestSingle ? 'a_leg_press_single' : null,
      suggestSkip: isOption
    };
  }

  // 5. Forearm / epicondyle overload on Zottman curl (< 36h)
  if (exerciseId === 'b_zottman_curl' && ctx.forearmGrip.lastHours !== null && ctx.forearmGrip.lastHours < 36) {
    const hTxt = fmtHoursShort(ctx.forearmGrip.lastHours);
    return {
      severity: 'warn',
      zone: 'elbow',
      title: `Avant-bras / Coudes sollicités (${hTxt})`,
      reason: `Préhension sollicitée il y a ${hTxt} (${ctx.forearmGrip.lastExoName}) — basculez sur Biceps poulie pour ménager les épicondyles.`,
      suggestedVariantId: 'b_cable_biceps_curl',
      suggestSkip: false
    };
  }

  // 6. Exact same exercise repeated too soon
  const exoStat = ctx.byCanon.get(canon);
  const minRepeatHours = isMaisonExo ? 20 : 40;
  if (exoStat && exoStat.lastHours !== null && exoStat.lastHours < minRepeatHours) {
    const hTxt = fmtHoursShort(exoStat.lastHours);
    return {
      severity: 'warn',
      zone: 'frequency',
      title: `Même exercice fait il y a ${hTxt}`,
      reason: 'Intervalle très court sur ce mouvement — allégez la charge ou passez pour laisser récupérer les tissus.',
      suggestSkip: isOption
    };
  }

  // 7. High 7-day frequency on same exercise or joint zone
  const maxWeeklyExo = isMaisonExo ? 4 : 3;
  if (exoStat && exoStat.count7d >= maxWeeklyExo) {
    return {
      severity: 'warn',
      zone: 'frequency',
      title: `Fréquence élevée (${exoStat.count7d}× / 7 j)`,
      reason: `Exercice déjà réalisé ${exoStat.count7d} fois cette semaine — réduisez le volume ou passez si optionnel.`,
      suggestSkip: isOption
    };
  }
  if (isShoulderHigh && (ctx.shoulderHigh.count7d >= 4 || ctx.shoulderHigh.sets7d >= 16)) {
    const suggestNeutral = exerciseId === 'b_assisted_dip';
    return {
      severity: 'warn',
      zone: 'shoulder',
      title: `Épaule très sollicitée (${ctx.shoulderHigh.sets7d} sér. · ${ctx.shoulderHigh.count7d}× / 7 j)`,
      reason: `Déjà ${ctx.shoulderHigh.sets7d} séries sollicitant l’épaule droite sur 7 j — limitez à 2 séries ou passez en variante douce.`,
      suggestedVariantId: suggestNeutral ? 'b_neutral_chest_press' : null,
      suggestSkip: isOption
    };
  }
  if (isL5S1Heavy && !isMaisonExo && (ctx.l5s1Heavy.count7d >= 3 || ctx.l5s1Heavy.sets7d >= 14)) {
    return {
      severity: 'warn',
      zone: 'l5s1',
      title: `Charge Jambes / L5-S1 élevée (${ctx.l5s1Heavy.sets7d} sér. · ${ctx.l5s1Heavy.count7d}× / 7 j)`,
      reason: `Chaîne basse déjà chargée (${ctx.l5s1Heavy.sets7d} sér. sur 7 j) — limitez à 2 séries propres ou zappez si optionnel.`,
      suggestSkip: isOption
    };
  }

  // 8. High 7-day working-set volume aligned on each chain's MRV (single source of truth with Dose-Response!)
  if (!isMaisonExo && ex.chain && CHAIN_SHORT_FR[ex.chain]) {
    const chainSets7d = ctx.byChainSets7d.get(ex.chain) || 0;
    const mrvLimit = CHAIN_MRV_ALERT_LIMITS[ex.chain] || 18;
    if (chainSets7d >= mrvLimit) {
      return {
        severity: 'warn',
        zone: 'volume',
        title: `Volume ${CHAIN_SHORT_FR[ex.chain]} élevé (${String(chainSets7d).replace('.', ',')} / ${mrvLimit} sér. MRV)`,
        reason: `${String(chainSets7d).replace('.', ',')} séries effectives cumulées sur 7 j (salle + maison) — privilégiez la qualité technique (2 séries max ou passer).`,
        suggestSkip: isOption
      };
    }
  }

  return null;
}


/**
 * Session-level cross-recovery notice shown on the Idle launch cards (Salle vs Maison).
 */
export function computeCrossSessionRecoveryAlert(ctx, target = 'gym') {
  if (!ctx) return null;
  if (target === 'gym') {
    if (ctx.lastGymHours !== null && ctx.lastGymHours < 40) {
      const hTxt = fmtHoursShort(ctx.lastGymHours);
      return {
        severity: ctx.lastGymHours < 24 ? 'danger' : 'warn',
        title: `Récupération salle courte (${hTxt})`,
        reason: `Séance ${ctx.lastGymPlan} terminée il y a ${hTxt} (< 48 h) — préférez Maison Rush aujourd’hui ou allégez vos charges.`
      };
    }
    return null;
  }
  if (target === 'maison') {
    if (
      ctx.shoulderHigh.lastHours !== null
      && ctx.shoulderHigh.lastHours < 24
      && (ctx.shoulderHigh.lastPlan === 'A' || ctx.shoulderHigh.lastPlan === 'B')
    ) {
      const hTxt = fmtHoursShort(ctx.shoulderHigh.lastHours);
      return {
        severity: 'warn',
        title: `Séance ${ctx.shoulderHigh.lastPlan} il y a ${hTxt} — privilégiez Rush`,
        reason: 'Pour éviter de surmobiliser l’épaule droite et les poignets, évitez #11b Corbeau et #12b Pseudo-Planche aujourd’hui.'
      };
    }
    if (ctx.lastMaisonHours !== null && ctx.lastMaisonHours < 20) {
      const hTxt = fmtHoursShort(ctx.lastMaisonHours);
      return {
        severity: 'warn',
        title: `Maison déjà faite il y a ${hTxt}`,
        reason: 'Enchaînement rapproché : privilégiez le mode Rush (mobilité & décompression) sans forcer les leviers.'
      };
    }
    if (ctx.maisonCount7d >= 4) {
      return {
        severity: 'warn',
        title: `Fréquence Maison élevée (${ctx.maisonCount7d}× / 7 j)`,
        reason: 'Gardez une séance douce centrée sur la mobilité et la décompression 90/90.'
      };
    }
  }
  return null;
}

/* ═══════════════════════════════════════════════
   MONTHLY SUMMARY REPORT ("BILAN DU MOIS")
   ═══════════════════════════════════════════════ */
const MONTH_FULL_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

function summarizeMonthSlice(sessions, allSets, plans, startMs, endMs, insightsMap) {
  const mSessions = (sessions || []).filter((s) => {
    const ts = new Date(s.started_at).getTime();
    return !Number.isNaN(ts) && ts >= startMs && ts < endMs;
  });
  const sessIds = new Set(mSessions.map((s) => s.id));
  const mSets = (allSets || []).filter((st) => !st.is_warmup && sessIds.has(st.session_id));

  let countA = 0, countB = 0, countM = 0, countOther = 0;
  let durationSec = 0;
  let tonnage = 0;
  let saunaCount = 0;
  let prTotal = 0;
  const activeWeeks = new Set();
  const cardioWeeks = new Set();
  const cardioMinBySess = new Map();
  let cardioTotalMin = 0;
  const effSamples = [];
  const painList = [];
  const hardList = [];
  let pushSets = 0;
  let posteriorSets = 0;

  const sessMetaById = new Map();
  mSessions.forEach((s) => {
    const meta = parseSessionMeta(s);
    sessMetaById.set(s.id, { s, meta });
    if (meta.plan === 'A') countA++;
    else if (meta.plan === 'B') countB++;
    else if (meta.plan === 'M') countM++;
    else countOther++;
    if (meta.sauna && (meta.plan === 'A' || meta.plan === 'B')) saunaCount++;
    durationSec += Number(s.duration_seconds) || 0;
    activeWeeks.add(getIsoWeekKey(new Date(s.started_at)));

    const info = insightsMap.get(s.id);
    if (info?.prExerciseIds) prTotal += info.prExerciseIds.size;

    const exoFeel = meta.exoFeel || {};
    Object.entries(exoFeel).forEach(([exId, feel]) => {
      const exObj = findPlanExercise(plans, exId);
      const name = exObj?.name || exId;
      if (feel === 'pain' || feel === 'pain_severe') painList.push({ exId, name, date: s.started_at });
      else if (feel === 'hard') hardList.push({ exId, name, date: s.started_at });
    });
  });

  mSets.forEach((st) => {
    const ex = findPlanExercise(plans, st.exercise_id);
    const canon = getCanonicalExerciseKey(st.exercise_id);
    tonnage += getSetTonnage(st, ex);

    const isCardio = canon === 'cardio_z2_shared'
      || canon === 'cardio_stairs_shared'
      || ex?.isCardio
      || ex?.chain === 'cardio';
    if (isCardio) {
      const mins = ex?.isMinutes ? (Number(st.reps) || 0) : Math.round((Number(st.reps) || 0) / 60);
      if (mins > 0) {
        cardioTotalMin += mins;
        cardioMinBySess.set(st.session_id, (cardioMinBySess.get(st.session_id) || 0) + mins);
      }
      const w = Number(st.weight_kg) || 0;
      const meta = sessMetaById.get(st.session_id)?.meta || {};
      const bpm = getCardioSetBpm(meta, st);
      if (w > 0 && bpm > 0) effSamples.push(w / bpm);
    } else if (!ex?.noProgress) {
      const sPlan = sessMetaById.get(st.session_id)?.meta?.plan;
      if (sPlan === 'A' || sPlan === 'B') {
        if (ex?.chain === 'poussee') pushSets++;
        if (ex?.chain === 'tirage' || st.exercise_id === 'a_face_pull' || st.exercise_id === 'b_reverse_pec') {
          posteriorSets++;
        }
      }
    }
  });

  let cardioQualifyingSessions = 0;
  cardioMinBySess.forEach((mins, sid) => {
    if (mins >= 10) {
      cardioQualifyingSessions++;
      const sess = sessMetaById.get(sid)?.s;
      if (sess) cardioWeeks.add(getIsoWeekKey(new Date(sess.started_at)));
    }
  });

  const avgEfficiency = effSamples.length
    ? Math.round((effSamples.reduce((a, b) => a + b, 0) / effSamples.length) * 100) / 100
    : null;

  return {
    sessions: mSessions,
    sets: mSets,
    totalSessions: mSessions.length,
    gymCount: countA + countB,
    countA,
    countB,
    countM,
    countOther,
    setsCount: mSets.length,
    durationSec,
    tonnage: Math.round(tonnage),
    saunaCount,
    prTotal,
    activeWeeksCount: activeWeeks.size,
    cardioTotalMin,
    cardioQualifyingSessions,
    cardioWeeksCount: cardioWeeks.size,
    avgEfficiency,
    painList,
    hardList,
    pushSets,
    posteriorSets,
    postPushRatio: pushSets > 0 ? Math.round((posteriorSets / pushSets) * 100) / 100 : null
  };
}

/**
 * Computes a complete monthly report ("Bilan du mois") for a given year & 0-indexed month:
 * attendance, deltas vs previous month, top 3 exercise progressions, cardio efficiency,
 * joint feel summary (L5-S1 / shoulder), and actionable recommendations.
 */
export function computeMonthlyReport(sessions, allSets, plans, year, monthIndex, nowDate = new Date()) {
  const startDate = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const endDate = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0);
  const prevStartDate = new Date(year, monthIndex - 1, 1, 0, 0, 0, 0);

  const startMs = startDate.getTime();
  const endMs = endDate.getTime();
  const prevStartMs = prevStartDate.getTime();
  const nowMs = nowDate.getTime();

  const isCurrentMonth = year === nowDate.getFullYear() && monthIndex === nowDate.getMonth();
  const daysInMonth = Math.round((endMs - startMs) / 86400000);
  const elapsedDays = isCurrentMonth ? Math.max(1, nowDate.getDate()) : daysInMonth;
  const weeksInScope = Math.max(1, Math.ceil(elapsedDays / 7));

  const { insights } = computeChronologicalSessionInsights(plans, sessions || [], allSets || []);
  const cur = summarizeMonthSlice(sessions, allSets, plans, startMs, endMs, insights);
  const prev = summarizeMonthSlice(sessions, allSets, plans, prevStartMs, startMs, insights);

  // Compute Top 3 progressions during the month
  const exoIdsInMonth = new Set(cur.sets.map((st) => st.exercise_id));
  const seenCanon = new Set();
  const progressions = [];

  exoIdsInMonth.forEach((exId) => {
    const canon = getCanonicalExerciseKey(exId);
    if (seenCanon.has(canon)) return;
    seenCanon.add(canon);

    const ex = findPlanExercise(plans, exId);
    if (!ex || ex.noProgress || ex.isCardio || ex.chain === 'cardio' || ex.isMinutes) return;

    const fullHist = getExerciseSessionHistory(sessions, allSets, exId);
    const inMonthEntries = fullHist.filter((e) => {
      const ts = new Date(e.session.started_at).getTime();
      return ts >= startMs && ts < endMs;
    });
    if (!inMonthEntries.length) return;

    const beforeMonthEntries = fullHist.filter((e) => new Date(e.session.started_at).getTime() < startMs);
    let baselineEntry = beforeMonthEntries.length ? beforeMonthEntries[beforeMonthEntries.length - 1] : null;
    if (!baselineEntry && inMonthEntries.length >= 2) {
      baselineEntry = inMonthEntries[0];
    }
    if (!baselineEntry) return;

    const basePerf = computeExerciseUnitPerf(ex, baselineEntry.sets);
    if (basePerf <= 0) return;

    let bestEntry = inMonthEntries[0];
    let bestPerf = computeExerciseUnitPerf(ex, bestEntry.sets);
    inMonthEntries.forEach((e) => {
      const p = computeExerciseUnitPerf(ex, e.sets);
      if (p > bestPerf) {
        bestPerf = p;
        bestEntry = e;
      }
    });

    const pct = Math.round(((bestPerf - basePerf) / basePerf) * 100);
    if (pct <= 0) return;

    const fmtMetric = (entry) => {
      if (ex.isTimed && ex.hasWeight) {
        const w = Math.max(...entry.sets.map((s) => Number(s.weight_kg) || 0));
        const r = Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        return w > 0 ? `${w}kg·${r}s` : `${r}s`;
      }
      if (ex.isTimed) return `${Math.max(...entry.sets.map((s) => Number(s.reps) || 0))}s`;
      if (ex.isBand) return formatBandLabel(Math.max(...entry.sets.map((s) => Number(s.weight_kg) || 0)), true);
      if (ex.isBodyweight) return `${Math.max(...entry.sets.map((s) => Number(s.reps) || 0))} reps`;
      if (ex.isAssisted) return `${Math.min(...entry.sets.map((s) => Number(s.weight_kg) || 0))} ${getExerciseWeightUnit(ex)} contrepoids`;
      const topW = Math.max(...entry.sets.map((s) => Number(s.weight_kg) || 0));
      const topR = Math.max(...entry.sets.filter((s) => Number(s.weight_kg) === topW).map((s) => Number(s.reps) || 0));
      return `${topW} kg×${topR}`;
    };

    const hadPr = inMonthEntries.some((e) => insights.get(e.session.id)?.prExerciseIds?.has(exId));
    progressions.push({
      exerciseId: exId,
      name: ex.name,
      fromLabel: fmtMetric(baselineEntry),
      toLabel: fmtMetric(bestEntry),
      deltaPct: pct,
      hadPr
    });
  });

  progressions.sort((a, b) => b.deltaPct - a.deltaPct);
  const topProgressions = progressions.slice(0, 3);

  // Deduplicate pain & hard exercise names with counts
  const aggregateFeel = (arr) => {
    const map = new Map();
    arr.forEach((item) => {
      const curItem = map.get(item.name) || { name: item.name, count: 0 };
      curItem.count++;
      map.set(item.name, curItem);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  };
  const painSummary = aggregateFeel(cur.painList);
  const hardSummary = aggregateFeel(cur.hardList);

  // Status badge calibrated to 1-2x gym + 1-2x maison + >=1x cardio / week
  const gymPerWeek = cur.gymCount / weeksInScope;
  const totalPerWeek = cur.totalSessions / weeksInScope;
  let statusLabel = 'Mois calme';
  let statusTone = 'accent';
  if (cur.totalSessions === 0) {
    statusLabel = 'Aucune séance';
    statusTone = 'accent';
  } else if (gymPerWeek >= 1 && totalPerWeek >= 2.2 && cur.cardioWeeksCount >= Math.max(1, Math.floor(weeksInScope * 0.5))) {
    statusLabel = '🏆 Mois très solide';
    statusTone = 'ok';
  } else if (cur.activeWeeksCount >= Math.max(1, weeksInScope - 1) && (gymPerWeek >= 0.75 || totalPerWeek >= 1.5)) {
    statusLabel = '✅ Rythme tenu';
    statusTone = 'ok';
  } else {
    statusLabel = '⚡ Reprise / léger';
    statusTone = 'warn';
  }

  // Actionable, non-generic takeaways (max 2)
  const tips = [];
  if (cur.totalSessions === 0) {
    tips.push('Lancez une première séance (Salle ou Maison Rush) pour amorcer le mois.');
  } else {
    if (painSummary.length > 0) {
      tips.push(`Vigilance articulaire : gêne signalée sur ${painSummary[0].name} — consolidez la charge ou privilégiez la variante douce.`);
    }
    if (cur.cardioWeeksCount < Math.max(1, weeksInScope - 1) && cur.gymCount > 0) {
      tips.push(`Cardio Z2 : ${cur.cardioQualifyingSessions} session(s) ≥ 10 min ce mois — visez au moins 1 bloc par semaine.`);
    }
    if (cur.countM === 0 && weeksInScope >= 2) {
      tips.push('Aucune séance Maison ce mois-ci : 1 à 2 routines Rush/semaine entretiennent les épaules et L5-S1.');
    } else if (cur.gymCount >= 3 && Math.abs(cur.countA - cur.countB) >= 2) {
      const lighter = cur.countA < cur.countB ? 'A' : 'B';
      tips.push(`Alternance déséquilibrée (${cur.countA} A / ${cur.countB} B) — privilégiez la Séance ${lighter} au prochain créneau.`);
    }
    if (tips.length === 0) {
      tips.push('Excellent équilibre Santé / Force : gardez cette régularité et vos repères techniques.');
    }
  }

  const effDeltaPct = (cur.avgEfficiency && prev.avgEfficiency)
    ? Math.round(((cur.avgEfficiency - prev.avgEfficiency) / prev.avgEfficiency) * 100)
    : null;

  return {
    year,
    monthIndex,
    monthLabel: `${MONTH_FULL_FR[monthIndex]} ${year}`,
    isCurrentMonth,
    weeksInScope,
    statusLabel,
    statusTone,
    current: cur,
    previous: prev,
    deltas: {
      sessions: prev.totalSessions > 0 ? cur.totalSessions - prev.totalSessions : null,
      tonnagePct: prev.tonnage > 0 && cur.tonnage > 0 ? Math.round(((cur.tonnage - prev.tonnage) / prev.tonnage) * 100) : null,
      effPct: effDeltaPct
    },
    topProgressions,
    painSummary,
    hardSummary,
    tips: tips.slice(0, 2)
  };
}

export function formatMonthlyReportText(rep) {
  if (!rep) return '';
  const c = rep.current;
  const lines = [
    `MonCarnetMuscu — Bilan ${rep.monthLabel} (${rep.statusLabel})`,
    `• Séances : ${c.totalSessions} (${c.countA} A • ${c.countB} B • ${c.countM} Maison) — ${c.activeWeeksCount}/${rep.weeksInScope} sem. actives`,
    `• Volume : ${c.tonnage.toLocaleString('fr-FR')} kg • ${Math.round(c.durationSec / 60)} min • ${c.prTotal} PR`,
    `• Cardio Z2 : ${c.cardioTotalMin} min (${c.cardioQualifyingSessions} session(s) ≥ 10 min)${c.avgEfficiency ? ` • Efficience moy. ${String(c.avgEfficiency).replace('.', ',')} W/bpm` : ''}`
  ];
  if (rep.topProgressions.length) {
    lines.push('• Top progressions : ' + rep.topProgressions.map((p) => `${p.name} (${p.fromLabel} → ${p.toLabel}, +${p.deltaPct}%)`).join(' | '));
  }
  if (rep.painSummary.length) {
    lines.push('• Gênes signalées : ' + rep.painSummary.map((p) => `${p.name} (${p.count}×)`).join(', '));
  } else if (c.gymCount > 0) {
    lines.push('• Articulations : zéro gêne signalée');
  }
  if (rep.tips.length) {
    lines.push('• Cap : ' + rep.tips.join(' '));
  }
  return lines.join('\n');
}

/* ═══════════════════════════════════════════════
   LONGEVITY PASSPORT & LEFT/RIGHT SYMMETRY RADAR
   ═══════════════════════════════════════════════ */
export function evaluateLongevitySnapshot(latestEntry, bodyweightKg = userBodyweightKg) {
  const vals = latestEntry?.values || {};
  let greenCount = 0;
  let goldCount = 0;
  let measuredCount = 0;

  const items = LONGEVITY_TESTS_CATALOG.map((spec) => {
    const raw = vals[spec.id];
    const num = (raw !== undefined && raw !== null && raw !== '') ? Number(raw) : null;
    let level = 'empty'; // 'empty' | 'progress' | 'green' | 'gold'
    if (num !== null && !Number.isNaN(num)) {
      measuredCount++;
      if (num >= spec.gold) { level = 'gold'; goldCount++; greenCount++; }
      else if (num >= spec.green) { level = 'green'; greenCount++; }
      else { level = 'progress'; }
    }
    return { ...spec, value: num, level };
  });

  return {
    items,
    measuredCount,
    totalCount: LONGEVITY_TESTS_CATALOG.length,
    greenCount,
    goldCount,
    bodyweightKg,
    date: latestEntry?.date || null
  };
}

/**
 * Summarizes Maison Performance Tests (Push-ups max, Wall Sit max, Plank max):
 * all-time PR, latest score, delta vs previous attempt, benchmark tier & sparkline series.
 */
export function computePerformanceTestsSummary(sessions, allSets) {
  let testedCount = 0;
  let goldCount = 0;

  const tests = PERF_TESTS_CATALOG.map((spec) => {
    const hist = getExerciseSessionHistory(sessions, allSets, spec.id);
    const points = hist.map((entry) => ({
      date: entry.session.started_at,
      value: Math.max(...entry.sets.map((s) => Number(s.reps) || 0))
    }));
    if (!points.length) {
      return {
        ...spec,
        points: [],
        count: 0,
        pr: null,
        latest: null,
        latestDate: null,
        prev: null,
        delta: null,
        tier: 'empty',
        nextTarget: spec.bronze,
        progressPct: 0
      };
    }
    testedCount++;
    const pr = Math.max(...points.map((p) => p.value));
    const latest = points[points.length - 1].value;
    const latestDate = points[points.length - 1].date;
    const prev = points.length >= 2 ? points[points.length - 2].value : null;
    const delta = prev !== null ? latest - prev : null;

    let tier = 'base';
    let nextTarget = spec.bronze;
    if (pr >= spec.gold) {
      tier = 'gold';
      nextTarget = spec.gold;
      goldCount++;
    } else if (pr >= spec.silver) {
      tier = 'silver';
      nextTarget = spec.gold;
    } else if (pr >= spec.bronze) {
      tier = 'bronze';
      nextTarget = spec.silver;
    }
    const progressPct = Math.min(100, Math.round((pr / spec.gold) * 100));

    return {
      ...spec,
      points,
      count: points.length,
      pr,
      latest,
      latestDate,
      prev,
      delta,
      tier,
      nextTarget,
      progressPct
    };
  });

  return {
    tests,
    testedCount,
    goldCount,
    totalCount: PERF_TESTS_CATALOG.length
  };
}

/**
 * Aggregates Left/Right symmetry tags (`meta.exoSym`: 'eq' | 'r_weak' | 'l_weak')
 * logged on unilateral (`perSide`) exercises over the last `windowDays`.
 */
export function computeSymmetrySummary(sessions, plans, windowDays = 90, nowMs = Date.now()) {
  const cutoff = nowMs - windowDays * 86400000;
  const byExo = new Map();
  let totalTagged = 0;
  let balancedCount = 0;
  let rightWeakCount = 0;
  let leftWeakCount = 0;

  (sessions || [])
    .filter((s) => {
      const ts = new Date(s.started_at).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    })
    .sort((a, b) => new Date(b.started_at) - new Date(a.started_at))
    .forEach((s) => {
      const symMap = parseSessionMeta(s).exoSym || {};
      Object.entries(symMap).forEach(([exId, tag]) => {
        if (tag !== 'eq' && tag !== 'r_weak' && tag !== 'l_weak') return;
        totalTagged++;
        if (tag === 'eq') balancedCount++;
        else if (tag === 'r_weak') rightWeakCount++;
        else leftWeakCount++;

        const canon = getCanonicalExerciseKey(exId);
        const exObj = findPlanExercise(plans, exId);
        const cur = byExo.get(canon) || {
          exerciseId: exId,
          name: exObj?.name || exId,
          latest: tag,
          eq: 0,
          r_weak: 0,
          l_weak: 0,
          total: 0
        };
        cur[tag]++;
        cur.total++;
        byExo.set(canon, cur);
      });
    });

  const exercises = Array.from(byExo.values())
    .sort((a, b) => (b.r_weak + b.l_weak) - (a.r_weak + a.l_weak) || b.total - a.total);

  return {
    totalTagged,
    balancedCount,
    rightWeakCount,
    leftWeakCount,
    balancedPct: totalTagged > 0 ? Math.round((balancedCount / totalTagged) * 100) : null,
    exercises
  };
}

/* ═══════════════════════════════════════════════
   ANATOMICAL MUSCLE HEATMAP & FRESHNESS MODEL
   ═══════════════════════════════════════════════ */
export const ANATOMY_REGIONS = [
  { id: 'chest', label: 'Pectoraux', side: 'front' },
  { id: 'shoulders', label: 'Épaules / Coiffe', side: 'both' },
  { id: 'biceps', label: 'Biceps', side: 'front' },
  { id: 'triceps', label: 'Triceps', side: 'back' },
  { id: 'forearms', label: 'Avant-bras / Grip', side: 'both' },
  { id: 'core', label: 'Abdos / Gainage', side: 'front' },
  { id: 'upper_back', label: 'Haut du dos / Trapèzes', side: 'back' },
  { id: 'lats', label: 'Dorsaux', side: 'back' },
  { id: 'glutes', label: 'Fessiers', side: 'back' },
  { id: 'quads', label: 'Quadriceps', side: 'front' },
  { id: 'hamstrings', label: 'Ischio-jambiers', side: 'back' },
  { id: 'calves', label: 'Mollets / Tibias', side: 'both' }
];

const EXERCISE_ANATOMY_MAP = {
  // Séance A
  a_incline_press: { chest: 1, shoulders: 0.6, triceps: 0.5 },
  a_flat_press: { chest: 1, triceps: 0.6, shoulders: 0.4 },
  a_horiz_row: { upper_back: 1, lats: 0.8, biceps: 0.5, forearms: 0.3 },
  a_leg_press: { quads: 1, glutes: 0.7, hamstrings: 0.3 },
  a_leg_press_single: { quads: 1, glutes: 0.8, hamstrings: 0.35 },
  a_leg_curl_opt: { hamstrings: 1, calves: 0.25 },
  a_pec_deck: { chest: 1, shoulders: 0.35 },
  a_triceps_rope: { triceps: 1 },
  a_face_pull: { shoulders: 1, upper_back: 0.8 },
  a_pallof_press: { core: 1, shoulders: 0.25 },
  a_hammer_curl: { biceps: 1, forearms: 0.8 },
  a_side_plank: { core: 1, glutes: 0.35, shoulders: 0.25 },
  a_suitcase_carry_opt: { core: 1, forearms: 1, upper_back: 0.5 },
  a_dead_hang: { forearms: 1, lats: 0.5, shoulders: 0.4 },
  // Séance B
  b_assisted_pullup: { lats: 1, upper_back: 0.7, biceps: 0.6, forearms: 0.5 },
  b_assisted_dip: { chest: 0.9, triceps: 1, shoulders: 0.6 },
  b_neutral_chest_press: { chest: 1, triceps: 0.6, shoulders: 0.4 },
  b_hip_thrust_opt: { glutes: 1, hamstrings: 0.6, core: 0.3 },
  b_leg_ext: { quads: 1 },
  b_leg_curl: { hamstrings: 1, calves: 0.25 },
  b_calf_raise_opt: { calves: 1 },
  b_uni_row: { lats: 1, upper_back: 0.8, biceps: 0.5, forearms: 0.4 },
  b_reverse_pec: { shoulders: 1, upper_back: 0.9 },
  b_pec_deck: { chest: 1, shoulders: 0.35 },
  b_zottman_curl: { biceps: 1, forearms: 0.9 },
  b_cable_biceps_curl: { biceps: 1, forearms: 0.4 },
  b_plank_pull: { core: 1, shoulders: 0.5 },
  b_ext_rot_opt: { shoulders: 1, upper_back: 0.3 },
  b_dead_hang: { forearms: 1, lats: 0.5, shoulders: 0.4 },
  // Maison (active exercises)
  m_01_band_pull_apart: { upper_back: 0.8, shoulders: 0.8 },
  m_02_band_dislocates: { shoulders: 0.7 },
  m_03_pull_apart_x: { upper_back: 0.8, shoulders: 0.8 },
  m_04_bow_thoracic: { upper_back: 0.7, shoulders: 0.5 },
  m_05_kb_halo: { shoulders: 0.9, core: 0.4 },
  m_05b_kb_bottoms_up_hold: { shoulders: 1, forearms: 0.7, core: 0.4 },
  m_06_cossack_squat: { quads: 0.8, glutes: 0.8, hamstrings: 0.4 },
  m_07_wall_sit: { quads: 1, glutes: 0.4, calves: 0.3 },
  m_07b_bulgarian_split_squat: { quads: 1, glutes: 0.9, hamstrings: 0.35 },
  m_08_tibialis_raises: { calves: 0.9 },
  m_09_shin_box: { glutes: 0.5 },
  m_09b_glute_bridge: { glutes: 1, hamstrings: 0.5, core: 0.4 },
  m_10b_hamstring_walkout: { hamstrings: 1, glutes: 0.8, core: 0.4 },
  m_09c_dead_bug: { core: 1, quads: 0.25 },
  m_11b_bird_dog_hold: { core: 1, glutes: 0.5, upper_back: 0.35, shoulders: 0.3 },
  m_11c_hollow_body_hold: { core: 1, quads: 0.4 },
  m_10_fire_hydrant: { glutes: 0.8 },
  m_11_knuckle_raises: { forearms: 0.9 },
  m_11b_crow_pose: { core: 0.9, shoulders: 0.8, triceps: 0.6, forearms: 0.9 },
  m_12_scapular_pushups: { shoulders: 0.7, chest: 0.4, core: 0.4 },
  m_12d_tempo_pushups: { chest: 1, triceps: 0.7, shoulders: 0.5, core: 0.3 },
  m_12e_decline_pushups: { chest: 1, shoulders: 0.7, triceps: 0.7, core: 0.35 },
  m_12b_pseudo_planche_lean: { shoulders: 1, chest: 0.7, core: 0.8, forearms: 0.8 },
  m_12c_lsit: { core: 1, quads: 0.7, triceps: 0.6, shoulders: 0.6, forearms: 0.5 },
  m_test_pushups_max: { chest: 1, triceps: 0.7, shoulders: 0.6, core: 0.3 },
  m_test_wall_sit_max: { quads: 1, glutes: 0.4, calves: 0.25 },
  m_test_plank_max: { core: 1, shoulders: 0.35, glutes: 0.3 },
  // Presets
  lib_preacher_curl: { biceps: 1, forearms: 0.4 },
  lib_shoulder_press: { shoulders: 1, triceps: 0.6 },
  lib_lat_pulldown: { lats: 1, biceps: 0.5, upper_back: 0.6 },
  lib_lateral_raise: { shoulders: 1 },
  lib_pec_fly: { chest: 1 },
  lib_calf_raise: { calves: 1 }
};

const CHAIN_FALLBACK_ANATOMY = {
  poussee: { chest: 1, triceps: 0.5, shoulders: 0.4 },
  tirage: { lats: 0.9, upper_back: 0.9, biceps: 0.4 },
  jambes: { quads: 0.7, glutes: 0.7, hamstrings: 0.6 },
  bras: { biceps: 0.7, triceps: 0.7, forearms: 0.4 },
  epaules: { shoulders: 1, upper_back: 0.4 },
  gainage: { core: 1 }
};

/**
 * Computes per-muscle anatomical heatmap data (Volume over selected period/scope
 * AND real-time Freshness based on hours since last stimulation + joint markers).
 */
export function computeAnatomyMapData(sessions, allSets, plans, options = {}) {
  const { period = 'month', scope = 'all', nowMs = Date.now() } = options;
  const cutoff = getPeriodCutoff(period);
  const cutoffMs = cutoff ? cutoff.getTime() : 0;

  const regionsMap = new Map();
  ANATOMY_REGIONS.forEach((r) => {
    regionsMap.set(r.id, {
      ...r,
      volumeSets: 0,
      lastHours: null,
      freshness: 'fresh', // 'fresh' | 'recovering' | 'fatigued'
      intensity: 0 // 0..1 normalized for volume heatmap
    });
  });

  const sessById = new Map();
  (sessions || []).forEach((s) => {
    const ts = new Date(s.ended_at || s.started_at).getTime();
    if (Number.isNaN(ts)) return;
    sessById.set(s.id, { s, ts, plan: parseSessionMeta(s).plan });
  });

  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    const sInfo = sessById.get(st.session_id);
    if (!sInfo) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    if (ex?.noProgress || ex?.isCardio || ex?.chain === 'cardio') return;

    const weights = EXERCISE_ANATOMY_MAP[st.exercise_id]
      || EXERCISE_ANATOMY_MAP[getCanonicalExerciseKey(st.exercise_id)]
      || CHAIN_FALLBACK_ANATOMY[ex?.chain]
      || null;
    if (!weights) return;

    const hoursAgo = (nowMs - sInfo.ts) / 3600000;
    const inPeriod = !cutoffMs || sInfo.ts >= cutoffMs;
    const inScope = matchesStatsScope(sInfo.plan, scope);

    Object.entries(weights).forEach(([regId, w]) => {
      const reg = regionsMap.get(regId);
      if (!reg) return;
      if (inPeriod && inScope) {
        reg.volumeSets += w;
      }
      // Freshness always looks at all real sessions (gym + active maison) within 10 days
      if (hoursAgo >= 0 && hoursAgo <= 240 && w >= 0.5) {
        if (reg.lastHours === null || hoursAgo < reg.lastHours) {
          reg.lastHours = hoursAgo;
        }
      }
    });
  });

  const regions = Array.from(regionsMap.values());
  const maxVol = Math.max(1, ...regions.map((r) => r.volumeSets));
  regions.forEach((r) => {
    r.volumeSets = Math.round(r.volumeSets * 10) / 10;
    r.intensity = r.volumeSets > 0 ? Math.min(1, r.volumeSets / maxVol) : 0;
    if (r.lastHours !== null && r.lastHours < 24) r.freshness = 'fatigued';
    else if (r.lastHours !== null && r.lastHours < 48) r.freshness = 'recovering';
    else r.freshness = 'fresh';
  });

  // Joint markers (L5-S1 & Right Shoulder) from buildOverloadContext
  const ov = buildOverloadContext(sessions, allSets, plans, nowMs);
  const makeJointStatus = (zone, label) => {
    if (zone.recentPain) {
      return {
        status: 'danger',
        label,
        detail: `Gêne signalée (${zone.recentPain.exoName}, il y a ${zone.recentPain.daysAgo} j)`
      };
    }
    if (zone.lastHours !== null && zone.lastHours < 24) {
      return {
        status: 'fatigued',
        label,
        detail: `Sollicité il y a ${fmtHoursShort(zone.lastHours)} (${zone.lastExoName})`
      };
    }
    if (zone.lastHours !== null && zone.lastHours < 44) {
      return {
        status: 'recovering',
        label,
        detail: `En récupération (${fmtHoursShort(zone.lastHours)} après ${zone.lastExoName})`
      };
    }
    return {
      status: 'fresh',
      label,
      detail: 'Frais & prêt'
    };
  };

  return {
    regions,
    byId: Object.fromEntries(regions.map((r) => [r.id, r])),
    joints: {
      rightShoulder: makeJointStatus(ov.shoulderHigh, 'Épaule droite'),
      l5s1: makeJointStatus(ov.l5s1Heavy, 'Rachis L5-S1')
    }
  };
}

/* ═══════════════════════════════════════════════
   EMPIRICAL DOSE-RESPONSE (PERSONAL MEV / MAV / MRV)
   Rolling 4-6 week effective weekly volume vs Δe1RM/week
   ═══════════════════════════════════════════════ */
export const DOSE_RESPONSE_GROUPS = [
  { id: 'all', label: 'Global Salle', refMev: 4, refMavMin: 8, refMavMax: 14, refMrv: 18 },
  { id: 'poussee', label: 'Poussée / Pecs', refMev: 4, refMavMin: 8, refMavMax: 14, refMrv: 18 },
  { id: 'tirage', label: 'Tirage / Dos', refMev: 6, refMavMin: 10, refMavMax: 16, refMrv: 20 },
  { id: 'jambes', label: 'Jambes / Fessiers', refMev: 4, refMavMin: 8, refMavMax: 14, refMrv: 18 },
  { id: 'epaules', label: 'Épaules / Coiffe', refMev: 4, refMavMin: 8, refMavMax: 14, refMrv: 18 },
  { id: 'bras', label: 'Bras', refMev: 4, refMavMin: 6, refMavMax: 12, refMrv: 16 }
];

const DOSE_RESPONSE_ELIGIBLE_CHAINS = new Set(['poussee', 'tirage', 'jambes', 'epaules', 'bras']);

/**
 * Solves ordinary least squares quadratic regression y = a*x^2 + b*x + c via 3x3 Gaussian elimination.
 * Returns null if points are insufficient or collinear.
 */
export function fitQuadraticCurve(points) {
  if (!Array.isArray(points) || points.length < 4) return null;
  const distinctX = new Set(points.map((p) => Math.round(p.x * 10)));
  if (distinctX.size < 3) return null;

  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  let t0 = 0, t1 = 0, t2 = 0;
  for (const p of points) {
    const x = p.x;
    const y = p.y;
    const x2 = x * x;
    s0 += 1;
    s1 += x;
    s2 += x2;
    s3 += x2 * x;
    s4 += x2 * x2;
    t0 += y;
    t1 += x * y;
    t2 += x2 * y;
  }

  // Solve M * [c, b, a]^T = [t0, t1, t2]^T
  const m = [
    [s0, s1, s2, t0],
    [s1, s2, s3, t1],
    [s2, s3, s4, t2]
  ];

  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-9) return null;
    if (pivot !== col) {
      const tmp = m[col];
      m[col] = m[pivot];
      m[pivot] = tmp;
    }
    const div = m[col][col];
    for (let j = col; j < 4; j++) m[col][j] /= div;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      for (let j = col; j < 4; j++) m[r][j] -= factor * m[col][j];
    }
  }

  const c = m[0][3];
  const b = m[1][3];
  const a = m[2][3];
  if (![a, b, c].every(Number.isFinite)) return null;

  const meanY = t0 / s0;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of points) {
    const pred = a * p.x * p.x + b * p.x + c;
    ssRes += (p.y - pred) ** 2;
    ssTot += (p.y - meanY) ** 2;
  }
  const r2 = ssTot > 1e-6 ? Math.max(0, Math.round((1 - ssRes / ssTot) * 100) / 100) : 0;

  const isInvertedU = a < -0.002;
  let peakX = null;
  let peakY = null;
  let mevX = null;
  let mrvX = null;

  if (isInvertedU) {
    const vx = -b / (2 * a);
    const vy = a * vx * vx + b * vx + c;
    if (vx >= 1 && vx <= 30 && vy > 0) {
      peakX = Math.round(vx * 10) / 10;
      peakY = Math.round(vy * 100) / 100;
      const disc = b * b - 4 * a * c;
      if (disc > 0) {
        const sqrtD = Math.sqrt(disc);
        const r1 = (-b + sqrtD) / (2 * a);
        const r2Root = (-b - sqrtD) / (2 * a);
        const low = Math.min(r1, r2Root);
        const high = Math.max(r1, r2Root);
        if (low >= 0.5 && low < vx) mevX = Math.round(low * 10) / 10;
        if (high > vx && high <= 32) mrvX = Math.round(high * 10) / 10;
      }
    }
  }

  return { a, b, c, r2, isInvertedU, peakX, peakY, mevX, mrvX };
}

function computeOlsSlopePerWeek(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return null;
  const minT = Math.min(...samples.map((s) => s.tWeeks));
  const maxT = Math.max(...samples.map((s) => s.tWeeks));
  if (maxT - minT < 0.5) return null; // need at least ~3.5 days span
  const n = samples.length;
  const meanX = samples.reduce((a, p) => a + p.tWeeks, 0) / n;
  const meanY = samples.reduce((a, p) => a + p.value, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of samples) {
    const dx = p.tWeeks - meanX;
    num += dx * (p.value - meanY);
    den += dx * dx;
  }
  if (den < 1e-6) return null;
  return num / den;
}

/**
 * Crosses rolling 4-6 week effective weekly volume (sets/week) with normalized
 * strength derivative (Δ e1RM %/week) per muscle group to explore personal MEV/MAV/MRV.
 */
export function computeDoseResponseAnalysis(sessions, allSets, plans, options = {}) {
  const { group = 'all', windowWeeks = 4, nowMs = Date.now() } = options;
  const winLen = Math.max(4, Math.min(6, Number(windowWeeks) || 4));
  const groupSpec = DOSE_RESPONSE_GROUPS.find((g) => g.id === group) || DOSE_RESPONSE_GROUPS[0];

  const sessMap = new Map();
  const weekTsSet = new Set();
  (sessions || []).forEach((s) => {
    const ts = new Date(s.started_at).getTime();
    if (Number.isNaN(ts)) return;
    const plan = parseSessionMeta(s).plan;
    sessMap.set(s.id, { s, ts, plan, weekKey: getIsoWeekKey(new Date(ts)) });
  });

  // Collect eligible weighted / assisted sets belonging to the selected group
  const records = [];
  const allTrackedWeeks = new Set();
  (allSets || []).forEach((st) => {
    if (st.is_warmup) return;
    const sInfo = sessMap.get(st.session_id);
    if (!sInfo) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    if (!ex || ex.noProgress || ex.isCardio || ex.isMinutes || ex.isTimed || ex.isBand || ex.isBodyweight) return;
    const chain = ex.chain || 'poussee';
    if (!DOSE_RESPONSE_ELIGIBLE_CHAINS.has(chain)) return;
    allTrackedWeeks.add(sInfo.weekKey);
    if (group !== 'all' && chain !== group) return;

    const loadKg = getEffectiveLoadKg(st.weight_kg, ex);
    const reps = Number(st.reps) || 0;
    if (loadKg <= 0 || reps <= 0) return;
    const e1rm = estimate1RM(loadKg, reps);
    if (e1rm <= 0) return;

    weekTsSet.add(sInfo.weekKey);
    records.push({
      ts: sInfo.ts,
      sessionId: sInfo.s.id,
      weekKey: sInfo.weekKey,
      canonId: getCanonicalExerciseKey(st.exercise_id),
      chain,
      e1rm
    });
  });

  const totalTrackedWeeks = allTrackedWeeks.size;
  const targetWeeksForReliable = 12;
  const calibrationPct = Math.min(100, Math.round((totalTrackedWeeks / targetWeeksForReliable) * 100));

  const baseCaveat = 'Piste exploratoire, pas un oracle : sommeil, stress, nutrition et récupération créent du bruit. Il faut ~12+ semaines de logs propres pour dégager un MEV / MRV personnel fiable.';

  if (records.length === 0) {
    return {
      group: groupSpec,
      windowWeeks: winLen,
      totalTrackedWeeks,
      targetWeeksForReliable,
      calibrationPct,
      maturity: 'calibration',
      maturityLabel: 'Calibration (données insuffisantes)',
      points: [],
      fit: null,
      currentWeeklySets: 0,
      currentDeltaPctPerWeek: null,
      estimatedMev: null,
      estimatedMav: null,
      estimatedMrv: null,
      insight: `Enregistrez vos séances sur ${groupSpec.label} pour commencer à tracer votre courbe Dose-Réponse.`,
      caveat: baseCaveat
    };
  }

  // Group records by (session, canonId) -> best e1RM per exercise per session
  const minTs = Math.min(...records.map((r) => r.ts));
  const maxTs = Math.max(nowMs, ...records.map((r) => r.ts));
  const firstMonday = getMondayStart(new Date(minTs));
  const lastMonday = getMondayStart(new Date(maxTs));

  const weekStarts = [];
  for (let cur = new Date(firstMonday); cur.getTime() <= lastMonday.getTime(); cur.setDate(cur.getDate() + 7)) {
    weekStarts.push(new Date(cur));
  }

  const MONTH_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const points = [];

  // For early histories (< winLen weeks), still emit 1 live rolling point covering observed weeks
  const effectiveStepStarts = weekStarts.length >= winLen
    ? weekStarts.slice(winLen - 1)
    : [weekStarts[weekStarts.length - 1]];

  effectiveStepStarts.forEach((endWeekMon) => {
    const winEndMs = endWeekMon.getTime() + 7 * 86400000;
    const spanWeeks = Math.min(winLen, Math.max(1, weekStarts.length));
    const winStartMs = winEndMs - spanWeeks * 7 * 86400000;

    const inWin = records.filter((r) => r.ts >= winStartMs && r.ts < winEndMs);
    if (inWin.length < 3) return;

    // Effective weekly sets for this group (for 'all', normalize per active muscle group so scale stays 4..20 sets/wk)
    let weeklySets = 0;
    if (group === 'all') {
      const byChain = new Map();
      inWin.forEach((r) => byChain.set(r.chain, (byChain.get(r.chain) || 0) + 1));
      const chainAvg = Array.from(byChain.values()).reduce((a, b) => a + b, 0) / Math.max(1, byChain.size);
      weeklySets = Math.round((chainAvg / spanWeeks) * 10) / 10;
    } else {
      weeklySets = Math.round((inWin.length / spanWeeks) * 10) / 10;
    }

    // Per-exercise best e1RM per session inside this window
    const byExoSess = new Map();
    inWin.forEach((r) => {
      if (!byExoSess.has(r.canonId)) byExoSess.set(r.canonId, new Map());
      const sm = byExoSess.get(r.canonId);
      const prev = sm.get(r.sessionId);
      if (!prev || r.e1rm > prev.e1rm) {
        sm.set(r.sessionId, { ts: r.ts, e1rm: r.e1rm });
      }
    });

    const pctSlopes = [];
    const kgSlopes = [];
    byExoSess.forEach((sm) => {
      const samples = Array.from(sm.values())
        .sort((a, b) => a.ts - b.ts)
        .map((it) => ({ tWeeks: (it.ts - winStartMs) / (7 * 86400000), value: it.e1rm }));
      if (samples.length < 2) return;
      const slopeKg = computeOlsSlopePerWeek(samples);
      if (slopeKg === null) return;
      const base = samples[0].value;
      if (base <= 0) return;
      const pct = Math.max(-8, Math.min(10, (slopeKg / base) * 100));
      pctSlopes.push(pct);
      kgSlopes.push(slopeKg);
    });

    if (pctSlopes.length === 0) return;
    const avgPct = Math.round((pctSlopes.reduce((a, b) => a + b, 0) / pctSlopes.length) * 100) / 100;
    const avgKg = Math.round((kgSlopes.reduce((a, b) => a + b, 0) / kgSlopes.length) * 100) / 100;

    const endSun = new Date(winEndMs - 86400000);
    const label = `Fin ${endSun.getDate()} ${MONTH_SHORT[endSun.getMonth()]}`;
    points.push({
      weekKey: getIsoWeekKey(endWeekMon),
      label,
      x: weeklySets,
      y: avgPct,
      weeklySets,
      deltaPctPerWeek: avgPct,
      deltaKgPerWeek: avgKg,
      exerciseCount: pctSlopes.length,
      totalSetsInWindow: inWin.length
    });
  });

  // Compute current active rolling 4-week volume even if no derivative yet
  const recentCutoff = nowMs - winLen * 7 * 86400000;
  const recentRecs = records.filter((r) => r.ts >= recentCutoff);
  let currentWeeklySets = 0;
  if (recentRecs.length > 0) {
    const recentSpanWeeks = Math.max(1, Math.min(winLen, totalTrackedWeeks));
    if (group === 'all') {
      const byChain = new Map();
      recentRecs.forEach((r) => byChain.set(r.chain, (byChain.get(r.chain) || 0) + 1));
      const chainAvg = Array.from(byChain.values()).reduce((a, b) => a + b, 0) / Math.max(1, byChain.size);
      currentWeeklySets = Math.round((chainAvg / recentSpanWeeks) * 10) / 10;
    } else {
      currentWeeklySets = Math.round((recentRecs.length / recentSpanWeeks) * 10) / 10;
    }
  }

  const latestPt = points.length ? points[points.length - 1] : null;
  const currentDeltaPctPerWeek = latestPt ? latestPt.deltaPctPerWeek : null;

  let maturity = 'calibration';
  let maturityLabel = `Calibration (${totalTrackedWeeks}/${targetWeeksForReliable} sem.)`;
  if (points.length >= 8 && totalTrackedWeeks >= targetWeeksForReliable) {
    maturity = 'reliable';
    maturityLabel = `Signal exploitable (${points.length} fenêtres)`;
  } else if (points.length >= 4 && totalTrackedWeeks >= 6) {
    maturity = 'preliminary';
    maturityLabel = `Tendance préliminaire (${points.length} fenêtres)`;
  }

  const fit = points.length >= 4 ? fitQuadraticCurve(points) : null;
  // Require full reliability (>= 12w, >= 8 windows) AND R² >= 0.45 before claiming empirical MEV/MAV/MRV bounds
  const showPersonalBounds = Boolean(
    fit && fit.isInvertedU && fit.peakX !== null && maturity === 'reliable' && fit.r2 >= 0.45
  );
  const estimatedMev = showPersonalBounds ? fit.mevX : null;
  const estimatedMav = showPersonalBounds ? fit.peakX : null;
  const estimatedMrv = showPersonalBounds ? fit.mrvX : null;

  let insight = '';
  if (maturity === 'calibration') {
    const refZone = `${groupSpec.refMavMin}–${groupSpec.refMavMax} sér./sem.`;
    const curSign = currentDeltaPctPerWeek !== null
      ? ` (tendance actuelle : ${currentDeltaPctPerWeek >= 0 ? '+' : ''}${String(currentDeltaPctPerWeek).replace('.', ',')} % e1RM/sem.)`
      : '';
    insight = `Volume actuel sur ${groupSpec.label} : ~${String(currentWeeklySets).replace('.', ',')} sér./sem.${curSign}. Repère littérature MAV : ${refZone}. Continuez à logger pour calibrer votre courbe personnelle.`;
  } else if (showPersonalBounds) {
    const r2Str = `R² = ${String(fit.r2).replace('.', ',')}`;
    const mevTxt = estimatedMev !== null ? `MEV ~${String(estimatedMev).replace('.', ',')} · ` : '';
    const mrvTxt = estimatedMrv !== null ? ` · MRV ~${String(estimatedMrv).replace('.', ',')}` : '';
    insight = `Zone optimale empirique estimée : ${mevTxt}Sweet spot ~${String(estimatedMav).replace('.', ',')} sér./sem.${mrvTxt} (${r2Str}).`;
  } else {
    const bestPt = [...points].sort((a, b) => b.deltaPctPerWeek - a.deltaPctPerWeek)[0];
    insight = bestPt
      ? `Phase ascendante ou plateau doux : aucun plafond MRV atteint jusqu’ici. Meilleure réponse observée autour de ${String(bestPt.weeklySets).replace('.', ',')} sér./sem. (${bestPt.deltaPctPerWeek >= 0 ? '+' : ''}${String(bestPt.deltaPctPerWeek).replace('.', ',')} %/sem.).`
      : 'Volume encore trop homogène pour tracer une courbe en cloche — variez légèrement le volume par cycle pour explorer la réponse.';
  }

  return {
    group: groupSpec,
    windowWeeks: winLen,
    totalTrackedWeeks,
    targetWeeksForReliable,
    calibrationPct,
    maturity,
    maturityLabel,
    points,
    fit,
    currentWeeklySets,
    currentDeltaPctPerWeek,
    estimatedMev,
    estimatedMav,
    estimatedMrv,
    insight,
    caveat: baseCaveat
  };
}

/* ═══════════════════════════════════════════════
   MOTIVATION & PERFORMANCE ANALYTICS DASHBOARD
   ACWR (7d/28d), Relative Strength (×PDC), Work Density,
   Consistency, Tonnage Milestones & 30-day Momentum
   ═══════════════════════════════════════════════ */
const TONNAGE_MILESTONES = [
  { kg: 5000, icon: '🚐', label: 'Camionnette (5 t)' },
  { kg: 15000, icon: '🚌', label: 'Bus urbain (15 t)' },
  { kg: 30000, icon: '🚛', label: 'Semi-remorque (30 t)' },
  { kg: 55000, icon: '🐋', label: 'Baleine grise (55 t)' },
  { kg: 100000, icon: '✈️', label: 'Airbus A320 (100 t)' },
  { kg: 250000, icon: '🚀', label: 'Fusée Ariane 6 (250 t)' },
  { kg: 500000, icon: '🛫', label: 'Airbus A380 (500 t)' },
  { kg: 1000000, icon: '🗼', label: '1 000 tonnes !' }
];

export function computeMotivationDashboard(sessions, allSets, plans, options = {}) {
  const { nowMs = Date.now(), bodyweightKg = userBodyweightKg } = options;
  const bw = Math.max(35, Number(bodyweightKg) || 90);
  const allSess = Array.isArray(sessions) ? sessions : [];
  const allSt = Array.isArray(allSets) ? allSets : [];

  const sessById = new Map();
  allSess.forEach((s) => {
    const ts = new Date(s.started_at).getTime();
    if (!Number.isNaN(ts)) sessById.set(s.id, { s, ts, meta: parseSessionMeta(s) });
  });

  // 1. ACWR (Acute 7d vs Chronic 28d weekly avg effective active sets)
  const d7 = nowMs - 7 * 86400000;
  const d28 = nowMs - 28 * 86400000;
  let acuteSets = 0;
  let chronic28Sets = 0;
  const activeWeeks28 = new Set();
  let totalTonnageKg = 0;

  // 2. Relative Strength (best effective e1RM / BW across key patterns)
  const bestE1rmByExo = new Map();

  allSt.forEach((st) => {
    if (st.is_warmup) return;
    const sInfo = sessById.get(st.session_id);
    if (!sInfo) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    totalTonnageKg += getSetTonnage(st, ex);

    if (!ex?.noProgress && !ex?.isCardio && ex?.chain !== 'cardio') {
      if (sInfo.ts >= d7 && sInfo.ts <= nowMs) acuteSets++;
      if (sInfo.ts >= d28 && sInfo.ts <= nowMs) {
        chronic28Sets++;
        activeWeeks28.add(getIsoWeekKey(new Date(sInfo.ts)));
      }
    }

    if (ex && !ex.noProgress && !ex.isCardio && !ex.isMinutes && !ex.isTimed && !ex.isBand && !ex.isBodyweight) {
      const loadKg = getEffectiveLoadKg(st.weight_kg, ex, bw);
      const reps = Number(st.reps) || 0;
      if (loadKg > 0 && reps > 0) {
        const rm = estimate1RM(loadKg, reps);
        const canon = getCanonicalExerciseKey(st.exercise_id);
        const prev = bestE1rmByExo.get(canon);
        if (!prev || rm > prev.e1rm) {
          bestE1rmByExo.set(canon, { e1rm: rm, name: ex.name, chain: ex.chain || 'poussee', ratio: Math.round((rm / bw) * 100) / 100 });
        }
      }
    }
  });

  const chronicWeeklySets = Math.round((chronic28Sets / 4) * 10) / 10;
  let acwr = { ratio: null, acuteSets, chronicWeeklySets, zone: 'calibration', label: 'Calibration', hint: '3+ sem. requises' };
  if (activeWeeks28.size >= 3 && chronicWeeklySets >= 4) {
    const ratio = Math.round((acuteSets / chronicWeeklySets) * 100) / 100;
    let zone = 'optimal';
    let label = 'Zone sûre';
    let hint = 'Charge aiguë alignée sur votre socle 28 j (0,8–1,3)';
    if (ratio < 0.8) {
      zone = 'underload';
      label = 'Récup / Léger';
      hint = 'Semaine plus légère que votre moyenne 28 j';
    } else if (ratio > 1.35) {
      zone = 'high';
      label = 'Pic de charge';
      hint = 'Volume 7 j élevé vs 28 j : vigilance épaule / L5-S1';
    }
    acwr = { ratio, acuteSets, chronicWeeklySets, zone, label, hint };
  }

  // Relative strength composite across main patterns (best per chain)
  const bestByChain = new Map();
  bestE1rmByExo.forEach((v) => {
    const cur = bestByChain.get(v.chain);
    if (!cur || v.ratio > cur.ratio) bestByChain.set(v.chain, v);
  });
  const coreRatios = ['poussee', 'tirage', 'jambes']
    .map((c) => bestByChain.get(c))
    .filter(Boolean);
  const allLiftEntries = Array.from(bestE1rmByExo.values()).sort((a, b) => b.ratio - a.ratio);
  const bestLift = allLiftEntries[0] || null;
  const relStrengthComposite = coreRatios.length
    ? Math.round((coreRatios.reduce((a, b) => a + b.ratio, 0) / coreRatios.length) * 100) / 100
    : (bestLift ? bestLift.ratio : null);

  // 3. Work Density (kg/min over recent 4 gym sessions vs previous 4)
  const { insights } = computeChronologicalSessionInsights(plans, allSess, allSt);
  const gymAsc = [...allSess]
    .filter((s) => {
      const p = parseSessionMeta(s).plan;
      return (p === 'A' || p === 'B') && (Number(s.duration_seconds) || 0) >= 600;
    })
    .sort((a, b) => new Date(a.started_at) - new Date(b.started_at));

  const gymDensities = gymAsc
    .map((s) => insights.get(s.id)?.kgPerMin || 0)
    .filter((d) => d > 0);
  let avgDensity = null;
  let densityDeltaPct = null;
  if (gymDensities.length > 0) {
    const recentSlice = gymDensities.slice(-4);
    avgDensity = Math.round(recentSlice.reduce((a, b) => a + b, 0) / recentSlice.length);
    const prevSlice = gymDensities.length >= 6 ? gymDensities.slice(-8, -4) : (gymDensities.length >= 2 ? [gymDensities[0]] : []);
    if (prevSlice.length > 0) {
      const prevAvg = prevSlice.reduce((a, b) => a + b, 0) / prevSlice.length;
      if (prevAvg > 0) densityDeltaPct = Math.round(((avgDensity - prevAvg) / prevAvg) * 100);
    }
  }

  // Average real inter-set rest from recent 6 gym sessions
  const restSamples = gymAsc
    .slice(-6)
    .map((s) => insights.get(s.id)?.realRest?.avgRestSec)
    .filter((v) => Number.isFinite(v) && v > 0);
  const avgRealRestSec = restSamples.length
    ? Math.round(restSamples.reduce((a, b) => a + b, 0) / restSamples.length)
    : null;

  // 4. Consistency & All-Time Best Streak
  const weekCounts = new Map();
  let earliestTs = Infinity;
  allSess.forEach((s) => {
    const ts = new Date(s.started_at).getTime();
    if (Number.isNaN(ts)) return;
    if (ts < earliestTs) earliestTs = ts;
    const wk = getIsoWeekKey(new Date(ts));
    weekCounts.set(wk, (weekCounts.get(wk) || 0) + 1);
  });

  let bestStreakWeeks = 0;
  let curStreakRun = 0;
  let totalSpanWeeks = 0;
  let hitTargetWeeks = 0;
  if (Number.isFinite(earliestTs)) {
    const startMon = getMondayStart(new Date(earliestTs));
    const endMon = getMondayStart(new Date(nowMs));
    const allWeekKeys = [];
    for (let cur = new Date(startMon); cur.getTime() <= endMon.getTime(); cur.setDate(cur.getDate() + 7)) {
      allWeekKeys.push(getIsoWeekKey(cur));
    }
    allWeekKeys.forEach((wk) => {
      const cnt = weekCounts.get(wk) || 0;
      if (cnt >= 1) {
        curStreakRun++;
        if (curStreakRun > bestStreakWeeks) bestStreakWeeks = curStreakRun;
      } else {
        curStreakRun = 0;
      }
    });
    const recent16 = allWeekKeys.slice(-16);
    totalSpanWeeks = recent16.length;
    hitTargetWeeks = recent16.filter((wk) => (weekCounts.get(wk) || 0) >= 2).length;
  }
  const consistencyPct = totalSpanWeeks > 0 ? Math.round((hitTargetWeeks / totalSpanWeeks) * 100) : 0;

  // 5. Tonnage Milestone
  const roundedTon = Math.round(totalTonnageKg);
  let unlocked = null;
  let nextMilestone = TONNAGE_MILESTONES[0];
  for (let i = 0; i < TONNAGE_MILESTONES.length; i++) {
    if (roundedTon >= TONNAGE_MILESTONES[i].kg) {
      unlocked = TONNAGE_MILESTONES[i];
      nextMilestone = TONNAGE_MILESTONES[i + 1] || null;
    } else {
      nextMilestone = TONNAGE_MILESTONES[i];
      break;
    }
  }
  const prevKg = unlocked ? unlocked.kg : 0;
  const milestonePct = nextMilestone
    ? Math.max(0, Math.min(100, Math.round(((roundedTon - prevKg) / (nextMilestone.kg - prevKg)) * 100)))
    : 100;

  // 6. 30-day PR Momentum & Fastest-Rising Exercise
  const d30 = nowMs - 30 * 86400000;
  let prsLast30d = 0;
  allSess.forEach((s) => {
    const ts = new Date(s.started_at).getTime();
    if (!Number.isNaN(ts) && ts >= d30) {
      prsLast30d += insights.get(s.id)?.prExerciseIds?.size || 0;
    }
  });

  // Find fastest-rising exercise (highest positive % gain over recent 60 days, ≥ 2 sessions)
  let topRiser = null;
  const d60 = nowMs - 60 * 86400000;
  const recentExoMap = new Map();
  allSt.forEach((st) => {
    if (st.is_warmup) return;
    const sInfo = sessById.get(st.session_id);
    if (!sInfo || sInfo.ts < d60) return;
    const ex = findPlanExercise(plans, st.exercise_id);
    if (!ex || ex.noProgress || ex.isCardio) return;
    const canon = getCanonicalExerciseKey(st.exercise_id);
    if (!recentExoMap.has(canon)) recentExoMap.set(canon, { ex, bySess: new Map() });
    const entry = recentExoMap.get(canon);
    if (!entry.bySess.has(st.session_id)) entry.bySess.set(st.session_id, { ts: sInfo.ts, sets: [] });
    entry.bySess.get(st.session_id).sets.push(st);
  });

  recentExoMap.forEach(({ ex, bySess }) => {
    const sessList = Array.from(bySess.values()).sort((a, b) => a.ts - b.ts);
    if (sessList.length < 2) return;
    const firstPerf = computeExerciseUnitPerf(ex, sessList[0].sets);
    const lastPerf = computeExerciseUnitPerf(ex, sessList[sessList.length - 1].sets);
    if (firstPerf <= 0 || lastPerf <= firstPerf) return;
    const gainPct = Math.round(((lastPerf - firstPerf) / firstPerf) * 100);
    if (gainPct >= 3 && (!topRiser || gainPct > topRiser.gainPct)) {
      topRiser = { exerciseId: ex.id, name: ex.name, gainPct };
    }
  });

  return {
    acwr,
    relStrength: {
      composite: relStrengthComposite,
      bestLift,
      bodyweightKg: bw
    },
    density: {
      avgKgPerMin: avgDensity,
      deltaPct: densityDeltaPct,
      avgRealRestSec
    },
    consistency: {
      pct: consistencyPct,
      hitTargetWeeks,
      totalSpanWeeks,
      bestStreakWeeks
    },
    milestone: {
      totalTonnageKg: roundedTon,
      unlocked,
      next: nextMilestone,
      progressPct: milestonePct,
      remainingKg: nextMilestone ? Math.max(0, nextMilestone.kg - roundedTon) : 0
    },
    momentum: {
      prsLast30d,
      topRiser
    }
  };
}

/* ═══════════════════════════════════════════════
   ADAPTIVE REST TIMER (RECOVERY HALF-LIFE) & 1-TAP PREDICTIVE SET FILL
   ═══════════════════════════════════════════════ */
const COMPOUND_HEAVY_IDS = new Set([
  'a_leg_press',
  'a_leg_press_single',
  'b_hip_thrust_opt',
  'a_incline_press',
  'a_flat_press',
  'b_assisted_pullup',
  'b_assisted_dip',
  'b_neutral_chest_press',
  'a_horiz_row',
  'b_uni_row',
  'lib_shoulder_press',
  'lib_lat_pulldown',
  'm_07b_bulgarian_split_squat',
  'm_06_cossack_squat'
]);

const COMPOUND_MODERATE_IDS = new Set([
  'a_pec_deck',
  'b_pec_deck',
  'pec_deck_shared',
  'lib_pec_fly',
  'b_leg_ext',
  'b_leg_curl',
  'a_leg_curl_opt',
  'leg_curl_shared',
  'a_suitcase_carry_opt',
  'm_12d_tempo_pushups',
  'm_12e_decline_pushups',
  'm_09b_glute_bridge',
  'm_10b_hamstring_walkout',
  'm_07_wall_sit'
]);

const SYSTEMIC_CLASS_SPECS = {
  compound_heavy: {
    id: 'compound_heavy',
    label: 'Polyarticulaire',
    minRest: 90,
    maxRest: 180,
    rir0Bonus: 30,
    rir1Bonus: 15,
    defaultDecayRatio: 0.88
  },
  compound_moderate: {
    id: 'compound_moderate',
    label: 'Semi-polyarticulaire',
    minRest: 60,
    maxRest: 150,
    rir0Bonus: 20,
    rir1Bonus: 10,
    defaultDecayRatio: 0.91
  },
  isolation: {
    id: 'isolation',
    label: 'Isolation',
    minRest: 45,
    maxRest: 120,
    rir0Bonus: 15,
    rir1Bonus: 5,
    defaultDecayRatio: 0.94
  }
};

export function getExerciseSystemicClass(ex) {
  const id = ex?.exerciseId || ex?.id || '';
  const canon = getCanonicalExerciseKey(id);
  if (COMPOUND_HEAVY_IDS.has(id) || COMPOUND_HEAVY_IDS.has(canon)) {
    return SYSTEMIC_CLASS_SPECS.compound_heavy;
  }
  if (COMPOUND_MODERATE_IDS.has(id) || COMPOUND_MODERATE_IDS.has(canon)) {
    return SYSTEMIC_CLASS_SPECS.compound_moderate;
  }
  if (ex?.chain === 'jambes' && !ex?.isTimed && id !== 'b_calf_raise_opt') {
    return SYSTEMIC_CLASS_SPECS.compound_heavy;
  }
  if ((ex?.chain === 'poussee' || ex?.chain === 'tirage') && !ex?.isBand && !ex?.noProgress) {
    return SYSTEMIC_CLASS_SPECS.compound_moderate;
  }
  return SYSTEMIC_CLASS_SPECS.isolation;
}

function medianOf(arr) {
  if (!arr || !arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Computes the user's personal historical rep-retention curve and intra-session drop-off
 * on a given exercise (up to last 8 sessions, non-warmup sets at matching load).
 */
export function computeExerciseRepDecayProfile(sessions, allSets, exerciseId) {
  const hist = getExerciseSessionHistory(sessions, allSets, exerciseId).slice(-8);
  const stepBuckets = [[], [], []]; // S1->S2, S2->S3, S3->S4
  const overallDrops = [];
  const restGaps = [];
  let sampleSessions = 0;

  hist.forEach((entry) => {
    const sets = [...entry.sets].sort((a, b) => a.set_number - b.set_number);
    if (sets.length < 2) return;

    let sessionContributed = false;
    for (let i = 0; i < sets.length - 1; i++) {
      const a = sets[i];
      const b = sets[i + 1];
      const ra = Number(a.reps) || 0;
      const rb = Number(b.reps) || 0;
      const wa = Number(a.weight_kg) || 0;
      const wb = Number(b.weight_kg) || 0;
      const sameLoad = (wa === 0 && wb === 0) || Math.abs(wa - wb) <= 0.01;
      if (sameLoad && ra > 0 && rb > 0) {
        const ratio = Math.max(0.45, Math.min(1.15, rb / ra));
        const bucketIdx = Math.min(stepBuckets.length - 1, i);
        stepBuckets[bucketIdx].push(ratio);
        sessionContributed = true;
      }

      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      if (!Number.isNaN(ta) && !Number.isNaN(tb)) {
        const gapSec = (tb - ta) / 1000;
        if (gapSec >= 15 && gapSec <= 420) restGaps.push(gapSec);
      }
    }

    const first = sets[0];
    const last = sets[sets.length - 1];
    const r0 = Number(first.reps) || 0;
    const rLast = Number(last.reps) || 0;
    const w0 = Number(first.weight_kg) || 0;
    const wLast = Number(last.weight_kg) || 0;
    if (((w0 === 0 && wLast === 0) || Math.abs(w0 - wLast) <= 0.01) && r0 > 0 && rLast > 0) {
      overallDrops.push(Math.max(-20, Math.min(70, ((r0 - rLast) / r0) * 100)));
      sessionContributed = true;
    }

    if (sessionContributed) sampleSessions++;
  });

  const stepMedians = stepBuckets.map((b) => {
    const m = medianOf(b);
    return m !== null ? Math.round(m * 1000) / 1000 : null;
  });
  const medDrop = medianOf(overallDrops);
  const medRest = medianOf(restGaps);

  return {
    sampleSessions,
    stepMedians,
    overallDropPct: medDrop !== null ? Math.round(medDrop) : 0,
    avgRealRestSec: medRest !== null ? Math.round(medRest) : null
  };
}

/**
 * Adaptive Rest Timer (Recovery Half-Life):
 * Dynamically adjusts rest duration based on movement systemic demand,
 * validated RIR (0 / 1 / 2+), live rep decay, and historical rep drop-off.
 */
export function computeAdaptiveRestRecommendation(ex, completedSetIdx, sessions, allSets, options = {}) {
  const baseRest = Math.max(0, Number(ex?.restSec) || 0);
  if (!ex || baseRest <= 0) {
    return {
      seconds: 0,
      baseRest,
      deltaSec: 0,
      systemicClass: 'isolation',
      reason: '',
      adjusted: false
    };
  }

  const sets = Array.isArray(ex.sets) ? ex.sets : [];
  const completedSet = sets[completedSetIdx] || null;
  if (ex.noProgress || ex.isBand) {
    return {
      seconds: baseRest,
      baseRest,
      deltaSec: 0,
      systemicClass: 'mobility',
      reason: 'Mobilité / élastique · repos fixe',
      adjusted: false
    };
  }
  if (completedSet?.warmup) {
    const warmupRest = Math.min(60, Math.max(30, Math.round((baseRest * 0.5) / 15) * 15));
    return {
      seconds: warmupRest,
      baseRest,
      deltaSec: warmupRest - baseRest,
      systemicClass: 'warmup',
      reason: 'Échauffement · récup. courte',
      adjusted: warmupRest !== baseRest
    };
  }

  const cls = getExerciseSystemicClass(ex);
  const exId = ex.exerciseId || ex.id;
  const decay = computeExerciseRepDecayProfile(sessions, allSets, exId);
  const workSetsBefore = sets.slice(0, completedSetIdx + 1).filter((s) => !s.warmup);
  const workIndex = Math.max(0, workSetsBefore.length - 1);

  const explicitRir = options.rir !== undefined
    ? options.rir
    : (completedSet?.rir !== undefined ? completedSet.rir : (completedSet?.is_failure ? 0 : null));

  let deltaSec = 0;
  const reasons = [];

  // 1. Historical rep drop-off (personal half-life calibration)
  if (decay.sampleSessions >= 1) {
    if (cls.id === 'compound_heavy') {
      if (decay.overallDropPct >= 30 && baseRest <= 90) {
        deltaSec += 45;
        reasons.push(`chute hist. −${decay.overallDropPct} %`);
      } else if (decay.overallDropPct >= 26) {
        deltaSec += 30;
        reasons.push(`chute hist. −${decay.overallDropPct} %`);
      } else if (decay.overallDropPct >= 18) {
        deltaSec += 15;
        reasons.push(`chute hist. −${decay.overallDropPct} %`);
      } else if (decay.overallDropPct <= 4 && baseRest >= 120 && explicitRir !== 0) {
        deltaSec -= 15;
        reasons.push('récup. rapide');
      }
    } else if (cls.id === 'compound_moderate') {
      if (decay.overallDropPct >= 28) {
        deltaSec += 30;
        reasons.push(`chute hist. −${decay.overallDropPct} %`);
      } else if (decay.overallDropPct >= 20) {
        deltaSec += 15;
        reasons.push(`chute hist. −${decay.overallDropPct} %`);
      }
    } else if (decay.overallDropPct >= 30) {
      deltaSec += 15;
      reasons.push(`chute hist. −${decay.overallDropPct} %`);
    }
  }

  // 2. Live intra-session fatigue drop (e.g. S2 already fell >= 22% below S1 at same weight)
  if (workIndex >= 1 && completedSet) {
    const firstWork = workSetsBefore[0];
    const r0 = parseInt(firstWork?.reps, 10) || 0;
    const rCur = parseInt(completedSet.reps, 10) || 0;
    const w0 = parseFloat(firstWork?.weight_kg) || 0;
    const wCur = parseFloat(completedSet.weight_kg) || 0;
    const sameW = (w0 === 0 && wCur === 0) || Math.abs(w0 - wCur) <= 0.01;
    if (sameW && r0 > 0 && rCur > 0) {
      const liveDropPct = Math.round(((r0 - rCur) / r0) * 100);
      if (liveDropPct >= 22 && deltaSec < 30) {
        deltaSec += 15;
        if (!reasons.some((r) => r.includes('chute'))) {
          reasons.push(`fatigue S${workIndex + 1} (−${liveDropPct} %)`);
        }
      }
    }
  }

  // 3. Effort / RIR modifier on the completed set
  if (explicitRir === 0) {
    deltaSec += cls.rir0Bonus;
    reasons.push('RIR 0 (échec)');
  } else if (explicitRir === 1) {
    deltaSec += cls.rir1Bonus;
    reasons.push('RIR 1');
  } else if (explicitRir !== null && explicitRir >= 2) {
    if (decay.overallDropPct < 15 && baseRest >= 90) {
      deltaSec -= 15;
      reasons.push('RIR 2+');
    } else {
      reasons.push('RIR 2+');
    }
  } else if (ex.feel === 'hard') {
    deltaSec += 15;
    reasons.push('ressenti limite');
  }

  // 4. Progressive set fatigue on heavy compounds (S2 -> S3+)
  if (cls.id === 'compound_heavy' && workIndex >= 1 && decay.overallDropPct >= 15 && deltaSec < 45) {
    deltaSec += 10;
  }

  const rawTarget = baseRest + deltaSec;
  // Never inflate a short exercise's baseRest above itself just because of class minRest (e.g. 20s mobility != 90s!)
  const lo = Math.min(cls.minRest, baseRest);
  const hi = Math.max(cls.maxRest, baseRest);
  const clamped = Math.max(lo, Math.min(hi, rawTarget));
  const rounded = baseRest < 45 ? Math.round(clamped / 5) * 5 : Math.round(clamped / 15) * 15;
  const finalDelta = rounded - baseRest;

  let reason = `${cls.label}`;
  if (reasons.length > 0) {
    reason = `${reasons.join(' · ')} (${finalDelta >= 0 ? '+' : ''}${finalDelta}s)`;
  } else if (finalDelta !== 0) {
    reason = `${cls.label} (${finalDelta >= 0 ? '+' : ''}${finalDelta}s)`;
  }

  return {
    seconds: rounded,
    baseRest,
    deltaSec: finalDelta,
    systemicClass: cls.id,
    decayProfile: decay,
    reason,
    adjusted: finalDelta !== 0 || explicitRir !== null
  };
}

/**
 * 1-Tap Predictive Set Pre-fill:
 * Once a working set is checked, predicts the next unchecked working set's reps/duration
 * using the user's personal historical decay curve on this exercise.
 */
export function predictNextSetTargets(ex, completedSetIdx, sessions, allSets) {
  if (!ex || !Array.isArray(ex.sets)) return null;
  if (ex.isCardio || ex.isMinutes || ex.isMaxTest || ex.noProgress) return null;

  const completedSet = ex.sets[completedSetIdx];
  if (!completedSet || completedSet.warmup) return null;

  let nextIdx = -1;
  for (let i = completedSetIdx + 1; i < ex.sets.length; i++) {
    if (!ex.sets[i].done && !ex.sets[i].warmup) {
      nextIdx = i;
      break;
    }
  }
  if (nextIdx === -1) return null;

  const nextSet = ex.sets[nextIdx];
  const completedReps = parseInt(completedSet.reps, 10) || 0;
  if (completedReps <= 0) return null;

  const workStepIdx = Math.max(0, ex.sets.slice(0, completedSetIdx + 1).filter((s) => !s.warmup).length - 1);
  const exId = ex.exerciseId || ex.id;
  const decay = computeExerciseRepDecayProfile(sessions, allSets, exId);
  const cls = getExerciseSystemicClass(ex);

  // Pick personal ratio for this exact set transition (S1->S2, S2->S3, ...)
  let ratio = decay.stepMedians[Math.min(workStepIdx, decay.stepMedians.length - 1)];
  if (ratio === null) {
    const anyValid = decay.stepMedians.filter((v) => v !== null);
    if (anyValid.length > 0) ratio = anyValid[anyValid.length - 1];
  }

  let source = 'carry';
  if (ratio !== null && decay.sampleSessions >= 1) {
    source = 'history';
  } else if (completedSet.rir === 0 || completedSet.is_failure) {
    ratio = cls.defaultDecayRatio;
    source = 'rir';
  } else {
    ratio = 1;
  }

  // Additional modest fatigue correction if user tapped RIR 0 and historical ratio wasn't already steep
  if (source === 'history' && (completedSet.rir === 0 || completedSet.is_failure) && ratio > 0.92) {
    ratio = Math.max(0.75, ratio - 0.08);
  }

  let predictedReps = completedReps;
  let progressiveNudge = false;
  let rawHistoricalPred = completedReps;
  const repMin = Number(ex.repMin) || 0;
  const repMax = Number(ex.repMax) || 0;

  if (!nextSet.userEditedReps) {
    const rawPred = completedReps * ratio;
    if (ex.isTimed) {
      predictedReps = Math.max(5, Math.round(rawPred / 5) * 5);
      rawHistoricalPred = predictedReps;
    } else {
      rawHistoricalPred = Math.max(1, Math.round(rawPred));
      predictedReps = rawHistoricalPred;
      // Anti-anchoring progressive nudge: never lock the user below repMin — gently aim +1 rep toward repMin!
      if (repMin > 1 && predictedReps < repMin && (source === 'history' || source === 'rir')) {
        predictedReps = Math.min(repMin, predictedReps + 1);
        progressiveNudge = true;
      }
      if (repMax > 0 && completedReps <= repMax && predictedReps > repMax) {
        predictedReps = repMax;
      }
    }
  } else {
    predictedReps = parseInt(nextSet.reps, 10) || completedReps;
  }

  const canCarryWeight = !nextSet.customWeight
    && !ex.isBodyweight
    && !ex.fixedWeight
    && (!ex.isTimed || ex.hasWeight);
  const predictedWeight = canCarryWeight ? String(completedSet.weight_kg ?? '') : String(nextSet.weight_kg ?? '');

  const deltaReps = predictedReps - completedReps;
  const pctChange = completedReps > 0 ? Math.round(((predictedReps - completedReps) / completedReps) * 100) : 0;
  const label = progressiveNudge
    ? `✨ Cible +1 (préc. ${rawHistoricalPred})`
    : (source === 'history'
        ? (deltaReps !== 0 ? `✨ Prédit (${pctChange >= 0 ? '+' : ''}${pctChange} %)` : '✨ Prédit (=)')
        : (source === 'rir' ? '✨ Prédit (RIR 0)' : ''));

  return {
    nextIdx,
    predictedReps,
    predictedWeight,
    canCarryWeight,
    ratio: Math.round(ratio * 100) / 100,
    sampleSessions: decay.sampleSessions,
    source,
    changed: !nextSet.userEditedReps && (String(predictedReps) !== String(nextSet.reps) || (canCarryWeight && predictedWeight !== String(nextSet.weight_kg))),
    label
  };
}
