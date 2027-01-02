import {
  KEYS,
  ACCENTS,
  CHAIN_LABELS,
  BAND_LEVELS,
  DEFAULT_PLANS,
  BUREAU_PAUSE_ROUTINE,
  CARDIO_LIBRE_CATALOG,
  LONGEVITY_TESTS_CATALOG,
  PERF_TESTS_CATALOG,
  PERF_TEST_IDS,
  cloneDefaultPlans,
  getCanonicalExerciseKey,
  hydratePlanDefaults,
  toIsoUtc,
  normalizeSessionRecord,
  normalizeSetRecord,
  parseSessionMeta,
  generateUid,
  getLocalDateKey,
  formatDuration,
  formatMinutes,
  formatDateFr,
  formatTimeFr,
  formatTargetRange,
  getBandInfo,
  formatBandLabel,
  getCardioSetBpm,
  formatCardioSummary,
  formatPrevSetText,
  formatRest,
  VARIANT_OVERRIDE_KEYS,
  mergeExerciseVariant,
  pickInitialVariant,
  findPlanExercise,
  getAllConfiguredExercises,
  getLibraryCatalog
} from './js/plans.js';

import {
  estimate1RM,
  getPeriodCutoff,
  getSetTonnage,
  getExerciseSessionHistory,
  analyzeExerciseProgression,
  getPreviousExerciseData,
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
  setUserBodyweightKg,
  evaluateLongevitySnapshot,
  computePerformanceTestsSummary,
  computeSymmetrySummary,
  computeAnatomyMapData
} from './js/engine.js';

import {
  setAudioMuted,
  playShortCueBeep,
  playCountdownTick,
  playExerciseCompleteChime,
  playTimerDoneFeedback,
  playTestTimerSequence,
  cleanSpeechName,
  pickFrenchVoice,
  unlockAudioAndSpeech,
  speakText,
  cancelSpeech,
  buildTimedSteps,
  triggerStepFeedback,
  advanceTimedStateForElapsed
} from './js/audio.js';

import {
  getEffectiveUserId,
  hashWorkoutPin,
  loadUserPinHash,
  saveUserPinHash,
  loadUserLocalCache,
  saveUserLocalCache,
  loadActiveWorkoutStorage,
  saveActiveWorkoutStorage,
  postSessionPayload,
  postPlanConfigPayload,
  deleteSessionRemote,
  postLiveState,
  fetchLiveState,
  syncCloudState
} from './js/sync.js';

import {
  buildRingTileHtml,
  buildDonutHtml,
  buildWeekdaysSvgHtml,
  buildMuscleRadarSvg,
  buildAnatomyBodySvg,
  buildPerformanceTestsHtml
} from './js/charts.js';

import {
  isWebBluetoothSupported,
  getHeartRateZone,
  createBleHrManager
} from './js/ble-hr.js';

(() => {
  'use strict';

  /* ═══════════════════════════════════════════════
     1. APPLICATION STATE
     ═══════════════════════════════════════════════ */
  let currentTab = 'workout';
  let currentPlanTab = 'A';
  let statsSubTab = 'overview'; // 'overview' | 'charges' | 'longevity'
  let statsScope = 'gym'; // 'gym' | 'M' | 'all'
  let statsPeriod = 'month';
  let statsMetric = 'weight'; // 'weight' | '1rm' | 'volume'
  let statsCardioMetric = 'minutes'; // 'minutes' | 'watts' | 'bpm'
  let statsOverviewGran = 'week'; // 'week' | 'month' | 'year'
  let statsOverviewMetric = 'frequency'; // 'frequency' | 'tonnage' | 'duration' | 'sets'
  let statsMonthOffset = 0; // 0 = current month, -1 = previous month...
  let anatomyMode = 'volume'; // 'volume' | 'freshness'
  let selectedAnatomyRegion = null;
  let lastBleSaveAt = 0;
  let selectedCardioLibreId = CARDIO_LIBRE_CATALOG[0].id;
  let selectedOverviewIdx = null;
  let selectedHeatmapDate = null;
  let selectedChartPointIdx = null;
  let historyFilter = 'all';
  let historyVisibleLimit = 12;
  const expandedHistoryIds = new Set();
  let selectedStatsExoId = 'a_incline_press';
  let editingVariants = [];
  let editSessionState = null;

  let currentUsername = localStorage.getItem(KEYS.ACTIVE_USER) || '';
  let currentPinHash = loadUserPinHash(currentUsername);
  let remoteHasPin = false;
  let theme = localStorage.getItem(KEYS.THEME) || 'dark';
  let accent = localStorage.getItem(KEYS.ACCENT) || '#3b82f6';
  let bodyweightKg = 90;
  let longevityTests = [];
  let bureauPauses = [];
  let syncEpoch = 0;
  let audioMode = localStorage.getItem('spinfoundry_mcm_audio_mode')
    || (localStorage.getItem(KEYS.TTS) === 'false' ? 'beeps' : 'full'); // 'full' | 'beeps' | 'vibrate'
  let ttsEnabled = audioMode === 'full';
  setAudioMuted(audioMode === 'vibrate');

  let plans = cloneDefaultPlans();
  let sessions = [];
  let allSets = [];
  let pendingDeletes = [];
  let pendingUpserts = [];
  let deletedTombstones = [];
  let planUpdatedAt = 0;
  let planDirty = false;
  let isSyncing = false;
  let lastSyncAttemptAt = 0;
  let activeWorkout = null;
  let finishModalState = { sauna: false };

  let workoutClockInterval = null;
  let restTimerInterval = null;
  let restEndTime = 0;
  let restSecondsLeft = 0;
  let lastRestTickSec = null;
  let timedInterval = null;
  let activeTimedSet = null;
  let wakeLockSentinel = null;
  let wakeLockWanted = true;
  let deferredInstallPrompt = null;
  let livePushTimeout = null;
  let livePollInterval = null;
  let livePollBusy = false;
  let lastProcessedWatchCmdId = '';
  let lastRestTotalSec = 0;

  /* ═══════════════════════════════════════════════
     2. DOM & UI HELPERS
     ═══════════════════════════════════════════════ */
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function applyThemeAndAccent() {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      $('metaThemeColor').setAttribute('content', '#f6f6f7');
    } else {
      document.documentElement.removeAttribute('data-theme');
      $('metaThemeColor').setAttribute('content', '#111111');
    }
    document.documentElement.style.setProperty('--accent', accent);
    localStorage.setItem(KEYS.THEME, theme);
    localStorage.setItem(KEYS.ACCENT, accent);

    const darkBtn = $('btnThemeDark');
    const lightBtn = $('btnThemeLight');
    if (darkBtn && lightBtn) {
      darkBtn.classList.toggle('og-btn-primary', theme === 'dark');
      lightBtn.classList.toggle('og-btn-primary', theme === 'light');
    }
    renderAccentSwatches();
  }

  let storageQuotaLastToastTs = 0;

  function showStorageQuotaWarning(detail) {
    const banner = $('storageQuotaBanner');
    const sub = $('storageQuotaSub');
    if (sub && detail) sub.textContent = detail;
    if (banner) banner.classList.remove('hidden');
    const now = Date.now();
    if (now - storageQuotaLastToastTs > 8000) {
      storageQuotaLastToastTs = now;
      showToast('🛑 Stockage local saturé ! Exportez le JSON ou synchronisez D1.');
    }
  }

  function clearStorageQuotaWarning() {
    $('storageQuotaBanner')?.classList.add('hidden');
  }

  function triggerJsonBackupExport() {
    const payload = JSON.stringify({
      exportedAt: new Date().toISOString(),
      theme,
      accent,
      bodyweightKg,
      longevityTests,
      bureauPauses,
      plans,
      sessions,
      allSets
    }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mon-carnet-muscu-${getLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function saveLocalCache(bumpEpoch = false) {
    if (bumpEpoch) syncEpoch++;
    const res = saveUserLocalCache(currentUsername, {
      plans,
      sessions,
      allSets,
      pendingDeletes,
      pendingUpserts,
      deletedTombstones,
      planUpdatedAt,
      planDirty,
      theme,
      accent,
      bodyweightKg,
      longevityTests,
      bureauPauses
    });
    if (!res?.ok) {
      showStorageQuotaWarning(
        res?.quotaExceeded
          ? 'Quota localStorage saturé : impossible d’enregistrer localement. Exportez le JSON ou synchronisez sur Cloudflare D1.'
          : 'Erreur d’écriture dans le stockage local du navigateur. Exportez votre sauvegarde JSON.'
      );
      return false;
    }
    clearStorageQuotaWarning();
    return true;
  }

  function markPlanDirty() {
    planUpdatedAt = Date.now();
    planDirty = true;
    saveLocalCache(true);
  }

  function normalizeStoreRecords() {
    sessions = sessions.filter((s) => s && s.id).map(normalizeSessionRecord);
    allSets = allSets
      .filter((st) => st && st.id)
      .map(normalizeSetRecord)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));
  }

  function hydrateActiveWorkoutFlags(workout) {
    if (!workout || !Array.isArray(workout.exercises)) return;
    workout.exercises.forEach((wEx) => {
      const parentEx = findPlanExercise(plans, wEx.planExerciseId);
      const pEx = findPlanExercise(plans, wEx.exerciseId) || parentEx;
      if (!wEx.variants && parentEx && Array.isArray(parentEx.variants)) {
        wEx.variants = JSON.parse(JSON.stringify(parentEx.variants));
      }
      if (!wEx.phases && pEx && Array.isArray(pEx.phases)) {
        wEx.phases = JSON.parse(JSON.stringify(pEx.phases));
      }
      if (wEx.isBand === undefined && pEx?.isBand) wEx.isBand = true;
      if (wEx.hasWeight === undefined && pEx?.hasWeight) wEx.hasWeight = true;
      if (wEx.isBodyweight === undefined && pEx?.isBodyweight) wEx.isBodyweight = true;
      if (wEx.isMinutes === undefined && pEx?.isMinutes) wEx.isMinutes = true;
      if (wEx.isCardio === undefined && (pEx?.isCardio || pEx?.chain === 'cardio')) wEx.isCardio = true;
      if (wEx.fixedWeight === undefined && pEx?.fixedWeight) wEx.fixedWeight = true;
      if (wEx.defaultWeight === undefined && pEx?.defaultWeight !== undefined) wEx.defaultWeight = pEx.defaultWeight;
      if (wEx.noProgress === undefined && pEx?.noProgress) wEx.noProgress = true;
      if (wEx.maxSec === undefined && pEx?.maxSec) wEx.maxSec = pEx.maxSec;
      if (wEx.isMaxTest === undefined && pEx?.isMaxTest) wEx.isMaxTest = true;
      if (wEx.isStopwatch === undefined && pEx?.isStopwatch) wEx.isStopwatch = true;
      if (wEx.keepInRush === undefined && (pEx?.keepInRush || parentEx?.keepInRush)) wEx.keepInRush = true;
      if (wEx.autoRotateVariants === undefined && parentEx?.autoRotateVariants) wEx.autoRotateVariants = true;
      if (wEx.sym === undefined) wEx.sym = 'eq';
      if (wEx.altPair === undefined && parentEx?.altPair) {
        wEx.altPair = JSON.parse(JSON.stringify(parentEx.altPair));
      }
    });
  }

  function loadLocalCache(username = currentUsername) {
    const loaded = loadUserLocalCache(username);
    plans = loaded.plans;
    sessions = loaded.sessions;
    allSets = loaded.allSets;
    pendingDeletes = loaded.pendingDeletes;
    pendingUpserts = loaded.pendingUpserts || [];
    deletedTombstones = loaded.deletedTombstones || [];
    planUpdatedAt = loaded.planUpdatedAt;
    planDirty = loaded.planDirty;
    theme = loaded.theme;
    accent = loaded.accent;
    bodyweightKg = loaded.bodyweightKg ?? 90;
    setUserBodyweightKg(bodyweightKg);
    longevityTests = loaded.longevityTests || [];
    bureauPauses = loaded.bureauPauses || [];
    currentPinHash = loadUserPinHash(username);

    const bwInput = $('inputBodyweightKg');
    if (bwInput) bwInput.value = String(bodyweightKg);

    activeWorkout = loadActiveWorkoutStorage(username);
    hydrateActiveWorkoutFlags(activeWorkout);
  }

  function saveActiveWorkout() {
    const res = saveActiveWorkoutStorage(activeWorkout, currentUsername);
    if (!res?.ok) {
      showStorageQuotaWarning(
        res?.quotaExceeded
          ? 'Quota localStorage saturé : votre séance en cours ne peut plus être sauvegardée en local. Ne fermez pas l’onglet avant de terminer/exporter.'
          : 'Impossible de sauvegarder la séance en cours dans le stockage local.'
      );
      return false;
    }
    syncLiveBridgeLifecycle();
    scheduleLivePush(!activeWorkout);
    return true;
  }

  /* ═══════════════════════════════════════════════
     2b. LIVE WATCH MIRROR BRIDGE (/api/live)
     ═══════════════════════════════════════════════ */
  function formatWatchTargetLabel(ex, s) {
    if (!ex || !s) return '';
    const repsNum = parseInt(s.reps, 10) || ex.repMin || 0;
    const wNum = parseFloat(s.weight_kg);
    const hasW = !Number.isNaN(wNum) && wNum > 0;
    const wStr = hasW ? (Number.isInteger(wNum) ? String(wNum) : wNum.toFixed(1)) : '';
    const side = ex.perSide ? ' /côté' : '';

    if (ex.isMinutes || ex.isCardio) {
      return `${repsNum} min${hasW ? ` · ${Math.round(wNum)} W` : ''}`;
    }
    if (ex.isTimed && ex.hasWeight) {
      return `${hasW ? `${wStr} kg · ` : ''}${repsNum} s${side}`;
    }
    if (ex.isTimed) {
      return `${repsNum} s${side}`;
    }
    if (ex.isBand) {
      const b = getBandInfo(wNum || 1);
      return `${b ? `Bande ${b.label}` : 'Élastique'} × ${repsNum}`;
    }
    if (ex.isAssisted) {
      return hasW ? `-${wStr} kg × ${repsNum}` : `Assisté × ${repsNum}`;
    }
    if (ex.isBodyweight) {
      return `PDC × ${repsNum}${side}`;
    }
    return hasW ? `${wStr} kg × ${repsNum}${side}` : `${repsNum} reps${side}`;
  }

  function pickOrderedUncheckedQueue() {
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
        // Interleave superset exercises round-by-round (warmups first, then round 1, round 2...)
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

  function buildLiveMirrorPayload() {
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

    const queue = pickOrderedUncheckedQueue();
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
      restEndAtMs: restEndTime > Date.now() ? restEndTime : 0,
      restTotalSec: lastRestTotalSec || (cur ? (Number(cur.ex.restSec) || 90) : 90),
      nextLabel,
      timed,
      updatedAt: Date.now()
    };
  }

  function processWatchCommand(cmd) {
    if (!cmd || !cmd.id || cmd.id === lastProcessedWatchCmdId) return;
    if (!activeWorkout) return;
    if (cmd.workoutId && cmd.workoutId !== activeWorkout.id) return;

    lastProcessedWatchCmdId = cmd.id;

    if (cmd.type === 'complete_set') {
      const ex = activeWorkout.exercises[cmd.exIdx];
      const s = ex?.sets[cmd.sIdx];
      if (ex && s && !s.done) {
        s.done = true;
        s.completed_at = new Date().toISOString();
        if (activeTimedSet && activeTimedSet.exIdx === cmd.exIdx && activeTimedSet.sIdx === cmd.sIdx) {
          stopTimedSet(true);
        }
        if (isExerciseCompleted(ex)) ex.forceExpanded = false;
        saveActiveWorkoutStorage(activeWorkout, currentUsername);
        renderActiveWorkout();
        handlePostSetChecked(cmd.exIdx, cmd.sIdx);
        showToast(`⌚ Série validée : ${ex.name}`);
      }
      scheduleLivePush(true, cmd.id);
      return;
    }

    if (cmd.type === 'skip_rest') {
      stopRestTimer();
      showToast('⌚ Repos passé depuis la montre');
      scheduleLivePush(true, cmd.id);
    }
  }

  function scheduleLivePush(immediate = false, ackCommandId = '') {
    if (!navigator.onLine) return;
    clearTimeout(livePushTimeout);
    const run = async () => {
      if (!navigator.onLine) return;
      const uid = getEffectiveUserId(currentUsername);
      const payload = buildLiveMirrorPayload();
      try {
        const res = await postLiveState(uid, payload, currentPinHash, ackCommandId);
        if (res?.command && !ackCommandId) {
          processWatchCommand(res.command);
        }
      } catch (_) {}
    };
    if (immediate) {
      run();
    } else {
      livePushTimeout = setTimeout(run, 250);
    }
  }

  async function pollWatchCommands() {
    if (!activeWorkout || !navigator.onLine || livePollBusy) return;
    livePollBusy = true;
    try {
      const uid = getEffectiveUserId(currentUsername);
      const res = await fetchLiveState(uid, currentPinHash);
      if (res?.command) {
        processWatchCommand(res.command);
      }
    } catch (_) {
    } finally {
      livePollBusy = false;
    }
  }

  function syncLiveBridgeLifecycle() {
    if (activeWorkout) {
      if (!livePollInterval) {
        livePollInterval = setInterval(pollWatchCommands, 2500);
      }
    } else if (livePollInterval) {
      clearInterval(livePollInterval);
      livePollInterval = null;
    }
  }

  function setSyncStatus(state, labelText) {
    $('syncDot').className = 'sync-dot ' + state;
    $('syncLabel').textContent = labelText;
    $('syncAccountInfo').textContent = 'Identifiant D1 : ' + (currentUsername || 'anonyme');
  }

  function formatBleReadoutHtml(metrics) {
    if (!metrics || !metrics.currentBpm) return '';
    const z = getHeartRateZone(metrics.currentBpm);
    const driftHtml = metrics.decouplingPct !== null
      ? `<span style="color:${Math.abs(metrics.decouplingPct) <= 5 ? 'var(--ok)' : 'var(--warn)'};">Dérive ${metrics.decouplingPct >= 0 ? '+' : ''}${String(metrics.decouplingPct).replace('.', ',')}%</span>`
      : '';
    return `
      <span class="ble-hr-live-dot"></span>
      <span style="font-size:13px;font-weight:800;">${metrics.currentBpm} bpm</span>
      <span class="og-badge" style="color:${z.color};border-color:color-mix(in srgb, ${z.color} 40%, transparent);">${escapeHtml(z.label)}</span>
      <span class="og-label-sm">Moy. ${metrics.avgBpm}</span>
      ${driftHtml}
    `;
  }

  function updateBleUiStatus() {
    const st = bleHr.getState();
    const isConn = st.status === 'connected';
    const isConnecting = st.status === 'connecting';

    // Cardio Libre modal controls
    const clBtn = $('btnCardioLibreBle');
    const clBar = $('cardioLibreBleBar');
    const clOut = $('cardioLibreBleReadout');
    if (clBtn && clBar && clOut) {
      const activeHere = (isConn || isConnecting) && st.targetContext?.mode === 'cardioLibre';
      clBar.classList.toggle('connected', isConn && st.targetContext?.mode === 'cardioLibre');
      clBtn.classList.toggle('active', activeHere);
      clBtn.textContent = isConnecting && activeHere
        ? '📡 Connexion...'
        : (isConn && activeHere ? `⏹ Couper (${st.deviceName || 'BLE'})` : '📡 BPM Live (Balance 2)');
      clOut.classList.toggle('hidden', !(isConn && activeHere && st.metrics.currentBpm > 0));
      if (isConn && activeHere && st.metrics.currentBpm > 0) {
        clOut.innerHTML = formatBleReadoutHtml(st.metrics);
      }
    }

    // Active workout cardio BLE controls (targeted DOM update, no full re-render)
    document.querySelectorAll('[data-ble-workout]').forEach((btn) => {
      const [exIdx, sIdx] = btn.dataset.bleWorkout.split(':').map(Number);
      const activeHere = (isConn || isConnecting)
        && st.targetContext?.mode === 'workout'
        && st.targetContext.exIdx === exIdx
        && st.targetContext.sIdx === sIdx;
      const strip = btn.closest('.ble-hr-strip');
      if (strip) strip.classList.toggle('connected', isConn && activeHere);
      btn.classList.toggle('active', activeHere);
      btn.textContent = isConnecting && activeHere
        ? '📡 Connexion...'
        : (isConn && activeHere ? `⏹ Couper (${st.deviceName || 'BLE'})` : '📡 BPM Live (Balance 2)');
      const liveSpan = strip ? strip.querySelector('[data-ble-live="workout"]') : null;
      if (liveSpan) {
        liveSpan.classList.toggle('hidden', !(isConn && activeHere && st.metrics.currentBpm > 0));
        if (isConn && activeHere && st.metrics.currentBpm > 0) {
          liveSpan.innerHTML = formatBleReadoutHtml(st.metrics);
        }
      }
    });
  }

  const bleHr = createBleHrManager({
    onUpdate({ metrics, targetContext }) {
      const html = formatBleReadoutHtml(metrics);
      if (targetContext?.mode === 'cardioLibre') {
        const out = $('cardioLibreBleReadout');
        if (out) {
          out.classList.remove('hidden');
          out.innerHTML = html;
        }
        const bpmInput = $('cardioLibreBpm');
        if (bpmInput && metrics.avgBpm > 0) bpmInput.value = String(metrics.avgBpm);
      } else if (targetContext?.mode === 'workout' && activeWorkout) {
        const { exIdx, sIdx } = targetContext;
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (s && metrics.avgBpm > 0) {
          s.bpm = String(metrics.avgBpm);
          const bpmInput = document.querySelector(`input[data-ex="${exIdx}"][data-set="${sIdx}"][data-field="bpm"]`);
          if (bpmInput) bpmInput.value = s.bpm;
          if (Date.now() - lastBleSaveAt > 5000) {
            lastBleSaveAt = Date.now();
            saveActiveWorkout();
          }
        }
        const btn = document.querySelector(`[data-ble-workout="${exIdx}:${sIdx}"]`);
        const liveSpan = btn?.closest('.ble-hr-strip')?.querySelector('[data-ble-live="workout"]');
        if (liveSpan) {
          liveSpan.classList.remove('hidden');
          liveSpan.innerHTML = html;
        }
      }
    },
    onStatusChange({ status, deviceName, errorMsg }) {
      updateBleUiStatus();
      if (status === 'connected') showToast(`📡 Capteur connecté : ${deviceName}`);
      else if (errorMsg) showToast(errorMsg);
    }
  });

  function updateTtsToggleButton() {
    const btn = $('btnTtsToggle');
    if (!btn) return;
    btn.classList.remove('hidden');
    btn.classList.toggle('og-btn-primary', audioMode === 'full');
    if (audioMode === 'full') btn.textContent = '🔊 Voix';
    else if (audioMode === 'beeps') btn.textContent = '🔔 Bips';
    else btn.textContent = '📳 Vibreur';
  }

  async function requestWakeLock() {
    const btn = $('btnWakeLock');
    const supported = 'wakeLock' in navigator;
    if (btn) btn.classList.toggle('hidden', !supported);
    if (!wakeLockWanted || !activeWorkout || !supported) {
      if (btn) {
        btn.classList.remove('og-btn-primary');
        btn.textContent = '☀️ Écran';
      }
      return;
    }
    try {
      if (wakeLockSentinel) {
        try { await wakeLockSentinel.release(); } catch (_) {}
      }
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      if (btn) {
        btn.classList.add('og-btn-primary');
        btn.textContent = '☀️ Écran ON';
      }
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
        if (btn) {
          btn.classList.remove('og-btn-primary');
          btn.textContent = '☀️ Écran';
        }
      });
    } catch (_) {
      if (btn) {
        btn.classList.remove('og-btn-primary');
        btn.textContent = '☀️ Écran';
      }
    }
  }

  async function releaseWakeLock() {
    if (wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch (_) {}
      wakeLockSentinel = null;
    }
    const btn = $('btnWakeLock');
    if (btn) {
      btn.classList.remove('og-btn-primary');
      btn.textContent = '☀️ Écran';
    }
  }

  /* ═══════════════════════════════════════════════
     3. CLOUD SYNC WRAPPERS
     ═══════════════════════════════════════════════ */
  async function syncWithCloud(silent = false) {
    if (isSyncing) return;
    isSyncing = true;
    lastSyncAttemptAt = Date.now();
    const startEpoch = syncEpoch;
    const uid = getEffectiveUserId(currentUsername);
    setSyncStatus('syncing', 'Synchro...');

    try {
      const merged = await syncCloudState(uid, {
        pinHash: currentPinHash,
        plans,
        sessions,
        allSets,
        pendingDeletes,
        pendingUpserts,
        deletedTombstones,
        theme,
        accent,
        bodyweightKg,
        longevityTests,
        bureauPauses,
        planUpdatedAt,
        planDirty
      });

      remoteHasPin = Boolean(merged.remoteHasPin);

      // Guard against race conditions if the user mutated local state during the async sync
      if (syncEpoch === startEpoch) {
        plans = merged.plans;
        sessions = merged.sessions;
        allSets = merged.allSets;
        pendingDeletes = merged.pendingDeletes;
        pendingUpserts = merged.pendingUpserts || [];
        deletedTombstones = merged.deletedTombstones || [];
        theme = merged.theme;
        accent = merged.accent;
        bodyweightKg = merged.bodyweightKg ?? bodyweightKg;
        setUserBodyweightKg(bodyweightKg);
        longevityTests = merged.longevityTests || longevityTests;
        bureauPauses = merged.bureauPauses || bureauPauses;
        planUpdatedAt = merged.planUpdatedAt;
        planDirty = merged.planDirty;
      } else {
        // Non-destructive union preserving concurrent local writes
        const localIds = new Set(sessions.map((s) => s.id));
        const tombSet = new Set([...deletedTombstones, ...(merged.deletedTombstones || [])]);
        merged.sessions.forEach((s) => {
          if (!localIds.has(s.id) && !tombSet.has(s.id)) sessions.push(s);
        });
        const localSetIds = new Set(allSets.map((st) => st.id));
        merged.allSets.forEach((st) => {
          if (!localSetIds.has(st.id) && !tombSet.has(st.session_id)) allSets.push(st);
        });
        deletedTombstones = Array.from(tombSet).slice(-200);
        normalizeStoreRecords();
      }

      const bwInput = $('inputBodyweightKg');
      if (bwInput) bwInput.value = String(bodyweightKg);
      if (merged.themeChanged) applyThemeAndAccent();
      saveLocalCache(false);

      if (merged.failedUploads > 0) {
        setSyncStatus('offline', `${merged.failedUploads} en attente`);
      } else {
        setSyncStatus('online', currentUsername ? `${remoteHasPin ? '🔒 ' : ''}${currentUsername}` : 'D1 OK');
      }

      if (merged.uploadedCount > 0 || merged.downloadedCount > 0) {
        showToast(`Synchro D1 : ${merged.uploadedCount} envoyée(s), ${merged.downloadedCount} reçue(s)`);
      } else if (!silent) {
        showToast('À jour avec Cloudflare D1');
      }
      renderAll();
    } catch (err) {
      console.warn('D1 sync unavailable:', err);
      if (err?.pinRequired || err?.status === 401) {
        setSyncStatus('offline', '🔒 PIN requis');
        if (!silent) showToast('Code PIN requis : ouvrez Compte pour déverrouiller D1');
      } else {
        setSyncStatus('offline', 'Hors-ligne');
        if (!silent) showToast('Mode hors-ligne (données locales conservées)');
      }
    } finally {
      isSyncing = false;
    }
  }

  async function pushPlanConfigToCloud(pinOptions = null) {
    markPlanDirty();
    const uid = getEffectiveUserId(currentUsername);
    setSyncStatus('syncing', 'Envoi...');
    try {
      await postPlanConfigPayload(
        uid,
        { plans, theme, accent, bodyweightKg, longevityTests, bureauPauses, deletedTombstones, planUpdatedAt },
        currentPinHash,
        pinOptions
      );
      if (pinOptions?.pinAction === 'set') remoteHasPin = true;
      if (pinOptions?.pinAction === 'clear') remoteHasPin = false;
      planDirty = false;
      saveLocalCache(false);
      setSyncStatus('online', currentUsername ? `${remoteHasPin ? '🔒 ' : ''}${currentUsername}` : 'D1 OK');
      return true;
    } catch (err) {
      console.warn('Plan config D1 sync skipped:', err);
      setSyncStatus('offline', err?.pinRequired ? '🔒 PIN requis' : 'En attente');
      return false;
    }
  }

  async function pushSessionToCloud(session, sets) {
    const uid = getEffectiveUserId(currentUsername);
    setSyncStatus('syncing', 'Sauvegarde...');
    try {
      await postSessionPayload(uid, session, sets, currentPinHash);
      setSyncStatus('online', currentUsername ? `${remoteHasPin ? '🔒 ' : ''}${currentUsername}` : 'D1 OK');
      return true;
    } catch (err) {
      console.warn('Session D1 push failed:', err);
      setSyncStatus('offline', err?.pinRequired ? '🔒 PIN requis' : 'En attente');
      return false;
    }
  }

  /* ═══════════════════════════════════════════════
     4. WORKOUT VIEW (IDLE + ACTIVE)
     ═══════════════════════════════════════════════ */
  function syncChromeVisibility() {
    const isActive = Boolean(activeWorkout);
    $('bottomNav').classList.toggle('hidden', isActive);
    $('dockedWorkoutBar').classList.toggle('hidden', !isActive);
  }

  function renderWorkoutView() {
    const isActive = Boolean(activeWorkout);
    $('workoutIdle').classList.toggle('hidden', isActive);
    $('workoutActive').classList.toggle('hidden', !isActive);
    syncChromeVisibility();

    if (!isActive) renderWorkoutIdle();
    else renderActiveWorkout();
  }

  function renderWorkoutIdle() {
    const sortedSessions = [...sessions].sort(
      (a, b) => new Date(b.started_at) - new Date(a.started_at)
    );
    const lastSess = sortedSessions[0] || null;
    const lastMeta = parseSessionMeta(lastSess);
    const lastGymSess = sortedSessions.find((s) => {
      const p = parseSessionMeta(s).plan;
      return p === 'A' || p === 'B';
    }) || null;
    const lastGymPlan = lastGymSess ? parseSessionMeta(lastGymSess).plan : null;
    const nextKey = lastGymPlan === 'A' ? 'B' : 'A';
    const nextPlan = plans[nextKey] || plans.A;

    $('suggestedBadge').textContent = lastGymSess
      ? `Prochaine conseillée (après Séance ${lastGymPlan})`
      : 'Première séance conseillée';
    $('suggestedTitle').textContent = nextPlan.title;
    $('suggestedSubtitle').textContent = nextPlan.subtitle;

    $('btnStartA').classList.toggle('og-btn-primary', nextKey === 'A');
    $('btnStartB').classList.toggle('og-btn-primary', nextKey === 'B');

    const cardioBox = $('cardioReminderBox');
    if (cardioBox) {
      const cardio = computeCardioStatus(sessions, allSets, plans);
      if (cardio.status === 'new') {
        cardioBox.classList.add('hidden');
        cardioBox.innerHTML = '';
      } else if (cardio.isDue) {
        const subText = cardio.neverDone
          ? 'Aucun cardio 10–15 min enregistré pour l’instant (objectif ≥ 1×/sem) — pense à l’option en fin de séance A ou B.'
          : `Dernier cardio 10–15 min il y a ${cardio.daysSinceCardio} j (${cardio.lastCardioMin} min) — prévois 10–15 min en fin de séance.`;
        cardioBox.classList.remove('hidden');
        cardioBox.innerHTML = `
          <div class="cardio-nudge-box overdue" style="margin-bottom:0;">
            <div>
              <div class="cardio-nudge-title">❤️ Cardio Zone 2 conseillé aujourd’hui${cardio.neverDone ? '' : ' (> 10 j)'}</div>
              <div class="cardio-nudge-sub">${escapeHtml(subText)}</div>
            </div>
          </div>
        `;
      } else if (cardio.status === 'ok') {
        const whenTxt = cardio.daysSinceCardio === 0 ? 'fait aujourd’hui' : `il y a ${cardio.daysSinceCardio} j`;
        cardioBox.classList.remove('hidden');
        cardioBox.innerHTML = `
          <div class="cardio-nudge-box ok" style="margin-bottom:0;padding:7px 10px;">
            <div class="cardio-nudge-title" style="font-size:11.5px;">✓ Cardio 10–15 min à jour · ${escapeHtml(whenTxt)} (${cardio.lastCardioMin} min)</div>
          </div>
        `;
      } else {
        cardioBox.classList.remove('hidden');
        cardioBox.innerHTML = `
          <div class="cardio-nudge-box approaching" style="margin-bottom:0;padding:7px 10px;">
            <div style="font-size:11.5px;">❤️ Dernier cardio 10–15 min : il y a ${cardio.daysSinceCardio} j (${cardio.lastCardioMin} min) · à prévoir bientôt</div>
          </div>
        `;
      }
    }

    const overloadCtx = buildOverloadContext(sessions, allSets, plans);
    const renderIdleAlert = (elId, alertObj) => {
      const box = $(elId);
      if (!box) return;
      if (!alertObj) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="overload-alert ${alertObj.severity === 'danger' ? 'danger' : ''}" style="margin-bottom:0;">
          <div>
            <div class="overload-alert-title">${alertObj.severity === 'danger' ? '🛑' : '⚠️'} ${escapeHtml(alertObj.title)}</div>
            <div class="overload-alert-sub">${escapeHtml(alertObj.reason)}</div>
          </div>
        </div>
      `;
    };
    renderIdleAlert('gymRecoveryAlertBox', computeCrossSessionRecoveryAlert(overloadCtx, 'gym'));
    renderIdleAlert('maisonRecoveryAlertBox', computeCrossSessionRecoveryAlert(overloadCtx, 'maison'));

    const bureauBadge = $('bureauPauseBadge');
    if (bureauBadge) {
      const weekCut = getPeriodCutoff('week')?.getTime() || 0;
      const weekPauses = (bureauPauses || []).filter((p) => new Date(p.date).getTime() >= weekCut).length;
      bureauBadge.textContent = `${weekPauses} pause${weekPauses > 1 ? 's' : ''} / sem.`;
      bureauBadge.className = 'og-badge tabular ' + (weekPauses >= 3 ? 'og-badge-ok' : '');
    }

    const lastCard = $('lastSessionCard');
    if (!lastSess) {
      lastCard.innerHTML = `
        <div style="font-size:14px;font-weight:700;">Prêt à démarrer</div>
        <p class="og-muted" style="margin:4px 0 0;">
          Votre programme Séance A, Séance B &amp; Maison est chargé avec tous vos repères L5-S1 et Épaules.
        </p>
      `;
    } else {
      const sessSets = allSets.filter((s) => s.session_id === lastSess.id && !s.is_warmup);
      let ton = 0;
      sessSets.forEach((s) => { ton += getSetTonnage(s, findPlanExercise(plans, s.exercise_id)); });
      const tonPart = lastMeta.plan === 'M' && ton === 0
        ? ''
        : ` • ${Math.round(ton).toLocaleString('fr-FR')} kg`;
      lastCard.innerHTML = `
        <div class="flex-between">
          <div>
            <div class="og-label-sm">Dernière séance</div>
            <div style="font-size:15px;font-weight:700;margin-top:2px;">${escapeHtml(lastSess.name)}</div>
            <div class="og-muted" style="font-size:12px;">${formatDateFr(lastSess.started_at)} • ${formatMinutes(lastSess.duration_seconds)} • ${sessSets.length} séries${tonPart}</div>
          </div>
          <div class="flex-row">
            ${lastMeta.sauna ? '<span class="og-badge og-badge-warn">Sauna</span>' : ''}
          </div>
        </div>
      `;
    }
  }

  function startWorkout(planKey, options = {}) {
    const plan = plans[planKey];
    if (!plan) return;
    const rushMode = Boolean(options.rush);
    unlockAudioAndSpeech();

    const startOverloadCtx = buildOverloadContext(sessions, allSets, plans);
    const workoutExercises = plan.exercises.map((ex) => {
      const hasVariants = Array.isArray(ex.variants) && ex.variants.length > 1;
      const picked = hasVariants ? pickInitialVariant(ex, sessions, allSets, startOverloadCtx) : null;
      const activeVar = picked?.variant || null;
      const resolved = activeVar ? mergeExerciseVariant(ex, activeVar) : ex;
      const activeId = resolved.id;
      const activeName = resolved.name;
      const activeNote = resolved.note || '';
      const prev = getPreviousExerciseData(sessions, allSets, plans, activeId);
      const sets = [];
      const fallbackWeight = (resolved.fixedWeight && Number(resolved.defaultWeight) > 0)
        ? String(resolved.defaultWeight)
        : ((resolved.isBodyweight || (resolved.isTimed && !resolved.hasWeight))
            ? (resolved.isCardio ? '' : '0')
            : (resolved.isBand
                ? String(resolved.defaultWeight || 1)
                : (resolved.defaultWeight !== undefined && resolved.defaultWeight !== null ? String(resolved.defaultWeight) : '')));
      const fallbackReps = String(resolved.defaultReps || resolved.repMin || 10);
      for (let i = 0; i < (resolved.sets || 3); i++) {
        const prevSet = prev.lastSets[i] || prev.lastSets[prev.lastSets.length - 1] || null;
        const prevBpm = prev.lastBpms?.[i] || prev.lastBpms?.[prev.lastBpms.length - 1] || 0;
        const initWeight = (resolved.fixedWeight && Number(resolved.defaultWeight) > 0)
          ? String(Number(prevSet?.weight_kg) > 0 ? prevSet.weight_kg : resolved.defaultWeight)
          : (prevSet
              ? ((resolved.isCardio && !(Number(prevSet.weight_kg) > 0)) ? '' : String(prevSet.weight_kg))
              : fallbackWeight);
        sets.push({
          weight_kg: initWeight,
          reps: prevSet ? String(prevSet.reps) : fallbackReps,
          bpm: prevBpm > 0 ? String(prevBpm) : '',
          prevText: formatPrevSetText(resolved, prevSet, prevBpm),
          done: false,
          warmup: false,
          completed_at: null,
          customWeight: false
        });
      }
      return {
        exerciseId: activeId,
        planExerciseId: ex.id,
        name: activeName,
        block: ex.block,
        stage: ex.stage,
        priority: ex.priority,
        chain: resolved.chain,
        repMin: resolved.repMin,
        repMax: resolved.repMax,
        defaultReps: resolved.defaultReps,
        defaultWeight: resolved.defaultWeight,
        restSec: resolved.restSec,
        maxSec: resolved.maxSec,
        isAssisted: Boolean(resolved.isAssisted),
        isTimed: Boolean(resolved.isTimed),
        isMinutes: Boolean(resolved.isMinutes),
        isCardio: Boolean(resolved.isCardio || resolved.chain === 'cardio'),
        isBand: Boolean(resolved.isBand),
        isBodyweight: Boolean(resolved.isBodyweight),
        hasWeight: Boolean(resolved.hasWeight),
        fixedWeight: Boolean(resolved.fixedWeight),
        noProgress: Boolean(resolved.noProgress),
        isMaxTest: Boolean(resolved.isMaxTest),
        isStopwatch: Boolean(resolved.isStopwatch),
        keepInRush: Boolean(ex.keepInRush),
        perSide: Boolean(resolved.perSide),
        phases: Array.isArray(ex.phases) ? JSON.parse(JSON.stringify(ex.phases)) : null,
        altPair: ex.altPair ? JSON.parse(JSON.stringify(ex.altPair)) : null,
        autoRotateVariants: Boolean(ex.autoRotateVariants),
        rotatedFromLabel: picked?.rotatedFromLabel || null,
        adaptedReason: picked?.adaptedReason || null,
        cue: resolved.cue || '',
        note: activeNote,
        variants: hasVariants ? JSON.parse(JSON.stringify(ex.variants)) : null,
        advice: prev.advice,
        feel: 'clean',
        sym: 'eq',
        progressionApplied: false,
        cueOpen: false,
        skipped: rushMode && ex.priority === 'Option' && !ex.keepInRush,
        forceExpanded: false,
        sets
      };
    });

    activeWorkout = {
      id: 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      planKey,
      rushMode,
      name: rushMode ? `${plan.shortName} (Rush)` : plan.title,
      warmup: plan.warmup,
      warmupDone: false,
      restEndTime: 0,
      started_at: new Date().toISOString(),
      exercises: workoutExercises
    };
    saveActiveWorkout();
    startWorkoutClock();
    requestWakeLock();
    renderWorkoutView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleRushMode() {
    if (!activeWorkout || activeWorkout.planKey !== 'M') return;
    activeWorkout.rushMode = !activeWorkout.rushMode;
    const plan = plans.M || DEFAULT_PLANS.M;
    activeWorkout.name = activeWorkout.rushMode ? `${plan.shortName} (Rush)` : plan.title;
    activeWorkout.exercises.forEach((ex) => {
      if (ex.priority !== 'Option' || ex.keepInRush) return;
      const hasDone = ex.sets.some((s) => s.done);
      if (activeWorkout.rushMode) {
        if (!hasDone) ex.skipped = true;
      } else {
        ex.skipped = false;
      }
    });
    saveActiveWorkout();
    renderActiveWorkout();
    showToast(activeWorkout.rushMode ? 'Mode Rush activé (options masquées)' : 'Mode Complet activé (toutes les options affichées)');
  }

  function getActiveExerciseGroups() {
    if (!activeWorkout) return [];
    const groups = [];
    activeWorkout.exercises.forEach((ex, idx) => {
      const prevGroup = groups[groups.length - 1];
      const sameBlock = prevGroup && ex.block && prevGroup.block === ex.block;
      if (sameBlock) {
        prevGroup.indices.push(idx);
      } else {
        groups.push({
          block: ex.block || 'BLOC',
          stage: ex.stage || '',
          priority: ex.priority || 'Socle',
          restSec: ex.restSec ?? 90,
          indices: [idx]
        });
      }
    });
    return groups;
  }

  function isExerciseCompleted(ex) {
    if (ex.skipped || !ex.sets.length) return false;
    const workSets = ex.sets.filter((s) => !s.warmup);
    const targetSets = workSets.length > 0 ? workSets : ex.sets;
    return targetSets.every((s) => s.done);
  }

  function areAllActiveSetsCompleted() {
    if (!activeWorkout) return false;
    const activeExos = activeWorkout.exercises.filter((e) => !e.skipped);
    if (!activeExos.length) return false;
    return activeExos.every((ex) => {
      const ws = ex.sets.filter((s) => !s.warmup);
      return ws.length > 0 ? ws.every((s) => s.done) : ex.sets.every((s) => s.done);
    });
  }

  function isCardioExercise(ex) {
    if (!ex) return false;
    const canon = getCanonicalExerciseKey(ex.planExerciseId || ex.exerciseId || ex.id);
    return canon === 'cardio_z2_shared'
      || canon === 'cardio_stairs_shared'
      || Boolean(ex.isCardio)
      || ex.chain === 'cardio';
  }

  function isCardioCompletedInActiveWorkout() {
    if (!activeWorkout) return false;
    return activeWorkout.exercises.some((ex) => {
      if (!isCardioExercise(ex)) return false;
      const doneMin = ex.sets
        .filter((s) => s.done && !s.warmup)
        .reduce((acc, s) => acc + (parseInt(s.reps, 10) || 0), 0);
      return ex.isMinutes ? doneMin >= 10 : isExerciseCompleted(ex);
    });
  }

  function formatCompletedSummary(ex) {
    const doneSets = ex.sets.filter((s) => s.done && !s.warmup);
    if (!doneSets.length) return 'Échauffement validé';
    if (ex.isMinutes) {
      const totalM = doneSets.reduce((acc, s) => acc + (parseInt(s.reps, 10) || 0), 0);
      const maxW = Math.max(0, ...doneSets.map((s) => Math.round(parseFloat(s.weight_kg) || 0)));
      const maxB = Math.max(0, ...doneSets.map((s) => Math.round(parseInt(s.bpm, 10) || 0)));
      const summary = formatCardioSummary(totalM, maxW, maxB);
      return doneSets.length > 1 ? `${doneSets.length} blocs · ${summary}` : summary;
    }
    if (ex.isTimed) {
      const maxS = Math.max(...doneSets.map((s) => parseInt(s.reps, 10) || 0));
      if (ex.hasWeight) {
        const bestCarryW = Math.max(...doneSets.map((s) => parseFloat(s.weight_kg) || 0));
        return `${doneSets.length} × ${maxS}s${ex.perSide ? ' / côté' : ''}${bestCarryW > 0 ? ` @ ${bestCarryW} kg` : ''}`;
      }
      return `${doneSets.length} × ${maxS}s${ex.perSide ? ' / côté' : ''}`;
    }
    const reps = doneSets.map((s) => parseInt(s.reps, 10) || 0);
    const minR = Math.min(...reps);
    const maxR = Math.max(...reps);
    const rStr = minR === maxR ? `${minR}` : `${minR}–${maxR}`;
    if (ex.isBodyweight) {
      return `${doneSets.length}×${rStr} reps`;
    }
    const weights = doneSets.map((s) => parseFloat(s.weight_kg) || 0);
    const bestW = ex.isAssisted ? Math.min(...weights) : Math.max(...weights);
    if (ex.isBand) {
      return `${doneSets.length}×${rStr} • ${formatBandLabel(bestW, true)}`;
    }
    return `${doneSets.length}×${rStr} @ ${bestW} kg${ex.isAssisted ? ' (contrepoids)' : ''}`;
  }

  function getTimedButtonLabel(ex, repsVal) {
    if (ex.isStopwatch) {
      return '⏱ Chrono MAX';
    }
    if (ex.isMinutes) {
      const mins = repsVal || ex.repMin || 12;
      return `▶ ${mins} min`;
    }
    const sec = repsVal || ex.repMin || (Array.isArray(ex.phases) && ex.phases.length ? 70 : 30);
    return (Array.isArray(ex.phases) && ex.phases.length)
      ? `▶ 3 temps (${sec}s)`
      : `▶ ${sec}s`;
  }

  function renderSingleExerciseMarkup(ex, exIdx, inGroup, cardioStatus = null, overloadCtx = null) {
    const completed = isExerciseCompleted(ex);

    if (ex.skipped) {
      const skipLabel = ex.altPair && ex.priority !== 'Option' ? 'Alternance passée' : 'Option passée';
      return `
        <div class="exo-collapsed-row skipped ${inGroup ? 'in-group' : ''}">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:700;color:var(--text-muted);">↷ ${escapeHtml(ex.name)}</div>
            <div class="og-label-sm">${skipLabel}</div>
          </div>
          <button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}">Rétablir</button>
        </div>
      `;
    }

    if (completed && !ex.forceExpanded) {
      return `
        <div class="exo-collapsed-row ${inGroup ? 'in-group' : ''}">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:800;color:var(--ok);">✓ ${escapeHtml(ex.name)}</div>
            <div class="og-label-sm tabular">${escapeHtml(formatCompletedSummary(ex))}</div>
          </div>
          <button type="button" class="og-btn og-btn-xs" data-toggle-expand="${exIdx}">Ouvrir</button>
        </div>
      `;
    }

    const targetStr = formatTargetRange(ex);
    const hasRest = Number(ex.restSec) > 0;
    const restStr = formatRest(ex.restSec);
    const isBw = Boolean(ex.isBodyweight);
    const gridModeClass = isBw ? 'bodyweight-mode' : (ex.isTimed ? 'timed-mode' : '');
    const colWeightLabel = ex.isStopwatch
      ? 'Chrono'
      : (ex.isTimed
          ? (ex.hasWeight ? 'Chrono / kg' : 'Minuteur')
          : (ex.isBand ? 'Élastique' : (ex.isAssisted ? 'Contrepoids' : 'Charge (kg)')));
    const colRepLabel = ex.isMinutes ? 'Durée (min)' : (ex.isTimed ? 'Durée (s)' : 'Reps');
    const stepDelta = ex.isMinutes ? 1 : (ex.isTimed ? 5 : 1);

    const isCardioDue = Boolean(isCardioExercise(ex) && cardioStatus?.isDue && !completed);
    let cardioNudgeHtml = '';
    if (isCardioDue) {
      const dueTxt = cardioStatus.neverDone
        ? 'Aucun cardio 10–15 min enregistré pour l’instant (objectif ≥ 1×/sem).'
        : `Dernier cardio 10–15 min il y a ${cardioStatus.daysSinceCardio} j (${cardioStatus.lastCardioMin} min) — objectif ≥ 1×/sem.`;
      cardioNudgeHtml = `
        <div class="cardio-nudge-box overdue">
          <div>
            <div class="cardio-nudge-title">❤️ Cardio recommandé aujourd’hui${cardioStatus.neverDone ? '' : ' (> 10 j)'}</div>
            <div class="cardio-nudge-sub">${escapeHtml(dueTxt)}</div>
          </div>
        </div>
      `;
    }

    let altPartnerHintHtml = '';
    if (ex.altPair && activeWorkout && !completed && !ex.sets.some((s) => s.done)) {
      const partner = activeWorkout.exercises.find(
        (other) => (other.planExerciseId || other.exerciseId) === ex.altPair.id
      );
      if (partner && isExerciseCompleted(partner)) {
        const pBlock = ex.altPair.partnerBlock || partner.block || partner.name;
        altPartnerHintHtml = `
          <div class="alt-pair-hint">
            <span>⇄ ${escapeHtml(pBlock)} déjà validé aujourd’hui — inutile de cumuler les deux.</span>
            <button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}" style="flex-shrink:0;">Passer</button>
          </div>
        `;
      }
    }
    const wallSitTestedDone = Boolean(
      ex.exerciseId === 'm_07_wall_sit'
      && activeWorkout
      && !completed
      && !ex.sets.some((s) => s.done)
      && activeWorkout.exercises.some(
        (other) => other.exerciseId === 'm_test_wall_sit_max' && isExerciseCompleted(other)
      )
    );
    if (wallSitTestedDone && !altPartnerHintHtml) {
      const hasBulgarian = Array.isArray(ex.variants)
        && ex.variants.some((v) => v.id === 'm_07b_bulgarian_split_squat');
      altPartnerHintHtml = `
        <div class="alt-pair-hint">
          <span>🏆 Chaise max déjà validée en test aujourd’hui — basculez sur Split Squat Bulgare ou passez.</span>
          <div class="flex-row" style="gap:4px;flex-shrink:0;">
            ${hasBulgarian ? `<button type="button" class="og-btn og-btn-xs og-btn-primary" data-switch-variant="${exIdx}:m_07b_bulgarian_split_squat">Bulgare</button>` : ''}
            <button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}">Passer</button>
          </div>
        </div>
      `;
    }
    const pushupsTestedDone = Boolean(
      (ex.exerciseId === 'm_12d_tempo_pushups' || ex.exerciseId === 'm_12e_decline_pushups')
      && activeWorkout
      && !completed
      && !ex.sets.some((s) => s.done)
      && activeWorkout.exercises.some(
        (other) => other.exerciseId === 'm_test_pushups_max' && isExerciseCompleted(other)
      )
    );
    if (pushupsTestedDone && !altPartnerHintHtml) {
      altPartnerHintHtml = `
        <div class="alt-pair-hint">
          <span>🏆 Test Pompes max déjà validé aujourd’hui — passez ce bloc ou gardez 1–2 séries légères.</span>
          <button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}" style="flex-shrink:0;">Passer</button>
        </div>
      `;
    }

    const overloadAlert = !completed && overloadCtx
      ? computeExerciseOverloadAlert(overloadCtx, ex.exerciseId, ex)
      : null;

    let overloadAlertHtml = '';
    if (overloadAlert) {
      const altVar = overloadAlert.suggestedVariantId && Array.isArray(ex.variants)
        ? ex.variants.find((v) => v.id === overloadAlert.suggestedVariantId && v.id !== ex.exerciseId)
        : null;
      const actionBtns = [];
      if (altVar) {
        actionBtns.push(
          `<button type="button" class="og-btn og-btn-xs og-btn-primary" data-switch-variant="${exIdx}:${escapeHtml(altVar.id)}">${escapeHtml(altVar.label)}</button>`
        );
      }
      if (overloadAlert.suggestSkip) {
        actionBtns.push(
          `<button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}">Passer</button>`
        );
      }
      overloadAlertHtml = `
        <div class="overload-alert ${overloadAlert.severity === 'danger' ? 'danger' : ''}" role="alert">
          <div style="min-width:0;">
            <div class="overload-alert-title">${overloadAlert.severity === 'danger' ? '🛑' : '⚠️'} ${escapeHtml(overloadAlert.title)}</div>
            <div class="overload-alert-sub">${escapeHtml(overloadAlert.reason)}</div>
          </div>
          ${actionBtns.length ? `<div class="overload-alert-actions">${actionBtns.join('')}</div>` : ''}
        </div>
      `;
    }

    let progressNudgeHtml = '';
    const adv = ex.advice;
    const suppressPositiveNudge = Boolean(overloadAlert && adv?.badgeType === 'ok');
    if (adv && adv.showBanner && !ex.progressionApplied && !suppressPositiveNudge) {
      const tone = adv.badgeType === 'warn' ? 'warn' : (adv.badgeType === 'accent' ? 'accent' : '');
      const btnClass = adv.badgeType === 'ok' ? 'og-btn-ok' : (adv.badgeType === 'accent' ? 'og-btn-primary' : '');
      progressNudgeHtml = `
        <div class="progress-nudge ${tone}">
          <div style="min-width:0;">
            <div>💡 ${escapeHtml(adv.title)}</div>
            <div class="progress-nudge-sub">${escapeHtml(adv.reason)}</div>
          </div>
          ${adv.actionLabel ? `
            <button type="button" class="og-btn og-btn-xs ${btnClass}" data-apply-progress="${exIdx}" style="flex-shrink:0;">
              ${escapeHtml(adv.actionLabel)}
            </button>
          ` : ''}
        </div>
      `;
    }

    // Unified Coach Strip: render ONLY the single highest-priority contextual banner per card
    const coachStripHtml = overloadAlertHtml || cardioNudgeHtml || altPartnerHintHtml || progressNudgeHtml;

    let quickWeightHtml = '';
    if (ex.isBand) {
      const targetSetsForBand = ex.sets.filter((s) => !s.warmup && !s.done);
      const refForActive = targetSetsForBand.length ? targetSetsForBand : ex.sets.filter((s) => !s.warmup);
      const activeBandLvl = refForActive.length ? Math.round(Number(refForActive[0].weight_kg) || 0) : 0;
      const allSameBand = refForActive.length > 0 && refForActive.every((s) => Math.round(Number(s.weight_kg) || 0) === activeBandLvl);
      quickWeightHtml = `
        <div class="quick-band-bar" data-band-bar="${exIdx}" aria-label="Couleur d’élastique">
          ${BAND_LEVELS.map((b) => `
            <button type="button" class="qb-btn ${b.cls} ${allSameBand && activeBandLvl === b.level ? 'active' : ''}" data-quick-band="${exIdx}:${b.level}">
              <span>${b.dot}</span><span>${b.label}</span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (!isBw && !ex.fixedWeight && (!ex.isTimed || ex.hasWeight)) {
      quickWeightHtml = `
        <div class="quick-weight-bar" aria-label="Ajustement rapide de la charge">
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-5">-5</button>
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-2.5">-2,5</button>
          <button type="button" class="qw-btn neg" data-quick-weight="${exIdx}:-1">-1</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:1">+1</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:2.5">+2,5</button>
          <button type="button" class="qw-btn pos" data-quick-weight="${exIdx}:5">+5</button>
        </div>
      `;
    }

    let workCounter = 0;
    const setsHtml = ex.sets.map((s, sIdx) => {
      if (!s.warmup) workCounter++;
      const badgeLabel = s.warmup ? 'W' : String(workCounter);
      let thirdColHtml = '';
      if (!isBw) {
        if (ex.isTimed) {
          const timerBtnHtml = `<button type="button" class="timed-start-btn" data-start-timed="${exIdx}:${sIdx}">${escapeHtml(getTimedButtonLabel(ex, s.reps))}</button>`;
          if (ex.hasWeight) {
            thirdColHtml = `<div class="timed-weight-cell">
              ${timerBtnHtml}
              <div class="timed-weight-wrap">
                <input type="number" step="0.5" min="0" inputmode="decimal"
                  class="og-input og-input-num"
                  placeholder="kg"
                  value="${escapeHtml(s.weight_kg)}"
                  data-ex="${exIdx}" data-set="${sIdx}" data-field="weight_kg">
                <span class="timed-weight-unit">kg</span>
              </div>
            </div>`;
          } else {
            thirdColHtml = timerBtnHtml;
          }
        } else if (ex.isBand) {
          const bInfo = getBandInfo(s.weight_kg);
          thirdColHtml = `<button type="button" class="band-set-btn ${bInfo ? bInfo.cls : ''}" data-cycle-band="${exIdx}:${sIdx}" title="Changer la couleur d’élastique">${bInfo ? `${bInfo.dot} ${bInfo.label}` : 'Choisir'}</button>`;
        } else {
          thirdColHtml = `<input type="number" step="0.5" min="0" inputmode="decimal"
              class="og-input og-input-num"
              placeholder="kg"
              value="${escapeHtml(s.weight_kg)}"
              data-ex="${exIdx}" data-set="${sIdx}" data-field="weight_kg">`;
        }
      }

      const bleState = bleHr.getState();
      const bleHere = (bleState.status === 'connected' || bleState.status === 'connecting')
        && bleState.targetContext?.mode === 'workout'
        && bleState.targetContext.exIdx === exIdx
        && bleState.targetContext.sIdx === sIdx;
      const bleBtnTxt = bleState.status === 'connecting' && bleHere
        ? '📡 Connexion...'
        : (bleState.status === 'connected' && bleHere ? `⏹ Couper (${bleState.deviceName || 'BLE'})` : '📡 BPM Live (Balance 2)');
      const bleReadoutHtml = bleState.status === 'connected' && bleHere && bleState.metrics.currentBpm > 0
        ? formatBleReadoutHtml(bleState.metrics)
        : '';

      const cardioMetricsHtml = (isCardioExercise(ex) && ex.isMinutes)
        ? `<div class="ble-hr-strip ${bleState.status === 'connected' && bleHere ? 'connected' : ''}">
            <button type="button" class="ble-hr-btn ${bleHere ? 'active' : ''}" data-ble-workout="${exIdx}:${sIdx}">${escapeHtml(bleBtnTxt)}</button>
            <div class="ble-hr-readout ${bleReadoutHtml ? '' : 'hidden'}" data-ble-live="workout">${bleReadoutHtml}</div>
          </div>
          <div class="cardio-metrics-row" aria-label="Bilan fin de session cardio">
            <label class="cardio-metric-field">
              <span class="cardio-metric-label">⚡ Énergie / Puissance</span>
              <div class="cardio-metric-input-wrap">
                <input type="number" step="1" min="0" inputmode="numeric"
                  class="og-input og-input-num"
                  placeholder="ex: 145"
                  value="${escapeHtml(s.weight_kg && Number(s.weight_kg) > 0 ? s.weight_kg : '')}"
                  data-ex="${exIdx}" data-set="${sIdx}" data-field="weight_kg">
                <span class="cardio-metric-unit">W</span>
              </div>
            </label>
            <label class="cardio-metric-field">
              <span class="cardio-metric-label">❤️ BPM moyen</span>
              <div class="cardio-metric-input-wrap">
                <input type="number" step="1" min="0" max="240" inputmode="numeric"
                  class="og-input og-input-num"
                  placeholder="ex: 138"
                  value="${escapeHtml(s.bpm && Number(s.bpm) > 0 ? s.bpm : '')}"
                  data-ex="${exIdx}" data-set="${sIdx}" data-field="bpm">
                <span class="cardio-metric-unit">bpm</span>
              </div>
            </label>
          </div>`
        : '';

      const rowHtml = `
        <div class="set-grid-row ${gridModeClass} ${s.warmup ? 'warmup' : ''} ${s.done ? 'done' : ''}">
          <button type="button" class="set-num-btn ${s.warmup ? 'is-warmup' : ''}" data-toggle-warmup="${exIdx}:${sIdx}" title="Basculer série d’échauffement (W)">${badgeLabel}</button>
          <div class="set-prev">${s.warmup ? 'Échauf.' : escapeHtml(s.prevText)}</div>
          ${thirdColHtml}
          <div class="rep-stepper">
            <button type="button" class="rep-step-btn" data-step-rep="${exIdx}:${sIdx}:-${stepDelta}" aria-label="Diminuer">−</button>
            <input type="number" step="${stepDelta}" min="0" inputmode="numeric"
              class="rep-step-input"
              value="${escapeHtml(s.reps)}"
              data-ex="${exIdx}" data-set="${sIdx}" data-field="reps">
            <button type="button" class="rep-step-btn" data-step-rep="${exIdx}:${sIdx}:${stepDelta}" aria-label="Augmenter">+</button>
          </div>
          <button type="button" class="set-check-btn" data-toggle-set="${exIdx}:${sIdx}" title="Valider la série">
            ${s.done ? '✓' : '○'}
          </button>
        </div>
      `;
      return cardioMetricsHtml
        ? `<div class="cardio-set-wrap">${rowHtml}${cardioMetricsHtml}</div>`
        : rowHtml;
    }).join('');

    const canSkip = ex.priority === 'Option'
      || Boolean(ex.altPair)
      || wallSitTestedDone
      || pushupsTestedDone
      || Boolean(overloadAlert?.suggestSkip);
    const optionBadgeHtml = isCardioDue
      ? `<span class="og-badge og-badge-cardio-due">❤️ RECOMMANDÉ (${cardioStatus.neverDone ? 'à lancer' : '> 10 j'})</span>`
      : (ex.isMaxTest
          ? '<span class="og-badge og-badge-test">🏆 TEST PERF · Zappable</span>'
          : (ex.priority === 'Option' ? '<span class="og-badge og-badge-warn">OPTION · Zappable</span>' : ''));

    const headerBadges = `
      <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:5px;">
        ${!inGroup ? `<span class="og-badge og-badge-accent">${escapeHtml(ex.block || 'BLOC')}</span>` : ''}
        <span class="og-badge chain-${escapeHtml(ex.chain)}">${escapeHtml(CHAIN_LABELS[ex.chain] || ex.chain)}</span>
        ${ex.isTimed && !ex.isStopwatch && activeWorkout?.planKey === 'M' ? '<span class="og-badge og-badge-maison">🔁 Auto</span>' : ''}
        ${ex.adaptedReason ? `<span class="og-badge og-badge-warn" title="Rotation adaptée selon votre récupération salle">🛡️ ${escapeHtml(ex.adaptedReason)}</span>` : (ex.rotatedFromLabel ? `<span class="og-badge og-badge-alt" title="Variante pré-sélectionnée en rotation automatique">🔄 Rotation (préc. ${escapeHtml(ex.rotatedFromLabel)})</span>` : '')}
        ${ex.altPair ? `<span class="og-badge og-badge-alt">${escapeHtml(ex.altPair.label)}</span>` : ''}
        ${isBw ? '<span class="og-badge">Poids du corps</span>' : ''}
        ${optionBadgeHtml}
        ${ex.priority === 'Finition' ? '<span class="og-badge og-badge-ok">Finition</span>' : ''}
        ${ex.cue ? `<button type="button" class="og-btn og-btn-xs og-btn-ghost" data-toggle-cue="${exIdx}">ⓘ Repère</button>` : ''}
        ${completed ? `<button type="button" class="og-btn og-btn-xs og-btn-ghost" data-toggle-expand="${exIdx}">Replier</button>` : ''}
      </div>
    `;

    const singleTopActions = !inGroup ? `
      <div class="flex-row" style="gap:4px;flex-shrink:0;">
        ${canSkip ? `<button type="button" class="og-btn og-btn-xs" data-toggle-skip="${exIdx}" title="${ex.altPair ? 'Passer (alternance)' : 'Zapper cette option'}">Passer</button>` : ''}
        <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-defer-group="${exIdx}:1" title="Machine prise : déplacer plus bas">↓ Plus tard</button>
      </div>
    ` : '';

    const variantSwitchHtml = (Array.isArray(ex.variants) && ex.variants.length > 1)
      ? `<div class="variant-switch-row" role="group" aria-label="Variante d’exercice">
          ${ex.variants.map((v) => `
            <button type="button" class="variant-pill ${ex.exerciseId === v.id ? 'active' : ''}"
              data-switch-variant="${exIdx}:${escapeHtml(v.id)}">${escapeHtml(v.label)}</button>
          `).join('')}
        </div>`
      : '';

    const isMaisonPlan = activeWorkout?.planKey === 'M';
    const isMonitoredMaisonMobility = ex.exerciseId === 'm_e2_moulin'
      || ex.exerciseId === 'm_17_elephant_walk'
      || ex.exerciseId === 'm_18_thoracic_ext';
    const showFeelPill = !ex.isMinutes && (!ex.noProgress || isMonitoredMaisonMobility);
    const curFeel = ex.feel || 'clean';
    const feelLabel = curFeel === 'pain' ? '⚠️ Gêne' : (curFeel === 'hard' ? '⚡ Limite' : '✓ Propre');
    const feelCls = curFeel === 'pain' ? 'feel-pain' : (curFeel === 'hard' ? 'feel-hard' : '');

    const showSymPill = Boolean(ex.perSide && !ex.isMinutes && !ex.noProgress);
    const curSym = ex.sym || 'eq';
    const symLabel = curSym === 'r_weak' ? '⇄ D < G' : (curSym === 'l_weak' ? '⇄ G < D' : '⇄ G = D');
    const symCls = curSym !== 'eq' ? 'sym-asym' : '';

    const noteBlockHtml = isMaisonPlan
      ? (ex.note ? `<div class="note-readonly-line">${escapeHtml(ex.note)}</div>` : '')
      : `<div class="note-inline-wrap">
          <span class="og-label-sm">Réglage :</span>
          <input type="text" class="note-inline-input" data-ex-note="${exIdx}"
            value="${escapeHtml(ex.note)}" placeholder="Siège, dossier, repère...">
        </div>`;

    const innerHtml = `
      <div class="og-card-header" style="margin-bottom:6px;">
        <div style="min-width:0;">
          ${headerBadges}
          <h3 class="og-h2">${escapeHtml(ex.name)}</h3>
          ${variantSwitchHtml}
          <div class="og-label-sm" style="margin-top:2px;">
            Cible : <strong style="color:var(--text);">${escapeHtml(targetStr)}</strong>${!inGroup && hasRest ? ` • Repos : <strong style="color:var(--text);">${escapeHtml(restStr)}</strong>` : ''}
          </div>
        </div>
        ${singleTopActions}
      </div>

      ${coachStripHtml}
      ${ex.cue && ex.cueOpen ? `<div class="cue-box">${escapeHtml(ex.cue)}</div>` : ''}

      ${noteBlockHtml}

      ${quickWeightHtml}

      <div class="set-grid-head ${gridModeClass}">
        <div>#</div>
        <div>Préc.</div>
        ${!isBw ? `<div>${colWeightLabel}</div>` : ''}
        <div>${colRepLabel}</div>
        <div>OK</div>
      </div>
      <div>${setsHtml}</div>

      <div class="flex-between flex-wrap" style="margin-top:6px;gap:6px;">
        <div class="flex-row flex-wrap" style="gap:4px;">
          ${!ex.isTimed && !ex.isBand && !isBw && !ex.fixedWeight ? `<button type="button" class="og-btn og-btn-xs" data-add-warmup="${exIdx}" title="Ajouter une série d’échauffement ~50 %">+ Échauff.</button>` : ''}
          <button type="button" class="og-btn og-btn-xs" data-add-set="${exIdx}">+ Série</button>
          <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-del-set="${exIdx}">- Série</button>
          ${showFeelPill ? `<button type="button" class="feel-pill-btn ${feelCls}" data-cycle-feel="${exIdx}" title="Ressenti articulaire / effort (gèle la hausse si Limite ou Gêne)">${feelLabel}</button>` : ''}
          ${showSymPill ? `<button type="button" class="sym-pill-btn ${symCls}" data-cycle-sym="${exIdx}" title="Symétrie Gauche / Droite (suivi dans Santé &amp; Corps)">${symLabel}</button>` : ''}
        </div>
        ${hasRest ? `<button type="button" class="og-btn og-btn-xs" data-start-rest="${ex.restSec}">Chrono ${escapeHtml(restStr)}</button>` : ''}
      </div>
    `;

    const isRunningTimed = activeTimedSet && activeTimedSet.exIdx === exIdx;
    const overloadCardCls = overloadAlert
      ? (overloadAlert.severity === 'danger' ? 'has-overload-danger' : 'has-overload-warn')
      : '';
    if (inGroup) {
      return `<div class="block-exo-item" data-exo-idx="${exIdx}">${innerHtml}</div>`;
    }
    return `<article class="og-card ${ex.priority === 'Option' ? 'is-option' : ''} ${isCardioDue ? 'is-cardio-due' : ''} ${overloadCardCls} ${isRunningTimed ? 'timed-running' : ''}" data-exo-idx="${exIdx}">${innerHtml}</article>`;
  }

  function findFirstTimedInStage(stageName) {
    if (!activeWorkout || !stageName) return null;
    for (let i = 0; i < activeWorkout.exercises.length; i++) {
      const ex = activeWorkout.exercises[i];
      if (ex.stage !== stageName || ex.skipped || !ex.isTimed || ex.isStopwatch) continue;
      const sIdx = ex.sets.findIndex((s) => !s.done && !s.warmup);
      if (sIdx !== -1) return { exIdx: i, sIdx };
    }
    return null;
  }

  function renderActiveWorkout() {
    if (!activeWorkout) return;
    const isMaison = activeWorkout.planKey === 'M';
    const badgeEl = $('activePlanBadge');
    badgeEl.textContent = isMaison
      ? (activeWorkout.rushMode ? '⚡ MAISON RUSH' : '🏠 MAISON')
      : ('SÉANCE ' + activeWorkout.planKey);
    badgeEl.className = 'og-badge ' + (isMaison ? 'og-badge-maison' : 'og-badge-accent');

    const rushBtn = $('btnToggleRush');
    if (rushBtn) {
      rushBtn.classList.toggle('hidden', !isMaison);
      rushBtn.classList.toggle('og-btn-primary', Boolean(activeWorkout.rushMode));
      rushBtn.textContent = activeWorkout.rushMode ? '⚡ Rush ON' : '⚡ Rush';
    }
    updateTtsToggleButton();

    const cardioStatus = !isMaison ? computeCardioStatus(sessions, allSets, plans) : null;
    const overloadCtx = buildOverloadContext(sessions, allSets, plans);
    const cardioBadgeEl = $('activeCardioBadge');
    if (cardioBadgeEl) {
      const showCardioBadge = Boolean(cardioStatus?.isDue && !isCardioCompletedInActiveWorkout());
      cardioBadgeEl.classList.toggle('hidden', !showCardioBadge);
      if (showCardioBadge) {
        cardioBadgeEl.textContent = cardioStatus.neverDone
          ? '❤️ Cardio conseillé'
          : `❤️ Cardio (${cardioStatus.daysSinceCardio} j)`;
      }
    }

    $('activePlanTitle').textContent = activeWorkout.name;
    const warmupTitle = $('warmupCardTitle');
    if (warmupTitle) {
      warmupTitle.textContent = isMaison ? '🏠 Guidage vocal & enchaînement auto' : 'Échauffement (4 min)';
    }
    $('activeWarmupText').textContent = activeWorkout.warmup || '';
    $('warmupCard').classList.toggle('hidden', Boolean(activeWorkout.warmupDone) || !activeWorkout.warmup);

    updateActiveProgressBar();

    const container = $('activeExercisesContainer');
    const groups = getActiveExerciseGroups();
    let html = '';
    let lastStage = '';

    groups.forEach((group) => {
      if (group.stage && group.stage !== lastStage) {
        lastStage = group.stage;
        const stageTimedStart = isMaison ? findFirstTimedInStage(group.stage) : null;
        if (stageTimedStart) {
          html += `
            <div class="stage-head-row">
              <div class="og-section-label">${escapeHtml(group.stage)}</div>
              <button type="button" class="og-btn og-btn-xs og-btn-maison" data-start-stage-timed="${stageTimedStart.exIdx}:${stageTimedStart.sIdx}" style="flex-shrink:0;">▶ Lancer le bloc</button>
            </div>
          `;
        } else {
          html += `<div class="og-section-label">${escapeHtml(group.stage)}</div>`;
        }
      }

      if (group.indices.length === 1) {
        const idx = group.indices[0];
        html += renderSingleExerciseMarkup(activeWorkout.exercises[idx], idx, false, cardioStatus, overloadCtx);
      } else {
        const groupExos = group.indices.map((i) => activeWorkout.exercises[i]);
        const workSetsOf = (e) => e.sets.filter((s) => !s.warmup);
        const maxRounds = Math.max(1, ...groupExos.map((e) => workSetsOf(e).length));
        let completedRounds = 0;
        for (let r = 0; r < maxRounds; r++) {
          const roundDone = groupExos.every((e) => {
            if (e.skipped) return true;
            const ws = workSetsOf(e);
            return ws[r] ? ws[r].done : true;
          });
          if (roundDone) completedRounds++;
        }
        const restStr = formatRest(group.restSec);
        const firstIdx = group.indices[0];
        const isOpt = group.priority === 'Option';

        html += `
          <section class="block-group ${isOpt ? 'is-option' : ''}">
            <div class="block-group-head">
              <div class="flex-row flex-wrap" style="gap:6px;">
                <span class="og-badge og-badge-accent">${escapeHtml(group.block)}</span>
                <span class="og-badge tabular">Tour ${Math.min(completedRounds + 1, maxRounds)} / ${maxRounds}</span>
                <span class="og-label-sm">Repos ${escapeHtml(restStr)} fin de tour</span>
              </div>
              <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-defer-group="${firstIdx}:${group.indices.length}" title="Machine prise : déplacer le bloc plus bas">↓ Plus tard</button>
            </div>
            ${group.indices.map((idx) => renderSingleExerciseMarkup(activeWorkout.exercises[idx], idx, true, cardioStatus, overloadCtx)).join('')}
          </section>
        `;
      }
    });

    container.innerHTML = html;
  }

  function updateActiveProgressBar() {
    if (!activeWorkout) return;
    let total = 0;
    let done = 0;
    let tonnage = 0;
    activeWorkout.exercises.forEach((ex) => {
      if (ex.skipped) return;
      const isOptional = ex.priority === 'Option';
      ex.sets.forEach((s) => {
        if (s.warmup) return;
        if (!isOptional || s.done) total++;
        if (s.done) {
          done++;
          tonnage += getSetTonnage({ weight_kg: s.weight_kg, reps: s.reps, is_warmup: 0 }, ex);
        }
      });
    });
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    $('activeProgressLabel').textContent = `${done} / ${total} séries validées`;
    $('activeTonnageLabel').textContent = activeWorkout.planKey === 'M' && tonnage === 0
      ? 'Mobilité'
      : `${Math.round(tonnage).toLocaleString('fr-FR')} kg`;
    $('activeProgressFill').style.width = pct + '%';
  }

  function startWorkoutClock() {
    clearInterval(workoutClockInterval);
    const tick = () => {
      if (!activeWorkout) return;
      const elapsed = Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000);
      $('activeClock').textContent = formatDuration(elapsed);
    };
    tick();
    workoutClockInterval = setInterval(tick, 1000);
  }

  /* Timestamp-based Lock-Screen-Proof Rest Timer */
  function startRestTimer(seconds) {
    clearInterval(restTimerInterval);
    unlockAudioAndSpeech();
    const sec = Math.max(0, Math.round(seconds ?? 90));
    if (sec <= 0) {
      stopRestTimer();
      return;
    }
    lastRestTickSec = null;
    lastRestTotalSec = sec;
    restEndTime = Date.now() + sec * 1000;
    if (activeWorkout) {
      activeWorkout.restEndTime = restEndTime;
      saveActiveWorkout();
    }
    tickRestTimer();
    restTimerInterval = setInterval(tickRestTimer, 200);
  }

  function stopRestTimer() {
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    restEndTime = 0;
    restSecondsLeft = 0;
    lastRestTickSec = null;
    if (activeWorkout) {
      activeWorkout.restEndTime = 0;
      saveActiveWorkout();
    }
    renderRestTimer();
  }

  function tickRestTimer() {
    if (!restEndTime) {
      restSecondsLeft = 0;
      lastRestTickSec = null;
      renderRestTimer();
      return;
    }
    const remaining = Math.ceil((restEndTime - Date.now()) / 1000);
    if (remaining <= 0) {
      clearInterval(restTimerInterval);
      restTimerInterval = null;
      restEndTime = 0;
      restSecondsLeft = 0;
      lastRestTickSec = null;
      if (activeWorkout) {
        activeWorkout.restEndTime = 0;
        saveActiveWorkout();
      }
      renderRestTimer();
      playTimerDoneFeedback();
      speakText('Repos terminé !', ttsEnabled, 850);
      showToast('Repos terminé ! Série suivante.');
    } else if (remaining !== restSecondsLeft) {
      restSecondsLeft = remaining;
      if (remaining <= 3 && remaining >= 1 && lastRestTickSec !== remaining) {
        lastRestTickSec = remaining;
        playCountdownTick(remaining);
      }
      renderRestTimer();
    }
  }

  function renderRestTimer() {
    const clock = $('restClockDisplay');
    const skipBtn = $('btnRestSkip');
    if (restSecondsLeft > 0) {
      clock.textContent = formatDuration(restSecondsLeft);
      clock.classList.remove('idle');
      skipBtn.classList.remove('hidden');
    } else {
      clock.textContent = 'Repos prêt';
      clock.classList.add('idle');
      skipBtn.classList.add('hidden');
    }
  }

  function handlePostSetChecked(exIdx, sIdx) {
    if (!activeWorkout) return;
    const ex = activeWorkout.exercises[exIdx];
    const setObj = ex?.sets[sIdx];
    if (!ex || !setObj) return;

    if (areAllActiveSetsCompleted()) {
      stopRestTimer();
      showToast('Toutes les séries sont validées ! Touchez Terminer.');
      return;
    }

    if (setObj.warmup) {
      startRestTimer(45);
      showToast('Échauffement validé • Repos court 45s');
      return;
    }

    const groups = getActiveExerciseGroups();
    const grp = groups.find((g) => g.indices.includes(exIdx));

    if (grp && grp.indices.length > 1) {
      const workIndex = ex.sets.slice(0, sIdx + 1).filter((s) => !s.warmup).length - 1;
      const allDoneInRound = grp.indices.every((idx) => {
        const gEx = activeWorkout.exercises[idx];
        if (gEx.skipped) return true;
        const ws = gEx.sets.filter((s) => !s.warmup);
        return ws[workIndex] ? ws[workIndex].done : true;
      });

      if (allDoneInRound) {
        if (ex.restSec > 0) startRestTimer(ex.restSec);
        showToast(`Tour ${workIndex + 1} terminé • Repos ${formatRest(ex.restSec)}`);
      } else {
        const nextIdx = grp.indices.find((idx) => {
          const gEx = activeWorkout.exercises[idx];
          if (gEx.skipped) return false;
          const ws = gEx.sets.filter((s) => !s.warmup);
          return ws[workIndex] && !ws[workIndex].done;
        });
        if (nextIdx !== undefined) {
          showToast(`Enchaîne → ${activeWorkout.exercises[nextIdx].name}`);
        }
      }
    } else if (ex.restSec > 0) {
      startRestTimer(ex.restSec);
    }
  }

  /* ═══════════════════════════════════════════════
     5. AUTO-CHAIN TIMED RUNNER (WITH STAGE BOUNDARY & CATCH-UP)
     ═══════════════════════════════════════════════ */
  function getNextChainInfo(exIdx, sIdx) {
    if (!activeWorkout) return { type: 'none' };
    const ex = activeWorkout.exercises[exIdx];
    const groups = getActiveExerciseGroups();
    const grp = groups.find((g) => g.indices.includes(exIdx));
    const inSuperset = Boolean(grp && grp.indices.length > 1);

    // 1. Next unchecked working set in the same solo timed exercise
    if (ex && !inSuperset) {
      for (let i = sIdx + 1; i < ex.sets.length; i++) {
        if (!ex.sets[i].done && !ex.sets[i].warmup) {
          return {
            type: 'same-exo-set',
            exIdx,
            sIdx: i,
            ex,
            restSec: Math.max(5, Number(ex.restSec) || 30)
          };
        }
      }
    }

    // 2. Next non-skipped exercise with an unchecked working set
    for (let i = exIdx + 1; i < activeWorkout.exercises.length; i++) {
      const nextEx = activeWorkout.exercises[i];
      if (!nextEx || nextEx.skipped) continue;
      const nextSIdx = nextEx.sets.findIndex((st) => !st.done && !st.warmup);
      if (nextSIdx !== -1) {
        const sameStage = !ex?.stage || !nextEx.stage || nextEx.stage === ex.stage;
        return {
          type: (nextEx.isTimed && !nextEx.isMinutes && !nextEx.isStopwatch && sameStage) ? 'next-timed-exo' : 'next-manual-exo',
          exIdx: i,
          sIdx: nextSIdx,
          ex: nextEx
        };
      }
    }

    return { type: 'workout-done' };
  }

  function getExerciseBestScore(exerciseId) {
    let best = 0;
    allSets.forEach((st) => {
      if (st.is_warmup || st.exercise_id !== exerciseId) return;
      const v = Number(st.reps) || 0;
      if (v > best) best = v;
    });
    return best;
  }

  function startTimedSet(exIdx, sIdx, options = {}) {
    if (!activeWorkout) return;
    const ex = activeWorkout.exercises[exIdx];
    const s = ex?.sets[sIdx];
    if (!ex || !s) return;

    unlockAudioAndSpeech();
    stopRestTimer();
    clearInterval(timedInterval);

    const now = Date.now();
    const banner = $('timedBanner');
    const pauseBtn = $('btnTimedPause');
    const stopBtn = $('btnTimedStop');
    const skipBtn = $('btnTimedSkipPhase');

    if (ex.isStopwatch) {
      const prevBestSec = getExerciseBestScore(ex.exerciseId);
      const steps = [
        {
          kind: 'prep',
          badge: 'PRÊT · TEST MAX',
          sub: 'En position — le chrono montant démarre dans 3 s...',
          sec: 3,
          speech: `${cleanSpeechName(ex.name)}. En place !`,
          sound: 'prep'
        },
        {
          kind: 'stopwatch',
          badge: '🏆 CHRONO MAX',
          sub: '',
          sec: 0,
          speech: 'Top, c’est parti ! Tiens jusqu’à l’échec technique.',
          sound: 'go'
        }
      ];
      activeTimedSet = {
        standalone: null,
        isStopwatch: true,
        prevBestSec,
        prAnnounced: false,
        stopwatchStartTime: 0,
        exIdx,
        sIdx,
        name: ex.name,
        totalSets: 1,
        steps,
        stepIndex: 0,
        phaseStartTime: now,
        phaseEndTime: now + 3000,
        paused: false,
        pausedRemainingMs: 0,
        lastTickSec: 3
      };
      banner.classList.remove('hidden', 'is-paused', 'is-pr');
      document.body.classList.add('has-timed-banner');
      if (pauseBtn) pauseBtn.classList.add('hidden');
      if (stopBtn) stopBtn.textContent = 'Annuler';
      if (skipBtn) {
        skipBtn.textContent = 'Démarrer ▶';
        skipBtn.classList.remove('og-btn-ok');
        skipBtn.classList.add('og-btn-primary');
      }
      triggerStepFeedback(steps[0], ttsEnabled);
      renderActiveWorkout();
      if (options.scrollToCard) {
        const cardEl = document.querySelector(`[data-exo-idx="${exIdx}"]`);
        if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      renderTimedBanner();
      timedInterval = setInterval(tickTimedSet, 150);
      return;
    }

    const rawDuration = Math.max(1, parseInt(s.reps, 10) || ex.repMin || (ex.isMinutes ? 12 : 30));
    const durationSec = ex.isMinutes ? rawDuration * 60 : Math.max(5, rawDuration);
    const steps = buildTimedSteps(ex, sIdx, durationSec, options);
    const firstStep = steps[0];

    activeTimedSet = {
      standalone: null,
      exIdx,
      sIdx,
      name: ex.name,
      totalSets: ex.sets.filter((st) => !st.warmup).length,
      steps,
      stepIndex: 0,
      phaseStartTime: now,
      phaseEndTime: now + firstStep.sec * 1000,
      paused: false,
      pausedRemainingMs: 0,
      lastTickSec: firstStep.sec <= 3 ? firstStep.sec : null
    };

    banner.classList.remove('hidden', 'is-paused', 'is-pr');
    document.body.classList.add('has-timed-banner');
    if (pauseBtn) {
      pauseBtn.classList.remove('hidden');
      pauseBtn.textContent = '⏸ Pause';
    }
    if (stopBtn) stopBtn.textContent = 'Stop';
    if (skipBtn) {
      skipBtn.textContent = 'Suivant ⏭';
      skipBtn.classList.remove('og-btn-ok');
      skipBtn.classList.add('og-btn-primary');
    }

    triggerStepFeedback(firstStep, ttsEnabled);
    renderActiveWorkout();
    if (options.autoChain === 'next-exo' || options.scrollToCard) {
      const cardEl = document.querySelector(`[data-exo-idx="${exIdx}"]`);
      if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    renderTimedBanner();
    timedInterval = setInterval(tickTimedSet, 150);
    scheduleLivePush(true);
  }

  function startStandaloneTimedRoutine(mode) {
    unlockAudioAndSpeech();
    stopRestTimer();
    clearInterval(timedInterval);

    let name = '';
    let steps = [];
    if (mode === 'bureau') {
      name = BUREAU_PAUSE_ROUTINE.name;
      steps = JSON.parse(JSON.stringify(BUREAU_PAUSE_ROUTINE.steps));
    } else if (mode === 'vo2max') {
      name = 'VO2max Z5 (4 × 3 min)';
      steps = [
        { kind: 'prep', badge: 'PRÊT', sub: 'Échauffement rapide terminé — préparez la résistance...', sec: 5, speech: 'Protocole VO2max 4 fois 3 minutes. En place !', sound: 'prep' }
      ];
      for (let i = 1; i <= 4; i++) {
        steps.push({
          kind: 'hold',
          badge: `EFFORT ${i}/4`,
          sub: 'Allure soutenue sans impact (RPE 8–9) — respirez fort, posture haute',
          sec: 180,
          speech: `Intervalle ${i} sur 4, c’est parti pour 3 minutes !`,
          sound: 'go'
        });
        if (i < 4) {
          steps.push({
            kind: 'rest',
            badge: `RÉCUP ${i}/3`,
            sub: 'Récupération active très facile pendant 2 minutes',
            sec: 120,
            speech: `Intervalle ${i} terminé ! 2 minutes de récupération douce.`,
            sound: 'complete'
          });
        }
      }
    }
    if (!steps.length) return;

    const now = Date.now();
    const firstStep = steps[0];
    activeTimedSet = {
      standalone: mode,
      exIdx: -1,
      sIdx: 0,
      name,
      totalSets: 1,
      steps,
      stepIndex: 0,
      phaseStartTime: now,
      phaseEndTime: now + firstStep.sec * 1000,
      paused: false,
      pausedRemainingMs: 0,
      lastTickSec: firstStep.sec <= 3 ? firstStep.sec : null
    };

    const banner = $('timedBanner');
    banner.classList.remove('hidden', 'is-paused');
    document.body.classList.add('has-timed-banner');
    const pauseBtn = $('btnTimedPause');
    if (pauseBtn) pauseBtn.textContent = '⏸ Pause';

    triggerStepFeedback(firstStep, ttsEnabled);
    renderTimedBanner();
    timedInterval = setInterval(tickTimedSet, 150);
    scheduleLivePush(true);
  }

  function toggleTimedPause() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    const banner = $('timedBanner');
    const pauseBtn = $('btnTimedPause');
    if (!t.paused) {
      t.paused = true;
      t.pausedRemainingMs = Math.max(500, t.phaseEndTime - Date.now());
      banner.classList.add('is-paused');
      if (pauseBtn) pauseBtn.textContent = '▶ Reprendre';
      cancelSpeech();
    } else {
      const now = Date.now();
      const step = t.steps[t.stepIndex];
      t.paused = false;
      t.phaseEndTime = now + t.pausedRemainingMs;
      t.phaseStartTime = t.phaseEndTime - (step ? step.sec * 1000 : t.pausedRemainingMs);
      t.pausedRemainingMs = 0;
      banner.classList.remove('is-paused');
      if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
      playShortCueBeep(660);
      tickTimedSet();
    }
    scheduleLivePush(true);
  }

  function completeCurrentTimedSet() {
    if (!activeTimedSet) return;
    if (activeTimedSet.standalone === 'bureau') {
      stopTimedSet(false);
      playExerciseCompleteChime();
      speakText('Pause bureau terminée ! Bien joué.', ttsEnabled, 800);
      bureauPauses.push({ id: generateUid('bp'), date: new Date().toISOString(), durationSec: 240 });
      bureauPauses = bureauPauses.slice(-200);
      saveLocalCache(true);
      renderWorkoutIdle();
      pushPlanConfigToCloud();
      showToast('💻 Pause Bureau 4 min validée !');
      return;
    }
    if (activeTimedSet.standalone === 'vo2max') {
      stopTimedSet(false);
      playExerciseCompleteChime();
      speakText('Protocole VO2max terminé ! Notez vos watts et votre BPM.', ttsEnabled, 850);
      selectedCardioLibreId = 'cardio_libre_vo2_z5';
      openCardioLibreModal();
      showToast('🔥 VO2max 4×3 min terminé — enregistrez vos données !');
      return;
    }

    const { exIdx, sIdx } = activeTimedSet;
    const ex = activeWorkout?.exercises[exIdx];
    const s = ex?.sets[sIdx];
    const needsCardioMetrics = Boolean(
      ex && s && isCardioExercise(ex) && ex.isMinutes
      && !(Number(s.weight_kg) > 0 && Number(s.bpm) > 0)
    );
    if (s) {
      s.done = true;
      s.completed_at = new Date().toISOString();
      if (isExerciseCompleted(ex)) {
        ex.forceExpanded = needsCardioMetrics;
      }
      saveActiveWorkout();
    }

    const next = getNextChainInfo(exIdx, sIdx);

    if (next.type === 'same-exo-set') {
      startTimedSet(next.exIdx, next.sIdx, { autoChain: 'same-exo-rest', restSec: next.restSec });
      return;
    }

    if (next.type === 'next-timed-exo') {
      startTimedSet(next.exIdx, next.sIdx, { autoChain: 'next-exo', transitionSec: 8 });
      return;
    }

    stopTimedSet(false);
    renderActiveWorkout();
    playExerciseCompleteChime();

    if (needsCardioMetrics) {
      speakText('Cardio terminé ! Notez vos watts et votre fréquence cardiaque.', ttsEnabled, 850);
      showToast('Cardio terminé — notez vos Watts et BPM !');
      const curCard = document.querySelector(`[data-exo-idx="${exIdx}"]`);
      if (curCard) curCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (next.type === 'next-manual-exo' && next.ex) {
      const nextSpoken = cleanSpeechName(next.ex.name);
      speakText(`Terminé ! Prochain exercice : ${nextSpoken}.`, ttsEnabled, 850);
      showToast(`✓ ${ex?.name || 'Terminé'} • Suite → ${next.ex.name}`);
      handlePostSetChecked(exIdx, sIdx);
      const nextCard = document.querySelector(`[data-exo-idx="${next.exIdx}"]`);
      if (nextCard) nextCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (next.type === 'workout-done') {
      speakText('Séance terminée, bravo !', ttsEnabled, 850);
      showToast('Séance terminée ! Touchez Terminer pour enregistrer.');
    } else {
      speakText('Terminé !', ttsEnabled, 850);
      handlePostSetChecked(exIdx, sIdx);
    }
  }

  function finishStopwatchSet() {
    if (!activeTimedSet || !activeTimedSet.isStopwatch) return;
    const t = activeTimedSet;
    const elapsedSec = t.stopwatchStartTime > 0
      ? Math.max(1, Math.floor((Date.now() - t.stopwatchStartTime) / 1000))
      : 1;
    const ex = activeWorkout?.exercises[t.exIdx];
    const s = ex?.sets[t.sIdx];
    const prevBest = t.prevBestSec || 0;
    const isNewPr = prevBest > 0 && elapsedSec > prevBest;
    if (s) {
      s.reps = String(elapsedSec);
      s.done = true;
      s.is_failure = true;
      s.completed_at = new Date().toISOString();
      if (isExerciseCompleted(ex)) ex.forceExpanded = false;
      saveActiveWorkout();
    }
    stopTimedSet(false);
    renderActiveWorkout();
    playExerciseCompleteChime();
    if (isNewPr) {
      speakText(`Bravo ! Nouveau record : ${elapsedSec} secondes.`, ttsEnabled, 850);
      showToast(`🏆 Nouveau record : ${formatDuration(elapsedSec)} (+${elapsedSec - prevBest}s) !`);
    } else {
      speakText(`Test terminé : ${elapsedSec} secondes.`, ttsEnabled, 850);
      showToast(`✓ Test enregistré : ${formatDuration(elapsedSec)}`);
    }
    handlePostSetChecked(t.exIdx, t.sIdx);
  }

  function advanceTimedPhase() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    const now = Date.now();
    const curStep = t.steps[t.stepIndex];

    if (t.isStopwatch && curStep?.kind === 'stopwatch') {
      finishStopwatchSet();
      return;
    }

    if (t.stepIndex + 1 < t.steps.length) {
      t.stepIndex++;
      const nextStep = t.steps[t.stepIndex];
      t.paused = false;
      t.pausedRemainingMs = 0;
      t.lastTickSec = null;
      t.phaseStartTime = now;
      if (t.isStopwatch && nextStep.kind === 'stopwatch') {
        t.stopwatchStartTime = now;
        t.phaseEndTime = Infinity;
      } else {
        t.phaseEndTime = now + nextStep.sec * 1000;
      }
      $('timedBanner').classList.remove('is-paused');
      const pauseBtn = $('btnTimedPause');
      if (pauseBtn && !t.isStopwatch) pauseBtn.textContent = '⏸ Pause';
      triggerStepFeedback(nextStep, ttsEnabled);
      renderTimedBanner();
      scheduleLivePush(true);
      return;
    }

    completeCurrentTimedSet();
  }

  function renderTimedBanner() {
    if (!activeTimedSet) return;
    const t = activeTimedSet;
    const now = Date.now();
    const step = t.steps[t.stepIndex];
    const banner = $('timedBanner');

    if (t.isStopwatch && step?.kind === 'stopwatch') {
      const elapsedSec = Math.max(0, Math.floor((now - t.stopwatchStartTime) / 1000));
      const prevBest = t.prevBestSec || 0;
      if (prevBest > 0 && elapsedSec > prevBest && !t.prAnnounced) {
        t.prAnnounced = true;
        playExerciseCompleteChime();
        speakText('Nouveau record !', ttsEnabled, 650);
      }
      banner.classList.remove('is-transition', 'is-paused');
      banner.classList.toggle('is-pr', t.prAnnounced);
      $('timedPhaseBadge').textContent = t.prAnnounced ? '🏆 NOUVEAU RECORD !' : '🏆 CHRONO MAX';
      $('timedExoName').textContent = t.name;
      $('timedClockDisplay').textContent = formatDuration(elapsedSec);
      const spec = PERF_TESTS_CATALOG.find((c) => c.id === activeWorkout?.exercises[t.exIdx]?.exerciseId);
      const targetRef = prevBest > 0 ? prevBest : (spec?.bronze || 60);
      $('timedProgressFill').style.width = `${Math.min(100, Math.round((elapsedSec / Math.max(1, targetRef)) * 100))}%`;
      if (prevBest > 0) {
        $('timedSubLabel').textContent = t.prAnnounced
          ? `🎉 Record battu (+${elapsedSec - prevBest}s) ! Tiens propre.`
          : `Record à battre : ${formatDuration(prevBest)} (encore ${Math.max(0, prevBest - elapsedSec)}s)`;
      } else {
        $('timedSubLabel').textContent = `Premier test de référence — cible Bronze : ${formatDuration(spec?.bronze || 60)}`;
      }
      const nextEl = $('timedNextLabel');
      if (nextEl) {
        nextEl.textContent = 'Appuyez sur Stop & Enregistrer à l’échec technique';
        nextEl.classList.remove('hidden');
      }
      const skipBtn = $('btnTimedSkipPhase');
      if (skipBtn) {
        skipBtn.textContent = `⏹ Stop & Enregistrer (${elapsedSec}s)`;
        skipBtn.classList.remove('og-btn-primary');
        skipBtn.classList.add('og-btn-ok');
      }
      return;
    }

    const remainingMs = Math.max(0, t.phaseEndTime - now);
    const totalMs = Math.max(1000, t.phaseEndTime - t.phaseStartTime);
    const pct = Math.min(100, Math.max(0, Math.round(((totalMs - remainingMs) / totalMs) * 100)));
    const secLeft = Math.ceil(remainingMs / 1000);

    if (secLeft <= 3 && secLeft >= 1 && t.lastTickSec !== secLeft) {
      t.lastTickSec = secLeft;
      playCountdownTick(secLeft);
    }

    const isTrans = step.kind === 'prep' || step.kind === 'transition' || step.kind === 'rest' || step.kind === 'switch';
    banner.classList.toggle('is-transition', isTrans);
    banner.classList.remove('is-pr');

    $('timedPhaseBadge').textContent = step.badge || 'EN COURS';
    $('timedExoName').textContent = t.totalSets > 1
      ? `${t.name} (S${t.sIdx + 1}/${t.totalSets})`
      : t.name;
    $('timedSubLabel').textContent = step.sub || '';
    $('timedClockDisplay').textContent = secLeft >= 60 ? formatDuration(secLeft) : String(secLeft).padStart(2, '0');
    $('timedProgressFill').style.width = pct + '%';

    const nextEl = $('timedNextLabel');
    if (nextEl) {
      let nextTxt = '';
      if (t.isStopwatch) {
        nextTxt = t.prevBestSec > 0
          ? `Record à battre : ${formatDuration(t.prevBestSec)}`
          : 'Chrono montant automatique après le décompte';
      } else if (t.standalone) {
        const nextStep = t.steps[t.stepIndex + 1];
        nextTxt = nextStep
          ? `🔁 Étape suivante : ${nextStep.badge} (${nextStep.sec}s)`
          : '🏁 Dernière étape de la routine';
      } else {
        const nextInfo = getNextChainInfo(t.exIdx, t.sIdx);
        if (nextInfo.type === 'same-exo-set') {
          nextTxt = `🔁 Suite auto : Série ${nextInfo.sIdx + 1}/${t.totalSets} (repos ${nextInfo.restSec}s)`;
        } else if (nextInfo.type === 'next-timed-exo') {
          nextTxt = `🔁 Suite auto : ${nextInfo.ex.name}`;
        } else if (nextInfo.type === 'next-manual-exo') {
          nextTxt = `⏭ Ensuite : ${nextInfo.ex.name}`;
        } else if (nextInfo.type === 'workout-done') {
          nextTxt = '🏁 Dernier exercice de la séance';
        }
      }
      nextEl.textContent = nextTxt;
      nextEl.classList.toggle('hidden', !nextTxt);
    }
  }

  function tickTimedSet() {
    if (!activeTimedSet || activeTimedSet.paused) return;
    const t = activeTimedSet;
    const now = Date.now();
    const curStep = t.steps[t.stepIndex];
    if (t.isStopwatch && curStep?.kind === 'stopwatch') {
      renderTimedBanner();
      return;
    }
    if (now >= t.phaseEndTime) {
      if (t.isStopwatch) {
        t.stepIndex = 1;
        t.stopwatchStartTime = now;
        t.phaseStartTime = now;
        t.phaseEndTime = Infinity;
        t.lastTickSec = null;
        triggerStepFeedback(t.steps[1], ttsEnabled);
        renderTimedBanner();
        return;
      }
      const result = advanceTimedStateForElapsed(t, now);
      if (result.completed) {
        completeCurrentTimedSet();
        return;
      }
      if (result.advanced > 0) {
        triggerStepFeedback(result.currentStep, ttsEnabled);
      }
    }
    renderTimedBanner();
  }

  function stopTimedSet(cancelSpeechFlag = true) {
    clearInterval(timedInterval);
    timedInterval = null;
    activeTimedSet = null;
    const banner = $('timedBanner');
    if (banner) {
      banner.classList.add('hidden');
      banner.classList.remove('is-transition', 'is-paused', 'is-pr');
    }
    const pauseBtn = $('btnTimedPause');
    if (pauseBtn) {
      pauseBtn.classList.remove('hidden');
      pauseBtn.textContent = '⏸ Pause';
    }
    const stopBtn = $('btnTimedStop');
    if (stopBtn) stopBtn.textContent = 'Stop';
    const skipBtn = $('btnTimedSkipPhase');
    if (skipBtn) {
      skipBtn.textContent = 'Suivant ⏭';
      skipBtn.classList.remove('og-btn-ok');
      skipBtn.classList.add('og-btn-primary');
    }
    document.body.classList.remove('has-timed-banner');
    if (cancelSpeechFlag) cancelSpeech();
    document.querySelectorAll('.og-card.timed-running').forEach((el) => el.classList.remove('timed-running'));
    scheduleLivePush(true);
  }

  function openFinishModal() {
    if (!activeWorkout) return;
    const durationSec = Math.max(60, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));
    const isMaison = activeWorkout.planKey === 'M';
    let doneSets = 0;
    let tonnage = 0;
    let doneExos = 0;
    let activeExos = 0;

    activeWorkout.exercises.forEach((ex) => {
      if (!ex.skipped) {
        activeExos++;
        if (ex.sets.some((s) => s.done && !s.warmup)) doneExos++;
      }
      ex.sets.forEach((s) => {
        if (s.done && !s.warmup) {
          doneSets++;
          tonnage += getSetTonnage({ weight_kg: s.weight_kg, reps: s.reps, is_warmup: 0 }, ex);
        }
      });
    });

    const thirdTile = isMaison && tonnage === 0
      ? `<div class="kpi-tile"><div class="og-label-sm">Exercices</div><div class="kpi-val">${doneExos}/${activeExos}</div></div>`
      : `<div class="kpi-tile"><div class="og-label-sm">Volume</div><div class="kpi-val">${Math.round(tonnage)} kg</div></div>`;

    $('finishSummaryGrid').innerHTML = `
      <div class="kpi-tile"><div class="og-label-sm">Durée</div><div class="kpi-val">${formatMinutes(durationSec)}</div></div>
      <div class="kpi-tile"><div class="og-label-sm">Séries</div><div class="kpi-val">${doneSets}</div></div>
      ${thirdTile}
    `;

    finishModalState = { sauna: false };
    $('switchFinishSauna').classList.remove('on');
    $('finishSaunaRow').classList.toggle('hidden', isMaison);
    $('finishNotesInput').value = '';
    $('modalFinish').classList.remove('hidden');
  }

  async function confirmFinishWorkout() {
    if (!activeWorkout) return;
    const endedAt = new Date().toISOString();
    const durationSeconds = Math.max(60, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));

    const setsToSave = [];
    const cardioBpmMap = {};
    const exoFeelMap = {};
    const exoSymMap = {};
    activeWorkout.exercises.forEach((ex) => {
      let num = 1;
      let anyDone = false;
      ex.sets.forEach((s) => {
        if (!s.done) return;
        anyDone = true;
        const setNum = num++;
        const bpmVal = parseInt(s.bpm, 10) || 0;
        if (isCardioExercise(ex) && bpmVal > 0) {
          cardioBpmMap[`${ex.exerciseId}:${setNum}`] = bpmVal;
        }
        const rawWeight = parseFloat(s.weight_kg) || 0;
        const finalWeight = (ex.fixedWeight && Number(ex.defaultWeight) > 0 && rawWeight <= 0)
          ? Number(ex.defaultWeight)
          : rawWeight;
        setsToSave.push({
          id: generateUid('set'),
          session_id: activeWorkout.id,
          exercise_id: ex.exerciseId,
          set_number: setNum,
          weight_kg: finalWeight,
          reps: parseInt(s.reps, 10) || 0,
          is_failure: (s.is_failure || ex.isMaxTest) ? 1 : 0,
          is_warmup: s.warmup ? 1 : 0,
          created_at: toIsoUtc(s.completed_at, endedAt)
        });
      });
      if (anyDone && ex.feel && ex.feel !== 'clean') {
        exoFeelMap[ex.exerciseId] = ex.feel;
      }
      if (anyDone && ex.perSide && ex.sym) {
        exoSymMap[ex.exerciseId] = ex.sym;
      }
    });

    if (setsToSave.length === 0) {
      showToast('Validez au moins une série avant d’enregistrer.');
      return;
    }

    const didAnyOption = activeWorkout.exercises.some(
      (ex) => ex.priority === 'Option' && ex.sets.some((s) => s.done && !s.warmup)
    );
    const metaPayload = {
      plan: activeWorkout.planKey,
      sauna: activeWorkout.planKey === 'M' ? false : finishModalState.sauna,
      options: didAnyOption,
      text: $('finishNotesInput').value.trim(),
      updatedAt: Date.now()
    };
    if (Object.keys(cardioBpmMap).length > 0) {
      metaPayload.cardioBpm = cardioBpmMap;
    }
    if (Object.keys(exoFeelMap).length > 0) {
      metaPayload.exoFeel = exoFeelMap;
    }
    if (Object.keys(exoSymMap).length > 0) {
      metaPayload.exoSym = exoSymMap;
    }

    const newSession = {
      id: activeWorkout.id,
      name: activeWorkout.name,
      started_at: toIsoUtc(activeWorkout.started_at),
      ended_at: endedAt,
      duration_seconds: durationSeconds,
      notes: JSON.stringify(metaPayload),
      created_at: endedAt
    };

    let planChanged = false;
    activeWorkout.exercises.forEach((wEx) => {
      const planList = plans[activeWorkout.planKey]?.exercises || [];
      const pEx = planList.find((e) => e.id === (wEx.planExerciseId || wEx.exerciseId))
        || planList.find((e) => Array.isArray(e.variants) && e.variants.some((v) => v.id === wEx.exerciseId));
      if (!pEx) return;
      if (Array.isArray(pEx.variants)) {
        const pv = pEx.variants.find((v) => v.id === wEx.exerciseId);
        if (pv && pv.note !== wEx.note) {
          pv.note = wEx.note;
          planChanged = true;
        }
      }
      if (pEx.id === wEx.exerciseId && pEx.note !== wEx.note) {
        pEx.note = wEx.note;
        planChanged = true;
      }
    });

    const finishedPlan = activeWorkout.planKey;
    sessions.unshift(newSession);
    allSets.push(...setsToSave);
    if (!pendingUpserts.includes(newSession.id)) pendingUpserts.push(newSession.id);
    activeWorkout = null;
    saveActiveWorkout();
    clearInterval(workoutClockInterval);
    stopRestTimer();
    stopTimedSet();
    if (bleHr.getState().targetContext?.mode === 'workout') bleHr.disconnect();
    releaseWakeLock();
    const localSavedOk = saveLocalCache();

    statsScope = finishedPlan === 'M' ? 'M' : 'gym';
    $('modalFinish').classList.add('hidden');
    switchTab('stats');

    const ok = await pushSessionToCloud(newSession, setsToSave);
    if (ok) {
      pendingUpserts = pendingUpserts.filter((id) => id !== newSession.id);
      saveLocalCache();
    }
    if (planChanged) await pushPlanConfigToCloud();
    if (localSavedOk && ok) {
      showToast('Séance enregistrée et synchronisée D1');
    } else if (localSavedOk && !ok) {
      showToast('Séance enregistrée localement (synchro D1 en attente)');
    } else if (!localSavedOk && ok) {
      showToast('☁️ Synchronisée D1 — mais stockage local saturé !');
    } else {
      showStorageQuotaWarning('🛑 ÉCHEC sauvegarde locale (quota plein) + hors-ligne : cliquez sur « Exporter JSON » sans fermer l’app !');
      showToast('🛑 Stockage saturé & hors-ligne — exportez votre JSON !');
    }
  }

  /* ═══════════════════════════════════════════════
     6. PROGRAMME EDITOR (PLAN A / B / MAISON)
     ═══════════════════════════════════════════════ */
  function renderPlanView() {
    document.querySelectorAll('[data-plan-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.planTab === currentPlanTab);
    });

    const plan = plans[currentPlanTab];
    if (!plan) return;

    $('planMetaCard').innerHTML = `
      <div class="og-label-sm">Échauffement (${escapeHtml(plan.shortName)})</div>
      <p class="og-muted" style="margin:4px 0 0;font-size:12.5px;">${escapeHtml(plan.warmup)}</p>
    `;

    const list = $('planExercisesList');
    if (!plan.exercises.length) {
      list.innerHTML = `<div class="og-card"><p class="og-muted">Aucun exercice dans cette séance.</p></div>`;
      return;
    }

    list.innerHTML = plan.exercises.map((ex, idx) => `
      <article class="og-card">
        <div class="flex-between" style="align-items:flex-start;">
          <div style="min-width:0;">
            <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:4px;">
              <span class="og-badge og-badge-accent">${escapeHtml(ex.block || 'BLOC')}</span>
              <span class="og-badge chain-${escapeHtml(ex.chain)}">${escapeHtml(CHAIN_LABELS[ex.chain] || ex.chain)}</span>
              <span class="og-badge">${escapeHtml(ex.priority)}</span>
              ${ex.isAssisted ? '<span class="og-badge">Contrepoids</span>' : ''}
              ${ex.isBand ? '<span class="og-badge">Élastique</span>' : ''}
              ${ex.isBodyweight ? '<span class="og-badge">Poids du corps</span>' : ''}
              ${ex.isMinutes ? '<span class="og-badge">Durée (min)</span>' : ''}
              ${ex.hasWeight ? '<span class="og-badge">Charge + durée</span>' : ''}
              ${ex.rotatedFromLabel ? `<span class="og-badge og-badge-alt" title="Variante pré-sélectionnée en rotation automatique">🔄 Rotation (préc. ${escapeHtml(ex.rotatedFromLabel)})</span>` : ''}
        ${ex.altPair ? `<span class="og-badge og-badge-alt">${escapeHtml(ex.altPair.label)}</span>` : ''}
              ${Array.isArray(ex.variants) && ex.variants.length > 1 ? `<span class="og-badge ${ex.autoRotateVariants ? 'og-badge-alt' : ''}">${ex.autoRotateVariants ? '🔄 ' : ''}${ex.variants.length} variantes : ${escapeHtml(ex.variants.map((v) => v.label).join(' · '))}</span>` : ''}
            </div>
            <div style="font-size:15px;font-weight:700;">${escapeHtml(ex.name)}</div>
            <div class="og-label-sm" style="margin-top:3px;">
              ${escapeHtml(formatTargetRange(ex))}${Number(ex.restSec) > 0 ? ` • Repos ${escapeHtml(formatRest(ex.restSec))}` : ''} • ${escapeHtml(ex.note || 'Sans note')}
            </div>
          </div>
          <div class="flex-row" style="gap:4px;flex-shrink:0;">
            <button type="button" class="og-btn og-btn-xs" data-move-exo="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Monter">↑</button>
            <button type="button" class="og-btn og-btn-xs" data-move-exo="${idx}:1" ${idx === plan.exercises.length - 1 ? 'disabled' : ''} title="Descendre">↓</button>
          </div>
        </div>
        <div class="flex-row" style="margin-top:10px;justify-content:flex-end;">
          <button type="button" class="og-btn og-btn-xs" data-edit-exo="${idx}">Modifier</button>
          <button type="button" class="og-btn og-btn-xs og-btn-danger" data-delete-exo="${idx}">Supprimer</button>
        </div>
      </article>
    `).join('');
  }

  function populatePresetSelect(selectEl, placeholderText) {
    if (!selectEl) return;
    const catalog = getLibraryCatalog(plans);
    const libItems = catalog.filter((c) => c.source === 'Bibliothèque');
    const planItems = catalog.filter((c) => c.source !== 'Bibliothèque');
    selectEl.innerHTML = `
      <option value="">${escapeHtml(placeholderText)}</option>
      <optgroup label="Bibliothèque d’exercices">
        ${libItems.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
      </optgroup>
      <optgroup label="Exercices du programme A / B / Maison">
        ${planItems.map((c) => `<option value="${escapeHtml(c.id)}">[${escapeHtml(c.source)}] ${escapeHtml(c.name)}</option>`).join('')}
      </optgroup>
    `;
  }

  function renderEditVariantsList() {
    const wrap = $('editExoVariantsList');
    if (!wrap) return;
    if (!editingVariants.length) {
      wrap.innerHTML = `<div class="og-label-sm">Aucune variante (un seul suivi de charge pour cet exercice).</div>`;
      return;
    }
    wrap.innerHTML = editingVariants.map((v, idx) => `
      <div class="variant-edit-row" data-var-idx="${idx}">
        <input type="text" class="og-input" data-var-field="label" value="${escapeHtml(v.label || '')}" placeholder="Bouton (ex: Flat)" style="font-size:12px;padding:6px 8px;">
        <input type="text" class="og-input" data-var-field="name" value="${escapeHtml(v.name || '')}" placeholder="Nom complet" style="font-size:12px;padding:6px 8px;">
        <button type="button" class="og-btn og-btn-xs og-btn-danger" data-remove-variant="${idx}" ${idx === 0 ? 'disabled title="Variante principale"' : 'title="Supprimer"'}>×</button>
        <input type="text" class="og-input variant-edit-note" data-var-field="note" value="${escapeHtml(v.note || '')}" placeholder="Réglage machine (ex: Siège : 3)" style="font-size:12px;padding:5px 8px;">
      </div>
    `).join('');
  }

  function openEditExoModal(indexOrNull) {
    const isNew = indexOrNull === null || indexOrNull === undefined;
    const plan = plans[currentPlanTab];
    const ex = isNew
      ? {
          id: generateUid(currentPlanTab.toLowerCase() + '_exo'),
          name: '',
          block: 'BLOC',
          stage: 'ÉTAPE 1 — SALLE MACHINES',
          priority: 'Socle',
          chain: 'poussee',
          sets: 3, repMin: 10, repMax: 12, restSec: 90,
          isAssisted: false, isTimed: false, isMinutes: false, perSide: false, isBand: false, hasWeight: false, isBodyweight: false,
          cue: '', note: '',
          variants: null
        }
      : plan.exercises[indexOrNull];

    $('editExoPresetGroup').classList.toggle('hidden', !isNew);
    if (isNew) populatePresetSelect($('editExoPreset'), '— Choisir un exercice ou saisir librement —');

    $('modalEditExoTitle').textContent = isNew ? `Ajouter à ${plan.shortName}` : `Modifier — ${ex.name}`;
    $('editExoId').value = isNew ? '__NEW__' + ex.id : ex.id;
    $('editExoPlan').value = currentPlanTab;
    $('editExoName').value = ex.name;
    $('editExoBlock').value = ex.block || '';
    $('editExoPriority').value = ex.priority || 'Socle';
    $('editExoStage').value = ex.stage || '';
    $('editExoChain').value = ex.chain || 'poussee';
    $('editExoSets').value = ex.sets || 3;
    $('editExoRepMin').value = ex.repMin || 10;
    $('editExoRepMax').value = ex.repMax || 12;
    $('editExoRest').value = ex.restSec ?? 90;
    $('editExoAssisted').checked = Boolean(ex.isAssisted);
    $('editExoTimed').checked = Boolean(ex.isTimed);
    $('editExoMinutes').checked = Boolean(ex.isMinutes);
    $('editExoPerSide').checked = Boolean(ex.perSide);
    $('editExoBand').checked = Boolean(ex.isBand);
    $('editExoHasWeight').checked = Boolean(ex.hasWeight);
    $('editExoBodyweight').checked = Boolean(ex.isBodyweight);
    $('editExoCue').value = ex.cue || '';
    $('editExoNote').value = ex.note || '';

    editingVariants = Array.isArray(ex.variants) && ex.variants.length > 0
      ? JSON.parse(JSON.stringify(ex.variants))
      : [];
    renderEditVariantsList();

    $('modalEditExo').classList.remove('hidden');
  }

  function openAdHocModal() {
    if (!activeWorkout) return;
    populatePresetSelect($('adHocPreset'), '— Saisie libre ou choisir un exercice —');
    $('adHocName').value = '';
    $('adHocChain').value = 'bras';
    $('adHocRest').value = 60;
    $('adHocSets').value = 3;
    $('adHocRepMin').value = 10;
    $('adHocRepMax').value = 12;
    $('modalAddAdHoc').classList.remove('hidden');
  }

  /* ═══════════════════════════════════════════════
     7. STATISTICS VIEW (SCOPED: SALLE A/B | MAISON | TOUT)
     ═══════════════════════════════════════════════ */
  function matchesScope(planKey) {
    if (statsScope === 'gym') return planKey === 'A' || planKey === 'B';
    if (statsScope === 'M') return planKey === 'M';
    return true;
  }

  function renderStatsView() {
    document.querySelectorAll('#statsSubTabBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.statsSub === statsSubTab);
    });
    $('statsSubOverview')?.classList.toggle('hidden', statsSubTab !== 'overview');
    $('statsSubCharges')?.classList.toggle('hidden', statsSubTab !== 'charges');
    $('statsSubLongevity')?.classList.toggle('hidden', statsSubTab !== 'longevity');
    $('statsPeriodBar')?.classList.toggle('hidden', statsSubTab === 'charges');

    document.querySelectorAll('#statsScopeBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.scope === statsScope);
    });
    document.querySelectorAll('#statsPeriodBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.period === statsPeriod);
    });

    const cutoff = getPeriodCutoff(statsPeriod);
    const filteredSessions = sessions.filter((s) => {
      if (cutoff && new Date(s.started_at) < cutoff) return false;
      return matchesScope(parseSessionMeta(s).plan);
    });

    const scopeLabels = { gym: 'Salle (A/B)', M: 'Maison', all: 'Tout' };
    const periodLabels = {
      week: 'Semaine en cours',
      month: 'Mois en cours',
      year: 'Année en cours',
      all: 'Tout l’historique'
    };
    $('statsPeriodCaption').textContent = statsSubTab === 'charges'
      ? `${scopeLabels[statsScope] || ''} • Historique complet`
      : `${scopeLabels[statsScope] || ''} • ${periodLabels[statsPeriod] || ''}`;

    const filteredIds = new Set(filteredSessions.map((s) => s.id));
    const filteredSets = allSets.filter((st) => filteredIds.has(st.session_id) && !st.is_warmup);

    let countA = 0, countB = 0, countM = 0, saunaCount = 0, totalDuration = 0, totalVolume = 0;
    const chainSets = { poussee: 0, tirage: 0, jambes: 0, bras: 0, epaules: 0, gainage: 0, cardio: 0 };

    filteredSessions.forEach((s) => {
      const meta = parseSessionMeta(s);
      if (meta.plan === 'A') countA++;
      else if (meta.plan === 'B') countB++;
      else if (meta.plan === 'M') countM++;
      if (meta.sauna && meta.plan !== 'M') saunaCount++;
      totalDuration += Number(s.duration_seconds) || 0;
    });

    let posteriorPullSets = 0;
    filteredSets.forEach((st) => {
      const ex = findPlanExercise(plans, st.exercise_id);
      totalVolume += getSetTonnage(st, ex);
      if (ex?.noProgress) return; // Exclude passive stretches/decompression from muscular balance radar & ratio
      const c = ex?.chain || 'poussee';
      if (chainSets[c] !== undefined) chainSets[c]++;
      if (c === 'tirage' || st.exercise_id === 'a_face_pull' || st.exercise_id === 'b_reverse_pec') {
        posteriorPullSets++;
      }
    });

    const avgMin = filteredSessions.length ? Math.round(totalDuration / filteredSessions.length / 60) : 0;
    const volStr = totalVolume >= 1000
      ? (totalVolume / 1000).toFixed(1).replace('.', ',') + ' t'
      : Math.round(totalVolume) + ' kg';

    let sessionsSub = '';
    if (statsScope === 'gym') sessionsSub = `${countA} A • ${countB} B${saunaCount ? ` • ${saunaCount} sauna` : ''}`;
    else if (statsScope === 'M') sessionsSub = `${countM} séance(s) Maison`;
    else sessionsSub = `${countA} A • ${countB} B • ${countM} Maison${saunaCount ? ` • ${saunaCount} sauna` : ''}`;

    $('statsKpiGrid').innerHTML = `
      <div class="kpi-tile">
        <div class="og-label-sm">Séances</div>
        <div class="kpi-val">${filteredSessions.length}</div>
        <div class="kpi-sub">${sessionsSub}</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Tonnage cumulé</div>
        <div class="kpi-val">${statsScope === 'M' && totalVolume === 0 ? '—' : volStr}</div>
        <div class="kpi-sub">${filteredSets.length} séries validées</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Durée moyenne</div>
        <div class="kpi-val">${avgMin} min</div>
        <div class="kpi-sub">Total : ${Math.round(totalDuration / 60)} min</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Volume total temps</div>
        <div class="kpi-val">${(totalDuration / 3600).toFixed(1).replace('.', ',')} h</div>
        <div class="kpi-sub">Sous tension &amp; repos</div>
      </div>
    `;

    const pull = posteriorPullSets;
    const push = chainSets.poussee;
    const ratioBadge = $('pullPushBadge');
    if (statsScope === 'M') {
      ratioBadge.classList.add('hidden');
    } else {
      ratioBadge.classList.remove('hidden');
      const ratio = push > 0 ? (pull / push).toFixed(2).replace('.', ',') : (pull > 0 ? '∞' : '—');
      ratioBadge.textContent = `Ratio Post./Poussée : ${ratio}`;
      ratioBadge.className = 'og-badge ' + (push > 0 && pull / push >= 1.2 ? 'og-badge-ok' : 'og-badge-warn');
    }

    const maxChain = Math.max(1, ...Object.values(chainSets));
    renderMuscleRadar(chainSets);
    $('statsChainBars').innerHTML = Object.keys(CHAIN_LABELS).map((c) => {
      const val = chainSets[c] || 0;
      const pct = Math.round((val / maxChain) * 100);
      return `
        <div class="sbar-row">
          <div class="sbar-l">${escapeHtml(CHAIN_LABELS[c])}</div>
          <div class="sbar-t"><div class="sbar-f" style="width:${pct}%;"></div></div>
          <div class="sbar-v">${val} sér.</div>
        </div>
      `;
    }).join('');

    renderWeeklyGoalsCard();
    renderMonthlySummaryCard();
    renderOverviewTimeSeries();
    renderDistributionAndWeekdays(countA, countB, countM);

    const allExos = getAllConfiguredExercises(plans, allSets, { deduplicateAliases: true, scope: statsScope });
    const select = $('statsExoSelect');
    if (!allExos.some((e) => e.id === selectedStatsExoId) && allExos.length) {
      selectedStatsExoId = allExos[0].id;
    }
    select.innerHTML = allExos.map((e) =>
      `<option value="${escapeHtml(e.id)}" ${e.id === selectedStatsExoId ? 'selected' : ''}>[${escapeHtml(e.plan || '?')}] ${escapeHtml(e.name)}</option>`
    ).join('');

    renderExerciseProgression(selectedStatsExoId);
    renderPrSummaryTable(allExos);
    renderPerformanceTestsCard();
    renderLongevityCard();
    renderSymmetryCard();
    renderAnatomyCard();
    renderHeatmap();
  }

  function renderAnatomyCard() {
    const svgWrap = $('statsAnatomySvgWrap');
    const legendEl = $('statsAnatomyLegend');
    const jointsEl = $('statsAnatomyJoints');
    const infoEl = $('statsAnatomyInfo');
    if (!svgWrap) return;

    document.querySelectorAll('#anatomyModeBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.amode === anatomyMode);
    });

    const data = computeAnatomyMapData(sessions, allSets, plans, { period: statsPeriod, scope: statsScope });
    svgWrap.innerHTML = buildAnatomyBodySvg(data, anatomyMode, selectedAnatomyRegion);

    if (legendEl) {
      if (anatomyMode === 'freshness') {
        legendEl.innerHTML = `
          <span class="legend-item"><span class="legend-dot" style="background:rgba(239,68,68,0.82);"></span>Sollicité (&lt; 24 h)</span>
          <span class="legend-item"><span class="legend-dot" style="background:rgba(245,158,11,0.78);"></span>En récup. (24–48 h)</span>
          <span class="legend-item"><span class="legend-dot" style="background:rgba(16,185,129,0.58);"></span>Frais (&gt; 48 h)</span>
        `;
      } else {
        legendEl.innerHTML = `
          <span class="legend-item"><span class="legend-dot" style="background:var(--surface-2);border:1px solid var(--border-strong);"></span>0 sér.</span>
          <span class="legend-item"><span class="legend-dot" style="background:color-mix(in srgb, var(--accent) 32%, var(--surface-2));"></span>Faible</span>
          <span class="legend-item"><span class="legend-dot" style="background:color-mix(in srgb, var(--accent) 62%, var(--surface-2));"></span>Modéré</span>
          <span class="legend-item"><span class="legend-dot" style="background:var(--accent);"></span>Dominant</span>
        `;
      }
    }

    if (jointsEl && data.joints) {
      const renderChip = (j) => {
        const icon = (j.status === 'danger' || j.status === 'fatigued') ? '🔴' : (j.status === 'recovering' ? '🟠' : '🟢');
        return `
          <div class="anatomy-joint-chip ${j.status}">
            <div style="font-weight:800;">${icon} ${escapeHtml(j.label)}</div>
            <div class="og-label-sm" style="margin-top:2px;">${escapeHtml(j.detail)}</div>
          </div>
        `;
      };
      jointsEl.innerHTML = renderChip(data.joints.rightShoulder) + renderChip(data.joints.l5s1);
    }

    if (infoEl) {
      const reg = selectedAnatomyRegion ? data.byId[selectedAnatomyRegion] : null;
      if (!reg) {
        infoEl.classList.add('hidden');
      } else {
        const lastTxt = reg.lastHours === null
          ? 'Non sollicité ces 10 derniers jours'
          : (reg.lastHours < 24 ? `Sollicité il y a ${Math.max(1, Math.round(reg.lastHours))} h` : `Sollicité il y a ${Math.round(reg.lastHours / 24)} j`);
        const freshLabel = reg.freshness === 'fatigued' ? 'Fatigué' : (reg.freshness === 'recovering' ? 'En récup.' : 'Frais');
        const freshBadgeCls = reg.freshness === 'fatigued' ? 'og-badge-warn' : (reg.freshness === 'recovering' ? 'og-badge-accent' : 'og-badge-ok');
        infoEl.classList.remove('hidden');
        infoEl.innerHTML = `
          <div>
            <strong>${escapeHtml(reg.label)}</strong>
            <span class="og-badge ${freshBadgeCls}" style="margin-left:6px;font-size:10px;padding:1px 6px;">${freshLabel}</span>
          </div>
          <div class="og-label-sm tabular">${String(reg.volumeSets).replace('.', ',')} sér. éq. • ${escapeHtml(lastTxt)}</div>
        `;
      }
    }
  }

  function renderPerformanceTestsCard() {
    const bodyEl = $('statsPerfTestsBody');
    const subEl = $('statsPerfTestsSub');
    if (!bodyEl) return;
    const summary = computePerformanceTestsSummary(sessions, allSets);
    if (subEl) {
      subEl.textContent = summary.testedCount > 0
        ? `${summary.testedCount}/${summary.totalCount} testés • ${summary.goldCount} palier${summary.goldCount > 1 ? 's' : ''} Or • Touchez un test pour sa courbe`
        : '1 test max zappable par séance Maison • Touchez un test pour sa courbe';
    }
    bodyEl.innerHTML = buildPerformanceTestsHtml(summary);
  }

  function renderLongevityCard() {
    const bodyEl = $('statsLongevityBody');
    const subEl = $('statsLongevitySub');
    if (!bodyEl) return;

    const latest = longevityTests.length ? longevityTests[longevityTests.length - 1] : null;
    const snap = evaluateLongevitySnapshot(latest, bodyweightKg);

    if (subEl) {
      subEl.textContent = snap.date
        ? `Dernier bilan : ${formatDateFr(snap.date)} • ${snap.greenCount}/${snap.totalCount} cibles atteintes (PDC ${bodyweightKg} kg)`
        : `Bilan trimestriel (PDC ${bodyweightKg} kg) — 6 marqueurs de longévité`;
    }

    bodyEl.innerHTML = `
      <div class="longevity-grid">
        ${snap.items.map((it) => {
          const lvlCls = it.level === 'gold' ? 'lvl-gold' : (it.level === 'green' ? 'lvl-green' : '');
          const icon = it.level === 'gold' ? '🏆 ' : (it.level === 'green' ? '✓ ' : '');
          const valStr = it.value !== null ? `${String(it.value).replace('.', ',')} ${it.unit}` : '—';
          return `
            <div class="longevity-tile ${lvlCls}">
              <div class="og-label-sm">${escapeHtml(it.pillar)}</div>
              <div style="font-size:12px;font-weight:700;margin-top:1px;">${escapeHtml(it.title)}</div>
              <div class="longevity-val">${icon}${escapeHtml(valStr)}</div>
              <div class="og-label-sm" style="margin-top:2px;font-size:10px;">${escapeHtml(it.targetText)}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderSymmetryCard() {
    const bodyEl = $('statsSymmetryBody');
    const badgeEl = $('statsSymmetryBadge');
    if (!bodyEl) return;

    const sym = computeSymmetrySummary(sessions, plans, 90);
    if (badgeEl) {
      if (sym.totalTagged === 0) {
        badgeEl.textContent = 'Aucune donnée';
        badgeEl.className = 'og-badge';
      } else {
        badgeEl.textContent = `${sym.balancedPct} % équilibré`;
        badgeEl.className = 'og-badge ' + (sym.balancedPct >= 75 ? 'og-badge-ok' : 'og-badge-warn');
      }
    }

    if (sym.totalTagged === 0) {
      bodyEl.innerHTML = `<div class="og-muted" style="font-size:12px;">Touchez la pastille <strong>⇄ G = D</strong> sur vos exercices unilatéraux en séance pour suivre les asymétries Gauche/Droite.</div>`;
      return;
    }

    bodyEl.innerHTML = sym.exercises.slice(0, 6).map((item) => {
      const statusBadge = item.latest === 'r_weak'
        ? '<span class="og-badge og-badge-warn">Droite &lt; Gauche</span>'
        : (item.latest === 'l_weak'
            ? '<span class="og-badge og-badge-warn">Gauche &lt; Droite</span>'
            : '<span class="og-badge og-badge-ok">✓ Équilibré</span>');
      return `
        <div class="sym-row">
          <div style="min-width:0;">
            <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.name)}</div>
            <div class="og-label-sm">${item.eq}× G=D • ${item.r_weak}× D&lt;G • ${item.l_weak}× G&lt;D</div>
          </div>
          ${statusBadge}
        </div>
      `;
    }).join('');
  }

  function openCardioLibreModal() {
    const presetsEl = $('cardioLibrePresets');
    if (presetsEl) {
      presetsEl.innerHTML = CARDIO_LIBRE_CATALOG.map((c) => `
        <button type="button" class="cardio-preset-btn ${c.id === selectedCardioLibreId ? 'active' : ''}" data-cardio-preset="${escapeHtml(c.id)}">
          ${escapeHtml(c.label)}
        </button>
      `).join('');
    }
    const cur = CARDIO_LIBRE_CATALOG.find((c) => c.id === selectedCardioLibreId) || CARDIO_LIBRE_CATALOG[0];
    if ($('cardioLibreCue')) $('cardioLibreCue').textContent = cur.cue;
    if ($('cardioVo2ActionWrap')) $('cardioVo2ActionWrap').classList.toggle('hidden', cur.mode !== 'z5');
    if ($('cardioLibreMin')) $('cardioLibreMin').value = String(cur.defaultMin);
    if ($('cardioLibreWatts')) $('cardioLibreWatts').value = '';
    if ($('cardioLibreBpm')) $('cardioLibreBpm').value = '';
    if ($('cardioLibreNote')) $('cardioLibreNote').value = '';
    updateBleUiStatus();
    $('modalCardioLibre')?.classList.remove('hidden');
  }

  async function saveCardioLibreSession() {
    const bleSt = bleHr.getState();
    const cur = CARDIO_LIBRE_CATALOG.find((c) => c.id === selectedCardioLibreId) || CARDIO_LIBRE_CATALOG[0];
    const mins = Math.max(5, parseInt($('cardioLibreMin')?.value, 10) || cur.defaultMin);
    const watts = Math.max(0, parseInt($('cardioLibreWatts')?.value, 10) || 0);
    const bpmInputVal = Math.max(0, parseInt($('cardioLibreBpm')?.value, 10) || 0);
    const bpm = bpmInputVal || (bleSt.targetContext?.mode === 'cardioLibre' ? bleSt.metrics.avgBpm : 0);
    const noteText = ($('cardioLibreNote')?.value || '').trim();
    if (bleSt.targetContext?.mode === 'cardioLibre') bleHr.disconnect();

    const nowIso = new Date().toISOString();
    const sessId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const metaPayload = {
      plan: 'C',
      sauna: false,
      options: false,
      text: noteText,
      updatedAt: Date.now()
    };
    if (bpm > 0) metaPayload.cardioBpm = { [`${cur.id}:1`]: bpm };

    const newSess = normalizeSessionRecord({
      id: sessId,
      name: cur.name,
      started_at: new Date(Date.now() - mins * 60000).toISOString(),
      ended_at: nowIso,
      duration_seconds: mins * 60,
      notes: JSON.stringify(metaPayload),
      created_at: nowIso
    });
    const newSet = normalizeSetRecord({
      id: generateUid('set'),
      session_id: sessId,
      exercise_id: cur.id,
      set_number: 1,
      weight_kg: watts,
      reps: mins,
      is_failure: 0,
      is_warmup: 0,
      created_at: nowIso
    });

    sessions.unshift(newSess);
    allSets.push(newSet);
    if (!pendingUpserts.includes(sessId)) pendingUpserts.push(sessId);
    normalizeStoreRecords();
    saveLocalCache(true);

    $('modalCardioLibre')?.classList.add('hidden');
    renderAll();

    const ok = await pushSessionToCloud(newSess, [newSet]);
    if (ok) {
      pendingUpserts = pendingUpserts.filter((id) => id !== sessId);
      saveLocalCache(false);
    }
    showToast(ok ? `❤️ ${cur.name} enregistré (${mins} min)` : `❤️ ${cur.name} enregistré localement`);
  }

  function openLongevityModal() {
    const wrap = $('longevityFormFields');
    if (!wrap) return;
    const latestVals = longevityTests.length ? (longevityTests[longevityTests.length - 1].values || {}) : {};
    wrap.innerHTML = LONGEVITY_TESTS_CATALOG.map((t) => `
      <div class="field-group" style="margin-bottom:9px;">
        <label class="field-label" for="long_${escapeHtml(t.id)}">${escapeHtml(t.title)} (${escapeHtml(t.unit)})</label>
        <input type="number" step="0.5" min="0" id="long_${escapeHtml(t.id)}" data-long-id="${escapeHtml(t.id)}" class="og-input tabular"
          value="${latestVals[t.id] !== undefined && latestVals[t.id] !== null ? escapeHtml(latestVals[t.id]) : ''}"
          placeholder="${escapeHtml(t.targetText)}">
        <div class="og-label-sm" style="margin-top:2px;font-size:10.5px;">${escapeHtml(t.hint)}</div>
      </div>
    `).join('');
    $('modalLongevityTest')?.classList.remove('hidden');
  }

  async function saveLongevityTest() {
    const values = {};
    let filled = 0;
    LONGEVITY_TESTS_CATALOG.forEach((t) => {
      const el = $('long_' + t.id);
      if (el && el.value.trim() !== '') {
        const num = parseFloat(el.value);
        if (!Number.isNaN(num) && num >= 0) {
          values[t.id] = num;
          filled++;
        }
      }
    });
    if (filled === 0) {
      showToast('Renseignez au moins un test avant d’enregistrer.');
      return;
    }
    longevityTests.push({
      id: generateUid('long'),
      date: new Date().toISOString(),
      bodyweightKg,
      values
    });
    longevityTests = longevityTests.slice(-60);
    saveLocalCache(true);
    $('modalLongevityTest')?.classList.add('hidden');
    renderLongevityCard();
    await pushPlanConfigToCloud();
    showToast('🌿 Bilan Longévité enregistré et synchronisé');
  }

  function formatCompactTonnage(kg) {
    const val = Math.round(Number(kg) || 0);
    if (val >= 1000) return (val / 1000).toFixed(1).replace('.', ',') + ' t';
    return val.toLocaleString('fr-FR') + ' kg';
  }

  function renderWeeklyGoalsCard() {
    const ringsEl = $('statsWeeklyRings');
    const lifeEl = $('statsLifetimeBar');
    const streakBadge = $('statsStreakBadge');
    if (!ringsEl || !lifeEl) return;

    const g = computeWeeklyGoals(sessions, allSets, plans);
    if (streakBadge) {
      streakBadge.textContent = g.streakWeeks > 0 ? `🔥 ${g.streakWeeks} sem. de suite` : 'Nouvelle semaine';
      streakBadge.className = 'og-badge ' + (g.streakWeeks > 0 ? 'og-badge-ok' : 'og-badge-accent');
    }

    const gymFloorOk = g.gymCount >= g.gymFloor;
    const gymDone = g.gymCount >= g.gymTarget;
    const maisonFloorOk = g.maisonCount >= g.maisonFloor;
    const maisonDone = g.maisonCount >= g.maisonTarget;
    const cardioDone = g.cardioQualified;

    ringsEl.innerHTML = [
      buildRingTileHtml(
        '🏋️ Salle A/B',
        gymFloorOk ? '✓ Plancher (1–2×)' : 'cible 1–2 / sem.',
        `${g.gymCount}/${g.gymTarget}`,
        g.gymCount / g.gymTarget,
        gymFloorOk ? 'var(--ok)' : 'var(--accent)',
        gymDone
      ),
      buildRingTileHtml(
        '🏠 Maison',
        maisonFloorOk ? '✓ Plancher (1–2×)' : 'cible 1–2 / sem.',
        `${g.maisonCount}/${g.maisonTarget}`,
        g.maisonCount / g.maisonTarget,
        maisonFloorOk ? 'var(--ok)' : '#a855f7',
        maisonDone
      ),
      buildRingTileHtml(
        '❤️ Cardio Z2',
        'cible 10–15 min',
        `${g.cardioMinutes}m`,
        g.cardioMinutes / (cardioDone ? g.cardioFloor : g.cardioTarget),
        cardioDone ? 'var(--ok)' : '#f97316',
        cardioDone
      )
    ].join('');

    const totalH = (g.totalDurationSec / 3600).toFixed(1).replace('.', ',');
    lifeEl.innerHTML = `
      <span>🏆 Total : <strong>${g.totalSessions}</strong> séance${g.totalSessions > 1 ? 's' : ''}</span>
      <span>🏋️ <strong>${escapeHtml(formatCompactTonnage(g.totalTonnageKg))}</strong></span>
      <span>⏱️ <strong>${totalH} h</strong></span>
    `;
  }

  function getSelectedMonthlyReport() {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth() + statsMonthOffset, 1);
    return computeMonthlyReport(sessions, allSets, plans, target.getFullYear(), target.getMonth(), now);
  }

  function renderMonthlySummaryCard() {
    const bodyEl = $('statsMonthlyBody');
    const titleEl = $('statsMonthlyTitle');
    const badgeEl = $('statsMonthlyBadge');
    const prevBtn = $('btnMonthlyPrev');
    const nextBtn = $('btnMonthlyNext');
    if (!bodyEl) return;

    const rep = getSelectedMonthlyReport();
    const c = rep.current;
    if (titleEl) titleEl.textContent = `Bilan — ${rep.monthLabel}`;
    if (badgeEl) {
      badgeEl.textContent = rep.statusLabel;
      const cls = rep.statusTone === 'ok' ? 'og-badge-ok' : (rep.statusTone === 'warn' ? 'og-badge-warn' : 'og-badge-accent');
      badgeEl.className = `og-badge ${cls}`;
    }
    if (prevBtn) prevBtn.disabled = statsMonthOffset <= -12;
    if (nextBtn) nextBtn.disabled = statsMonthOffset >= 0;

    if (c.totalSessions === 0) {
      bodyEl.innerHTML = `
        <div class="og-muted" style="text-align:center;padding:12px 4px;font-size:12.5px;">
          Aucune séance enregistrée sur ${escapeHtml(rep.monthLabel)}.
        </div>
        <div class="monthly-tip-box">💡 ${escapeHtml(rep.tips[0] || '')}</div>
      `;
      return;
    }

    const sessDeltaStr = rep.deltas.sessions !== null
      ? ` (${rep.deltas.sessions >= 0 ? '+' : ''}${rep.deltas.sessions} vs mois préc.)`
      : '';
    const tonDeltaStr = rep.deltas.tonnagePct !== null
      ? ` (${rep.deltas.tonnagePct >= 0 ? '+' : ''}${rep.deltas.tonnagePct} %)`
      : '';
    const effSub = c.avgEfficiency
      ? `Efficience ${String(c.avgEfficiency).replace('.', ',')} W/bpm${rep.deltas.effPct !== null ? ` (${rep.deltas.effPct >= 0 ? '+' : ''}${rep.deltas.effPct}%)` : ''}`
      : `${c.cardioQualifyingSessions} session${c.cardioQualifyingSessions > 1 ? 's' : ''} ≥ 10 min`;
    const hoursStr = (c.durationSec / 3600).toFixed(1).replace('.', ',');

    const topProgHtml = rep.topProgressions.length > 0
      ? `
        <div class="monthly-section-title">Top progressions du mois</div>
        <div class="monthly-prog-list">
          ${rep.topProgressions.map((p) => `
            <button type="button" class="monthly-prog-row" data-monthly-exo="${escapeHtml(p.exerciseId)}">
              <span class="monthly-prog-name">${p.hadPr ? '🏆 ' : '↗ '}${escapeHtml(p.name)}</span>
              <span class="monthly-prog-val">${escapeHtml(p.fromLabel)} → ${escapeHtml(p.toLabel)} (+${p.deltaPct}%)</span>
            </button>
          `).join('')}
        </div>
      `
      : '';

    const healthChips = [];
    if (rep.painSummary.length > 0) {
      const names = rep.painSummary.map((p) => `${p.name}${p.count > 1 ? ` ×${p.count}` : ''}`).join(', ');
      healthChips.push(`<span class="og-badge og-badge-warn">⚠️ Gêne : ${escapeHtml(names)}</span>`);
    } else if (c.gymCount > 0) {
      healthChips.push('<span class="og-badge og-badge-ok">✓ Zéro gêne articulaire</span>');
    }
    if (rep.hardSummary.length > 0 && rep.painSummary.length === 0) {
      healthChips.push(`<span class="og-badge">⚡ ${rep.hardSummary.reduce((a, b) => a + b.count, 0)} exo(s) limite</span>`);
    }
    if (c.gymCount > 0) {
      healthChips.push(`<span class="og-badge">Sauna : ${c.saunaCount}/${c.gymCount}</span>`);
    }
    if (c.postPushRatio !== null) {
      const okRatio = c.postPushRatio >= 1.2;
      healthChips.push(`<span class="og-badge ${okRatio ? 'og-badge-ok' : 'og-badge-warn'}">Post./Poussée : ${String(c.postPushRatio).replace('.', ',')}</span>`);
    }

    bodyEl.innerHTML = `
      <div class="monthly-kpi-grid">
        <div class="kpi-tile">
          <div class="og-label-sm">Séances</div>
          <div class="kpi-val">${c.totalSessions}</div>
          <div class="kpi-sub">${c.countA} A • ${c.countB} B • ${c.countM} M${escapeHtml(sessDeltaStr)}</div>
        </div>
        <div class="kpi-tile">
          <div class="og-label-sm">Régularité</div>
          <div class="kpi-val">${c.activeWeeksCount} / ${rep.weeksInScope} sem.</div>
          <div class="kpi-sub">${c.gymCount} salle • ${c.countM} maison</div>
        </div>
        <div class="kpi-tile">
          <div class="og-label-sm">Cardio Z2</div>
          <div class="kpi-val">${c.cardioTotalMin} min</div>
          <div class="kpi-sub">${escapeHtml(effSub)}</div>
        </div>
        <div class="kpi-tile">
          <div class="og-label-sm">Records &amp; Volume</div>
          <div class="kpi-val">${c.prTotal > 0 ? `🏆 ${c.prTotal} PR` : `${hoursStr} h`}</div>
          <div class="kpi-sub">${c.tonnage > 0 ? `${escapeHtml(formatCompactTonnage(c.tonnage))}${escapeHtml(tonDeltaStr)} • ` : ''}${hoursStr} h</div>
        </div>
      </div>
      ${topProgHtml}
      ${healthChips.length ? `<div class="monthly-health-strip">${healthChips.join('')}</div>` : ''}
      ${rep.tips.length ? `<div class="monthly-tip-box">${rep.tips.map((t) => `<div>💡 ${escapeHtml(t)}</div>`).join('')}</div>` : ''}
    `;
  }

  function renderOverviewTimeSeries() {
    const chartEl = $('statsOverviewChart');
    const infoEl = $('statsOverviewPointInfo');
    const badgeEl = $('statsOverviewBadge');
    const legendEl = $('statsOverviewLegend');
    if (!chartEl) return;

    document.querySelectorAll('#statsOverviewGranBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.gran === statsOverviewGran);
    });
    document.querySelectorAll('#statsOverviewMetricBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.ometric === statsOverviewMetric);
    });

    const buckets = computeTimeSeriesBuckets(sessions, allSets, plans, {
      granularity: statsOverviewGran,
      scope: statsScope
    });

    const getMetricVal = (b) => {
      if (statsOverviewMetric === 'tonnage') return b.tonnage;
      if (statsOverviewMetric === 'duration') return b.durationMin;
      if (statsOverviewMetric === 'sets') return b.sets;
      return b.sessions;
    };

    const formatMetricVal = (v) => {
      if (statsOverviewMetric === 'tonnage') return formatCompactTonnage(v);
      if (statsOverviewMetric === 'duration') {
        if (v >= 120) return `${(v / 60).toFixed(1).replace('.', ',')} h`;
        return `${Math.round(v)} min`;
      }
      if (statsOverviewMetric === 'sets') return `${Math.round(v)} sér.`;
      return `${Math.round(v)} séa.`;
    };

    const formatAxisVal = (v) => {
      if (statsOverviewMetric === 'tonnage') {
        if (v >= 1000) return `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace('.', ',')}t`;
        return `${Math.round(v)}`;
      }
      if (statsOverviewMetric === 'duration' && v >= 120) {
        return `${(v / 60).toFixed(0)}h`;
      }
      return String(Math.round(v));
    };

    const values = buckets.map(getMetricVal);
    const maxVal = Math.max(0, ...values);
    const activeVals = values.filter((v) => v > 0);
    const avgVal = activeVals.length ? activeVals.reduce((a, b) => a + b, 0) / activeVals.length : 0;
    const peakIdx = maxVal > 0 ? values.lastIndexOf(maxVal) : -1;

    if (badgeEl) {
      const unitPeriod = statsOverviewGran === 'week' ? '/sem.' : (statsOverviewGran === 'month' ? '/mois' : '/an');
      if (!activeVals.length) {
        badgeEl.textContent = 'Aucune donnée';
      } else if (statsOverviewMetric === 'frequency') {
        badgeEl.textContent = `Moy. ${avgVal.toFixed(1).replace('.', ',')} ${unitPeriod}`;
      } else {
        badgeEl.textContent = `Moy. ${formatMetricVal(avgVal)}`;
      }
    }

    if (selectedOverviewIdx === null || selectedOverviewIdx >= buckets.length) {
      let lastNonZero = -1;
      for (let i = buckets.length - 1; i >= 0; i--) {
        if (values[i] > 0) { lastNonZero = i; break; }
      }
      selectedOverviewIdx = lastNonZero !== -1 ? lastNonZero : buckets.length - 1;
    }

    if (maxVal === 0) {
      if (infoEl) infoEl.classList.add('hidden');
      const hint = statsScope === 'M' && statsOverviewMetric === 'tonnage'
        ? 'Pas de tonnage en Maison — essayez Fréquence, Durée ou Séries.'
        : 'Aucune séance enregistrée sur cette vue pour le moment.';
      chartEl.innerHTML = `<div class="og-muted" style="text-align:center;padding:22px 8px;">${hint}</div>`;
      if (legendEl) legendEl.innerHTML = '';
      return;
    }

    const selB = buckets[selectedOverviewIdx];
    const selVal = values[selectedOverviewIdx];
    if (infoEl && selB) {
      const isPeak = selectedOverviewIdx === peakIdx && maxVal > 0;
      const breakdownParts = [];
      if (selB.countA) breakdownParts.push(`${selB.countA} A`);
      if (selB.countB) breakdownParts.push(`${selB.countB} B`);
      if (selB.countM) breakdownParts.push(`${selB.countM} Maison`);
      if (selB.tonnage > 0) breakdownParts.push(formatCompactTonnage(selB.tonnage));
      if (selB.durationMin > 0) breakdownParts.push(`${selB.durationMin} min`);
      if (selB.sets > 0) breakdownParts.push(`${selB.sets} sér.`);
      if (selB.cardioMin > 0) breakdownParts.push(`${selB.cardioMin}m cardio`);
      infoEl.classList.remove('hidden');
      infoEl.innerHTML = `
        <div>
          <strong>${escapeHtml(selB.detailLabel)}</strong>
          <span style="color:var(--accent);font-weight:800;margin-left:6px;" class="tabular">${escapeHtml(formatMetricVal(selVal))}</span>
          ${isPeak ? '<span class="og-badge og-badge-ok" style="margin-left:6px;font-size:10px;padding:1px 6px;">🏆 Pic</span>' : ''}
        </div>
        <div class="og-label-sm tabular">${escapeHtml(breakdownParts.join(' · ') || 'Repos')}</div>
      `;
    }

    const W = 380, H = 175, padL = 36, padR = 12, padT = 18, padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yMax = statsOverviewMetric === 'frequency'
      ? Math.max(2, Math.ceil(maxVal * 1.15))
      : maxVal * 1.15;
    const yOf = (v) => padT + plotH - (v / yMax) * plotH;

    const gridTicks = [0, 0.5, 1];
    const gridSvg = gridTicks.map((t) => {
      const val = yMax * t;
      const y = yOf(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${padL - 5}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--label)">${escapeHtml(formatAxisVal(val))}</text>
      `;
    }).join('');

    const avgLineSvg = activeVals.length >= 2 && avgVal > 0
      ? (() => {
          const ay = yOf(avgVal);
          return `
            <line x1="${padL}" y1="${ay.toFixed(1)}" x2="${W - padR}" y2="${ay.toFixed(1)}" stroke="var(--warn)" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.85" />
            <text x="${W - padR}" y="${(ay - 4).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--warn)">moy.</text>
          `;
        })()
      : '';

    const colW = plotW / buckets.length;
    const barW = Math.min(44, Math.max(12, colW * 0.62));

    const barsSvg = buckets.map((b, idx) => {
      const cx = padL + idx * colW + colW / 2;
      const bx = cx - barW / 2;
      const val = values[idx];
      const isSel = idx === selectedOverviewIdx;
      const isPeak = idx === peakIdx;

      let barContent = '';
      if (val > 0) {
        if (statsOverviewMetric === 'frequency') {
          const segments = [
            { count: b.countA, color: 'var(--accent)' },
            { count: b.countB, color: 'var(--ok)' },
            { count: b.countM, color: '#a855f7' },
            { count: b.countOther, color: 'var(--warn)' }
          ].filter((s) => s.count > 0);
          let acc = 0;
          segments.forEach((seg, sIdx) => {
            const yBot = yOf(acc);
            const yTop = yOf(acc + seg.count);
            const segH = Math.max(2, yBot - yTop);
            const rx = sIdx === segments.length - 1 ? 4 : 1;
            barContent += `<rect x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${segH.toFixed(1)}" rx="${rx}" fill="${seg.color}" opacity="${isSel ? '1' : '0.84'}" />`;
            acc += seg.count;
          });
        } else {
          const yTop = yOf(val);
          const barH = Math.max(3, padT + plotH - yTop);
          const fill = isPeak ? 'var(--ok)' : 'var(--accent)';
          barContent = `<rect x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="4" fill="${fill}" opacity="${isSel ? '1' : '0.82'}" />`;
        }
      } else {
        barContent = `<rect x="${bx.toFixed(1)}" y="${(padT + plotH - 2).toFixed(1)}" width="${barW.toFixed(1)}" height="2" rx="1" fill="var(--border-strong)" />`;
      }

      const selHighlight = isSel
        ? `<rect x="${(bx - 3).toFixed(1)}" y="${padT}" width="${(barW + 6).toFixed(1)}" height="${plotH}" rx="6" fill="var(--press-fill)" stroke="var(--border-strong)" stroke-width="1" />`
        : '';

      const topValLabel = (isSel || isPeak || buckets.length <= 5) && val > 0
        ? `<text x="${cx.toFixed(1)}" y="${Math.max(11, yOf(val) - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${isSel ? 'var(--text)' : 'var(--text-muted)'}">${escapeHtml(formatAxisVal(val))}</text>`
        : '';

      const showXLabel = buckets.length <= 12;
      const xLabel = showXLabel
        ? `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="${isSel ? '800' : '600'}" fill="${isSel ? 'var(--text)' : 'var(--label)'}">${escapeHtml(b.label)}</text>`
        : '';

      return `
        <g class="bar-hit-col" data-overview-bar="${idx}">
          ${selHighlight}
          ${barContent}
          ${topValLabel}
          ${xLabel}
          <rect x="${(padL + idx * colW).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH + padB}" fill="transparent" />
        </g>
      `;
    }).join('');

    chartEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
        ${gridSvg}
        ${barsSvg}
        ${avgLineSvg}
      </svg>
    `;

    if (legendEl) {
      if (statsOverviewMetric === 'frequency') {
        legendEl.innerHTML = `
          <span class="legend-item"><span class="legend-dot" style="background:var(--accent);"></span>Séance A</span>
          <span class="legend-item"><span class="legend-dot" style="background:var(--ok);"></span>Séance B</span>
          <span class="legend-item"><span class="legend-dot" style="background:#a855f7;"></span>Maison</span>
          ${activeVals.length >= 2 ? '<span class="legend-item"><span class="legend-dot" style="background:var(--warn);"></span>Moyenne</span>' : ''}
        `;
      } else {
        legendEl.innerHTML = `
          <span class="legend-item"><span class="legend-dot" style="background:var(--accent);"></span>Période</span>
          <span class="legend-item"><span class="legend-dot" style="background:var(--ok);"></span>Meilleure période</span>
          ${activeVals.length >= 2 ? '<span class="legend-item"><span class="legend-dot" style="background:var(--warn);"></span>Moyenne</span>' : ''}
        `;
      }
    }
  }

  function renderDistributionAndWeekdays(countA, countB, countM) {
    const donutWrap = $('statsDonutWrap');
    const weekdayWrap = $('statsWeekdayWrap');
    if (donutWrap) donutWrap.innerHTML = buildDonutHtml(countA, countB, countM);
    if (weekdayWrap) weekdayWrap.innerHTML = buildWeekdaysSvgHtml(computeWeekdayDistribution(sessions, statsScope));
  }

  function renderMuscleRadar(chainSets) {
    const wrap = $('statsChainRadar');
    if (!wrap) return;
    wrap.innerHTML = buildMuscleRadarSvg(chainSets);
  }

  function renderSelectedChartPointInfo(ex, points) {
    const box = $('statsChartPointInfo');
    if (!box) return;
    if (!points.length || selectedChartPointIdx === null || !points[selectedChartPointIdx]) {
      box.classList.add('hidden');
      return;
    }
    const p = points[selectedChartPointIdx];
    const setsDetail = p.rawSets.map((s) => {
      if (ex.isMinutes) {
        return formatCardioSummary(s.reps, s.weight_kg, s._bpm || 0);
      }
      if (ex.isTimed) {
        const w = Number(s.weight_kg) || 0;
        return ex.hasWeight && w > 0 ? `${w}kg×${s.reps}s` : `${s.reps}s`;
      }
      if (ex.isBand) return `${formatBandLabel(s.weight_kg)}×${s.reps}`;
      if (ex.isBodyweight) return `${s.reps} reps`;
      return `${s.weight_kg}×${s.reps}`;
    }).join(' · ');

    const metricDisplay = ex.isBand ? formatBandLabel(p.metric, true) : `${p.metric} ${p.unit}`;
    let extraInfo = '';
    if (ex.isMinutes) {
      extraInfo = formatCardioSummary(p.maxReps, p.bestWeight, p.maxBpm);
    } else if (ex.isTimed) {
      extraInfo = `Max : ${p.maxReps}s${ex.hasWeight && p.bestWeight > 0 ? ` • Charge max : ${p.bestWeight} kg` : ''}`;
    } else if (ex.isBand) {
      extraInfo = `Élastique max : ${formatBandLabel(p.bestWeight, true)}`;
    } else if (ex.isBodyweight) {
      extraInfo = `Max : ${p.maxReps} reps`;
    } else if (ex.isAssisted) {
      extraInfo = `Contrepoids min : ${p.minWeight} kg`;
    } else {
      extraInfo = `1RM est. ${p.best1RM} kg • Vol. ${Math.round(p.volume).toLocaleString('fr-FR')} kg`;
    }

    box.classList.remove('hidden');
    box.innerHTML = `
      <div>
        <strong>${escapeHtml(p.label)}</strong>
        <span style="color:var(--accent);font-weight:800;margin-left:6px;" class="tabular">${escapeHtml(metricDisplay)}</span>
      </div>
      <div class="og-label-sm mono tabular">${escapeHtml(setsDetail)} • ${escapeHtml(extraInfo)}</div>
    `;
  }

  function renderExerciseProgression(exerciseId) {
    const ex = findPlanExercise(plans, exerciseId) || { id: exerciseId, name: exerciseId, isAssisted: false, isTimed: false };
    const hist = getExerciseSessionHistory(sessions, allSets, exerciseId);
    const advice = analyzeExerciseProgression(sessions, allSets, plans, exerciseId, ex);

    const isCardioStats = Boolean(ex.isMinutes && isCardioExercise(ex));
    const metricBar = $('statsMetricBar');
    if (metricBar) {
      const showMetricSwitch = !ex.isTimed && !ex.isAssisted && !ex.isBand && !ex.isBodyweight;
      metricBar.classList.toggle('hidden', !showMetricSwitch);
      metricBar.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.metric === statsMetric);
      });
    }
    const cardioMetricBar = $('statsCardioMetricBar');
    if (cardioMetricBar) {
      cardioMetricBar.classList.toggle('hidden', !isCardioStats);
      cardioMetricBar.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.cmetric === statsCardioMetric);
      });
    }

    const adviceBox = $('statsExoAdvice');
    if (adviceBox) {
      const badgeCls = advice.badgeType === 'ok' ? 'og-badge-ok' : (advice.badgeType === 'warn' ? 'og-badge-warn' : 'og-badge-accent');
      const trendUnit = ex.isMinutes
        ? 'min/mois'
        : (ex.isTimed && !ex.hasWeight
          ? 's/mois'
          : (ex.isBand || (ex.isTimed && ex.hasWeight) ? 'pts/mois' : (ex.isBodyweight ? 'reps/mois' : 'kg/mois')));
      const trendText = advice.trendPerMonth !== null
        ? `Tendance : ${advice.trendPerMonth >= 0 ? '+' : ''}${String(advice.trendPerMonth).replace('.', ',')} ${trendUnit}`
        : 'Tendance : 2+ séances requises';
      adviceBox.innerHTML = `
        <div class="pulse-item">
          <div class="flex-between flex-wrap" style="gap:6px;">
            <span class="og-badge ${badgeCls}">${escapeHtml(advice.status)}</span>
            <span class="og-label-sm tabular">${escapeHtml(trendText)}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:5px;">
            ${escapeHtml(advice.title ? advice.title + ' — ' + advice.reason : advice.reason)}
          </div>
        </div>
      `;
    }

    if (hist.length === 0) {
      selectedChartPointIdx = null;
      $('statsChartPointInfo')?.classList.add('hidden');
      $('statsExoKpis').innerHTML = `
        <div class="kpi-tile"><div class="og-label-sm">Départ</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Record</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Évolution</div><div class="kpi-val">—</div></div>
      `;
      $('statsExoChart').innerHTML = `<div class="og-muted" style="text-align:center;padding:24px 0;">Aucune séance enregistrée sur cet exercice pour le moment.</div>`;
      return;
    }

    const activeMetric = isCardioStats
      ? statsCardioMetric
      : ((ex.isTimed || ex.isAssisted || ex.isBand || ex.isBodyweight) ? 'weight' : statsMetric);
    const unit = isCardioStats
      ? (activeMetric === 'watts' ? 'W' : (activeMetric === 'bpm' ? 'bpm' : (activeMetric === 'efficiency' ? 'W/bpm' : 'min')))
      : (ex.isMinutes ? 'min' : (ex.isTimed ? 's' : (ex.isBand ? 'niv.' : (ex.isBodyweight ? 'reps' : 'kg'))));

    const allPoints = hist.map((entry) => {
      let bestWeight = 0;
      let minWeight = Infinity;
      let best1RM = 0;
      let maxReps = 0;
      let totalReps = 0;
      let maxBpm = 0;
      let volume = 0;
      const entryMeta = parseSessionMeta(entry.session);
      const sortedRaw = [...entry.sets]
        .sort((a, b) => a.set_number - b.set_number)
        .map((s) => {
          const bpm = getCardioSetBpm(entryMeta, s);
          if (bpm > maxBpm) maxBpm = bpm;
          return isCardioStats ? { ...s, _bpm: bpm } : s;
        });
      sortedRaw.forEach((s) => {
        const w = Number(s.weight_kg) || 0;
        const r = Number(s.reps) || 0;
        if (w > bestWeight) bestWeight = w;
        if (w < minWeight) minWeight = w;
        if (r > maxReps) maxReps = r;
        totalReps += r;
        const rm = estimate1RM(w, r);
        if (rm > best1RM) best1RM = rm;
        volume += getSetTonnage(s, ex);
      });
      const efficiency = (bestWeight > 0 && maxBpm > 0) ? Math.round((bestWeight / maxBpm) * 100) / 100 : 0;
      let metric = bestWeight;
      if (isCardioStats) {
        if (activeMetric === 'watts') metric = Math.round(bestWeight);
        else if (activeMetric === 'bpm') metric = maxBpm;
        else if (activeMetric === 'efficiency') metric = efficiency;
        else metric = totalReps;
      } else if (ex.isTimed || ex.isBodyweight) metric = maxReps;
      else if (ex.isAssisted) metric = minWeight === Infinity ? 0 : minWeight;
      else if (activeMetric === '1rm') metric = best1RM;
      else if (activeMetric === 'volume') metric = Math.round(volume);

      return {
        date: entry.session.started_at,
        label: formatDateFr(entry.session.started_at),
        metric,
        unit,
        bestWeight,
        minWeight: minWeight === Infinity ? 0 : minWeight,
        best1RM,
        maxReps: isCardioStats ? totalReps : maxReps,
        maxBpm,
        efficiency,
        volume,
        rawSets: sortedRaw
      };
    });

    // Exclude sessions without recorded Watts / BPM / Efficiency when plotting those metrics
    const points = (isCardioStats && (activeMetric === 'watts' || activeMetric === 'bpm' || activeMetric === 'efficiency'))
      ? allPoints.filter((p) => p.metric > 0)
      : allPoints;

    if (points.length === 0) {
      selectedChartPointIdx = null;
      $('statsChartPointInfo')?.classList.add('hidden');
      $('statsExoKpis').innerHTML = `
        <div class="kpi-tile"><div class="og-label-sm">Départ</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Moyenne</div><div class="kpi-val">—</div></div>
        <div class="kpi-tile"><div class="og-label-sm">Évolution</div><div class="kpi-val">—</div></div>
      `;
      const missingLabel = activeMetric === 'efficiency' ? 'Watts + BPM' : (activeMetric === 'watts' ? 'Watts' : 'BPM');
      $('statsExoChart').innerHTML = `<div class="og-muted" style="text-align:center;padding:24px 0;">Aucune donnée ${missingLabel} enregistrée sur cet exercice pour l’instant.</div>`;
      return;
    }

    if (selectedChartPointIdx === null || selectedChartPointIdx >= points.length) {
      selectedChartPointIdx = points.length - 1;
    }

    const isBpmMode = isCardioStats && activeMetric === 'bpm';
    const isLowerBetter = Boolean(ex.isAssisted || isBpmMode);
    const firstVal = points[0].metric;
    const latestVal = points[points.length - 1].metric;
    const recordVal = isBpmMode
      ? Math.round(points.reduce((a, p) => a + p.metric, 0) / points.length)
      : (ex.isAssisted
          ? Math.min(...points.map((p) => p.metric))
          : Math.max(...points.map((p) => p.metric)));
    const delta = isBpmMode
      ? Math.round((latestVal - firstVal) * 10) / 10
      : (ex.isAssisted ? (firstVal - recordVal) : (recordVal - firstVal));
    const deltaStr = ex.isBand
      ? (delta === 0 ? 'Stable' : `${delta > 0 ? '+' : ''}${Math.round(delta)} niv.`)
      : ((delta >= 0 ? '+' : '') + (Math.round(delta * 100) / 100) + ' ' + unit);
    const best1RMAll = Math.max(...points.map((p) => p.best1RM));
    const bestCarryWeightAll = ex.isTimed && ex.hasWeight ? Math.max(...points.map((p) => p.bestWeight)) : 0;
    const firstKpiStr = ex.isBand ? formatBandLabel(firstVal, true) : `${firstVal} ${unit}`;
    const recordKpiStr = ex.isBand ? formatBandLabel(recordVal, true) : `${recordVal} ${unit}`;

    let recordSubHtml = '';
    if (bestCarryWeightAll > 0) recordSubHtml = `<div class="kpi-sub">Charge max ${bestCarryWeightAll} kg</div>`;
    else if (isBpmMode) {
      const minB = Math.min(...points.map((p) => p.metric));
      const maxB = Math.max(...points.map((p) => p.metric));
      recordSubHtml = `<div class="kpi-sub">Min ${minB} • Max ${maxB}</div>`;
    }
    let evoSubHtml = '';
    if (!ex.isTimed && !ex.isAssisted && !ex.isBand && !ex.isBodyweight) {
      evoSubHtml = `<div class="kpi-sub">1RM est. ${best1RMAll} kg</div>`;
    } else if (isCardioStats && activeMetric === 'efficiency') {
      evoSubHtml = `<div class="kpi-sub">Puissance / BPM</div>`;
    }

    const midKpiTitle = isBpmMode ? 'BPM moyen' : (ex.isAssisted ? 'Meilleur (min)' : 'Record (PR)');
    const evoColor = isBpmMode
      ? (delta <= 0 ? 'var(--ok)' : 'var(--text-muted)')
      : (delta >= 0 ? 'var(--ok)' : 'var(--danger)');

    $('statsExoKpis').innerHTML = `
      <div class="kpi-tile">
        <div class="og-label-sm">Départ</div>
        <div class="kpi-val">${escapeHtml(firstKpiStr)}</div>
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">${midKpiTitle}</div>
        <div class="kpi-val" style="color:var(--accent);">${escapeHtml(recordKpiStr)}</div>
        ${recordSubHtml}
      </div>
      <div class="kpi-tile">
        <div class="og-label-sm">Évolution</div>
        <div class="kpi-val" style="color:${evoColor};">${escapeHtml(deltaStr)}</div>
        ${evoSubHtml}
      </div>
    `;

    renderSelectedChartPointInfo(ex, points);

    const W = 380, H = 175, padL = ex.isBand ? 46 : 38, padR = 14, padT = 18, padB = 26;
    const vals = points.map((p) => p.metric);
    let minV = ex.isBand ? Math.min(1, ...vals) : Math.min(...vals);
    let maxV = ex.isBand ? 4 : Math.max(...vals);
    const isSmallFloat = isCardioStats && activeMetric === 'efficiency';
    if (!ex.isBand) {
      if (minV === maxV) {
        const pad = isSmallFloat ? 0.25 : 5;
        minV = Math.max(0, minV - pad);
        maxV = maxV + pad;
      } else {
        const span = maxV - minV;
        minV = Math.max(0, minV - span * 0.15);
        maxV += span * 0.15;
      }
    }

    const xOf = (i) => points.length === 1
      ? (padL + (W - padL - padR) / 2)
      : padL + (i / (points.length - 1)) * (W - padL - padR);
    const yOf = (v) => H - padB - ((v - minV) / (maxV - minV)) * (H - padT - padB);

    const coords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.metric), p }));
    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${H - padB} L ${coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${H - padB} Z`
      : '';

    const gridLines = ex.isBand
      ? BAND_LEVELS.map((b) => {
          const y = yOf(b.level);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
            <text x="${padL - 5}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--label)">${b.label}</text>
          `;
        }).join('')
      : [0, 0.5, 1].map((t) => {
          const val = minV + t * (maxV - minV);
          const y = yOf(val);
          const lbl = isSmallFloat ? val.toFixed(2).replace('.', ',') : String(Math.round(val));
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 3" />
            <text x="${padL - 5}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--label)">${lbl}</text>
          `;
        }).join('');

    const dots = coords.map((c, idx) => {
      const isSel = idx === selectedChartPointIdx;
      return `
        ${isSel ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />` : ''}
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isSel ? '5' : '4'}" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" />
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="16" fill="transparent" class="chart-hit-dot" data-chart-pt="${idx}" />
        ${idx === 0 || idx === coords.length - 1 ? `<text x="${c.x.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10.5" fill="var(--label)">${escapeHtml(c.p.label)}</text>` : ''}
      `;
    }).join('');

    $('statsExoChart').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
        ${gridLines}
        ${area ? `<path d="${area}" fill="var(--accent-soft)" />` : ''}
        ${coords.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />` : ''}
        ${dots}
      </svg>
    `;
  }

  function renderPrSummaryTable(allExos) {
    const wrap = $('statsPrTableWrap');
    if (!wrap) return;
    const rows = allExos.map((ex) => {
      const hist = getExerciseSessionHistory(sessions, allSets, ex.id);
      const advice = analyzeExerciseProgression(sessions, allSets, plans, ex.id, ex, hist);
      const unit = ex.isMinutes ? 'min' : (ex.isTimed ? 's' : (ex.isBand ? 'niv.' : (ex.isBodyweight ? 'reps' : 'kg')));
      if (!hist.length) {
        return { ex, start: null, record: null, recordCarryW: 0, delta: null, unit, advice };
      }
      const getVal = (entry) => {
        if (ex.isMinutes && isCardioExercise(ex)) return entry.sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0);
        if (ex.isTimed || ex.isBodyweight) return Math.max(...entry.sets.map((s) => Number(s.reps) || 0));
        if (ex.isAssisted) return Math.min(...entry.sets.map((s) => Number(s.weight_kg) || 0));
        return Math.max(...entry.sets.map((s) => Number(s.weight_kg) || 0));
      };
      const vals = hist.map(getVal);
      const start = vals[0];
      const record = ex.isAssisted ? Math.min(...vals) : Math.max(...vals);
      const delta = Math.round((ex.isAssisted ? (start - record) : (record - start)) * 10) / 10;
      const recordCarryW = (ex.isTimed && ex.hasWeight) || (ex.isMinutes && isCardioExercise(ex))
        ? Math.max(0, ...hist.flatMap((e) => e.sets.map((s) => Number(s.weight_kg) || 0)))
        : 0;
      return { ex, start, record, recordCarryW, delta, unit, advice };
    });

    wrap.innerHTML = `
      <table class="pr-table">
        <thead>
          <tr>
            <th>Exercice</th>
            <th class="num hide-xs">Départ</th>
            <th class="num">Record</th>
            <th class="num">Δ</th>
            <th class="num">Statut</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r) => {
            const isSel = r.ex.id === selectedStatsExoId;
            const deltaColor = r.delta === null ? 'var(--label)' : (r.delta > 0 ? 'var(--ok)' : (r.delta < 0 ? 'var(--danger)' : 'var(--text-muted)'));
            const badgeCls = r.advice.badgeType === 'ok' ? 'og-badge-ok' : (r.advice.badgeType === 'warn' ? 'og-badge-warn' : '');
            const startStr = r.start === null ? '—' : (r.ex.isBand ? formatBandLabel(r.start, true) : `${r.start} ${r.unit}`);
            const recordStr = r.record === null
              ? '—'
              : (r.ex.isBand
                  ? formatBandLabel(r.record, true)
                  : (r.ex.isMinutes && r.recordCarryW > 0
                      ? `${r.record}m·${Math.round(r.recordCarryW)}W`
                      : (r.ex.isTimed && r.ex.hasWeight && r.recordCarryW > 0
                          ? `${r.recordCarryW}kg·${r.record}s`
                          : `${r.record} ${r.unit}`)));
            const deltaStr = r.delta === null ? '—' : (r.ex.isBand ? (r.delta === 0 ? '0' : `${r.delta > 0 ? '+' : ''}${r.delta}`) : `${r.delta >= 0 ? '+' : ''}${r.delta}`);
            return `
              <tr class="pr-row ${isSel ? 'selected' : ''}" data-select-pr-exo="${escapeHtml(r.ex.id)}">
                <td>
                  <div style="font-weight:700;line-height:1.25;">${escapeHtml(r.ex.name)}</div>
                  <div class="og-label-sm">${escapeHtml(r.ex.plan || '')}</div>
                </td>
                <td class="num hide-xs">${escapeHtml(startStr)}</td>
                <td class="num" style="font-weight:800;color:var(--accent);">${escapeHtml(recordStr)}</td>
                <td class="num" style="font-weight:700;color:${deltaColor};">${escapeHtml(deltaStr)}</td>
                <td class="num"><span class="og-badge ${badgeCls}" style="font-size:10px;padding:1px 6px;">${escapeHtml(r.advice.status)}</span></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderHeatmap() {
    const daySessionsMap = new Map();
    sessions.forEach((s) => {
      const key = getLocalDateKey(s.started_at);
      if (!key) return;
      if (!daySessionsMap.has(key)) daySessionsMap.set(key, []);
      daySessionsMap.get(key).push(s);
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = (today.getDay() + 6) % 7;
    const start = new Date(today);
    start.setDate(today.getDate() - dayOfWeek - 15 * 7);

    const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    let monthsHtml = '';
    let colsHtml = '';
    let lastMonth = -1;
    let totalInWindow = 0;

    for (let w = 0; w < 16; w++) {
      const weekFirst = new Date(start);
      weekFirst.setDate(start.getDate() + w * 7);
      const m = weekFirst.getMonth();
      monthsHtml += `<div>${m !== lastMonth ? MONTHS[m] : ''}</div>`;
      lastMonth = m;

      let cellsHtml = '';
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + d);
        const key = getLocalDateKey(cur);
        const daySess = daySessionsMap.get(key) || [];
        totalInWindow += daySess.length;
        const primary = daySess.find((s) => {
          const p = parseSessionMeta(s).plan;
          return p === 'A' || p === 'B';
        }) || daySess[0] || null;
        const type = primary ? (parseSessionMeta(primary).plan || 'other') : '';
        const cls = type ? `type-${type}` : '';
        const isSel = selectedHeatmapDate === key;
        const typeLabel = daySess.map((s) => s.name).join(' + ');
        cellsHtml += `<div class="heatmap-cell ${cls} ${isSel ? 'selected' : ''}" data-hmap-date="${key}" title="${key}${typeLabel ? ' • ' + escapeHtml(typeLabel) : ''}"></div>`;
      }
      colsHtml += `<div class="heatmap-col">${cellsHtml}</div>`;
    }

    const badge = $('statsHeatmapBadge');
    if (badge) {
      badge.textContent = `${totalInWindow} séance${totalInWindow > 1 ? 's' : ''} / 16 sem.`;
    }

    const infoEl = $('statsHeatmapInfo');
    if (infoEl) {
      if (selectedHeatmapDate) {
        const daySess = daySessionsMap.get(selectedHeatmapDate) || [];
        const dateLabel = formatDateFr(selectedHeatmapDate + 'T12:00:00');
        const detail = daySess.length
          ? daySess.map((s) => `${s.name} (${formatMinutes(s.duration_seconds)})`).join(' • ')
          : 'Jour de repos';
        infoEl.classList.remove('hidden');
        infoEl.innerHTML = `<strong>${escapeHtml(dateLabel)}</strong><span class="og-label-sm">${escapeHtml(detail)}</span>`;
      } else {
        infoEl.classList.add('hidden');
      }
    }

    $('statsHeatmap').innerHTML = `
      <div class="heatmap-outer">
        <div class="heatmap-days-axis">
          <div></div><div>L</div><div>M</div><div>M</div><div>J</div><div>V</div><div>S</div><div>D</div>
        </div>
        <div>
          <div class="heatmap-months-row">${monthsHtml}</div>
          <div class="heatmap-grid">${colsHtml}</div>
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════
     8. HISTORY VIEW, EDIT SESSION MODAL & APPEARANCE
     ═══════════════════════════════════════════════ */
  function renderAccentSwatches() {
    const wrap = $('accentSwatches');
    if (!wrap) return;
    wrap.innerHTML = ACCENTS.map((a) => `
      <button type="button" class="swatch-btn ${accent === a.hex ? 'active' : ''}"
        style="background:${a.hex};" data-accent="${a.hex}" title="${a.label}"></button>
    `).join('');
  }

  function renderHistoryView() {
    const pulseCard = $('historyPulseCard');
    const list = $('historyList');
    const sorted = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at));

    document.querySelectorAll('#historyFilterBar .filter-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.hfilter === historyFilter);
    });

    if (!sorted.length) {
      pulseCard.innerHTML = `
        <div style="font-size:14px;font-weight:700;">Pouls d’entraînement</div>
        <p class="og-muted" style="margin:4px 0 0;">Enregistrez votre première séance pour activer les repères de rythme, records (PR) et tendances.</p>
      `;
      list.innerHTML = `<div class="og-card"><p class="og-muted" style="margin:0;">Aucune séance enregistrée pour l’instant.</p></div>`;
      return;
    }

    const { insights, prevScoreByPlan } = computeChronologicalSessionInsights(plans, sessions, allSets);
    const pulse = computeHistoryPulse(sessions, insights, prevScoreByPlan);
    const cardioPulse = computeCardioStatus(sessions, allSets, plans);
    const cardioSummaryHtml = cardioPulse.neverDone
      ? `<span style="color:var(--warn);font-weight:700;">⚠️ Aucun cardio 10–15 min enregistré (objectif ≥ 1×/sem)</span>`
      : (cardioPulse.isDue
          ? `<span style="color:var(--warn);font-weight:700;">⚠️ Dernier il y a ${cardioPulse.daysSinceCardio} j (${cardioPulse.lastCardioMin} min) — à relancer</span>`
          : `<span style="color:${cardioPulse.status === 'ok' ? 'var(--ok)' : 'var(--text-muted)'};font-weight:600;">${cardioPulse.daysSinceCardio === 0 ? 'Fait aujourd’hui' : `Il y a ${cardioPulse.daysSinceCardio} j`} (${cardioPulse.lastCardioMin} min)</span>`);

    const fmtTrend = (val) => {
      if (val === null) return '<span style="color:var(--label);white-space:nowrap;">—</span>';
      if (val >= 2) return `<span style="color:var(--ok);white-space:nowrap;">↗ +${val} %</span>`;
      if (val <= -2) return `<span style="color:var(--warn);white-space:nowrap;">↘ ${val} %</span>`;
      return `<span style="color:var(--text-muted);white-space:nowrap;">→ Stable</span>`;
    };

    pulseCard.innerHTML = `
      <div class="og-card-header" style="margin-bottom:8px;">
        <div>
          <h2 class="og-h2">Pouls d’entraînement</h2>
          <div class="og-label-sm">Dernière séance : ${pulse.daysSinceLast === 0 ? 'aujourd’hui' : `il y a ${pulse.daysSinceLast} j`}</div>
        </div>
        <span class="og-badge og-badge-${pulse.rhythmTone}">${escapeHtml(pulse.rhythmLabel)}</span>
      </div>
      <div class="grid-2" style="gap:8px;margin-bottom:8px;">
        <div class="pulse-item">
          <div class="og-label-sm">Série hebdo</div>
          <div style="font-size:16px;font-weight:800;margin-top:2px;" class="tabular">${pulse.streakWeeks} sem. de suite</div>
          <div class="og-label-sm">${pulse.shortRecoveryWarning ? '⚡ Dernier écart salle < 48 h' : (pulse.avgGapDays ? `Écart moy. : ${pulse.avgGapDays} j` : 'Bon départ')}</div>
        </div>
        <div class="pulse-item">
          <div class="og-label-sm">Forme (vs 3 préc.)</div>
          <div style="font-size:13px;font-weight:800;margin-top:4px;" class="tabular">
            A : ${fmtTrend(pulse.trendA)} &nbsp;•&nbsp; B : ${fmtTrend(pulse.trendB)}
          </div>
          <div class="og-label-sm">${pulse.trendM !== null ? `Maison : ${fmtTrend(pulse.trendM)}` : 'Comparaison A/A et B/B'}</div>
        </div>
      </div>
      <div class="og-label-sm" style="padding:2px 2px 0;">Sauna (salle) : ${escapeHtml(pulse.saunaSummary)}</div>
      <div class="og-label-sm" style="padding:3px 2px 0;">Cardio Zone 2 (10–15 min) : ${cardioSummaryHtml}</div>
    `;

    const filtered = sorted.filter((sess) => {
      const meta = parseSessionMeta(sess);
      const info = insights.get(sess.id);
      if (historyFilter === 'A') return meta.plan === 'A';
      if (historyFilter === 'B') return meta.plan === 'B';
      if (historyFilter === 'M') return meta.plan === 'M';
      if (historyFilter === 'pr') return (info?.prExerciseIds.size || 0) > 0;
      if (historyFilter === 'sauna') return Boolean(meta.sauna && meta.plan !== 'M');
      return true;
    });

    if (!filtered.length) {
      list.innerHTML = `<div class="og-card"><p class="og-muted" style="margin:0;">Aucune séance ne correspond à ce filtre.</p></div>`;
      return;
    }

    const visibleSessions = filtered.slice(0, historyVisibleLimit);
    const hasMore = filtered.length > visibleSessions.length;

    const cardsHtml = visibleSessions.map((sess, sessIdx) => {
      const meta = parseSessionMeta(sess);
      const info = insights.get(sess.id);
      const prCount = info?.prExerciseIds.size || 0;
      const isExpanded = sessIdx === 0 || expandedHistoryIds.has(sess.id);

      let deltaBadge = '';
      if (info?.deltaPct !== null && info?.deltaPct !== undefined) {
        if (info.deltaPct >= 2) deltaBadge = `<span class="og-badge og-badge-ok">↗ +${info.deltaPct} %</span>`;
        else if (info.deltaPct <= -5) deltaBadge = `<span class="og-badge og-badge-warn">↘ ${info.deltaPct} %</span>`;
        else deltaBadge = `<span class="og-badge">→ Stable</span>`;
      }

      let gapBadge = '';
      if (info?.gapHours !== null && info?.gapHours !== undefined && info.gapHours >= 14 * 24) {
        gapBadge = `<span class="og-badge og-badge-warn">Reprise (+${Math.round(info.gapHours / 24)} j)</span>`;
      } else if (info?.gymGapHours !== null && info?.gymGapHours !== undefined && info.gymGapHours < 48) {
        gapBadge = `<span class="og-badge og-badge-warn">&lt; 48 h</span>`;
      }

      const exoEntries = Array.from((info.byExoAll || info.byExo).entries());
      const detailsHtml = exoEntries.map(([exId, sets]) => {
        const ex = findPlanExercise(plans, exId);
        const label = ex ? ex.name : exId;
        const isPr = info.prExerciseIds.has(exId);
        const summary = sets.map((s) => {
          let val = `${s.weight_kg}×${s.reps}`;
          if (ex?.isMinutes) {
            val = formatCardioSummary(s.reps, s.weight_kg, getCardioSetBpm(meta, s));
          } else if (ex?.isTimed) {
            const w = Number(s.weight_kg) || 0;
            val = ex?.hasWeight && w > 0 ? `${w}kg×${s.reps}s` : `${s.reps}s`;
          } else if (ex?.isBand) {
            val = `${formatBandLabel(s.weight_kg)}×${s.reps}`;
          } else if (ex?.isBodyweight) {
            val = `${s.reps}`;
          }
          return s.is_warmup ? `<span style="color:var(--warn);">W ${escapeHtml(val)}</span>` : escapeHtml(val);
        }).join(' • ');
        return `<div style="font-size:12px;padding:3px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:8px;">
          <span style="font-weight:600;">${isPr ? '<span style="color:var(--warn);">★</span> ' : ''}${escapeHtml(label)}</span>
          <span class="mono tabular" style="color:var(--text-muted);">${summary}</span>
        </div>`;
      }).join('');

      const tonnageMeta = meta.plan === 'M' && info.tonnage === 0
        ? ''
        : ` • ${Math.round(info.tonnage).toLocaleString('fr-FR')} kg (${info.kgPerMin} kg/min)`;
      const realRestMeta = info.realRest ? ` • Repos moy. ${formatRest(info.realRest.avgRestSec)}` : '';
      const timePart = formatTimeFr(sess.started_at);

      return `
        <article class="og-card">
          <div class="flex-between" style="align-items:flex-start;gap:8px;">
            <div style="min-width:0;">
              <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:5px;">
                ${meta.plan === 'M'
                  ? '<span class="og-badge og-badge-maison">🏠 Maison</span>'
                  : (meta.plan ? `<span class="og-badge og-badge-accent">Séance ${meta.plan}</span>` : '')}
                <span class="og-badge">${formatDateFr(sess.started_at)}${timePart ? ' · ' + timePart : ''}</span>
                ${prCount > 0 ? `<span class="og-badge og-badge-warn">🏆 ${prCount} PR</span>` : ''}
                ${deltaBadge}
                ${gapBadge}
                ${meta.sauna && meta.plan !== 'M' ? '<span class="og-badge">Sauna</span>' : ''}
              </div>
              <div style="font-size:15px;font-weight:700;">${escapeHtml(sess.name)}</div>
              <div class="og-label-sm" style="margin-top:2px;">
                ${formatMinutes(sess.duration_seconds)} • ${info.setsCount} séries${tonnageMeta}${realRestMeta} • ${info.didOptions ? 'Complète (+Options)' : 'Socle'}
              </div>
            </div>
            <div class="flex-row" style="gap:4px;flex-shrink:0;">
              <button type="button" class="og-btn og-btn-xs" data-edit-session="${escapeHtml(sess.id)}">Modifier</button>
              <button type="button" class="og-btn og-btn-xs og-btn-danger" data-del-session="${escapeHtml(sess.id)}">Suppr.</button>
            </div>
          </div>
          ${meta.text ? `<p class="og-muted" style="margin:8px 0 0;font-size:12px;">« ${escapeHtml(meta.text)} »</p>` : ''}
          ${sessIdx > 0 ? `
            <button type="button" class="history-details-toggle" data-toggle-hist="${escapeHtml(sess.id)}">
              <span>Détails (${exoEntries.length} exercice${exoEntries.length > 1 ? 's' : ''})</span>
              <span>${isExpanded ? '▴ Masquer' : '▾ Afficher'}</span>
            </button>
          ` : ''}
          ${isExpanded ? `<div class="history-details-body">${detailsHtml}</div>` : ''}
        </article>
      `;
    }).join('');

    list.innerHTML = cardsHtml + (hasMore
      ? `<button type="button" class="og-btn" id="btnLoadMoreHistory" style="width:100%;margin-bottom:12px;">Voir plus (${filtered.length - visibleSessions.length} restante${filtered.length - visibleSessions.length > 1 ? 's' : ''})</button>`
      : '');
  }

  function renderEditSessionSets() {
    const wrap = $('editSessSetsList');
    if (!wrap || !editSessionState) return;

    if (!editSessionState.sets.length) {
      wrap.innerHTML = `<div class="og-muted" style="font-size:12px;">Aucune série restante.</div>`;
      return;
    }

    const grouped = new Map();
    editSessionState.sets.forEach((st, idx) => {
      if (!grouped.has(st.exercise_id)) grouped.set(st.exercise_id, []);
      grouped.get(st.exercise_id).push({ st, idx });
    });

    wrap.innerHTML = Array.from(grouped.entries()).map(([exId, items]) => {
      const ex = findPlanExercise(plans, exId);
      const exName = ex ? ex.name : exId;
      const isBw = Boolean(ex?.isBodyweight);
      const isBand = Boolean(ex?.isBand);
      const isCardioEdit = Boolean(ex?.isMinutes && isCardioExercise(ex));
      const isTimedNoW = Boolean(ex?.isTimed && !ex?.hasWeight && !isCardioEdit);
      const hideWeight = isBw || isTimedNoW;

      const rowsHtml = items.map(({ st, idx }) => {
        if (isCardioEdit) {
          return `
            <div class="edit-sess-set-row cardio-edit">
              <button type="button" class="set-num-btn ${st.is_warmup ? 'is-warmup' : ''}" data-es-warmup="${idx}" title="Basculer échauffement (W)">${st.is_warmup ? 'W' : st.set_number}</button>
              <input type="number" step="1" min="0" inputmode="numeric" class="og-input tabular" value="${escapeHtml(st.reps)}" data-es-idx="${idx}" data-es-field="reps" placeholder="min" title="Temps (min)">
              <input type="number" step="1" min="0" inputmode="numeric" class="og-input tabular" value="${escapeHtml(Number(st.weight_kg) > 0 ? st.weight_kg : '')}" data-es-idx="${idx}" data-es-field="weight_kg" placeholder="W" title="Énergie / Watts">
              <input type="number" step="1" min="0" max="240" inputmode="numeric" class="og-input tabular" value="${escapeHtml(Number(st.bpm) > 0 ? st.bpm : '')}" data-es-idx="${idx}" data-es-field="bpm" placeholder="bpm" title="BPM moyen">
              <button type="button" class="og-btn og-btn-xs og-btn-danger" data-es-del="${idx}" title="Supprimer cette série" style="padding:4px 6px;">×</button>
            </div>
          `;
        }
        let weightControl = '';
        if (!hideWeight) {
          if (isBand) {
            weightControl = `<select class="og-select" data-es-idx="${idx}" data-es-field="weight_kg">
              ${BAND_LEVELS.map((b) => `<option value="${b.level}" ${Math.round(Number(st.weight_kg) || 0) === b.level ? 'selected' : ''}>${b.dot} ${b.label}</option>`).join('')}
            </select>`;
          } else {
            weightControl = `<input type="number" step="0.5" min="0" inputmode="decimal" class="og-input tabular" value="${escapeHtml(st.weight_kg)}" data-es-idx="${idx}" data-es-field="weight_kg" placeholder="kg">`;
          }
        }
        return `
          <div class="edit-sess-set-row ${hideWeight ? 'no-weight' : ''}">
            <button type="button" class="set-num-btn ${st.is_warmup ? 'is-warmup' : ''}" data-es-warmup="${idx}" title="Basculer échauffement (W)">${st.is_warmup ? 'W' : st.set_number}</button>
            ${weightControl}
            <input type="number" step="1" min="0" inputmode="numeric" class="og-input tabular" value="${escapeHtml(st.reps)}" data-es-idx="${idx}" data-es-field="reps" placeholder="${ex?.isMinutes ? 'min' : (ex?.isTimed ? 'sec' : 'reps')}">
            <button type="button" class="og-btn og-btn-xs og-btn-danger" data-es-del="${idx}" title="Supprimer cette série" style="padding:4px 6px;">×</button>
          </div>
        `;
      }).join('');

      return `
        <div class="edit-sess-exo-block">
          <div class="edit-sess-exo-title">${escapeHtml(exName)}</div>
          ${rowsHtml}
        </div>
      `;
    }).join('');
  }

  function openEditSessionModal(sessionId) {
    const sess = sessions.find((s) => s.id === sessionId);
    if (!sess) return;
    const meta = parseSessionMeta(sess);
    const sessSets = allSets
      .filter((st) => st.session_id === sessionId)
      .map((st) => ({ ...st, bpm: getCardioSetBpm(meta, st) || '' }))
      .sort((a, b) => a.exercise_id.localeCompare(b.exercise_id) || a.set_number - b.set_number);

    editSessionState = {
      sessionId,
      plan: meta.plan,
      sauna: Boolean(meta.sauna),
      options: Boolean(meta.options),
      sets: sessSets
    };

    $('editSessId').value = sessionId;
    $('editSessName').value = sess.name || '';
    $('editSessDurationMin').value = Math.max(1, Math.round((sess.duration_seconds || 60) / 60));
    $('editSessNotes').value = meta.text || '';
    $('editSessSaunaRow').classList.toggle('hidden', meta.plan === 'M');
    $('switchEditSessSauna').classList.toggle('on', editSessionState.sauna);
    renderEditSessionSets();
    $('modalEditSession').classList.remove('hidden');
  }

  async function saveEditedSession() {
    if (!editSessionState) return;
    const { sessionId } = editSessionState;
    const sessIdx = sessions.findIndex((s) => s.id === sessionId);
    if (sessIdx === -1) return;

    if (!editSessionState.sets.length) {
      showToast('Gardez au moins une série (ou supprimez la séance).');
      return;
    }

    // Renumber sets per exercise while preserving real created_at timestamps
    const counters = new Map();
    const cardioBpmMap = {};
    const updatedSets = editSessionState.sets.map((st) => {
      const nextNum = (counters.get(st.exercise_id) || 0) + 1;
      counters.set(st.exercise_id, nextNum);
      const exObj = findPlanExercise(plans, st.exercise_id);
      const bpmVal = parseInt(st.bpm, 10) || 0;
      if (isCardioExercise(exObj) && bpmVal > 0) {
        cardioBpmMap[`${st.exercise_id}:${nextNum}`] = bpmVal;
      }
      return normalizeSetRecord({
        ...st,
        session_id: sessionId,
        set_number: nextNum,
        weight_kg: parseFloat(st.weight_kg) || 0,
        reps: parseInt(st.reps, 10) || 0,
        is_warmup: st.is_warmup ? 1 : 0
      });
    });

    const orig = sessions[sessIdx];
    const origMeta = parseSessionMeta(orig);
    const durMin = Math.max(1, parseInt($('editSessDurationMin').value, 10) || Math.round((orig.duration_seconds || 60) / 60));
    const metaPayload = {
      plan: editSessionState.plan,
      sauna: editSessionState.plan === 'M' ? false : Boolean(editSessionState.sauna),
      options: Boolean(editSessionState.options),
      text: $('editSessNotes').value.trim(),
      updatedAt: Date.now()
    };
    if (origMeta.exoFeel && Object.keys(origMeta.exoFeel).length > 0) {
      metaPayload.exoFeel = origMeta.exoFeel;
    }
    if (origMeta.exoSym && Object.keys(origMeta.exoSym).length > 0) {
      metaPayload.exoSym = origMeta.exoSym;
    }
    if (Object.keys(cardioBpmMap).length > 0) {
      metaPayload.cardioBpm = cardioBpmMap;
    }

    const updatedSess = normalizeSessionRecord({
      ...orig,
      name: $('editSessName').value.trim() || orig.name,
      duration_seconds: durMin * 60,
      notes: JSON.stringify(metaPayload)
    });

    sessions[sessIdx] = updatedSess;
    allSets = allSets.filter((st) => st.session_id !== sessionId).concat(updatedSets);
    if (!pendingUpserts.includes(sessionId)) pendingUpserts.push(sessionId);
    normalizeStoreRecords();
    saveLocalCache();

    editSessionState = null;
    $('modalEditSession').classList.add('hidden');
    renderHistoryView();

    const ok = await pushSessionToCloud(updatedSess, updatedSets);
    if (ok) {
      pendingUpserts = pendingUpserts.filter((id) => id !== sessionId);
      saveLocalCache();
    }
    showToast(ok ? 'Séance mise à jour et synchronisée D1' : 'Séance mise à jour localement');
  }

  /* ═══════════════════════════════════════════════
     9. NAVIGATION & FULL RENDER
     ═══════════════════════════════════════════════ */
  function switchTab(tab) {
    currentTab = tab;
    ['workout', 'plan', 'stats', 'history'].forEach((t) => {
      $('view-' + t).classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.nav-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderAll() {
    syncChromeVisibility();
    if (currentTab === 'workout') renderWorkoutView();
    else if (currentTab === 'plan') renderPlanView();
    else if (currentTab === 'stats') renderStatsView();
    else if (currentTab === 'history') renderHistoryView();
  }

  /* ═══════════════════════════════════════════════
     10. EVENT LISTENERS
     ═══════════════════════════════════════════════ */
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('btnStartA').addEventListener('click', () => startWorkout('A'));
    $('btnStartB').addEventListener('click', () => startWorkout('B'));
    $('btnStartM').addEventListener('click', () => startWorkout('M', { rush: false }));
    $('btnStartMRush').addEventListener('click', () => startWorkout('M', { rush: true }));
    $('btnStartBureauPause')?.addEventListener('click', () => startStandaloneTimedRoutine('bureau'));
    $('btnOpenCardioLibre')?.addEventListener('click', openCardioLibreModal);
    $('cardioLibrePresets')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cardio-preset]');
      if (!btn) return;
      selectedCardioLibreId = btn.dataset.cardioPreset;
      openCardioLibreModal();
    });
    $('btnStartVo2Timer')?.addEventListener('click', () => {
      $('modalCardioLibre')?.classList.add('hidden');
      startStandaloneTimedRoutine('vo2max');
    });
    $('btnSaveCardioLibre')?.addEventListener('click', saveCardioLibreSession);
    $('btnCardioLibreBle')?.addEventListener('click', async () => {
      const st = bleHr.getState();
      if ((st.status === 'connected' || st.status === 'connecting') && st.targetContext?.mode === 'cardioLibre') {
        bleHr.disconnect();
        return;
      }
      if (!isWebBluetoothSupported()) {
        showToast('Web Bluetooth non disponible (utilisez Chrome Android/PC)');
        return;
      }
      try {
        await bleHr.connect({ mode: 'cardioLibre' });
      } catch (_) {}
    });
    $('btnAddLongevityTest')?.addEventListener('click', openLongevityModal);
    $('btnSaveLongevityTest')?.addEventListener('click', saveLongevityTest);
    $('btnSaveBodyweight')?.addEventListener('click', async () => {
      const val = parseFloat($('inputBodyweightKg')?.value);
      if (Number.isNaN(val) || val < 40 || val > 200) {
        showToast('Saisissez un poids valide (40–200 kg)');
        return;
      }
      bodyweightKg = Math.round(val * 10) / 10;
      setUserBodyweightKg(bodyweightKg);
      saveLocalCache(true);
      renderAll();
      await pushPlanConfigToCloud();
      showToast(`Poids de corps repère : ${bodyweightKg} kg`);
    });

    $('btnTtsToggle').addEventListener('click', () => {
      if (audioMode === 'full') audioMode = 'beeps';
      else if (audioMode === 'beeps') audioMode = 'vibrate';
      else audioMode = 'full';
      ttsEnabled = audioMode === 'full';
      setAudioMuted(audioMode === 'vibrate');
      localStorage.setItem('spinfoundry_mcm_audio_mode', audioMode);
      localStorage.setItem(KEYS.TTS, String(ttsEnabled));
      updateTtsToggleButton();
      if (audioMode === 'full') {
        unlockAudioAndSpeech();
        speakText('Voix et bips activés.', true);
        showToast('🔊 Voix + bips activés');
      } else if (audioMode === 'beeps') {
        cancelSpeech();
        playShortCueBeep(880);
        showToast('🔔 Bips seuls (voix coupée)');
      } else {
        cancelSpeech();
        try { if (navigator.vibrate) navigator.vibrate(80); } catch (_) {}
        showToast('📳 Mode vibreur seul');
      }
    });
    $('btnToggleRush').addEventListener('click', toggleRushMode);
    $('activeCardioBadge')?.addEventListener('click', () => {
      if (!activeWorkout) return;
      const cIdx = activeWorkout.exercises.findIndex((ex) => isCardioExercise(ex));
      if (cIdx !== -1) {
        const el = document.querySelector(`[data-exo-idx="${cIdx}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    $('btnToggleMemo').addEventListener('click', () => {
      const body = $('memoBody');
      const hidden = body.classList.toggle('hidden');
      $('memoChevron').textContent = hidden ? 'Afficher' : 'Masquer';
    });

    $('btnWakeLock').addEventListener('click', () => {
      wakeLockWanted = !wakeLockWanted;
      if (wakeLockWanted) {
        requestWakeLock();
        showToast('Écran maintenu allumé pendant la séance');
      } else {
        releaseWakeLock();
        showToast('Mise en veille normale réactivée');
      }
    });

    $('btnDismissWarmup').addEventListener('click', () => {
      if (!activeWorkout) return;
      activeWorkout.warmupDone = true;
      saveActiveWorkout();
      $('warmupCard').classList.add('hidden');
    });

    $('btnCancelWorkout').addEventListener('click', () => {
      if (!confirm('Annuler la séance en cours sans enregistrer ?')) return;
      activeWorkout = null;
      saveActiveWorkout();
      clearInterval(workoutClockInterval);
      stopRestTimer();
      stopTimedSet();
      if (bleHr.getState().targetContext?.mode === 'workout') bleHr.disconnect();
      releaseWakeLock();
      renderWorkoutView();
    });

    const activeContainer = $('activeExercisesContainer');
    activeContainer.addEventListener('input', (e) => {
      if (!activeWorkout) return;
      const t = e.target;
      if (t.dataset.ex !== undefined && t.dataset.set !== undefined) {
        const exIdx = Number(t.dataset.ex);
        const sIdx = Number(t.dataset.set);
        const field = t.dataset.field;
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (s) {
          s[field] = t.value;
          if (field === 'weight_kg') {
            const firstWorkIdx = ex.sets.findIndex((item) => !item.warmup);
            if (!s.warmup && sIdx === firstWorkIdx) {
              ex.sets.forEach((other, oIdx) => {
                if (oIdx > sIdx && !other.warmup && !other.done && !other.customWeight) {
                  other.weight_kg = t.value;
                  const otherInput = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${oIdx}"][data-field="weight_kg"]`);
                  if (otherInput) otherInput.value = t.value;
                }
              });
            } else if (!s.warmup) {
              s.customWeight = true;
            }
          } else if (field === 'reps' && ex.isTimed) {
            const tBtn = activeContainer.querySelector(`button[data-start-timed="${exIdx}:${sIdx}"]`);
            if (tBtn) tBtn.textContent = getTimedButtonLabel(ex, s.reps);
          }
          saveActiveWorkout();
          updateActiveProgressBar();
        }
      } else if (t.dataset.exNote !== undefined) {
        const ex = activeWorkout.exercises[Number(t.dataset.exNote)];
        if (ex) {
          ex.note = t.value;
          saveActiveWorkout();
        }
      }
    });

    activeContainer.addEventListener('click', (e) => {
      if (!activeWorkout) return;

      // 1-tap Maison stage block timed launch
      const stageBtn = e.target.closest('[data-start-stage-timed]');
      if (stageBtn) {
        const [exIdx, sIdx] = stageBtn.dataset.startStageTimed.split(':').map(Number);
        startTimedSet(exIdx, sIdx, { scrollToCard: true });
        return;
      }

      // Switch Exercise / Machine Variant
      const varBtn = e.target.closest('[data-switch-variant]');
      if (varBtn) {
        const [exIdxStr, targetVarId] = varBtn.dataset.switchVariant.split(':');
        const ex = activeWorkout.exercises[Number(exIdxStr)];
        if (!ex || !Array.isArray(ex.variants) || ex.exerciseId === targetVarId) return;

        const prevVar = ex.variants.find((v) => v.id === ex.exerciseId);
        if (prevVar) prevVar.note = ex.note;

        const nextVar = ex.variants.find((v) => v.id === targetVarId);
        if (!nextVar) return;

        const planList = plans[activeWorkout.planKey]?.exercises || [];
        const basePlanExo = planList.find((item) => item.id === (ex.planExerciseId || ex.exerciseId))
          || planList.find((item) => Array.isArray(item.variants) && item.variants.some((v) => v.id === targetVarId))
          || null;
        const resolved = mergeExerciseVariant(basePlanExo || ex, nextVar);

        ex.exerciseId = resolved.id;
        ex.name = resolved.name;
        ex.note = resolved.note ?? '';
        ex.cue = resolved.cue || '';
        ex.chain = resolved.chain || ex.chain;
        ex.repMin = resolved.repMin;
        ex.repMax = resolved.repMax;
        ex.defaultReps = resolved.defaultReps;
        ex.defaultWeight = resolved.defaultWeight;
        ex.restSec = resolved.restSec;
        ex.maxSec = resolved.maxSec;
        ex.perSide = Boolean(resolved.perSide);
        ex.isAssisted = Boolean(resolved.isAssisted);
        ex.isTimed = Boolean(resolved.isTimed);
        ex.isMinutes = Boolean(resolved.isMinutes);
        ex.isCardio = Boolean(resolved.isCardio || resolved.chain === 'cardio');
        ex.isBand = Boolean(resolved.isBand);
        ex.isBodyweight = Boolean(resolved.isBodyweight);
        ex.hasWeight = Boolean(resolved.hasWeight);
        ex.fixedWeight = Boolean(resolved.fixedWeight);
        ex.noProgress = Boolean(resolved.noProgress);
        ex.isMaxTest = Boolean(resolved.isMaxTest);
        ex.isStopwatch = Boolean(resolved.isStopwatch);
        ex.keepInRush = Boolean(basePlanExo?.keepInRush || ex.keepInRush);
        ex.rotatedFromLabel = null;
        ex.adaptedReason = null;

        const prevData = getPreviousExerciseData(sessions, allSets, plans, resolved.id);
        ex.advice = prevData.advice;
        ex.progressionApplied = false;

        const targetWorkSets = Math.max(1, Number(resolved.sets) || 3);
        const curWorkSets = ex.sets.filter((s) => !s.warmup).length;
        if (!ex.sets.some((s) => s.done) && targetWorkSets !== curWorkSets) {
          const warmups = ex.sets.filter((s) => s.warmup);
          const freshWork = Array.from({ length: targetWorkSets }, () => ({
            weight_kg: '',
            reps: String(resolved.defaultReps || resolved.repMin || 10),
            bpm: '',
            prevText: '—',
            done: false,
            warmup: false,
            completed_at: null,
            customWeight: false
          }));
          ex.sets = [...warmups, ...freshWork];
        }

        const fallbackWeight = (ex.fixedWeight && Number(ex.defaultWeight) > 0)
          ? String(ex.defaultWeight)
          : ((ex.isBodyweight || (ex.isTimed && !ex.hasWeight))
              ? (ex.isCardio ? '' : '0')
              : (ex.isBand
                  ? String(ex.defaultWeight || 1)
                  : (ex.defaultWeight !== undefined && ex.defaultWeight !== null ? String(ex.defaultWeight) : '')));
        const fallbackReps = String(ex.defaultReps || ex.repMin || 10);

        let workIdx = 0;
        ex.sets.forEach((s) => {
          if (s.warmup) return;
          const prevSet = prevData.lastSets[workIdx] || prevData.lastSets[prevData.lastSets.length - 1] || null;
          const prevBpm = prevData.lastBpms?.[workIdx] || prevData.lastBpms?.[prevData.lastBpms.length - 1] || 0;
          workIdx++;
          s.prevText = formatPrevSetText(ex, prevSet, prevBpm);
          if (!s.done) {
            s.weight_kg = (ex.fixedWeight && Number(ex.defaultWeight) > 0)
              ? String(Number(prevSet?.weight_kg) > 0 ? prevSet.weight_kg : ex.defaultWeight)
              : (prevSet
                  ? ((ex.isCardio && !(Number(prevSet.weight_kg) > 0)) ? '' : String(prevSet.weight_kg))
                  : fallbackWeight);
            s.reps = prevSet ? String(prevSet.reps) : fallbackReps;
            s.bpm = prevBpm > 0 ? String(prevBpm) : '';
            s.customWeight = false;
          }
        });

        saveActiveWorkout();
        renderActiveWorkout();
        showToast(`Variante sélectionnée : ${nextVar.label}`);
        return;
      }

      // Quick Band Color Selector
      const qbBtn = e.target.closest('[data-quick-band]');
      if (qbBtn) {
        const [exIdx, level] = qbBtn.dataset.quickBand.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        if (!ex) return;
        const bInfo = getBandInfo(level);
        if (!bInfo) return;
        let updatedAny = false;
        ex.sets.forEach((s, sIdx) => {
          if (s.done || s.warmup) return;
          s.weight_kg = String(level);
          updatedAny = true;
          const setBtn = activeContainer.querySelector(`button[data-cycle-band="${exIdx}:${sIdx}"]`);
          if (setBtn) {
            setBtn.className = `band-set-btn ${bInfo.cls}`;
            setBtn.textContent = `${bInfo.dot} ${bInfo.label}`;
          }
        });
        if (!updatedAny) {
          showToast('Toutes les séries de cet exercice sont déjà validées');
          return;
        }
        const bar = activeContainer.querySelector(`[data-band-bar="${exIdx}"]`);
        if (bar) {
          bar.querySelectorAll('.qb-btn').forEach((btn) => {
            const btnLvl = Number(btn.dataset.quickBand.split(':')[1]);
            btn.classList.toggle('active', btnLvl === level);
          });
        }
        saveActiveWorkout();
        return;
      }

      // Cycle Single Set Elastic Band Color
      const cycleBandBtn = e.target.closest('[data-cycle-band]');
      if (cycleBandBtn) {
        const [exIdx, sIdx] = cycleBandBtn.dataset.cycleBand.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        const curLvl = Math.round(Number(s.weight_kg) || 0);
        const nextLvl = curLvl >= 1 && curLvl < 4 ? curLvl + 1 : 1;
        const bInfo = getBandInfo(nextLvl);
        s.weight_kg = String(nextLvl);
        if (bInfo) {
          cycleBandBtn.className = `band-set-btn ${bInfo.cls}`;
          cycleBandBtn.textContent = `${bInfo.dot} ${bInfo.label}`;
        }
        const bar = activeContainer.querySelector(`[data-band-bar="${exIdx}"]`);
        if (bar) {
          const refSets = ex.sets.filter((it) => !it.warmup && !it.done);
          const allSame = refSets.length > 0 && refSets.every((it) => Math.round(Number(it.weight_kg) || 0) === nextLvl);
          bar.querySelectorAll('.qb-btn').forEach((btn) => {
            const btnLvl = Number(btn.dataset.quickBand.split(':')[1]);
            btn.classList.toggle('active', allSame && btnLvl === nextLvl);
          });
        }
        saveActiveWorkout();
        return;
      }

      // Quick Weight Adjustment
      const qwBtn = e.target.closest('[data-quick-weight]');
      if (qwBtn) {
        const [exIdx, delta] = qwBtn.dataset.quickWeight.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        if (!ex) return;
        let updatedAny = false;
        ex.sets.forEach((s, sIdx) => {
          if (s.done || s.warmup) return;
          const cur = parseFloat(s.weight_kg) || 0;
          const next = Math.max(0, Math.round((cur + delta) * 2) / 2);
          s.weight_kg = String(next);
          updatedAny = true;
          const inputEl = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${sIdx}"][data-field="weight_kg"]`);
          if (inputEl) inputEl.value = s.weight_kg;
        });
        if (!updatedAny) {
          showToast('Toutes les séries de cet exercice sont déjà validées');
          return;
        }
        saveActiveWorkout();
        updateActiveProgressBar();
        return;
      }

      // Reps / Duration Stepper
      const stepBtn = e.target.closest('[data-step-rep]');
      if (stepBtn) {
        const [exIdx, sIdx, delta] = stepBtn.dataset.stepRep.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        const cur = parseInt(s.reps, 10) || 0;
        s.reps = String(Math.max(1, cur + delta));
        const inputEl = activeContainer.querySelector(`input[data-ex="${exIdx}"][data-set="${sIdx}"][data-field="reps"]`);
        if (inputEl) inputEl.value = s.reps;
        if (ex.isTimed) {
          const tBtn = activeContainer.querySelector(`button[data-start-timed="${exIdx}:${sIdx}"]`);
          if (tBtn) tBtn.textContent = getTimedButtonLabel(ex, s.reps);
        }
        saveActiveWorkout();
        updateActiveProgressBar();
        return;
      }

      // 1-Tap Adaptive Progression Apply (supports weighted timed carries!)
      const progBtn = e.target.closest('[data-apply-progress]');
      if (progBtn) {
        const exIdx = Number(progBtn.dataset.applyProgress);
        const ex = activeWorkout.exercises[exIdx];
        const adv = ex?.advice;
        if (!ex || !adv) return;

        if (adv.onlyFirstSetRep) {
          const firstUnchecked = ex.sets.find((s) => !s.done && !s.warmup);
          if (firstUnchecked) firstUnchecked.reps = String(adv.suggestedReps);
        } else {
          ex.sets.forEach((s) => {
            if (s.done || s.warmup) return;
            if ((!ex.isTimed || ex.hasWeight) && adv.suggestedWeight !== null && adv.suggestedWeight !== undefined) {
              s.weight_kg = String(adv.suggestedWeight);
            }
            if (adv.suggestedReps) {
              s.reps = String(adv.suggestedReps);
            }
          });
        }
        ex.progressionApplied = true;
        saveActiveWorkout();
        renderActiveWorkout();
        showToast(`Suggestion appliquée : ${adv.actionLabel}`);
        return;
      }

      // Start Timed Exercise Countdown
      const timedBtn = e.target.closest('[data-start-timed]');
      if (timedBtn) {
        const [exIdx, sIdx] = timedBtn.dataset.startTimed.split(':').map(Number);
        startTimedSet(exIdx, sIdx);
        return;
      }

      // Toggle Web Bluetooth Live HR for Cardio set
      const bleBtn = e.target.closest('[data-ble-workout]');
      if (bleBtn) {
        const [exIdx, sIdx] = bleBtn.dataset.bleWorkout.split(':').map(Number);
        const st = bleHr.getState();
        const activeHere = (st.status === 'connected' || st.status === 'connecting')
          && st.targetContext?.mode === 'workout'
          && st.targetContext.exIdx === exIdx
          && st.targetContext.sIdx === sIdx;
        if (activeHere) {
          bleHr.disconnect();
          return;
        }
        if (!isWebBluetoothSupported()) {
          showToast('Web Bluetooth non disponible (utilisez Chrome Android/PC)');
          return;
        }
        bleHr.connect({ mode: 'workout', exIdx, sIdx }).catch(() => {});
        return;
      }

      const feelBtn = e.target.closest('[data-cycle-feel]');
      if (feelBtn) {
        const ex = activeWorkout.exercises[Number(feelBtn.dataset.cycleFeel)];
        if (!ex) return;
        const cur = ex.feel || 'clean';
        ex.feel = cur === 'clean' ? 'hard' : (cur === 'hard' ? 'pain' : 'clean');
        saveActiveWorkout();
        renderActiveWorkout();
        const msg = ex.feel === 'pain'
          ? '⚠️ Gêne notée : la hausse de charge sera gelée la prochaine fois'
          : (ex.feel === 'hard'
              ? '⚡ Ressenti limite noté : charge consolidée la prochaine fois'
              : '✓ Ressenti propre');
        showToast(msg);
        return;
      }

      const symBtn = e.target.closest('[data-cycle-sym]');
      if (symBtn) {
        const ex = activeWorkout.exercises[Number(symBtn.dataset.cycleSym)];
        if (!ex) return;
        const cur = ex.sym || 'eq';
        ex.sym = cur === 'eq' ? 'r_weak' : (cur === 'r_weak' ? 'l_weak' : 'eq');
        saveActiveWorkout();
        renderActiveWorkout();
        const msg = ex.sym === 'r_weak'
          ? '⇄ Symétrie : côté droit plus faible noté'
          : (ex.sym === 'l_weak' ? '⇄ Symétrie : côté gauche plus faible noté' : '⇄ Symétrie : Gauche = Droite');
        showToast(msg);
        return;
      }

      const cueBtn = e.target.closest('[data-toggle-cue]');
      if (cueBtn) {
        const ex = activeWorkout.exercises[Number(cueBtn.dataset.toggleCue)];
        if (!ex) return;
        ex.cueOpen = !ex.cueOpen;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const skipBtn = e.target.closest('[data-toggle-skip]');
      if (skipBtn) {
        const ex = activeWorkout.exercises[Number(skipBtn.dataset.toggleSkip)];
        if (!ex) return;
        ex.skipped = !ex.skipped;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const expBtn = e.target.closest('[data-toggle-expand]');
      if (expBtn) {
        const ex = activeWorkout.exercises[Number(expBtn.dataset.toggleExpand)];
        if (!ex) return;
        ex.forceExpanded = !ex.forceExpanded;
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const deferBtn = e.target.closest('[data-defer-group]');
      if (deferBtn) {
        const [startIdx, count] = deferBtn.dataset.deferGroup.split(':').map(Number);
        if (startIdx + count >= activeWorkout.exercises.length) {
          showToast('Déjà en fin de séance');
          return;
        }
        if (activeTimedSet) stopTimedSet(true);
        const moved = activeWorkout.exercises.splice(startIdx, count);
        const finIdx = activeWorkout.exercises.findIndex((e) => e.priority === 'Finition');
        if (finIdx !== -1 && finIdx >= startIdx) {
          activeWorkout.exercises.splice(finIdx, 0, ...moved);
        } else {
          activeWorkout.exercises.push(...moved);
        }
        saveActiveWorkout();
        renderActiveWorkout();
        showToast('Bloc déplacé plus bas dans la séance');
        return;
      }

      const warmupBtn = e.target.closest('[data-toggle-warmup]');
      if (warmupBtn) {
        const [exIdx, sIdx] = warmupBtn.dataset.toggleWarmup.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        s.warmup = !s.warmup;
        saveActiveWorkout();
        renderActiveWorkout();
        showToast(s.warmup ? 'Série marquée en échauffement (W)' : 'Série remise en série de travail');
        return;
      }

      const addWarmupBtn = e.target.closest('[data-add-warmup]');
      if (addWarmupBtn) {
        const ex = activeWorkout.exercises[Number(addWarmupBtn.dataset.addWarmup)];
        if (!ex) return;
        const firstWork = ex.sets.find((s) => !s.warmup) || ex.sets[0];
        const workW = parseFloat(firstWork?.weight_kg) || 0;
        const warmupW = ex.isAssisted
          ? (workW > 0 ? Math.round((workW * 1.4) / 2.5) * 2.5 : 30)
          : (workW > 0 ? Math.max(0, Math.round((workW * 0.5) / 2.5) * 2.5) : 0);
        ex.sets.unshift({
          weight_kg: warmupW > 0 ? String(warmupW) : '',
          reps: String(Math.max(12, ex.repMax || 12)),
          prevText: 'Échauf.',
          done: false,
          warmup: true,
          completed_at: null,
          customWeight: false
        });
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const toggleBtn = e.target.closest('[data-toggle-set]');
      if (toggleBtn) {
        const [exIdx, sIdx] = toggleBtn.dataset.toggleSet.split(':').map(Number);
        const ex = activeWorkout.exercises[exIdx];
        const s = ex?.sets[sIdx];
        if (!s) return;
        s.done = !s.done;
        s.completed_at = s.done ? new Date().toISOString() : null;
        if (s.done) {
          const bleSt = bleHr.getState();
          if (bleSt.status === 'connected'
            && bleSt.targetContext?.mode === 'workout'
            && bleSt.targetContext.exIdx === exIdx
            && bleSt.targetContext.sIdx === sIdx) {
            if (bleSt.metrics.avgBpm > 0) s.bpm = String(bleSt.metrics.avgBpm);
            bleHr.disconnect();
          }
        }
        if (s.done && activeTimedSet && activeTimedSet.exIdx === exIdx && activeTimedSet.sIdx === sIdx) {
          stopTimedSet(true);
        }
        if (!s.done) ex.forceExpanded = true;
        else if (isExerciseCompleted(ex)) ex.forceExpanded = false;
        saveActiveWorkout();
        renderActiveWorkout();
        if (s.done) handlePostSetChecked(exIdx, sIdx);
        return;
      }

      const addBtn = e.target.closest('[data-add-set]');
      if (addBtn) {
        const ex = activeWorkout.exercises[Number(addBtn.dataset.addSet)];
        if (!ex) return;
        const last = [...ex.sets].reverse().find((s) => !s.warmup) || ex.sets[ex.sets.length - 1] || { weight_kg: '', reps: String(ex.repMin || 10), prevText: '—' };
        ex.sets.push({ weight_kg: last.weight_kg, reps: last.reps, prevText: last.prevText, done: false, warmup: false, completed_at: null, customWeight: false });
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const delBtn = e.target.closest('[data-del-set]');
      if (delBtn) {
        const exIdx = Number(delBtn.dataset.delSet);
        const ex = activeWorkout.exercises[exIdx];
        if (!ex || ex.sets.length <= 1) return;
        if (activeTimedSet && activeTimedSet.exIdx === exIdx && activeTimedSet.sIdx >= ex.sets.length - 1) {
          stopTimedSet(true);
        }
        ex.sets.pop();
        saveActiveWorkout();
        renderActiveWorkout();
        return;
      }

      const restBtn = e.target.closest('[data-start-rest]');
      if (restBtn) {
        startRestTimer(Number(restBtn.dataset.startRest));
      }
    });

    // Timed Banner Controls
    $('btnTimedPause').addEventListener('click', toggleTimedPause);
    $('btnTimedSkipPhase').addEventListener('click', advanceTimedPhase);
    $('btnTimedStop').addEventListener('click', () => stopTimedSet(true));

    // Docked Rest Bar
    $('btnRestMinus').addEventListener('click', () => {
      if (!restEndTime) return;
      unlockAudioAndSpeech();
      lastRestTickSec = null;
      restEndTime = Math.max(Date.now(), restEndTime - 15000);
      if (activeWorkout) { activeWorkout.restEndTime = restEndTime; saveActiveWorkout(); }
      tickRestTimer();
    });
    $('btnRestPlus').addEventListener('click', () => {
      unlockAudioAndSpeech();
      lastRestTickSec = null;
      if (!restEndTime || restSecondsLeft <= 0) startRestTimer(30);
      else {
        restEndTime += 15000;
        if (activeWorkout) { activeWorkout.restEndTime = restEndTime; saveActiveWorkout(); }
        tickRestTimer();
      }
    });
    $('btnRestSkip').addEventListener('click', stopRestTimer);
    $('btnFinishWorkout').addEventListener('click', openFinishModal);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (activeWorkout) {
          requestWakeLock();
          if (restEndTime) tickRestTimer();
          if (activeTimedSet) tickTimedSet();
        }
        if (navigator.onLine && Date.now() - lastSyncAttemptAt > 60000) {
          syncWithCloud(true);
        }
      }
    });
    window.addEventListener('online', () => syncWithCloud(true));

    // Finish Modal (mouse + keyboard Space/Enter a11y)
    const toggleFinishSauna = () => {
      finishModalState.sauna = !finishModalState.sauna;
      $('switchFinishSauna').classList.toggle('on', finishModalState.sauna);
      $('switchFinishSauna').setAttribute('aria-checked', String(finishModalState.sauna));
    };
    $('finishSaunaRow').addEventListener('click', toggleFinishSauna);
    $('switchFinishSauna').addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleFinishSauna(); }
    });
    $('btnConfirmFinish').addEventListener('click', confirmFinishWorkout);

    // History Filters & Quick Jump to Settings
    $('btnJumpSettings')?.addEventListener('click', () => {
      $('historySettingsAnchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.querySelectorAll('#historyFilterBar .filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        historyFilter = btn.dataset.hfilter;
        historyVisibleLimit = 12;
        renderHistoryView();
      });
    });

    // Plan Editor
    document.querySelectorAll('[data-plan-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentPlanTab = btn.dataset.planTab;
        renderPlanView();
      });
    });
    $('btnAddPlanExo').addEventListener('click', () => openEditExoModal(null));
    $('btnResetDefaultPlans').addEventListener('click', async () => {
      if (!confirm('Restaurer le programme Séance A, Séance B & Séance Maison d’origine ?')) return;
      plans = cloneDefaultPlans();
      await pushPlanConfigToCloud();
      renderPlanView();
      showToast('Programme par défaut restauré');
    });

    $('planExercisesList').addEventListener('click', async (e) => {
      const plan = plans[currentPlanTab];
      const moveBtn = e.target.closest('[data-move-exo]');
      if (moveBtn) {
        const [idx, dir] = moveBtn.dataset.moveExo.split(':').map(Number);
        const targetIdx = idx + dir;
        if (targetIdx < 0 || targetIdx >= plan.exercises.length) return;
        const [item] = plan.exercises.splice(idx, 1);
        plan.exercises.splice(targetIdx, 0, item);
        renderPlanView();
        await pushPlanConfigToCloud();
        return;
      }

      const editBtn = e.target.closest('[data-edit-exo]');
      if (editBtn) {
        openEditExoModal(Number(editBtn.dataset.editExo));
        return;
      }

      const delBtn = e.target.closest('[data-delete-exo]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.deleteExo);
        if (!confirm(`Supprimer "${plan.exercises[idx]?.name}" de la ${plan.shortName} ?`)) return;
        plan.exercises.splice(idx, 1);
        renderPlanView();
        await pushPlanConfigToCloud();
        showToast('Exercice supprimé');
      }
    });

    // Ad-hoc Exercise
    $('btnAddAdHocExo').addEventListener('click', openAdHocModal);
    $('adHocPreset').addEventListener('change', (e) => {
      const presetId = e.target.value;
      if (!presetId) return;
      const item = getLibraryCatalog(plans).find((c) => c.id === presetId);
      if (!item) return;
      $('adHocName').value = item.name;
      $('adHocChain').value = item.chain || 'bras';
      $('adHocRest').value = item.restSec ?? 60;
      $('adHocSets').value = item.sets || 3;
      $('adHocRepMin').value = item.repMin || 10;
      $('adHocRepMax').value = item.repMax || 12;
    });
    $('formAddAdHoc').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeWorkout) return;
      const presetId = $('adHocPreset').value;
      const preset = presetId ? getLibraryCatalog(plans).find((c) => c.id === presetId) : null;
      const name = $('adHocName').value.trim();
      if (!name) return;
      const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36);
      const exId = preset ? preset.id : ('adhoc_' + (slug || generateUid('exo')));
      const setsCount = Math.max(1, parseInt($('adHocSets').value, 10) || 3);
      const repMin = Math.max(1, parseInt($('adHocRepMin').value, 10) || 10);
      const repMax = Math.max(repMin, parseInt($('adHocRepMax').value, 10) || repMin);
      const parsedRest = parseInt($('adHocRest').value, 10);
      const restSec = Number.isNaN(parsedRest) ? 60 : Math.max(0, parsedRest);
      const isTimed = Boolean(preset?.isTimed || preset?.isMinutes);
      const isMinutes = Boolean(preset?.isMinutes);
      const isAssisted = Boolean(preset?.isAssisted);
      const isBand = Boolean(preset?.isBand);
      const isBodyweight = Boolean(preset?.isBodyweight);
      const hasWeight = Boolean(preset?.hasWeight);
      const perSide = Boolean(preset?.perSide);

      const prev = getPreviousExerciseData(sessions, allSets, plans, exId);
      const sets = [];
      for (let i = 0; i < setsCount; i++) {
        const prevSet = prev.lastSets[i] || prev.lastSets[prev.lastSets.length - 1] || null;
        sets.push({
          weight_kg: prevSet ? String(prevSet.weight_kg) : ((isBodyweight || (isTimed && !hasWeight)) ? '0' : (isBand ? '1' : '')),
          reps: prevSet ? String(prevSet.reps) : String(repMin),
          prevText: formatPrevSetText({ isTimed, isMinutes, isBand, isBodyweight, hasWeight }, prevSet),
          done: false,
          warmup: false,
          completed_at: null,
          customWeight: false
        });
      }

      const adHocObj = {
        exerciseId: exId,
        planExerciseId: exId,
        name,
        block: 'PONCTUEL',
        stage: 'EXERCICES PONCTUELS',
        priority: 'Option',
        chain: $('adHocChain').value,
        repMin, repMax, restSec,
        isAssisted, isTimed, isMinutes, isBand, isBodyweight, hasWeight, perSide,
        cue: preset?.cue || '',
        note: preset?.note || '',
        variants: null,
        advice: prev.advice,
        progressionApplied: false,
        cueOpen: false,
        skipped: false,
        forceExpanded: false,
        sets
      };

      const finIdx = activeWorkout.exercises.findIndex((x) => x.priority === 'Finition');
      if (finIdx !== -1) activeWorkout.exercises.splice(finIdx, 0, adHocObj);
      else activeWorkout.exercises.push(adHocObj);

      $('modalAddAdHoc').classList.add('hidden');
      saveActiveWorkout();
      renderActiveWorkout();
      showToast(`Ajouté à la séance : ${name}`);
    });

    // Preset & Variants Editor
    $('editExoPreset').addEventListener('change', (e) => {
      const presetId = e.target.value;
      if (!presetId) return;
      const item = getLibraryCatalog(plans).find((c) => c.id === presetId);
      if (!item) return;
      $('editExoId').value = '__NEW__' + item.id;
      $('editExoName').value = item.name;
      $('editExoChain').value = item.chain || 'poussee';
      $('editExoSets').value = item.sets || 3;
      $('editExoRepMin').value = item.repMin || 10;
      $('editExoRepMax').value = item.repMax || 12;
      $('editExoRest').value = item.restSec ?? 60;
      $('editExoAssisted').checked = Boolean(item.isAssisted);
      $('editExoTimed').checked = Boolean(item.isTimed);
      $('editExoMinutes').checked = Boolean(item.isMinutes);
      $('editExoPerSide').checked = Boolean(item.perSide);
      $('editExoBand').checked = Boolean(item.isBand);
      $('editExoHasWeight').checked = Boolean(item.hasWeight);
      $('editExoBodyweight').checked = Boolean(item.isBodyweight);
      $('editExoCue').value = item.cue || '';
      $('editExoNote').value = item.note || '';
    });

    $('btnAddVariantRow').addEventListener('click', () => {
      const baseId = $('editExoId').value.replace('__NEW__', '');
      const baseName = $('editExoName').value.trim() || 'Variante 1';
      const baseNote = $('editExoNote').value.trim();
      if (editingVariants.length === 0) {
        editingVariants.push({ id: baseId, label: 'Principal', name: baseName, note: baseNote });
      }
      editingVariants.push({
        id: generateUid(baseId + '_v'),
        label: `Variante ${editingVariants.length + 1}`,
        name: `${baseName} (var. ${editingVariants.length + 1})`,
        note: ''
      });
      renderEditVariantsList();
    });

    $('editExoVariantsList').addEventListener('input', (e) => {
      const row = e.target.closest('[data-var-idx]');
      const field = e.target.dataset.varField;
      if (!row || !field) return;
      const idx = Number(row.dataset.varIdx);
      if (editingVariants[idx]) editingVariants[idx][field] = e.target.value;
    });

    $('editExoVariantsList').addEventListener('click', (e) => {
      const remBtn = e.target.closest('[data-remove-variant]');
      if (!remBtn) return;
      const idx = Number(remBtn.dataset.removeVariant);
      if (idx === 0) return;
      editingVariants.splice(idx, 1);
      if (editingVariants.length <= 1) editingVariants = [];
      renderEditVariantsList();
    });

    $('formEditExo').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawId = $('editExoId').value;
      const pKey = $('editExoPlan').value;
      const plan = plans[pKey];
      const isNew = rawId.startsWith('__NEW__');
      let id = isNew ? rawId.replace('__NEW__', '') : rawId;
      if (isNew && plan.exercises.some((x) => x.id === id)) {
        id = generateUid(id);
      }

      const cleanedVariants = editingVariants
        .map((v) => {
          const item = {
            id: v.id || generateUid(id + '_v'),
            label: (v.label || '').trim() || 'Variante',
            name: (v.name || '').trim() || $('editExoName').value.trim(),
            note: (v.note || '').trim()
          };
          VARIANT_OVERRIDE_KEYS.forEach((k) => {
            if (v[k] !== undefined) item[k] = v[k];
          });
          if (v.cue !== undefined) item.cue = v.cue;
          return item;
        })
        .filter((v) => v.name);

      const repMinVal = Math.max(1, parseInt($('editExoRepMin').value, 10) || 10);
      const parsedRepMax = parseInt($('editExoRepMax').value, 10);
      const repMaxVal = Math.max(repMinVal, Number.isNaN(parsedRepMax) ? repMinVal : parsedRepMax);
      const parsedRest = parseInt($('editExoRest').value, 10);
      const restSecVal = Number.isNaN(parsedRest) ? 60 : Math.max(0, parsedRest);

      const obj = {
        id,
        name: $('editExoName').value.trim(),
        block: $('editExoBlock').value.trim() || 'BLOC',
        stage: $('editExoStage').value.trim() || 'ÉTAPE 1',
        priority: $('editExoPriority').value,
        chain: $('editExoChain').value,
        sets: Math.max(1, parseInt($('editExoSets').value, 10) || 3),
        repMin: repMinVal,
        repMax: repMaxVal,
        restSec: restSecVal,
        isAssisted: $('editExoAssisted').checked,
        isTimed: $('editExoTimed').checked || $('editExoMinutes').checked,
        isMinutes: $('editExoMinutes').checked,
        isCardio: $('editExoChain').value === 'cardio',
        perSide: $('editExoPerSide').checked,
        isBand: $('editExoBand').checked,
        hasWeight: $('editExoHasWeight').checked,
        isBodyweight: $('editExoBodyweight').checked,
        cue: $('editExoCue').value.trim(),
        note: $('editExoNote').value.trim()
      };

      if (cleanedVariants.length > 1) {
        cleanedVariants[0].id = id;
        obj.variants = cleanedVariants;
      }

      if (isNew) {
        plan.exercises.push(obj);
      } else {
        const idx = plan.exercises.findIndex((x) => x.id === id);
        if (idx !== -1) {
          const prev = plan.exercises[idx];
          if (Array.isArray(prev.phases)) obj.phases = prev.phases;
          if (prev.altPair) obj.altPair = prev.altPair;
          if (prev.autoRotateVariants) obj.autoRotateVariants = true;
          if (prev.isCardio) obj.isCardio = true;
          if (prev.defaultWeight !== undefined) obj.defaultWeight = prev.defaultWeight;
          if (prev.defaultReps !== undefined) obj.defaultReps = prev.defaultReps;
          if (prev.noProgress !== undefined) obj.noProgress = prev.noProgress;
          if (prev.fixedWeight !== undefined) obj.fixedWeight = prev.fixedWeight;
          if (prev.maxSec !== undefined) obj.maxSec = prev.maxSec;
          if (prev.isMaxTest !== undefined) obj.isMaxTest = prev.isMaxTest;
          if (prev.isStopwatch !== undefined) obj.isStopwatch = prev.isStopwatch;
          if (prev.keepInRush !== undefined) obj.keepInRush = prev.keepInRush;
          plan.exercises[idx] = obj;
        }
      }

      $('modalEditExo').classList.add('hidden');
      renderPlanView();
      await pushPlanConfigToCloud();
      showToast('Programme mis à jour');
    });

    // Stats Tab
    document.querySelectorAll('#statsSubTabBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsSubTab = btn.dataset.statsSub;
        renderStatsView();
      });
    });
    document.querySelectorAll('#anatomyModeBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        anatomyMode = btn.dataset.amode;
        renderAnatomyCard();
      });
    });
    $('statsAnatomySvgWrap')?.addEventListener('click', (e) => {
      const part = e.target.closest('[data-muscle-region]');
      if (!part) return;
      const regId = part.dataset.muscleRegion;
      selectedAnatomyRegion = selectedAnatomyRegion === regId ? null : regId;
      renderAnatomyCard();
    });
    $('statsPerfTestsBody')?.addEventListener('click', (e) => {
      const tile = e.target.closest('[data-open-perf-exo]');
      if (!tile) return;
      const targetId = tile.dataset.openPerfExo;
      if (!targetId) return;
      statsSubTab = 'charges';
      statsScope = 'M';
      selectedStatsExoId = targetId;
      selectedChartPointIdx = null;
      renderStatsView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.querySelectorAll('#statsScopeBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsScope = btn.dataset.scope;
        selectedChartPointIdx = null;
        selectedOverviewIdx = null;
        renderStatsView();
      });
    });
    document.querySelectorAll('#statsPeriodBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsPeriod = btn.dataset.period;
        renderStatsView();
      });
    });
    $('btnMonthlyPrev')?.addEventListener('click', () => {
      if (statsMonthOffset > -12) {
        statsMonthOffset--;
        renderMonthlySummaryCard();
      }
    });
    $('btnMonthlyNext')?.addEventListener('click', () => {
      if (statsMonthOffset < 0) {
        statsMonthOffset++;
        renderMonthlySummaryCard();
      }
    });
    $('btnCopyMonthly')?.addEventListener('click', async () => {
      const text = formatMonthlyReportText(getSelectedMonthlyReport());
      try {
        await navigator.clipboard.writeText(text);
        showToast('Bilan du mois copié');
      } catch (_) {
        showToast('Impossible de copier automatiquement');
      }
    });
    $('statsMonthlyBody')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-monthly-exo]');
      if (!btn) return;
      const exId = btn.dataset.monthlyExo;
      statsSubTab = 'charges';
      const sel = $('statsExoSelect');
      if (sel && !Array.from(sel.options).some((o) => o.value === exId)) {
        statsScope = 'all';
      }
      selectedStatsExoId = exId;
      selectedChartPointIdx = null;
      renderStatsView();
      if ($('statsExoSelect')) $('statsExoSelect').value = exId;
      renderExerciseProgression(exId);
      $('statsExoSelect')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    document.querySelectorAll('#statsOverviewGranBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsOverviewGran = btn.dataset.gran;
        selectedOverviewIdx = null;
        renderOverviewTimeSeries();
      });
    });
    document.querySelectorAll('#statsOverviewMetricBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsOverviewMetric = btn.dataset.ometric;
        selectedOverviewIdx = null;
        renderOverviewTimeSeries();
      });
    });
    $('statsOverviewChart')?.addEventListener('click', (e) => {
      const bar = e.target.closest('[data-overview-bar]');
      if (!bar) return;
      selectedOverviewIdx = Number(bar.dataset.overviewBar);
      renderOverviewTimeSeries();
    });
    $('statsHeatmap')?.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-hmap-date]');
      if (!cell) return;
      const d = cell.dataset.hmapDate;
      selectedHeatmapDate = selectedHeatmapDate === d ? null : d;
      renderHeatmap();
    });
    document.querySelectorAll('#statsMetricBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsMetric = btn.dataset.metric;
        selectedChartPointIdx = null;
        renderExerciseProgression(selectedStatsExoId);
      });
    });
    document.querySelectorAll('#statsCardioMetricBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statsCardioMetric = btn.dataset.cmetric;
        selectedChartPointIdx = null;
        renderExerciseProgression(selectedStatsExoId);
      });
    });
    $('statsExoSelect').addEventListener('change', (e) => {
      selectedStatsExoId = e.target.value;
      selectedChartPointIdx = null;
      renderExerciseProgression(selectedStatsExoId);
      document.querySelectorAll('#statsPrTableWrap tr.pr-row').forEach((tr) => {
        tr.classList.toggle('selected', tr.dataset.selectPrExo === selectedStatsExoId);
      });
    });
    $('statsExoChart').addEventListener('click', (e) => {
      const pt = e.target.closest('[data-chart-pt]');
      if (!pt) return;
      selectedChartPointIdx = Number(pt.dataset.chartPt);
      renderExerciseProgression(selectedStatsExoId);
    });
    $('statsPrTableWrap').addEventListener('click', (e) => {
      const row = e.target.closest('[data-select-pr-exo]');
      if (!row) return;
      selectedStatsExoId = row.dataset.selectPrExo;
      selectedChartPointIdx = null;
      $('statsExoSelect').value = selectedStatsExoId;
      renderExerciseProgression(selectedStatsExoId);
      document.querySelectorAll('#statsPrTableWrap tr.pr-row').forEach((tr) => {
        tr.classList.toggle('selected', tr.dataset.selectPrExo === selectedStatsExoId);
      });
      $('statsExoSelect').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // Appearance
    $('btnThemeDark').addEventListener('click', async () => {
      theme = 'dark';
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });
    $('btnThemeLight').addEventListener('click', async () => {
      theme = 'light';
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });
    $('accentSwatches').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-accent]');
      if (!btn) return;
      accent = btn.dataset.accent;
      applyThemeAndAccent();
      await pushPlanConfigToCloud();
    });
    $('btnTestSound')?.addEventListener('click', () => {
      playTestTimerSequence();
      showToast('Test sonore : 3, 2, 1… fin !');
    });

    // History Actions (Accordion, Load More, Edit & Delete)
    $('historyList').addEventListener('click', async (e) => {
      const loadMoreBtn = e.target.closest('#btnLoadMoreHistory');
      if (loadMoreBtn) {
        historyVisibleLimit += 15;
        renderHistoryView();
        return;
      }
      const toggleHistBtn = e.target.closest('[data-toggle-hist]');
      if (toggleHistBtn) {
        const sid = toggleHistBtn.dataset.toggleHist;
        if (expandedHistoryIds.has(sid)) expandedHistoryIds.delete(sid);
        else expandedHistoryIds.add(sid);
        renderHistoryView();
        return;
      }
      const editBtn = e.target.closest('[data-edit-session]');
      if (editBtn) {
        openEditSessionModal(editBtn.dataset.editSession);
        return;
      }

      const delBtn = e.target.closest('[data-del-session]');
      if (!delBtn) return;
      const sid = delBtn.dataset.delSession;
      if (!confirm('Supprimer définitivement cette séance ?')) return;
      sessions = sessions.filter((s) => s.id !== sid);
      allSets = allSets.filter((st) => st.session_id !== sid);
      pendingUpserts = pendingUpserts.filter((id) => id !== sid);
      if (!pendingDeletes.includes(sid)) pendingDeletes.push(sid);
      if (!deletedTombstones.includes(sid)) deletedTombstones = [...deletedTombstones, sid].slice(-200);
      saveLocalCache();
      renderHistoryView();
      try {
        await deleteSessionRemote(getEffectiveUserId(currentUsername), sid, currentPinHash);
        pendingDeletes = pendingDeletes.filter((id) => id !== sid);
        saveLocalCache(true);
        await pushPlanConfigToCloud();
        showToast('Séance supprimée');
      } catch (_) {
        showToast('Supprimée localement (synchro D1 en attente)');
      }
    });

    // Edit Past Session Modal Events (mouse + keyboard Space/Enter a11y)
    const toggleEditSauna = () => {
      if (!editSessionState) return;
      editSessionState.sauna = !editSessionState.sauna;
      $('switchEditSessSauna').classList.toggle('on', editSessionState.sauna);
      $('switchEditSessSauna').setAttribute('aria-checked', String(editSessionState.sauna));
    };
    $('editSessSaunaRow').addEventListener('click', toggleEditSauna);
    $('switchEditSessSauna').addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleEditSauna(); }
    });
    $('editSessSetsList').addEventListener('input', (e) => {
      if (!editSessionState) return;
      const idx = e.target.dataset.esIdx;
      const field = e.target.dataset.esField;
      if (idx === undefined || !field) return;
      const st = editSessionState.sets[Number(idx)];
      if (st) st[field] = e.target.value;
    });
    $('editSessSetsList').addEventListener('change', (e) => {
      if (!editSessionState) return;
      const idx = e.target.dataset.esIdx;
      const field = e.target.dataset.esField;
      if (idx === undefined || !field) return;
      const st = editSessionState.sets[Number(idx)];
      if (st) st[field] = e.target.value;
    });
    $('editSessSetsList').addEventListener('click', (e) => {
      if (!editSessionState) return;
      const wBtn = e.target.closest('[data-es-warmup]');
      if (wBtn) {
        const st = editSessionState.sets[Number(wBtn.dataset.esWarmup)];
        if (st) {
          st.is_warmup = st.is_warmup ? 0 : 1;
          renderEditSessionSets();
        }
        return;
      }
      const delBtn = e.target.closest('[data-es-del]');
      if (delBtn) {
        editSessionState.sets.splice(Number(delBtn.dataset.esDel), 1);
        renderEditSessionSets();
      }
    });
    $('btnSaveEditSession').addEventListener('click', saveEditedSession);

    // Account Switcher (scoped cache, optional PIN auth & quick sync link)
    const updateAccountPreview = (val) => {
      const prev = $('accountIdPreview');
      if (prev) prev.textContent = `Clé D1 normalisée : ${getEffectiveUserId(val)}`;
    };
    $('inputUsername').addEventListener('input', (e) => updateAccountPreview(e.target.value));
    const openAcct = () => {
      $('inputUsername').value = currentUsername;
      updateAccountPreview(currentUsername);
      if ($('inputAccountPin')) $('inputAccountPin').value = '';
      if ($('btnClearAccountPin')) $('btnClearAccountPin').classList.toggle('hidden', !remoteHasPin && !currentPinHash);
      if ($('pinStatusHint')) {
        $('pinStatusHint').textContent = (remoteHasPin || currentPinHash)
          ? '🔒 PIN actif sur ce compte. Saisissez un nouveau PIN pour le changer, ou laissez vide pour le conserver.'
          : 'Optionnel : ajoutez un code PIN pour protéger votre accès API Cloudflare D1 (haché SHA-256).';
      }
      const hasLocalData = sessions.length > 0 || allSets.length > 0;
      const wrap = $('accountTransferWrap');
      wrap.classList.toggle('hidden', !hasLocalData);
      $('checkTransferLocal').checked = !currentUsername && hasLocalData;
      $('modalAccount').classList.remove('hidden');
    };
    $('btnSyncStatus').addEventListener('click', openAcct);
    $('btnOpenAccount').addEventListener('click', openAcct);
    $('btnClearAccountPin')?.addEventListener('click', async () => {
      if (!confirm('Retirer la protection par code PIN sur ce compte ?')) return;
      const ok = await pushPlanConfigToCloud({ pinAction: 'clear' });
      if (ok) {
        currentPinHash = '';
        saveUserPinHash(currentUsername, '');
        $('btnClearAccountPin').classList.add('hidden');
        showToast('Code PIN retiré');
      } else {
        showToast('Impossible de retirer le PIN (vérifiez le PIN actuel)');
      }
    });
    $('btnCopySyncLink')?.addEventListener('click', async () => {
      const user = ($('inputUsername')?.value || currentUsername).trim();
      if (!user) {
        showToast('Saisissez d’abord un identifiant (ex: florian)');
        return;
      }
      const rawPin = ($('inputAccountPin')?.value || '').trim();
      const pinH = rawPin ? await hashWorkoutPin(rawPin) : currentPinHash;
      const hashPart = pinH ? `#sync=${encodeURIComponent(user)}:${pinH}` : `#sync=${encodeURIComponent(user)}`;
      const link = `${window.location.origin}${window.location.pathname}${hashPart}`;
      try {
        await navigator.clipboard.writeText(link);
        showToast('🔗 Lien de connexion rapide copié');
      } catch (_) {
        showToast('Impossible de copier le lien');
      }
    });
    $('btnSaveAccount').addEventListener('click', async () => {
      const nextUser = $('inputUsername').value.trim();
      const prevUser = currentUsername;
      const transferLocal = Boolean($('checkTransferLocal').checked);
      const rawPin = ($('inputAccountPin')?.value || '').trim();
      const enteredPinHash = rawPin ? await hashWorkoutPin(rawPin) : '';

      if (nextUser !== prevUser) {
        saveLocalCache(false);
        if (!transferLocal) {
          clearInterval(workoutClockInterval);
          stopRestTimer();
          stopTimedSet(true);
          releaseWakeLock();
        }
        currentUsername = nextUser;
        localStorage.setItem(KEYS.ACTIVE_USER, currentUsername);
        if (!transferLocal) {
          loadLocalCache(currentUsername);
        } else {
          markPlanDirty();
          saveLocalCache(true);
        }
        if (enteredPinHash) {
          currentPinHash = enteredPinHash;
          saveUserPinHash(currentUsername, currentPinHash);
        }
        applyThemeAndAccent();
        renderAll();
      } else if (enteredPinHash) {
        if (!remoteHasPin) {
          const ok = await pushPlanConfigToCloud({ pinAction: 'set', newPinHash: enteredPinHash });
          if (ok) {
            currentPinHash = enteredPinHash;
            saveUserPinHash(currentUsername, currentPinHash);
            showToast('🔒 Code PIN activé sur Cloudflare D1');
          }
        } else {
          currentPinHash = enteredPinHash;
          saveUserPinHash(currentUsername, currentPinHash);
        }
      }
      $('modalAccount').classList.add('hidden');
      syncWithCloud(false);
    });
    $('btnForceSync').addEventListener('click', () => syncWithCloud(false));

    // Export / Copy / Import
    $('btnCopySummary').addEventListener('click', async () => {
      const lines = [`MonCarnetMuscu — Bilan (${sessions.length} séances)`];
      const sorted = [...sessions].sort((a, b) => new Date(b.started_at) - new Date(a.started_at)).slice(0, 15);
      sorted.forEach((s) => {
        const meta = parseSessionMeta(s);
        const count = allSets.filter((st) => st.session_id === s.id && !st.is_warmup).length;
        lines.push(`• ${formatDateFr(s.started_at)} | ${s.name} | ${formatMinutes(s.duration_seconds)} | ${count} séries${meta.sauna ? ' | Sauna' : ''}`);
      });
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        showToast('Bilan copié dans le presse-papiers');
      } catch (_) {
        showToast('Impossible de copier automatiquement');
      }
    });

    $('btnExportJson').addEventListener('click', triggerJsonBackupExport);
    $('btnQuotaExport')?.addEventListener('click', triggerJsonBackupExport);

    $('inputImportJson').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (data.theme) theme = data.theme;
          if (data.accent) accent = data.accent;
          if (data.plans?.A && data.plans?.B) {
            plans = data.plans;
            hydratePlanDefaults(plans);
            markPlanDirty();
          }
          if (Array.isArray(data.sessions)) {
            const map = new Map(sessions.map((s) => [s.id, s]));
            const importedIds = new Set();
            data.sessions.forEach((s) => {
              if (s && s.id) {
                importedIds.add(s.id);
                if (!map.has(s.id)) map.set(s.id, s);
              }
            });
            sessions = Array.from(map.values());
            deletedTombstones = deletedTombstones.filter((id) => !importedIds.has(id));
            pendingDeletes = pendingDeletes.filter((id) => !importedIds.has(id));
          }
          if (Array.isArray(data.allSets)) {
            const setIds = new Set(allSets.map((st) => st.id));
            data.allSets.forEach((st) => {
              if (st && st.id && !setIds.has(st.id)) {
                allSets.push(st);
                setIds.add(st.id);
              }
            });
          }
          normalizeStoreRecords();
          applyThemeAndAccent();
          saveLocalCache();
          renderAll();
          await syncWithCloud(false);
          showToast('Sauvegarde fusionnée et synchronisée');
        } catch (_) {
          showToast('Fichier JSON invalide');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => $(btn.dataset.closeModal).classList.add('hidden'));
    });

    // Close modals on backdrop click or Escape key
    document.querySelectorAll('.og-modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.og-modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    // Auto-select numeric input contents on focus for 1-keystroke editing
    document.addEventListener('focusin', (e) => {
      const t = e.target;
      if (t && t.tagName === 'INPUT' && (t.classList.contains('og-input-num') || t.classList.contains('rep-step-input'))) {
        try { t.select(); } catch (_) {}
      }
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('btnInstallPwa').classList.remove('hidden');
    });
    $('btnInstallPwa').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $('btnInstallPwa').classList.add('hidden');
    });
  }

  /* ═══════════════════════════════════════════════
     11. BOOTSTRAP
     ═══════════════════════════════════════════════ */
  function init() {
    // Support 1-tap quick sync link (#sync=user or #sync=user:pinHash) and immediately scrub URL hash
    if (window.location.hash && window.location.hash.startsWith('#sync=')) {
      try {
        const raw = window.location.hash.slice('#sync='.length);
        const [uPart, pPart] = raw.split(':');
        const nextUser = decodeURIComponent(uPart || '').trim();
        if (nextUser) {
          currentUsername = nextUser;
          localStorage.setItem(KEYS.ACTIVE_USER, currentUsername);
          if (pPart && /^[a-f0-9]{64}$/i.test(pPart)) {
            saveUserPinHash(currentUsername, pPart.toLowerCase());
          }
        }
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_) {}
    }

    loadLocalCache(currentUsername);
    applyThemeAndAccent();
    bindEvents();
    if ('speechSynthesis' in window) {
      pickFrenchVoice();
      try { window.speechSynthesis.onvoiceschanged = pickFrenchVoice; } catch (_) {}
    }
    updateTtsToggleButton();

    // Unlock Web Audio & speech on first user gesture anywhere in the app (mobile autoplay policies)
    const unlockOnce = () => unlockAudioAndSpeech();
    document.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    document.addEventListener('touchstart', unlockOnce, { once: true, passive: true });

    if (activeWorkout) {
      startWorkoutClock();
      requestWakeLock();
      if (activeWorkout.restEndTime && activeWorkout.restEndTime > Date.now()) {
        restEndTime = activeWorkout.restEndTime;
        tickRestTimer();
        restTimerInterval = setInterval(tickRestTimer, 200);
      }
      syncLiveBridgeLifecycle();
      scheduleLivePush(true);
    }
    renderAll();
    syncWithCloud(true);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/mon-carnet-muscu/sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }
  }

  init();
})();
