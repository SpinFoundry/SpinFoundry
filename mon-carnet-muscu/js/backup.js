/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Unified JSON Backup Export & Import
   ═══════════════════════════════════════════════ */
import {
  hydratePlanDefaults,
  normalizeSessionRecord,
  normalizeSetRecord,
  getLocalDateKey
} from './plans.js';

function mergeTimedItemsById(existing = [], incoming = [], cap = 200) {
  const map = new Map();
  [...existing, ...incoming].forEach((item) => {
    if (item && item.id) map.set(item.id, item);
  });
  return Array.from(map.values())
    .sort((a, b) => new Date(a.date || a.created_at || 0) - new Date(b.date || b.created_at || 0))
    .slice(-cap);
}

export function buildJsonBackupPayload(state) {
  return {
    exportedAt: new Date().toISOString(),
    theme: state.theme || 'dark',
    accent: state.accent || '#3b82f6',
    bodyweightKg: state.bodyweightKg ?? 90,
    longevityTests: Array.isArray(state.longevityTests) ? state.longevityTests : [],
    bureauPauses: Array.isArray(state.bureauPauses) ? state.bureauPauses : [],
    plans: state.plans,
    sessions: Array.isArray(state.sessions) ? state.sessions : [],
    allSets: Array.isArray(state.allSets) ? state.allSets : []
  };
}

export function downloadJsonBackup(state) {
  const payload = JSON.stringify(buildJsonBackupPayload(state), null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mon-carnet-muscu-${getLocalDateKey(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Non-destructively merges a parsed JSON backup object into the current store state.
 * Preserves and restores bodyweightKg, longevityTests, bureauPauses, plans, sessions & allSets.
 */
export function mergeJsonBackupIntoState(currentState, data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid JSON backup');
  }

  let theme = currentState.theme || 'dark';
  let accent = currentState.accent || '#3b82f6';
  let bodyweightKg = currentState.bodyweightKg ?? 90;
  let plans = currentState.plans;
  let plansUpdated = false;

  if (typeof data.theme === 'string' && (data.theme === 'dark' || data.theme === 'light')) {
    theme = data.theme;
  }
  if (typeof data.accent === 'string' && /^#[0-9a-f]{6}$/i.test(data.accent)) {
    accent = data.accent;
  }
  const importedBw = Number(data.bodyweightKg);
  if (Number.isFinite(importedBw) && importedBw >= 35 && importedBw <= 220) {
    bodyweightKg = Math.round(importedBw * 10) / 10;
    plansUpdated = true;
  }

  if (data.plans?.A && data.plans?.B) {
    plans = JSON.parse(JSON.stringify(data.plans));
    hydratePlanDefaults(plans);
    plansUpdated = true;
  }

  let sessions = Array.isArray(currentState.sessions) ? [...currentState.sessions] : [];
  let deletedTombstones = Array.isArray(currentState.deletedTombstones) ? [...currentState.deletedTombstones] : [];
  let pendingDeletes = Array.isArray(currentState.pendingDeletes) ? [...currentState.pendingDeletes] : [];
  let addedSessions = 0;

  if (Array.isArray(data.sessions)) {
    const map = new Map(sessions.map((s) => [s.id, s]));
    const importedIds = new Set();
    data.sessions.forEach((s) => {
      if (s && s.id) {
        importedIds.add(s.id);
        if (!map.has(s.id)) {
          map.set(s.id, s);
          addedSessions++;
        }
      }
    });
    sessions = Array.from(map.values());
    deletedTombstones = deletedTombstones.filter((id) => !importedIds.has(id));
    pendingDeletes = pendingDeletes.filter((id) => !importedIds.has(id));
  }

  let allSets = Array.isArray(currentState.allSets) ? [...currentState.allSets] : [];
  if (Array.isArray(data.allSets)) {
    const setIds = new Set(allSets.map((st) => st.id));
    data.allSets.forEach((st) => {
      if (st && st.id && !setIds.has(st.id)) {
        allSets.push(st);
        setIds.add(st.id);
      }
    });
  }

  const prevLongevityLen = (currentState.longevityTests || []).length;
  const prevBureauLen = (currentState.bureauPauses || []).length;
  const longevityTests = Array.isArray(data.longevityTests)
    ? mergeTimedItemsById(currentState.longevityTests || [], data.longevityTests, 60)
    : (currentState.longevityTests || []);
  const bureauPauses = Array.isArray(data.bureauPauses)
    ? mergeTimedItemsById(currentState.bureauPauses || [], data.bureauPauses, 200)
    : (currentState.bureauPauses || []);

  if (longevityTests.length > prevLongevityLen || bureauPauses.length > prevBureauLen) {
    plansUpdated = true;
  }

  sessions = sessions.filter((s) => s && s.id).map(normalizeSessionRecord);
  allSets = allSets
    .filter((st) => st && st.id)
    .map(normalizeSetRecord)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));

  return {
    theme,
    accent,
    bodyweightKg,
    plans,
    sessions,
    allSets,
    longevityTests,
    bureauPauses,
    deletedTombstones,
    pendingDeletes,
    plansUpdated,
    addedSessions
  };
}
