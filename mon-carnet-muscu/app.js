import {
  KEYS,
  CHAIN_LABELS,
  BAND_LEVELS,
  DEFAULT_PLANS,
  BUREAU_PAUSE_ROUTINE,
  CARDIO_LIBRE_CATALOG,
  LONGEVITY_TESTS_CATALOG,
  cloneDefaultPlans,
  getCanonicalExerciseKey,
  hydratePlanDefaults,
  toIsoUtc,
  normalizeSessionRecord,
  normalizeSetRecord,
  parseSessionMeta,
  generateUid,
  formatDuration,
  formatMinutes,
  formatDateFr,
  formatTargetRange,
  getBandInfo,
  formatBandLabel,
  formatCardioSummary,
  formatPrevSetText,
  formatRest,
  getExerciseWeightUnit,
  getExerciseTareKg,
  VARIANT_OVERRIDE_KEYS,
  mergeExerciseVariant,
  pickInitialVariant,
  findPlanExercise
} from './js/plans.js';

import {
  getSetTonnage,
  detectSuspectedWarmupSetIndex,
  computeAdaptiveRestRecommendation,
  predictNextSetTargets,
  getPreviousExerciseData,
  computeCardioStatus,
  buildOverloadContext,
  computeExerciseOverloadAlert,
  computeCrossSessionRecoveryAlert,
  formatMonthlyReportText,
  setUserBodyweightKg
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
  syncCloudState
} from './js/sync.js';

import {
  downloadJsonBackup,
  mergeJsonBackupIntoState
} from './js/backup.js';

import { createLiveBridge } from './js/live-bridge.js';
import { createPlanView } from './js/views/plan-view.js';
import { createHistoryView } from './js/views/history-view.js';
import { createStatsView } from './js/views/stats-view.js';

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
  let doseResponseGroup = 'all';
  let doseResponseWindow = 4;
  let selectedDrPointIdx = null;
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
  let accent = localStorage.getItem(KEYS.ACCENT) || '#2563eb';
  let bodyweightKg = 90;
  let longevityTests = [];
  let bureauPauses = [];
  let corruptCacheLocked = false;
  let corruptCacheRaw = null;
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
  let lastRestTotalSec = 0;
  let lastRestContext = null;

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
    el.classList.remove('hidden');
    el.textContent = '';
    el.textContent = msg;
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
    if (corruptCacheRaw) {
      const rawBlob = new Blob([corruptCacheRaw], { type: 'text/plain;charset=utf-8' });
      const rawUrl = URL.createObjectURL(rawBlob);
      const rawA = document.createElement('a');
      rawA.href = rawUrl;
      rawA.download = `mon-carnet-muscu-corrupt-backup-${Date.now()}.txt`;
      rawA.click();
      URL.revokeObjectURL(rawUrl);
    }
    downloadJsonBackup({
      theme,
      accent,
      bodyweightKg,
      longevityTests,
      bureauPauses,
      plans,
      sessions,
      allSets
    });
  }

  function saveLocalCache(bumpEpoch = false) {
    if (corruptCacheLocked) {
      showStorageQuotaWarning('🛑 Cache local corrompu protégé contre l’écrasement : exportez la copie brute ou synchronisez D1 pour restaurer vos données.');
      return false;
    }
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
      if (wEx.weightUnit === undefined && pEx?.weightUnit) wEx.weightUnit = pEx.weightUnit;
      if (wEx.tareKg === undefined && pEx?.tareKg) wEx.tareKg = pEx.tareKg;
      if (wEx.sym === undefined) wEx.sym = null;
      if (wEx.altPair === undefined && parentEx?.altPair) {
        wEx.altPair = JSON.parse(JSON.stringify(parentEx.altPair));
      }
    });
    if (workout.paused === undefined) workout.paused = false;
    if (workout.pausedMs === undefined) workout.pausedMs = 0;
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
    corruptCacheLocked = Boolean(loaded.corruptBackupKey);
    corruptCacheRaw = loaded.corruptRaw || null;
    if (corruptCacheLocked) {
      showStorageQuotaWarning(`🛑 Cache local illisible : une copie de secours (${loaded.corruptBackupKey}) a été créée. Exportez le JSON ou synchronisez D1 pour restaurer sans perte.`);
    }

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
     2b. LIVE WATCH MIRROR BRIDGE (/api/live) & MODULAR VIEWS
     ═══════════════════════════════════════════════ */
  function updateWatchModeButtons() {
    const on = liveBridge.isEnabled();
    const heroBtn = $('btnWatchMode');
    if (heroBtn) {
      heroBtn.textContent = on ? '⌚ Montre ON' : '⌚ Montre OFF';
      heroBtn.classList.toggle('og-btn-primary', on);
    }
    const setBtn = $('btnWatchModeSettings');
    if (setBtn) {
      setBtn.textContent = on ? '⌚ ON' : '⌚ OFF';
      setBtn.classList.toggle('og-btn-primary', on);
    }
  }

  const liveBridge = createLiveBridge({
    getUsername: () => currentUsername,
    getPinHash: () => currentPinHash,
    getActiveWorkout: () => activeWorkout,
    getActiveTimedSet: () => activeTimedSet,
    getRestEndTime: () => restEndTime,
    getLastRestTotalSec: () => lastRestTotalSec,
    getActiveExerciseGroups: () => getActiveExerciseGroups(),
    onCompleteSetFromWatch: (exIdx, sIdx) => {
      if (!activeWorkout) return;
      const ex = activeWorkout.exercises[exIdx];
      const s = ex?.sets[sIdx];
      if (!ex || !s || s.done) return;
      s.done = true;
      s.predicted = false;
      s.completed_at = new Date().toISOString();
      if (activeTimedSet && activeTimedSet.exIdx === exIdx && activeTimedSet.sIdx === sIdx) {
        stopTimedSet(true);
      }
      applyPredictiveNextSet(exIdx, sIdx);
      if (isExerciseCompleted(ex)) ex.forceExpanded = false;
      saveActiveWorkout();
      renderActiveWorkout();
      handlePostSetChecked(exIdx, sIdx);
      showToast(`⌚ Série validée : ${ex.name}`);
    },
    onSkipRestFromWatch: () => {
      stopRestTimer();
      showToast('⌚ Repos passé depuis la montre');
    },
    onWatchModeChanged: () => {
      updateWatchModeButtons();
    }
  });

  function scheduleLivePush(immediate = false, ackCommandIds = []) {
    liveBridge.schedulePush(immediate, ackCommandIds);
  }

  function syncLiveBridgeLifecycle() {
    liveBridge.syncLifecycle();
  }

  const planView = createPlanView({
    $,
    escapeHtml,
    getState: () => ({ plans, currentPlanTab, editingVariants, activeWorkout }),
    setEditingVariants: (next) => { editingVariants = next; }
  });

  const historyView = createHistoryView({
    $,
    escapeHtml,
    isCardioExercise,
    getState: () => ({
      plans,
      sessions,
      allSets,
      accent,
      historyFilter,
      historyVisibleLimit,
      expandedHistoryIds,
      editSessionState
    }),
    setEditSessionState: (next) => { editSessionState = next; },
    onSessionEdited: async (sessionId, sessIdx, updatedSess, updatedSets) => {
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
  });

  const statsView = createStatsView({
    $,
    escapeHtml,
    isCardioExercise,
    getState: () => ({
      plans,
      sessions,
      allSets,
      statsSubTab,
      statsScope,
      statsPeriod,
      statsMetric,
      statsCardioMetric,
      statsOverviewGran,
      statsOverviewMetric,
      statsMonthOffset,
      anatomyMode,
      selectedAnatomyRegion,
      selectedOverviewIdx,
      selectedHeatmapDate,
      selectedChartPointIdx,
      selectedStatsExoId,
      doseResponseGroup,
      doseResponseWindow,
      selectedDrPointIdx,
      bodyweightKg,
      longevityTests
    }),
    setState: (patch) => {
      if ('selectedStatsExoId' in patch) selectedStatsExoId = patch.selectedStatsExoId;
      if ('selectedChartPointIdx' in patch) selectedChartPointIdx = patch.selectedChartPointIdx;
      if ('selectedOverviewIdx' in patch) selectedOverviewIdx = patch.selectedOverviewIdx;
      if ('selectedDrPointIdx' in patch) selectedDrPointIdx = patch.selectedDrPointIdx;
    }
  });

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
      if (corruptCacheLocked) {
        corruptCacheLocked = false;
        corruptCacheRaw = null;
        clearStorageQuotaWarning();
      }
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
        weightUnit: getExerciseWeightUnit(resolved),
        tareKg: getExerciseTareKg(resolved),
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
        sym: null,
        progressionApplied: false,
        cueOpen: false,
        skipped: rushMode && (ex.isMaxTest || (ex.priority === 'Option' && !ex.keepInRush)),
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
      paused: false,
      pausedAt: null,
      pausedMs: 0,
      pausedRestRemMs: 0,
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
      if (!ex.isMaxTest && (ex.priority !== 'Option' || ex.keepInRush)) return;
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
    const unit = getExerciseWeightUnit(ex);
    return `${doneSets.length}×${rStr} @ ${bestW} ${unit}${ex.isAssisted ? ' (contrepoids)' : ''}`;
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
    const exUnit = getExerciseWeightUnit(ex);
    const exTare = getExerciseTareKg(ex);
    const colWeightLabel = ex.isStopwatch
      ? 'Chrono'
      : (ex.isTimed
          ? (ex.hasWeight ? `Chrono / ${exUnit}` : 'Minuteur')
          : (ex.isBand
              ? 'Élastique'
              : (ex.isAssisted
                  ? `Contrepoids (${exUnit})`
                  : (exTare > 0 ? `Charge (${exUnit} +${exTare})` : `Charge (${exUnit})`))));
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
              placeholder="${exUnit}"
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

      const predTagHtml = (!s.done && !s.warmup && s.predicted)
        ? `<span class="set-predicted-tag" title="Pré-rempli d’après votre courbe personnelle — 1 tap pour valider">${escapeHtml(s.predictedHint || '✨ Prédit')}</span>`
        : '';
      const rowHtml = `
        <div class="set-grid-row ${gridModeClass} ${s.warmup ? 'warmup' : ''} ${s.done ? 'done' : ''}">
          <button type="button" class="set-num-btn ${s.warmup ? 'is-warmup' : ''}" data-toggle-warmup="${exIdx}:${sIdx}" title="Basculer série d’échauffement (W)">${badgeLabel}</button>
          <div class="set-prev">${s.warmup ? 'Échauf.' : escapeHtml(s.prevText)}${predTagHtml}</div>
          ${thirdColHtml}
          <div class="rep-stepper ${(!s.done && !s.warmup && s.predicted) ? 'is-predicted' : ''}">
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
    const feelLabel = curFeel === 'pain_severe'
      ? '🔴 Douleur ≥4 / Irrad.'
      : (curFeel === 'pain'
          ? '🟡 Gêne ≤3/10'
          : (curFeel === 'hard' ? '⚡ Limite' : '✓ Propre'));
    const feelCls = curFeel === 'pain_severe'
      ? 'feel-pain-severe'
      : (curFeel === 'pain' ? 'feel-pain' : (curFeel === 'hard' ? 'feel-hard' : ''));

    const showSymPill = Boolean(ex.perSide && !ex.isMinutes && !ex.noProgress);
    const curSym = ex.sym || null;
    const symLabel = curSym === 'r_weak'
      ? '⇄ D < G'
      : (curSym === 'l_weak' ? '⇄ G < D' : (curSym === 'eq' ? '✓ G = D' : '⇄ Symétrie'));
    const symCls = (curSym === 'r_weak' || curSym === 'l_weak') ? 'sym-asym' : '';

    const suspectedWarmupIdx = !ex.warmupHintDismissed ? detectSuspectedWarmupSetIndex(ex) : -1;
    const warmupHintHtml = suspectedWarmupIdx === 0
      ? `<div class="warmup-hint-chip" role="status">
          <span>🔥 Série 1 légère &amp; longue : marquer en échauffement (W) ?</span>
          <div class="flex-row" style="gap:4px;flex-shrink:0;">
            <button type="button" class="og-btn og-btn-xs og-btn-primary" data-mark-s1-warmup="${exIdx}">Marquer W</button>
            <button type="button" class="og-btn og-btn-xs og-btn-ghost" data-dismiss-s1-warmup="${exIdx}">Ignorer</button>
          </div>
        </div>`
      : '';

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
      ${warmupHintHtml}

      <div class="flex-between flex-wrap" style="margin-top:8px;gap:8px;">
        <div class="flex-row flex-wrap exo-footer-actions">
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
    updateWatchModeButtons();
    const pauseBtn = $('btnPauseWorkout');
    if (pauseBtn) {
      pauseBtn.textContent = activeWorkout.paused ? '▶ Reprendre' : '⏸ Pause';
      pauseBtn.classList.toggle('og-btn-primary', Boolean(activeWorkout.paused));
    }
    $('activeClock')?.classList.toggle('is-paused', Boolean(activeWorkout.paused));
    $('workoutPausedBanner')?.classList.toggle('hidden', !activeWorkout.paused);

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

  function getActiveWorkoutElapsedSec(workout, nowMs = Date.now()) {
    if (!workout || !workout.started_at) return 0;
    const startedMs = new Date(workout.started_at).getTime();
    if (Number.isNaN(startedMs)) return 0;
    const pausedAccum = Number(workout.pausedMs) || 0;
    const currentPause = workout.paused && workout.pausedAt ? Math.max(0, nowMs - Number(workout.pausedAt)) : 0;
    return Math.max(0, Math.floor((nowMs - startedMs - pausedAccum - currentPause) / 1000));
  }

  function startWorkoutClock() {
    clearInterval(workoutClockInterval);
    const tick = () => {
      if (!activeWorkout) return;
      const elapsed = getActiveWorkoutElapsedSec(activeWorkout);
      const clockEl = $('activeClock');
      if (clockEl) {
        clockEl.textContent = activeWorkout.paused ? `⏸ ${formatDuration(elapsed)}` : formatDuration(elapsed);
        clockEl.classList.toggle('is-paused', Boolean(activeWorkout.paused));
      }
    };
    tick();
    workoutClockInterval = setInterval(tick, 1000);
  }

  function toggleWorkoutPause() {
    if (!activeWorkout) return;
    const now = Date.now();
    if (!activeWorkout.paused) {
      activeWorkout.paused = true;
      activeWorkout.pausedAt = now;
      if (restEndTime > now) {
        activeWorkout.pausedRestRemMs = Math.max(0, restEndTime - now);
        activeWorkout.pausedRestContext = lastRestContext ? { ...lastRestContext } : null;
        clearInterval(restTimerInterval);
        restTimerInterval = null;
        restEndTime = 0;
        activeWorkout.restEndTime = 0;
        renderRestTimer();
      } else {
        activeWorkout.pausedRestRemMs = 0;
        activeWorkout.pausedRestContext = null;
      }
      if (activeTimedSet && !activeTimedSet.paused) {
        toggleTimedPause();
      }
      saveActiveWorkout();
      renderActiveWorkout();
      startWorkoutClock();
      showToast('⏸ Séance mise en pause');
    } else {
      const pauseDelta = activeWorkout.pausedAt ? Math.max(0, now - Number(activeWorkout.pausedAt)) : 0;
      activeWorkout.pausedMs = (Number(activeWorkout.pausedMs) || 0) + pauseDelta;
      activeWorkout.paused = false;
      activeWorkout.pausedAt = null;
      const remRestMs = Number(activeWorkout.pausedRestRemMs) || 0;
      const savedCtx = activeWorkout.pausedRestContext ? { ...activeWorkout.pausedRestContext } : null;
      activeWorkout.pausedRestRemMs = 0;
      activeWorkout.pausedRestContext = null;
      saveActiveWorkout();
      if (remRestMs >= 1000) {
        if (savedCtx && savedCtx.startedAtMs) {
          savedCtx.startedAtMs = Number(savedCtx.startedAtMs) + pauseDelta;
        }
        startRestTimer(Math.ceil(remRestMs / 1000), savedCtx);
      }
      renderActiveWorkout();
      startWorkoutClock();
      showToast('▶ Séance reprise');
    }
  }

  /* 1-Tap Predictive Set Pre-fill (personal rep-decay curve) */
  function applyPredictiveNextSet(exIdx, sIdx) {
    if (!activeWorkout) return null;
    const ex = activeWorkout.exercises[exIdx];
    if (!ex) return null;
    const pred = predictNextSetTargets(ex, sIdx, sessions, allSets);
    if (!pred) return null;
    const nextSet = ex.sets[pred.nextIdx];
    if (!nextSet || nextSet.done || nextSet.warmup) return null;

    if (!nextSet.userEditedReps) {
      nextSet.reps = String(pred.predictedReps);
      if (pred.source === 'history' || pred.source === 'rir') {
        nextSet.predicted = true;
        nextSet.predictedHint = pred.label || '✨ Prédit';
      }
    }
    if (pred.canCarryWeight) {
      nextSet.weight_kg = pred.predictedWeight;
    }
    return pred;
  }

  /* Timestamp-based Lock-Screen-Proof Adaptive Rest Timer */
  function startRestTimer(seconds, context = null) {
    clearInterval(restTimerInterval);
    unlockAudioAndSpeech();
    const sec = Math.max(0, Math.round(seconds ?? 90));
    if (sec <= 0) {
      stopRestTimer();
      return;
    }
    const now = Date.now();
    lastRestTickSec = null;
    lastRestTotalSec = sec;
    lastRestContext = context
      ? { ...context, startedAtMs: context.startedAtMs || now, recommendedSec: sec }
      : null;
    restEndTime = now + sec * 1000;
    if (activeWorkout) {
      activeWorkout.restEndTime = restEndTime;
      activeWorkout.lastRestContext = lastRestContext;
      saveActiveWorkout();
    }
    tickRestTimer();
    restTimerInterval = setInterval(tickRestTimer, 200);
  }

  function applyRirToActiveRest(rirVal) {
    if (!activeWorkout || !lastRestContext || lastRestContext.isWarmup) return;
    const { exIdx, sIdx, startedAtMs } = lastRestContext;
    const ex = activeWorkout.exercises[exIdx];
    const s = ex?.sets[sIdx];
    if (!ex || !s) return;

    s.rir = rirVal;
    s.is_failure = rirVal === 0;
    const rec = computeAdaptiveRestRecommendation(ex, sIdx, sessions, allSets, { rir: rirVal });
    lastRestContext.rir = rirVal;
    lastRestContext.reason = rec.reason;
    lastRestContext.recommendedSec = rec.seconds;

    const now = Date.now();
    const newEnd = Math.max(now + 5000, startedAtMs + rec.seconds * 1000);
    lastRestTickSec = null;
    lastRestTotalSec = rec.seconds;
    restEndTime = newEnd;
    activeWorkout.restEndTime = restEndTime;

    applyPredictiveNextSet(exIdx, sIdx);
    saveActiveWorkout();
    renderActiveWorkout();
    tickRestTimer();
    showToast(`⚡ RIR ${rirVal === 2 ? '2+' : rirVal} • Repos ajusté à ${formatRest(rec.seconds)}`);
  }

  function stopRestTimer() {
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    restEndTime = 0;
    restSecondsLeft = 0;
    lastRestTickSec = null;
    lastRestContext = null;
    if (activeWorkout) {
      activeWorkout.restEndTime = 0;
      activeWorkout.lastRestContext = null;
      saveActiveWorkout();
    }
    renderRestTimer();
  }

  function tickRestTimer() {
    if (!restEndTime) {
      restSecondsLeft = 0;
      lastRestTickSec = null;
      lastRestContext = null;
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
      lastRestContext = null;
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
    const metaBar = $('restAdaptiveMeta');
    const reasonEl = $('restAdaptiveReason');
    const rirRow = $('restRirRow');
    if (restSecondsLeft > 0) {
      clock.textContent = formatDuration(restSecondsLeft);
      clock.classList.remove('idle');
      skipBtn.classList.remove('hidden');
      const showMeta = Boolean(lastRestContext);
      document.body.classList.toggle('has-adaptive-rest', showMeta);
      if (metaBar) {
        metaBar.classList.toggle('hidden', !showMeta);
        if (showMeta && reasonEl) {
          const prefix = lastRestContext.isWarmup ? '🔥 ' : '⚡ Repos adaptatif : ';
          reasonEl.textContent = `${prefix}${formatRest(lastRestContext.recommendedSec)}${lastRestContext.reason ? ` · ${lastRestContext.reason}` : ''}`;
        }
        if (rirRow) {
          const showRir = Boolean(showMeta && !lastRestContext.isWarmup);
          rirRow.classList.toggle('hidden', !showRir);
          if (showRir) {
            rirRow.querySelectorAll('[data-set-rir]').forEach((btn) => {
              const v = Number(btn.dataset.setRir);
              const isAct = lastRestContext.rir === v;
              btn.classList.toggle('active', isAct);
              btn.setAttribute('aria-pressed', String(isAct));
            });
          }
        }
      }
    } else {
      clock.textContent = 'Repos prêt';
      clock.classList.add('idle');
      skipBtn.classList.add('hidden');
      metaBar?.classList.add('hidden');
      document.body.classList.remove('has-adaptive-rest');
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
      const wRec = computeAdaptiveRestRecommendation(ex, sIdx, sessions, allSets);
      const wSec = wRec.seconds > 0 ? wRec.seconds : 45;
      startRestTimer(wSec, { exIdx, sIdx, reason: wRec.reason || 'Échauffement', isWarmup: true, rir: null });
      showToast(`Échauffement validé • Repos court ${formatRest(wSec)}`);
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
        if (ex.restSec > 0) {
          const rec = computeAdaptiveRestRecommendation(ex, sIdx, sessions, allSets);
          startRestTimer(rec.seconds, { exIdx, sIdx, reason: rec.reason, isWarmup: false, rir: setObj.rir ?? null });
          showToast(`Tour ${workIndex + 1} terminé • Repos ${formatRest(rec.seconds)}${rec.deltaSec !== 0 ? ` (${rec.deltaSec > 0 ? '+' : ''}${rec.deltaSec}s)` : ''}`);
        }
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
      const rec = computeAdaptiveRestRecommendation(ex, sIdx, sessions, allSets);
      startRestTimer(rec.seconds, { exIdx, sIdx, reason: rec.reason, isWarmup: false, rir: setObj.rir ?? null });
      if (rec.deltaSec !== 0) {
        showToast(`⚡ Repos adapté ${formatRest(rec.seconds)} (${rec.reason})`);
      }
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
    const durationSec = Math.max(60, getActiveWorkoutElapsedSec(activeWorkout));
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
    const durationSeconds = Math.max(60, getActiveWorkoutElapsedSec(activeWorkout));

    const setsToSave = [];
    const cardioBpmMap = {};
    const setRirMap = {};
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
        if (s.rir !== undefined && s.rir !== null && s.rir !== '') {
          const rirNum = Number(s.rir);
          if (Number.isFinite(rirNum) && rirNum >= 0 && rirNum <= 5) {
            setRirMap[`${ex.exerciseId}:${setNum}`] = Math.round(rirNum);
          }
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
          is_failure: (s.is_failure || s.rir === 0 || ex.isMaxTest) ? 1 : 0,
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
    if (Object.keys(setRirMap).length > 0) {
      metaPayload.setRir = setRirMap;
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
  function renderPlanView() { return planView.renderPlanView(); }
  function renderEditVariantsList() { return planView.renderEditVariantsList(); }
  function openEditExoModal(indexOrNull) { return planView.openEditExoModal(indexOrNull); }
  function openAdHocModal() { return planView.openAdHocModal(); }

  /* ═══════════════════════════════════════════════
     7. STATISTICS VIEW & MODALS (DELEGATED TO js/views/stats-view.js)
     ═══════════════════════════════════════════════ */
  function renderStatsView() { return statsView.renderStatsView(); }
  function renderAnatomyCard() { return statsView.renderAnatomyCard(); }
  function renderLongevityCard() { return statsView.renderLongevityCard(); }
  function renderMonthlySummaryCard() { return statsView.renderMonthlySummaryCard(); }
  function getSelectedMonthlyReport() { return statsView.getSelectedMonthlyReport(); }
  function renderOverviewTimeSeries() { return statsView.renderOverviewTimeSeries(); }
  function renderExerciseProgression(exerciseId) { return statsView.renderExerciseProgression(exerciseId); }
  function renderDoseResponseCard() { return statsView.renderDoseResponseCard(); }
  function renderHeatmap() { return statsView.renderHeatmap(); }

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

  async function saveQuickLongevityTest(testId) {
    statsView.stopQuickLongevityTimer();
    const inp = $('inputQuickLongVal');
    const raw = inp ? inp.value.trim() : '';
    const num = parseFloat(raw);
    if (!testId || raw === '' || Number.isNaN(num) || num < 0) {
      showToast('Saisissez une mesure valide avant d’enregistrer.');
      return;
    }
    const prevVals = longevityTests.length ? { ...(longevityTests[longevityTests.length - 1].values || {}) } : {};
    prevVals[testId] = Math.round(num * 10) / 10;
    longevityTests.push({
      id: generateUid('long'),
      date: new Date().toISOString(),
      bodyweightKg,
      values: prevVals
    });
    longevityTests = longevityTests.slice(-60);
    saveLocalCache(true);
    renderLongevityCard();
    await pushPlanConfigToCloud();
    const spec = LONGEVITY_TESTS_CATALOG.find((t) => t.id === testId);
    showToast('🌿 ' + (spec?.title || 'Micro-test') + ' enregistré (' + prevVals[testId] + ' ' + (spec?.unit || '') + ')');
  }

  /* ═══════════════════════════════════════════════
     8. HISTORY VIEW & EDIT MODAL (DELEGATED TO js/views/history-view.js)
     ═══════════════════════════════════════════════ */
  function renderAccentSwatches() { return historyView.renderAccentSwatches(); }
  function renderHistoryView() { return historyView.renderHistoryView(); }
  function renderEditSessionSets() { return historyView.renderEditSessionSets(); }
  function openEditSessionModal(sessionId) { return historyView.openEditSessionModal(sessionId); }
  async function saveEditedSession() {
    const res = await historyView.saveEditedSession();
    if (res?.error) showToast(res.error);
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
    $('btnPauseWorkout')?.addEventListener('click', toggleWorkoutPause);
    $('btnResumeWorkoutBanner')?.addEventListener('click', toggleWorkoutPause);
    const handleToggleWatchMode = () => {
      const next = liveBridge.setEnabled(!liveBridge.isEnabled());
      showToast(next ? '⌚ Pont Montre Zepp OS activé (/api/live)' : '⌚ Pont Montre coupé (zéro polling D1)');
    };
    $('btnWatchMode')?.addEventListener('click', handleToggleWatchMode);
    $('btnWatchModeSettings')?.addEventListener('click', handleToggleWatchMode);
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
          } else if (field === 'reps') {
            s.userEditedReps = true;
            s.predicted = false;
            s.predictedHint = '';
            if (ex.isTimed) {
              const tBtn = activeContainer.querySelector(`button[data-start-timed="${exIdx}:${sIdx}"]`);
              if (tBtn) tBtn.textContent = getTimedButtonLabel(ex, s.reps);
            }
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
        ex.weightUnit = getExerciseWeightUnit(resolved);
        ex.tareKg = getExerciseTareKg(resolved);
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
        s.userEditedReps = true;
        s.predicted = false;
        s.predictedHint = '';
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
        ex.feel = cur === 'clean'
          ? 'hard'
          : (cur === 'hard' ? 'pain' : (cur === 'pain' ? 'pain_severe' : 'clean'));
        saveActiveWorkout();
        renderActiveWorkout();
        const msg = ex.feel === 'pain_severe'
          ? '🔴 Douleur ≥ 4/10 ou irradiation : charge gelée 14 j (avis médical si irradiation)'
          : (ex.feel === 'pain'
              ? '🟡 Gêne ≤ 3/10 notée : hausse de charge gelée la prochaine fois'
              : (ex.feel === 'hard'
                  ? '⚡ Ressenti limite noté : charge consolidée la prochaine fois'
                  : '✓ Ressenti propre'));
        showToast(msg);
        return;
      }

      const symBtn = e.target.closest('[data-cycle-sym]');
      if (symBtn) {
        const ex = activeWorkout.exercises[Number(symBtn.dataset.cycleSym)];
        if (!ex) return;
        const cur = ex.sym || null;
        ex.sym = cur === null ? 'eq' : (cur === 'eq' ? 'r_weak' : (cur === 'r_weak' ? 'l_weak' : null));
        saveActiveWorkout();
        renderActiveWorkout();
        const msg = ex.sym === 'r_weak'
          ? '⇄ Symétrie : côté droit plus faible noté'
          : (ex.sym === 'l_weak'
              ? '⇄ Symétrie : côté gauche plus faible noté'
              : (ex.sym === 'eq' ? '✓ Symétrie : Gauche = Droite confirmé' : '⇄ Symétrie non évaluée'));
        showToast(msg);
        return;
      }

      const markS1WarmupBtn = e.target.closest('[data-mark-s1-warmup]');
      if (markS1WarmupBtn) {
        const ex = activeWorkout.exercises[Number(markS1WarmupBtn.dataset.markS1Warmup)];
        if (ex?.sets?.[0]) {
          ex.sets[0].warmup = true;
          saveActiveWorkout();
          renderActiveWorkout();
          showToast('Série 1 marquée en échauffement (W)');
        }
        return;
      }

      const dismissS1WarmupBtn = e.target.closest('[data-dismiss-s1-warmup]');
      if (dismissS1WarmupBtn) {
        const ex = activeWorkout.exercises[Number(dismissS1WarmupBtn.dataset.dismissS1Warmup)];
        if (ex) {
          ex.warmupHintDismissed = true;
          saveActiveWorkout();
          renderActiveWorkout();
        }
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
          s.predicted = false;
          const bleSt = bleHr.getState();
          if (bleSt.status === 'connected'
            && bleSt.targetContext?.mode === 'workout'
            && bleSt.targetContext.exIdx === exIdx
            && bleSt.targetContext.sIdx === sIdx) {
            if (bleSt.metrics.avgBpm > 0) s.bpm = String(bleSt.metrics.avgBpm);
            bleHr.disconnect();
          }
          applyPredictiveNextSet(exIdx, sIdx);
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
    $('restRirRow')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-set-rir]');
      if (!btn) return;
      applyRirToActiveRest(Number(btn.dataset.setRir));
    });
    $('btnFinishWorkout').addEventListener('click', openFinishModal);

    document.addEventListener('visibilitychange', () => {
      liveBridge.handleVisibilityChange();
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
      const weightUnitVal = $('editExoWeightUnit')?.value === 'lbs' ? 'lbs' : 'kg';
      const parsedTare = parseFloat($('editExoTareKg')?.value);
      const tareKgVal = Number.isFinite(parsedTare) && parsedTare > 0 ? Math.round(parsedTare * 10) / 10 : 0;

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
        weightUnit: weightUnitVal,
        tareKg: tareKgVal,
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
    $('statsLongevityQuickBox')?.addEventListener('click', (e) => {
      if (e.target.closest('#btnQuickLongTimer')) {
        statsView.toggleQuickLongevityTimer();
        return;
      }
      const saveBtn = e.target.closest('[data-quick-long-save]');
      if (saveBtn) {
        saveQuickLongevityTest(saveBtn.dataset.quickLongSave);
      }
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
    $('statsMotivationBody')?.addEventListener('click', (e) => {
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
    $('statsDrGroupSelect')?.addEventListener('change', (e) => {
      doseResponseGroup = e.target.value;
      selectedDrPointIdx = null;
      renderDoseResponseCard();
    });
    document.querySelectorAll('#statsDrWindowBar .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        doseResponseWindow = Number(btn.dataset.drwin) || 4;
        selectedDrPointIdx = null;
        renderDoseResponseCard();
      });
    });
    $('statsDrChart')?.addEventListener('click', (e) => {
      const pt = e.target.closest('[data-dr-pt]');
      if (!pt) return;
      selectedDrPointIdx = Number(pt.dataset.drPt);
      renderDoseResponseCard();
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
          const merged = mergeJsonBackupIntoState({
            theme,
            accent,
            bodyweightKg,
            plans,
            sessions,
            allSets,
            longevityTests,
            bureauPauses,
            deletedTombstones,
            pendingDeletes
          }, data);
          theme = merged.theme;
          accent = merged.accent;
          bodyweightKg = merged.bodyweightKg;
          setUserBodyweightKg(bodyweightKg);
          if ($('inputBodyweightKg')) $('inputBodyweightKg').value = String(bodyweightKg);
          plans = merged.plans;
          sessions = merged.sessions;
          allSets = merged.allSets;
          longevityTests = merged.longevityTests;
          bureauPauses = merged.bureauPauses;
          deletedTombstones = merged.deletedTombstones;
          pendingDeletes = merged.pendingDeletes;
          if (merged.plansUpdated) markPlanDirty();
          applyThemeAndAccent();
          saveLocalCache(true);
          renderAll();
          await syncWithCloud(false);
          showToast('Sauvegarde complète fusionnée et synchronisée');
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
    updateWatchModeButtons();

    // Unlock Web Audio & speech on first user gesture anywhere in the app (mobile autoplay policies)
    const unlockOnce = () => unlockAudioAndSpeech();
    document.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    document.addEventListener('touchstart', unlockOnce, { once: true, passive: true });

    if (activeWorkout) {
      startWorkoutClock();
      requestWakeLock();
      if (activeWorkout.restEndTime && activeWorkout.restEndTime > Date.now()) {
        restEndTime = activeWorkout.restEndTime;
        lastRestContext = activeWorkout.lastRestContext || null;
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
