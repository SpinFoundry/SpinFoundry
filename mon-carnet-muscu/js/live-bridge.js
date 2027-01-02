/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Live Watch Mirror Bridge (/api/live)
   Opt-in Watch Mode, Visibility-Aware Polling & FIFO Command Queue
   ═══════════════════════════════════════════════ */
import { KEYS, getBandInfo, getExerciseWeightUnit } from './plans.js';
import { getEffectiveUserId, postLiveState, fetchLiveState } from './sync.js';

export function formatWatchTargetLabel(ex, s) {
  if (!ex || !s) return '';
  const repsNum = parseInt(s.reps, 10) || ex.repMin || 0;
  const wNum = parseFloat(s.weight_kg);
  const hasW = !Number.isNaN(wNum) && wNum > 0;
  const wStr = hasW ? (Number.isInteger(wNum) ? String(wNum) : wNum.toFixed(1)) : '';
  const unit = getExerciseWeightUnit(ex);
  const side = ex.perSide ? ' /côté' : '';

  if (ex.isMinutes || ex.isCardio) {
    return `${repsNum} min${hasW ? ` · ${Math.round(wNum)} W` : ''}`;
  }
  if (ex.isTimed && ex.hasWeight) {
    return `${hasW ? `${wStr} ${unit} · ` : ''}${repsNum} s${side}`;
  }
  if (ex.isTimed) {
    return `${repsNum} s${side}`;
  }
  if (ex.isBand) {
    const b = getBandInfo(wNum || 1);
    return `${b ? `Bande ${b.label}` : 'Élastique'} × ${repsNum}`;
  }
  if (ex.isAssisted) {
    return hasW ? `-${wStr} ${unit} × ${repsNum}` : `Assisté × ${repsNum}`;
  }
  if (ex.isBodyweight) {
    return `PDC × ${repsNum}${side}`;
  }
  return hasW ? `${wStr} ${unit} × ${repsNum}${side}` : `${repsNum} reps${side}`;
}

export function pickOrderedUncheckedQueue(activeWorkout, getActiveExerciseGroups) {
  if (!activeWorkout || !Array.isArray(activeWorkout.exercises)) return [];
  const queue = [];
  const groups = getActiveExerciseGroups();
  for (const grp of groups) {
    const activeIndices = grp.indices.filter((i) => !activeWorkout.exercises[i]?.skipped);
    if (!activeIndices.length) continue;

    if (activeIndices.length === 1) {
      const exIdx = activeIndices[0];
      const ex = activeWorkout.exercises[exIdx];
      let workNum = 0;
      const totalWork = ex.sets.filter((st) => !st.warmup).length || ex.sets.length;
      ex.sets.forEach((st, sIdx) => {
        if (!st.warmup) workNum++;
        if (!st.done) {
          queue.push({ exIdx, sIdx, ex, s: st, setNumber: st.warmup ? 0 : workNum, totalExSets: totalWork });
        }
      });
    } else {
      const maxSets = Math.max(...activeIndices.map((i) => activeWorkout.exercises[i].sets.length));
      for (let slot = 0; slot < maxSets; slot++) {
        for (const exIdx of activeIndices) {
          const ex = activeWorkout.exercises[exIdx];
          const st = ex.sets[slot];
          if (!st || st.done) continue;
          const totalWork = ex.sets.filter((x) => !x.warmup).length || ex.sets.length;
          const workNum = ex.sets.slice(0, slot + 1).filter((x) => !x.warmup).length;
          queue.push({ exIdx, sIdx: slot, ex, s: st, setNumber: st.warmup ? 0 : workNum, totalExSets: totalWork });
        }
      }
    }
  }
  return queue;
}

export function buildLiveMirrorPayload({
  activeWorkout,
  activeTimedSet,
  restEndTime,
  lastRestTotalSec,
  getActiveExerciseGroups
}) {
  if (!activeWorkout) {
    return { active: false, updatedAt: Date.now() };
  }

  let totalSets = 0;
  let doneSets = 0;
  activeWorkout.exercises.forEach((ex) => {
    if (ex.skipped) return;
    const isOpt = ex.priority === 'Option';
    ex.sets.forEach((st) => {
      if (st.warmup) return;
      if (!isOpt || st.done) totalSets++;
      if (st.done) doneSets++;
    });
  });

  const queue = pickOrderedUncheckedQueue(activeWorkout, getActiveExerciseGroups);
  const cur = queue[0] || null;
  const nxt = queue[1] || null;
  const planLabel = activeWorkout.planKey === 'M'
    ? (activeWorkout.rushMode ? 'Maison Rush' : 'Maison')
    : `Séance ${activeWorkout.planKey}`;

  let nextLabel = 'Fin de séance';
  if (nxt) {
    if (cur && nxt.exIdx === cur.exIdx) {
      nextLabel = `S${nxt.setNumber}/${nxt.totalExSets} · ${formatWatchTargetLabel(nxt.ex, nxt.s)}`;
    } else {
      nextLabel = `Suite : ${nxt.ex.name}`;
    }
  }

  let timed = null;
  if (activeTimedSet && !activeTimedSet.standalone) {
    const step = activeTimedSet.steps?.[activeTimedSet.stepIndex];
    timed = {
      badge: step?.badge || 'CHRONO',
      name: activeTimedSet.name || '',
      sub: step?.sub || '',
      endAtMs: Number.isFinite(activeTimedSet.phaseEndTime) ? activeTimedSet.phaseEndTime : 0,
      totalSec: Math.max(1, Number(step?.sec) || 30),
      paused: Boolean(activeTimedSet.paused),
      pausedRemMs: Number(activeTimedSet.pausedRemainingMs) || 0,
      isStopwatch: Boolean(activeTimedSet.isStopwatch && step?.kind === 'stopwatch'),
      stopwatchStartMs: Number(activeTimedSet.stopwatchStartTime) || 0
    };
  }

  return {
    active: true,
    paused: Boolean(activeWorkout.paused),
    workoutId: activeWorkout.id,
    planKey: activeWorkout.planKey,
    planLabel,
    doneSets,
    totalSets,
    allDone: !cur,
    exIdx: cur ? cur.exIdx : -1,
    sIdx: cur ? cur.sIdx : -1,
    exerciseName: cur ? cur.ex.name : 'Séance terminée !',
    block: cur ? (cur.ex.block || '') : '',
    setNumber: cur ? cur.setNumber : 0,
    totalExSets: cur ? cur.totalExSets : 0,
    isWarmup: cur ? Boolean(cur.s.warmup) : false,
    targetLabel: cur ? formatWatchTargetLabel(cur.ex, cur.s) : `${doneSets} séries validées`,
    prevText: cur ? (cur.s.prevText || '') : '',
    restEndAtMs: (!activeWorkout.paused && restEndTime > Date.now()) ? restEndTime : 0,
    restTotalSec: lastRestTotalSec || (cur ? (Number(cur.ex.restSec) || 90) : 90),
    nextLabel,
    timed,
    updatedAt: Date.now()
  };
}

export function createLiveBridge(deps) {
  let watchModeEnabled = false;
  try {
    watchModeEnabled = localStorage.getItem(KEYS.WATCH_MODE) === 'true';
  } catch (_) {}

  let livePushTimeout = null;
  let livePollInterval = null;
  let livePollBusy = false;
  const processedCmdIds = new Set();

  function isEnabled() {
    return watchModeEnabled;
  }

  function setEnabled(nextVal) {
    const prev = watchModeEnabled;
    watchModeEnabled = Boolean(nextVal);
    try {
      localStorage.setItem(KEYS.WATCH_MODE, watchModeEnabled ? 'true' : 'false');
    } catch (_) {}
    if (watchModeEnabled) {
      syncLifecycle();
      schedulePush(true);
    } else {
      stopPolling();
      if (prev && navigator.onLine) {
        const uid = getEffectiveUserId(deps.getUsername());
        postLiveState(uid, { active: false, updatedAt: Date.now() }, deps.getPinHash()).catch(() => {});
      }
    }
    deps.onWatchModeChanged?.(watchModeEnabled);
    return watchModeEnabled;
  }

  function stopPolling() {
    if (livePollInterval) {
      clearInterval(livePollInterval);
      livePollInterval = null;
    }
  }

  function applyIncomingCommands(res) {
    const rawList = Array.isArray(res?.commands)
      ? res.commands
      : (res?.command ? [res.command] : []);
    if (!rawList.length) return;

    const workout = deps.getActiveWorkout();
    if (!workout) return;

    const ackIds = [];
    for (const cmd of rawList) {
      if (!cmd || !cmd.id) continue;
      if (processedCmdIds.has(cmd.id)) {
        ackIds.push(cmd.id);
        continue;
      }
      if (cmd.workoutId && cmd.workoutId !== workout.id) {
        ackIds.push(cmd.id);
        continue;
      }
      processedCmdIds.add(cmd.id);
      if (processedCmdIds.size > 50) {
        const first = processedCmdIds.values().next().value;
        processedCmdIds.delete(first);
      }
      ackIds.push(cmd.id);

      if (cmd.type === 'complete_set') {
        deps.onCompleteSetFromWatch(cmd.exIdx, cmd.sIdx);
      } else if (cmd.type === 'skip_rest') {
        deps.onSkipRestFromWatch();
      }
    }

    if (ackIds.length > 0) {
      schedulePush(true, ackIds);
    }
  }

  function schedulePush(immediate = false, ackCommandIds = []) {
    if (!watchModeEnabled || !navigator.onLine) return;
    clearTimeout(livePushTimeout);
    const run = async () => {
      if (!watchModeEnabled || !navigator.onLine) return;
      const uid = getEffectiveUserId(deps.getUsername());
      const payload = buildLiveMirrorPayload({
        activeWorkout: deps.getActiveWorkout(),
        activeTimedSet: deps.getActiveTimedSet(),
        restEndTime: deps.getRestEndTime(),
        lastRestTotalSec: deps.getLastRestTotalSec(),
        getActiveExerciseGroups: deps.getActiveExerciseGroups
      });
      try {
        const res = await postLiveState(uid, payload, deps.getPinHash(), ackCommandIds);
        const hasAck = Array.isArray(ackCommandIds) ? ackCommandIds.length > 0 : Boolean(ackCommandIds);
        if (res && !hasAck) {
          applyIncomingCommands(res);
        }
      } catch (_) {}
    };
    if (immediate) run();
    else livePushTimeout = setTimeout(run, 250);
  }

  async function pollOnce() {
    const workout = deps.getActiveWorkout();
    if (!watchModeEnabled || !workout || workout.paused || !navigator.onLine || livePollBusy) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    livePollBusy = true;
    try {
      const uid = getEffectiveUserId(deps.getUsername());
      const res = await fetchLiveState(uid, deps.getPinHash());
      if (res) applyIncomingCommands(res);
    } catch (_) {
    } finally {
      livePollBusy = false;
    }
  }

  function syncLifecycle() {
    const workout = deps.getActiveWorkout();
    const shouldPoll = Boolean(
      watchModeEnabled
      && workout
      && !workout.paused
      && !(typeof document !== 'undefined' && document.hidden)
    );
    if (shouldPoll) {
      if (!livePollInterval) {
        livePollInterval = setInterval(pollOnce, 3000);
      }
    } else {
      stopPolling();
    }
  }

  function handleVisibilityChange() {
    syncLifecycle();
    if (typeof document !== 'undefined' && !document.hidden && watchModeEnabled && deps.getActiveWorkout()) {
      pollOnce();
    }
  }

  return {
    isEnabled,
    setEnabled,
    schedulePush,
    pollOnce,
    syncLifecycle,
    handleVisibilityChange
  };
}
