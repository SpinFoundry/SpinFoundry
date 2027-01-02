/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Statistics & Health View Module
   ═══════════════════════════════════════════════ */
import {
  CHAIN_LABELS,
  BAND_LEVELS,
  LONGEVITY_TESTS_CATALOG,
  findPlanExercise,
  getAllConfiguredExercises,
  parseSessionMeta,
  formatBandLabel,
  formatCardioSummary,
  formatDateFr,
  formatMinutes,
  getLocalDateKey,
  getCardioSetBpm,
  getExerciseWeightUnit
} from '../plans.js';

import {
  estimate1RM,
  getPeriodCutoff,
  getEffectiveLoadKg,
  getSetTonnage,
  getExerciseSessionHistory,
  analyzeExerciseProgression,
  computeWeeklyGoals,
  computeTimeSeriesBuckets,
  computeWeekdayDistribution,
  computeMonthlyReport,
  evaluateLongevitySnapshot,
  computePerformanceTestsSummary,
  computeSymmetrySummary,
  computeAnatomyMapData,
  DOSE_RESPONSE_GROUPS,
  computeDoseResponseAnalysis,
  computeMotivationDashboard
} from '../engine.js';

import {
  buildRingTileHtml,
  buildDonutHtml,
  buildWeekdaysSvgHtml,
  buildMuscleRadarSvg,
  buildAnatomyBodySvg,
  buildPerformanceTestsHtml,
  buildDoseResponseSvgHtml,
  buildMotivationDashboardHtml
} from '../charts.js';

const QUICK_LONGEVITY_ORDER = [
  'balance_eyes_closed',
  'dead_hang_sec',
  'sit_to_stand',
  'knee_to_wall_cm',
  'suitcase_carry_pct',
  'vo2max_est'
];

export function pickNextQuickLongevityTest(longevityTests) {
  const latest = Array.isArray(longevityTests) && longevityTests.length
    ? longevityTests[longevityTests.length - 1]
    : null;
  const latestVals = latest?.values || {};
  for (const id of QUICK_LONGEVITY_ORDER) {
    if (latestVals[id] === undefined || latestVals[id] === null) {
      const spec = LONGEVITY_TESTS_CATALOG.find((t) => t.id === id);
      if (spec) return { spec, reason: 'Pas encore testé' };
    }
  }
  // All tested at least once: rotate by calendar month
  const monthIdx = new Date().getMonth() % QUICK_LONGEVITY_ORDER.length;
  const rotId = QUICK_LONGEVITY_ORDER[monthIdx];
  const spec = LONGEVITY_TESTS_CATALOG.find((t) => t.id === rotId) || LONGEVITY_TESTS_CATALOG[0];
  return { spec, reason: 'Suivi mensuel' };
}

export function createStatsView({
  $,
  escapeHtml,
  isCardioExercise,
  getState,
  setState
}) {
  let quickLongTimerInterval = null;
  let quickLongTimerStartMs = 0;

  function stopQuickLongevityTimer() {
    if (quickLongTimerInterval) {
      clearInterval(quickLongTimerInterval);
      quickLongTimerInterval = null;
    }
    quickLongTimerStartMs = 0;
  }

  function matchesScope(planKey) {
    const { statsScope } = getState();
    if (statsScope === 'gym') return planKey === 'A' || planKey === 'B';
    if (statsScope === 'M') return planKey === 'M';
    return true;
  }

  function formatCompactTonnage(kg) {
    const val = Math.round(Number(kg) || 0);
    if (val >= 1000) return (val / 1000).toFixed(1).replace('.', ',') + ' t';
    return val.toLocaleString('fr-FR') + ' kg';
  }

  function renderStatsView() {
    const st = getState();
    const { plans, sessions, allSets, statsSubTab, statsScope, statsPeriod } = st;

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
    const filteredSets = allSets.filter((s) => filteredIds.has(s.session_id) && !s.is_warmup);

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
    filteredSets.forEach((s) => {
      const ex = findPlanExercise(plans, s.exercise_id);
      totalVolume += getSetTonnage(s, ex);
      if (ex?.noProgress) return;
      const c = ex?.chain || 'poussee';
      if (chainSets[c] !== undefined) chainSets[c]++;
      if (c === 'tirage' || s.exercise_id === 'a_face_pull' || s.exercise_id === 'b_reverse_pec') {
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
      ratioBadge.textContent = `Post./Poussée : ${ratio}`;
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
    renderMotivationDashboardCard();
    renderMonthlySummaryCard();
    renderOverviewTimeSeries();
    renderDistributionAndWeekdays(countA, countB, countM);

    const allExos = getAllConfiguredExercises(plans, allSets, { deduplicateAliases: true, scope: statsScope });
    const select = $('statsExoSelect');
    let selectedExo = st.selectedStatsExoId;
    if (!allExos.some((e) => e.id === selectedExo) && allExos.length) {
      selectedExo = allExos[0].id;
      setState({ selectedStatsExoId: selectedExo });
    }
    select.innerHTML = allExos.map((e) =>
      `<option value="${escapeHtml(e.id)}" ${e.id === selectedExo ? 'selected' : ''}>[${escapeHtml(e.plan || '?')}] ${escapeHtml(e.name)}</option>`
    ).join('');

    renderExerciseProgression(selectedExo);
    renderDoseResponseCard();
    renderPrSummaryTable(allExos);
    renderPerformanceTestsCard();
    renderLongevityCard();
    renderSymmetryCard();
    renderAnatomyCard();
    renderHeatmap();
  }

  function renderAnatomyCard() {
    const { sessions, allSets, plans, statsPeriod, statsScope, anatomyMode, selectedAnatomyRegion } = getState();
    const svgWrap = $('statsAnatomySvgWrap');
    const legendEl = $('statsAnatomyLegend');
    const jointsEl = $('statsAnatomyJoints');
    const infoEl = $('statsAnatomyInfo');
    const sumBadge = $('statsAnatomySummaryBadge');
    if (!svgWrap) return;

    document.querySelectorAll('#anatomyModeBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.amode === anatomyMode);
    });

    const data = computeAnatomyMapData(sessions, allSets, plans, { period: statsPeriod, scope: statsScope });
    svgWrap.innerHTML = buildAnatomyBodySvg(data, anatomyMode, selectedAnatomyRegion);

    if (sumBadge && data.joints) {
      const sh = data.joints.rightShoulder.status;
      const l5 = data.joints.l5s1.status;
      const hasAlert = sh === 'danger' || sh === 'fatigued' || l5 === 'danger' || l5 === 'fatigued';
      const hasRec = sh === 'recovering' || l5 === 'recovering';
      sumBadge.textContent = hasAlert ? '🔴 Vigilance' : (hasRec ? '🟠 Récup.' : '🟢 Frais');
      sumBadge.className = 'og-badge ' + (hasAlert ? 'og-badge-warn' : (hasRec ? 'og-badge-accent' : 'og-badge-ok'));
    }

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
    const { sessions, allSets } = getState();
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
    const { longevityTests, bodyweightKg } = getState();
    const bodyEl = $('statsLongevityBody');
    const subEl = $('statsLongevitySub');
    const quickEl = $('statsLongevityQuickBox');
    if (!bodyEl) return;

    const latest = longevityTests.length ? longevityTests[longevityTests.length - 1] : null;
    const snap = evaluateLongevitySnapshot(latest, bodyweightKg);

    if (subEl) {
      subEl.textContent = snap.date
        ? `Dernier bilan : ${formatDateFr(snap.date)} • ${snap.greenCount}/${snap.totalCount} cibles atteintes (PDC ${bodyweightKg} kg)`
        : `Bilan trimestriel (PDC ${bodyweightKg} kg) — 6 marqueurs de longévité`;
    }

    if (quickEl) {
      const { spec, reason } = pickNextQuickLongevityTest(longevityTests);
      const isTimed = spec.unit === 's';
      const curVal = latest?.values?.[spec.id];
      quickEl.innerHTML = `
        <div class="longevity-quick-box">
          <div class="flex-between" style="gap:6px;">
            <strong style="font-size:12.5px;">⚡ Micro-test du mois : ${escapeHtml(spec.title)}</strong>
            <span class="og-badge og-badge-accent" style="font-size:10px;">${escapeHtml(reason)}</span>
          </div>
          <div class="og-label-sm" style="margin-top:3px;">${escapeHtml(spec.hint)} • Cible : ${escapeHtml(spec.targetText)}</div>
          <div class="longevity-quick-row">
            ${isTimed ? `<button type="button" class="og-btn og-btn-xs" id="btnQuickLongTimer">⏱ Chrono</button>` : ''}
            <input type="number" step="0.5" min="0" inputmode="decimal" id="inputQuickLongVal"
              class="og-input tabular longevity-quick-input"
              placeholder="${escapeHtml(spec.unit)}"
              value="${curVal !== undefined && curVal !== null ? escapeHtml(curVal) : ''}">
            <span class="og-label-sm">${escapeHtml(spec.unit)}</span>
            <button type="button" class="og-btn og-btn-xs og-btn-ok" data-quick-long-save="${escapeHtml(spec.id)}">Enregistrer</button>
          </div>
        </div>
      `;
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

  function toggleQuickLongevityTimer() {
    const btn = $('btnQuickLongTimer');
    const inp = $('inputQuickLongVal');
    if (!btn || !inp) return;
    if (quickLongTimerInterval) {
      const elapsedSec = Math.max(1, Math.round((Date.now() - quickLongTimerStartMs) / 1000));
      stopQuickLongevityTimer();
      inp.value = String(elapsedSec);
      btn.textContent = '⏱ Chrono';
      btn.classList.remove('og-btn-danger');
      return;
    }
    quickLongTimerStartMs = Date.now();
    btn.classList.add('og-btn-danger');
    const tick = () => {
      const s = Math.floor((Date.now() - quickLongTimerStartMs) / 1000);
      btn.textContent = `⏹ ${s}s`;
    };
    tick();
    quickLongTimerInterval = setInterval(tick, 250);
  }

  function renderSymmetryCard() {
    const { sessions, plans } = getState();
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
      bodyEl.innerHTML = `<div class="og-muted" style="font-size:12px;">Touchez la pastille <strong>⇄ Symétrie</strong> sur vos exercices unilatéraux en séance pour suivre les asymétries Gauche/Droite.</div>`;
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

  function renderWeeklyGoalsCard() {
    const { sessions, allSets, plans } = getState();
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
    const cardioGoal = g.cardioProgressiveTarget || 30;
    const cardioDone = g.cardioMinutes >= cardioGoal;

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
        g.cardioQualified ? `cible prog. ${cardioGoal}m` : `min 10m · cible ${cardioGoal}m`,
        `${g.cardioMinutes}/${cardioGoal}m`,
        g.cardioMinutes / cardioGoal,
        g.cardioQualified ? 'var(--ok)' : '#f97316',
        cardioDone
      )
    ].join('');

    const totalH = (g.totalDurationSec / 3600).toFixed(1).replace('.', ',');
    const effHtml = g.cardioEfficiency
      ? `<span class="cardio-eff-chip" title="Efficience aérobie escalier (Watts / BPM)">⚡ ${String(g.cardioEfficiency.latestEff).replace('.', ',')} W/bpm${g.cardioEfficiency.deltaPct !== null ? ` (${g.cardioEfficiency.deltaPct >= 0 ? '+' : ''}${g.cardioEfficiency.deltaPct}%)` : ''}</span>`
      : '';
    lifeEl.innerHTML = `
      <span>🏆 Total : <strong>${g.totalSessions}</strong> séance${g.totalSessions > 1 ? 's' : ''}</span>
      <span>🏋️ <strong>${escapeHtml(formatCompactTonnage(g.totalTonnageKg))}</strong></span>
      <span>⏱️ <strong>${totalH} h</strong></span>
      ${effHtml}
    `;
  }

  function getSelectedMonthlyReport() {
    const { sessions, allSets, plans, statsMonthOffset } = getState();
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth() + statsMonthOffset, 1);
    return computeMonthlyReport(sessions, allSets, plans, target.getFullYear(), target.getMonth(), now);
  }

  function renderMonthlySummaryCard() {
    const { statsMonthOffset } = getState();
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
      healthChips.push(`<span class="og-badge og-badge-ok">✓ 0 gêne articulaire</span>`);
    }
    if (c.postPushRatio !== null && c.postPushRatio !== undefined) {
      const ratioStr = String(c.postPushRatio).replace('.', ',');
      healthChips.push(`<span class="og-badge ${c.postPushRatio >= 1.2 ? 'og-badge-ok' : 'og-badge-warn'}">Post./Poussée : ${ratioStr}</span>`);
    }
    if (c.saunaCount > 0) {
      healthChips.push(`<span class="og-badge">🧖 ${c.saunaCount} sauna${c.saunaCount > 1 ? 's' : ''}</span>`);
    }
    if (c.prTotal > 0) {
      healthChips.push(`<span class="og-badge og-badge-warn">🏆 ${c.prTotal} PR</span>`);
    }

    bodyEl.innerHTML = `
      <div class="monthly-kpi-grid">
        <div class="monthly-kpi">
          <div class="og-label-sm">Séances</div>
          <div class="monthly-kpi-val tabular">${c.totalSessions} <span class="monthly-kpi-unit">(${c.gymCount} Salle · ${c.maisonCount} M)</span></div>
          <div class="og-label-sm">${c.countA} A • ${c.countB} B${escapeHtml(sessDeltaStr)}</div>
        </div>
        <div class="monthly-kpi">
          <div class="og-label-sm">Tonnage salle</div>
          <div class="monthly-kpi-val tabular">${escapeHtml(formatCompactTonnage(c.tonnage))}</div>
          <div class="og-label-sm">${c.setsCount} séries${escapeHtml(tonDeltaStr)}</div>
        </div>
        <div class="monthly-kpi">
          <div class="og-label-sm">Cardio Zone 2</div>
          <div class="monthly-kpi-val tabular">${c.cardioTotalMin} min</div>
          <div class="og-label-sm">${escapeHtml(effSub)}</div>
        </div>
        <div class="monthly-kpi">
          <div class="og-label-sm">Temps cumulé</div>
          <div class="monthly-kpi-val tabular">${hoursStr} h</div>
          <div class="og-label-sm">${c.activeWeeksCount}/${rep.weeksInScope} sem. actives</div>
        </div>
      </div>
      <div class="flex-row flex-wrap" style="gap:5px;margin-top:8px;">${healthChips.join('')}</div>
      ${topProgHtml}
      <div class="monthly-tip-box">
        ${rep.tips.map((t) => `<div>💡 ${escapeHtml(t)}</div>`).join('')}
      </div>
    `;
  }

  function renderOverviewTimeSeries() {
    const { sessions, allSets, plans, statsScope, statsOverviewGran, statsOverviewMetric, selectedOverviewIdx } = getState();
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

    const getVal = (b) => {
      if (statsOverviewMetric === 'tonnage') return b.tonnage;
      if (statsOverviewMetric === 'duration') return b.durationMin;
      if (statsOverviewMetric === 'sets') return b.sets;
      return b.sessions;
    };

    const formatVal = (v) => {
      if (statsOverviewMetric === 'tonnage') return formatCompactTonnage(v);
      if (statsOverviewMetric === 'duration') return v >= 60 ? `${(v / 60).toFixed(1).replace('.', ',')} h` : `${v} min`;
      if (statsOverviewMetric === 'sets') return `${v} sér.`;
      return `${v} séance${v > 1 ? 's' : ''}`;
    };

    const formatAxisVal = (v) => {
      if (statsOverviewMetric === 'tonnage') return v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')}t` : `${Math.round(v)}`;
      if (statsOverviewMetric === 'duration') return v >= 60 ? `${(v / 60).toFixed(0)}h` : `${Math.round(v)}m`;
      return String(Math.round(v));
    };

    const values = buckets.map(getVal);
    const maxVal = Math.max(0, ...values);
    const activeVals = values.filter((v) => v > 0);
    const avgVal = activeVals.length ? activeVals.reduce((a, v) => a + v, 0) / activeVals.length : 0;

    if (badgeEl) {
      badgeEl.textContent = activeVals.length ? `Moy. ${formatVal(Math.round(avgVal))}` : '—';
    }

    if (maxVal === 0) {
      if (infoEl) infoEl.classList.add('hidden');
      if (legendEl) legendEl.innerHTML = '';
      chartEl.innerHTML = `<div class="og-muted" style="text-align:center;padding:24px 0;">Aucune donnée sur ce filtre pour le moment.</div>`;
      return;
    }

    let selIdx = selectedOverviewIdx;
    if (selIdx === null || selIdx >= buckets.length) {
      let lastNonZero = buckets.length - 1;
      for (let i = buckets.length - 1; i >= 0; i--) {
        if (values[i] > 0) { lastNonZero = i; break; }
      }
      selIdx = lastNonZero;
      setState({ selectedOverviewIdx: selIdx });
    }

    const peakIdx = values.indexOf(maxVal);
    const selBucket = buckets[selIdx];
    if (infoEl && selBucket) {
      const mixParts = [];
      if (selBucket.countA) mixParts.push(`${selBucket.countA} A`);
      if (selBucket.countB) mixParts.push(`${selBucket.countB} B`);
      if (selBucket.countM) mixParts.push(`${selBucket.countM} Maison`);
      const detailParts = [
        mixParts.length ? mixParts.join(' · ') : 'Repos',
        selBucket.tonnage > 0 ? formatCompactTonnage(selBucket.tonnage) : null,
        selBucket.durationMin > 0 ? `${selBucket.durationMin} min` : null,
        selBucket.sets > 0 ? `${selBucket.sets} sér.` : null
      ].filter(Boolean);
      infoEl.classList.remove('hidden');
      infoEl.innerHTML = `
        <div>
          <strong>${escapeHtml(selBucket.detailLabel)}</strong>
          <span style="color:var(--accent);font-weight:800;margin-left:6px;" class="tabular">${escapeHtml(formatVal(getVal(selBucket)))}</span>
        </div>
        <div class="og-label-sm tabular">${escapeHtml(detailParts.join(' • '))}</div>
      `;
    }

    const W = 380, H = 178, padL = 38, padR = 10, padT = 18, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yMax = statsOverviewMetric === 'frequency'
      ? Math.max(2, Math.ceil(maxVal * 1.15))
      : maxVal * 1.15;
    const yOf = (v) => padT + plotH - (v / yMax) * plotH;

    const gridSvg = [0, 0.5, 1].map((t) => {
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
      const isSel = idx === selIdx;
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
    const { sessions, statsScope } = getState();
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
    const { selectedChartPointIdx } = getState();
    const box = $('statsChartPointInfo');
    if (!box) return;
    if (!points.length || selectedChartPointIdx === null || !points[selectedChartPointIdx]) {
      box.classList.add('hidden');
      return;
    }
    const p = points[selectedChartPointIdx];
    const exUnit = getExerciseWeightUnit(ex);
    const setsDetail = p.rawSets.map((s) => {
      if (ex.isMinutes) return formatCardioSummary(s.reps, s.weight_kg, s._bpm || 0);
      if (ex.isTimed) {
        const w = Number(s.weight_kg) || 0;
        return ex.hasWeight && w > 0 ? `${w}${exUnit}×${s.reps}s` : `${s.reps}s`;
      }
      if (ex.isBand) return `${formatBandLabel(s.weight_kg)}×${s.reps}`;
      if (ex.isBodyweight) return `${s.reps} reps`;
      return `${s.weight_kg}${exUnit === 'lbs' ? 'lb' : ''}×${s.reps}`;
    }).join(' · ');

    const metricDisplay = ex.isBand ? formatBandLabel(p.metric, true) : `${p.metric} ${p.unit}`;
    let extraInfo = '';
    if (ex.isMinutes) {
      extraInfo = formatCardioSummary(p.maxReps, p.bestWeight, p.maxBpm);
    } else if (ex.isTimed) {
      extraInfo = `Max : ${p.maxReps}s${ex.hasWeight && p.bestWeight > 0 ? ` • Charge max : ${p.bestWeight} ${exUnit}` : ''}`;
    } else if (ex.isBand) {
      extraInfo = `Élastique max : ${formatBandLabel(p.bestWeight, true)}`;
    } else if (ex.isBodyweight) {
      extraInfo = `Max : ${p.maxReps} reps`;
    } else if (ex.isAssisted) {
      extraInfo = `Contrepoids min : ${p.minWeight} ${exUnit} (charge eff. ${Math.round(getEffectiveLoadKg(p.minWeight, ex))} kg)`;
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
    const { plans, sessions, allSets, statsMetric, statsCardioMetric, selectedChartPointIdx } = getState();
    const ex = findPlanExercise(plans, exerciseId) || { id: exerciseId, name: exerciseId, isAssisted: false, isTimed: false };
    const hist = getExerciseSessionHistory(sessions, allSets, exerciseId);
    const advice = analyzeExerciseProgression(sessions, allSets, plans, exerciseId, ex);
    const exUnit = getExerciseWeightUnit(ex);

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
      setState({ selectedChartPointIdx: null });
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
      : (ex.isMinutes ? 'min' : (ex.isTimed ? 's' : (ex.isBand ? 'niv.' : (ex.isBodyweight ? 'reps' : (activeMetric === 'weight' ? exUnit : 'kg')))));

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
        const rm = estimate1RM(getEffectiveLoadKg(w, ex), r);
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

    const points = (isCardioStats && (activeMetric === 'watts' || activeMetric === 'bpm' || activeMetric === 'efficiency'))
      ? allPoints.filter((p) => p.metric > 0)
      : allPoints;

    if (points.length === 0) {
      setState({ selectedChartPointIdx: null });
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

    let selPt = selectedChartPointIdx;
    if (selPt === null || selPt >= points.length) {
      selPt = points.length - 1;
      setState({ selectedChartPointIdx: selPt });
    }

    const isBpmMode = isCardioStats && activeMetric === 'bpm';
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
    if (bestCarryWeightAll > 0) recordSubHtml = `<div class="kpi-sub">Charge max ${bestCarryWeightAll} ${exUnit}</div>`;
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
      const isSel = idx === selPt;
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
    const { sessions, allSets, plans, selectedStatsExoId } = getState();
    const wrap = $('statsPrTableWrap');
    if (!wrap) return;
    const rows = allExos.map((ex) => {
      const hist = getExerciseSessionHistory(sessions, allSets, ex.id);
      const advice = analyzeExerciseProgression(sessions, allSets, plans, ex.id, ex, hist);
      const exUnit = getExerciseWeightUnit(ex);
      const unit = ex.isMinutes ? 'min' : (ex.isTimed ? 's' : (ex.isBand ? 'niv.' : (ex.isBodyweight ? 'reps' : exUnit)));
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
    const { sessions, selectedHeatmapDate } = getState();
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

  function renderMotivationDashboardCard() {
    const { sessions, allSets, plans, bodyweightKg } = getState();
    const bodyEl = $('statsMotivationBody');
    const badgeEl = $('statsMotivationBadge');
    if (!bodyEl) return;

    const dash = computeMotivationDashboard(sessions, allSets, plans, { bodyweightKg });
    if (badgeEl) {
      const z = dash.acwr.zone;
      badgeEl.textContent = z === 'optimal'
        ? '🟢 ACWR optimal'
        : (z === 'high' ? '🟠 Pic charge' : (z === 'underload' ? '🔵 Récup.' : `🏆 ${dash.momentum.prsLast30d} PR / 30j`));
      badgeEl.className = 'og-badge ' + (z === 'optimal' ? 'og-badge-ok' : (z === 'high' ? 'og-badge-warn' : 'og-badge-accent'));
    }
    bodyEl.innerHTML = buildMotivationDashboardHtml(dash);
  }

  function renderDoseResponseCard() {
    const { sessions, allSets, plans, doseResponseGroup = 'all', doseResponseWindow = 4, selectedDrPointIdx = null } = getState();
    const chartEl = $('statsDrChart');
    if (!chartEl) return;

    const sel = $('statsDrGroupSelect');
    if (sel) {
      sel.innerHTML = DOSE_RESPONSE_GROUPS.map((g) =>
        `<option value="${escapeHtml(g.id)}" ${g.id === doseResponseGroup ? 'selected' : ''}>${escapeHtml(g.label)}</option>`
      ).join('');
    }
    document.querySelectorAll('#statsDrWindowBar .seg-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.drwin) === Number(doseResponseWindow));
    });

    const dr = computeDoseResponseAnalysis(sessions, allSets, plans, {
      group: doseResponseGroup,
      windowWeeks: doseResponseWindow
    });

    const badgeEl = $('statsDrBadge');
    if (badgeEl) {
      badgeEl.textContent = dr.maturityLabel;
      badgeEl.className = 'og-badge ' + (dr.maturity === 'reliable'
        ? 'og-badge-ok'
        : (dr.maturity === 'preliminary' ? 'og-badge-accent' : 'og-badge-warn'));
    }

    const calEl = $('statsDrCalibrationBar');
    if (calEl) {
      if (dr.maturity === 'reliable') {
        calEl.innerHTML = '';
      } else {
        calEl.innerHTML = `
          <div class="dr-calibration-box">
            <div class="flex-between" style="gap:6px;margin-bottom:4px;">
              <span style="font-size:11.5px;font-weight:700;">⏳ Maturité des données (${dr.totalTrackedWeeks} / ${dr.targetWeeksForReliable} sem. propres)</span>
              <span class="og-label-sm tabular">${dr.calibrationPct} %</span>
            </div>
            <div class="progress-track" style="height:5px;">
              <div class="progress-fill" style="width:${dr.calibrationPct}%;"></div>
            </div>
          </div>
        `;
      }
    }

    const kpisEl = $('statsDrKpis');
    if (kpisEl) {
      const curVolStr = `${String(dr.currentWeeklySets).replace('.', ',')} sér.`;
      const curDeltaStr = dr.currentDeltaPctPerWeek !== null
        ? `${dr.currentDeltaPctPerWeek >= 0 ? '+' : ''}${String(dr.currentDeltaPctPerWeek).replace('.', ',')}%`
        : '—';
      const mavStr = dr.estimatedMav !== null
        ? `${String(dr.estimatedMav).replace('.', ',')} sér.`
        : `${dr.group.refMavMin}–${dr.group.refMavMax}`;
      const mevMrvSub = dr.estimatedMav !== null
        ? `${dr.estimatedMev ? `MEV ${dr.estimatedMev}` : ''}${dr.estimatedMev && dr.estimatedMrv ? ' · ' : ''}${dr.estimatedMrv ? `MRV ${dr.estimatedMrv}` : ''}`
        : 'Repère littérature';
      kpisEl.innerHTML = `
        <div class="kpi-tile">
          <div class="og-label-sm">Volume actuel</div>
          <div class="kpi-val tabular">${escapeHtml(curVolStr)}</div>
          <div class="kpi-sub">par semaine (${dr.windowWeeks} sem.)</div>
        </div>
        <div class="kpi-tile">
          <div class="og-label-sm">Δ e1RM / sem.</div>
          <div class="kpi-val tabular" style="color:${dr.currentDeltaPctPerWeek === null ? 'var(--text)' : (dr.currentDeltaPctPerWeek >= 0 ? 'var(--ok)' : 'var(--warn)')};">${escapeHtml(curDeltaStr)}</div>
          <div class="kpi-sub">${dr.points.length} fenêtre${dr.points.length > 1 ? 's' : ''}</div>
        </div>
        <div class="kpi-tile">
          <div class="og-label-sm">${dr.estimatedMav !== null ? 'MAV perso' : 'Zone MAV'}</div>
          <div class="kpi-val tabular" style="color:var(--accent);">${escapeHtml(mavStr)}</div>
          <div class="kpi-sub">${escapeHtml(mevMrvSub)}</div>
        </div>
      `;
    }

    let selIdx = selectedDrPointIdx;
    if (dr.points.length > 0 && (selIdx === null || selIdx >= dr.points.length)) {
      selIdx = dr.points.length - 1;
      setState({ selectedDrPointIdx: selIdx });
    } else if (dr.points.length === 0) {
      selIdx = null;
    }

    const infoEl = $('statsDrPointInfo');
    if (infoEl) {
      const pt = (selIdx !== null && dr.points[selIdx]) ? dr.points[selIdx] : null;
      if (!pt) {
        infoEl.classList.add('hidden');
      } else {
        const sign = pt.deltaPctPerWeek >= 0 ? '+' : '';
        const kgSign = pt.deltaKgPerWeek >= 0 ? '+' : '';
        infoEl.classList.remove('hidden');
        infoEl.innerHTML = `
          <div>
            <strong>${escapeHtml(pt.label)}</strong>
            <span style="color:${pt.deltaPctPerWeek >= 0 ? 'var(--ok)' : 'var(--warn)'};font-weight:800;margin-left:6px;" class="tabular">${sign}${String(pt.deltaPctPerWeek).replace('.', ',')} %/sem.</span>
          </div>
          <div class="og-label-sm tabular">${String(pt.weeklySets).replace('.', ',')} sér./sem. • ${kgSign}${String(pt.deltaKgPerWeek).replace('.', ',')} kg e1RM/sem. (${pt.exerciseCount} exo${pt.exerciseCount > 1 ? 's' : ''})</div>
        `;
      }
    }

    chartEl.innerHTML = buildDoseResponseSvgHtml(dr, selIdx);

    const insEl = $('statsDrInsight');
    if (insEl) insEl.innerHTML = `<div>💡 ${escapeHtml(dr.insight)}</div>`;

    const cavEl = $('statsDrCaveat');
    if (cavEl) cavEl.textContent = `ℹ️ ${dr.caveat}`;
  }

  return {
    renderStatsView,
    renderAnatomyCard,
    renderPerformanceTestsCard,
    renderLongevityCard,
    renderSymmetryCard,
    renderWeeklyGoalsCard,
    renderMotivationDashboardCard,
    renderDoseResponseCard,
    renderMonthlySummaryCard,
    getSelectedMonthlyReport,
    renderOverviewTimeSeries,
    renderExerciseProgression,
    renderPrSummaryTable,
    renderHeatmap,
    toggleQuickLongevityTimer,
    stopQuickLongevityTimer
  };
}
