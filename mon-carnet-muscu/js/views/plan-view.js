/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Programme View & Modal Helpers
   ═══════════════════════════════════════════════ */
import {
  CHAIN_LABELS,
  generateUid,
  formatTargetRange,
  formatRest,
  getExerciseWeightUnit,
  getExerciseTareKg,
  getLibraryCatalog
} from '../plans.js';

export function createPlanView({ $, escapeHtml, getState, setEditingVariants }) {
  function populatePresetSelect(selectEl, placeholderText) {
    if (!selectEl) return;
    const { plans } = getState();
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

  function renderPlanView() {
    const { plans, currentPlanTab } = getState();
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

    list.innerHTML = plan.exercises.map((ex, idx) => {
      const unit = getExerciseWeightUnit(ex);
      const tare = getExerciseTareKg(ex);
      return `
        <article class="og-card">
          <div class="flex-between" style="align-items:flex-start;">
            <div style="min-width:0;">
              <div class="flex-row flex-wrap" style="gap:5px;margin-bottom:4px;">
                <span class="og-badge og-badge-accent">${escapeHtml(ex.block || 'BLOC')}</span>
                <span class="og-badge chain-${escapeHtml(ex.chain)}">${escapeHtml(CHAIN_LABELS[ex.chain] || ex.chain)}</span>
                <span class="og-badge">${escapeHtml(ex.priority)}</span>
                ${ex.isAssisted ? '<span class="og-badge">Contrepoids</span>' : ''}
                ${unit === 'lbs' ? '<span class="og-badge og-badge-accent">Pile lbs</span>' : ''}
                ${tare > 0 ? `<span class="og-badge">Tare +${tare} kg</span>` : ''}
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
      `;
    }).join('');
  }

  function renderEditVariantsList() {
    const wrap = $('editExoVariantsList');
    if (!wrap) return;
    const { editingVariants } = getState();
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
    const { plans, currentPlanTab } = getState();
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
          weightUnit: 'kg', tareKg: 0,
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
    if ($('editExoWeightUnit')) $('editExoWeightUnit').value = getExerciseWeightUnit(ex);
    if ($('editExoTareKg')) $('editExoTareKg').value = getExerciseTareKg(ex) || '';
    $('editExoAssisted').checked = Boolean(ex.isAssisted);
    $('editExoTimed').checked = Boolean(ex.isTimed);
    $('editExoMinutes').checked = Boolean(ex.isMinutes);
    $('editExoPerSide').checked = Boolean(ex.perSide);
    $('editExoBand').checked = Boolean(ex.isBand);
    $('editExoHasWeight').checked = Boolean(ex.hasWeight);
    $('editExoBodyweight').checked = Boolean(ex.isBodyweight);
    $('editExoCue').value = ex.cue || '';
    $('editExoNote').value = ex.note || '';

    const nextVariants = Array.isArray(ex.variants) && ex.variants.length > 0
      ? JSON.parse(JSON.stringify(ex.variants))
      : [];
    setEditingVariants(nextVariants);
    renderEditVariantsList();

    $('modalEditExo').classList.remove('hidden');
  }

  function openAdHocModal() {
    const { activeWorkout } = getState();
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

  return {
    populatePresetSelect,
    renderPlanView,
    renderEditVariantsList,
    openEditExoModal,
    openAdHocModal
  };
}
