/* ═══════════════════════════════════════════════
   MonCarnetMuscu — History View, Edit Session Modal & Appearance
   ═══════════════════════════════════════════════ */
import {
  ACCENTS,
  BAND_LEVELS,
  findPlanExercise,
  parseSessionMeta,
  formatBandLabel,
  formatCardioSummary,
  formatDateFr,
  formatTimeFr,
  formatMinutes,
  formatRest,
  getCardioSetBpm,
  getExerciseWeightUnit,
  normalizeSessionRecord,
  normalizeSetRecord
} from '../plans.js';

import {
  computeChronologicalSessionInsights,
  computeHistoryPulse,
  computeCardioStatus
} from '../engine.js';

export function createHistoryView({
  $,
  escapeHtml,
  isCardioExercise,
  getState,
  setEditSessionState,
  onSessionEdited
}) {
  function renderAccentSwatches() {
    const wrap = $('accentSwatches');
    if (!wrap) return;
    const { accent } = getState();
    wrap.innerHTML = ACCENTS.map((a) => `
      <button type="button" class="swatch-btn ${accent === a.hex ? 'active' : ''}"
        style="background:${a.hex};" data-accent="${a.hex}" title="${a.label}"></button>
    `).join('');
  }

  function renderHistoryView() {
    const { plans, sessions, allSets, historyFilter, historyVisibleLimit, expandedHistoryIds } = getState();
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
        const unitSuffix = getExerciseWeightUnit(ex) === 'lbs' ? 'lb' : '';
        const summary = sets.map((s) => {
          let val = `${s.weight_kg}${unitSuffix}×${s.reps}`;
          if (ex?.isMinutes) {
            val = formatCardioSummary(s.reps, s.weight_kg, getCardioSetBpm(meta, s));
          } else if (ex?.isTimed) {
            const w = Number(s.weight_kg) || 0;
            val = ex?.hasWeight && w > 0 ? `${w}${unitSuffix || 'kg'}×${s.reps}s` : `${s.reps}s`;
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
    const { plans, editSessionState } = getState();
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
      const unitPh = getExerciseWeightUnit(ex);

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
            weightControl = `<input type="number" step="0.5" min="0" inputmode="decimal" class="og-input tabular" value="${escapeHtml(st.weight_kg)}" data-es-idx="${idx}" data-es-field="weight_kg" placeholder="${unitPh}">`;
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
    const { sessions, allSets } = getState();
    const sess = sessions.find((s) => s.id === sessionId);
    if (!sess) return;
    const meta = parseSessionMeta(sess);
    const sessSets = allSets
      .filter((st) => st.session_id === sessionId)
      .map((st) => ({ ...st, bpm: getCardioSetBpm(meta, st) || '' }))
      .sort((a, b) => a.exercise_id.localeCompare(b.exercise_id) || a.set_number - b.set_number);

    const nextEditState = {
      sessionId,
      plan: meta.plan,
      sauna: Boolean(meta.sauna),
      options: Boolean(meta.options),
      sets: sessSets
    };
    setEditSessionState(nextEditState);

    $('editSessId').value = sessionId;
    $('editSessName').value = sess.name || '';
    $('editSessDurationMin').value = Math.max(1, Math.round((sess.duration_seconds || 60) / 60));
    $('editSessNotes').value = meta.text || '';
    $('editSessSaunaRow').classList.toggle('hidden', meta.plan === 'M');
    $('switchEditSessSauna').classList.toggle('on', nextEditState.sauna);
    renderEditSessionSets();
    $('modalEditSession').classList.remove('hidden');
  }

  async function saveEditedSession() {
    const { plans, sessions, editSessionState } = getState();
    if (!editSessionState) return;
    const { sessionId } = editSessionState;
    const sessIdx = sessions.findIndex((s) => s.id === sessionId);
    if (sessIdx === -1) return;

    if (!editSessionState.sets.length) {
      return { error: 'Gardez au moins une série (ou supprimez la séance).' };
    }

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
    if (origMeta.setRir && Object.keys(origMeta.setRir).length > 0) {
      metaPayload.setRir = origMeta.setRir;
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

    await onSessionEdited(sessionId, sessIdx, updatedSess, updatedSets);
    return { ok: true };
  }

  return {
    renderAccentSwatches,
    renderHistoryView,
    renderEditSessionSets,
    openEditSessionModal,
    saveEditedSession
  };
}
