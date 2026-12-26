/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Scoped Local Cache & Cloudflare D1 Sync
   ═══════════════════════════════════════════════ */
import {
  KEYS,
  cloneDefaultPlans,
  hydratePlanDefaults,
  normalizeSessionRecord,
  normalizeSetRecord
} from './plans.js';

export function getEffectiveUserId(username) {
  if (username && username.trim()) {
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    return 'usr_' + clean;
  }
  return 'anonymous_default';
}

export function getCacheKeyForUser(username) {
  if (!username || !username.trim()) return KEYS.CACHE;
  return `${KEYS.CACHE}__${getEffectiveUserId(username)}`;
}

export function saveUserLocalCache(username, state) {
  try {
    const key = getCacheKeyForUser(username);
    localStorage.setItem(key, JSON.stringify({
      plans: state.plans,
      sessions: state.sessions,
      allSets: state.allSets,
      pendingDeletes: state.pendingDeletes,
      planUpdatedAt: state.planUpdatedAt,
      planDirty: state.planDirty,
      theme: state.theme,
      accent: state.accent
    }));
  } catch (err) {
    console.warn('Cache write failed', err);
  }
}

export function loadUserLocalCache(username) {
  const result = {
    plans: cloneDefaultPlans(),
    sessions: [],
    allSets: [],
    pendingDeletes: [],
    planUpdatedAt: 0,
    planDirty: false,
    theme: localStorage.getItem(KEYS.THEME) || 'dark',
    accent: localStorage.getItem(KEYS.ACCENT) || '#3b82f6'
  };

  try {
    const uid = getEffectiveUserId(username);
    const scopedKey = getCacheKeyForUser(username);
    let raw = localStorage.getItem(scopedKey);

    // One-time non-destructive migration for users who already had data in the legacy unscoped cache
    if (!raw && username && username.trim()) {
      const alreadyMigrated = localStorage.getItem(KEYS.MIGRATED_UID);
      if (!alreadyMigrated) {
        const legacyRaw = localStorage.getItem(KEYS.CACHE);
        if (legacyRaw) {
          raw = legacyRaw;
          localStorage.setItem(scopedKey, legacyRaw);
          localStorage.setItem(KEYS.MIGRATED_UID, uid);
        }
      }
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.plans && parsed.plans.A && parsed.plans.B) result.plans = parsed.plans;
      if (Array.isArray(parsed.sessions)) result.sessions = parsed.sessions;
      if (Array.isArray(parsed.allSets)) result.allSets = parsed.allSets;
      if (Array.isArray(parsed.pendingDeletes)) result.pendingDeletes = parsed.pendingDeletes;
      if (typeof parsed.planUpdatedAt === 'number') result.planUpdatedAt = parsed.planUpdatedAt;
      if (typeof parsed.planDirty === 'boolean') result.planDirty = parsed.planDirty;
      if (parsed.theme) result.theme = parsed.theme;
      if (parsed.accent) result.accent = parsed.accent;
    }
  } catch (err) {
    console.warn('Cache read failed', err);
  }

  hydratePlanDefaults(result.plans);
  result.sessions = result.sessions.filter((s) => s && s.id).map(normalizeSessionRecord);
  result.allSets = result.allSets
    .filter((st) => st && st.id)
    .map(normalizeSetRecord)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));

  return result;
}

export function loadActiveWorkoutStorage() {
  try {
    const rawActive = localStorage.getItem(KEYS.ACTIVE_WORKOUT);
    if (!rawActive) return null;
    const parsed = JSON.parse(rawActive);
    if (parsed && parsed.id && Array.isArray(parsed.exercises)) {
      return parsed;
    }
  } catch (_) {}
  return null;
}

export function saveActiveWorkoutStorage(activeWorkout) {
  if (activeWorkout) {
    localStorage.setItem(KEYS.ACTIVE_WORKOUT, JSON.stringify(activeWorkout));
  } else {
    localStorage.removeItem(KEYS.ACTIVE_WORKOUT);
  }
}

export async function postSessionPayload(uid, session, sets) {
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-User-Id': uid },
    body: JSON.stringify({ session, sets })
  });
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch (_) {}
    throw new Error(`HTTP ${res.status}${detail ? ': ' + detail : ''}`);
  }
}

export async function postPlanConfigPayload(uid, config) {
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-User-Id': uid },
    body: JSON.stringify({
      planConfig: {
        plans: config.plans,
        theme: config.theme,
        accent: config.accent,
        updatedAt: config.planUpdatedAt || Date.now()
      }
    })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
}

export async function deleteSessionRemote(uid, sessionId) {
  const res = await fetch(`/api/workouts?session_id=${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers: { 'X-User-Id': uid }
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
}

/**
 * Bidirectional non-destructive D1 sync:
 * - Never drops local sessions or sets.
 * - Uploads local-only sessions, merges remote-only sessions/sets.
 * - Syncs planConfig with local-dirty priority or newer timestamp.
 */
export async function syncCloudState(uid, state) {
  let pendingDeletes = [...state.pendingDeletes];

  // 1. Flush explicit offline deletions
  if (pendingDeletes.length > 0) {
    const stillPending = [];
    for (const delId of pendingDeletes) {
      try {
        await deleteSessionRemote(uid, delId);
      } catch (_) {
        stillPending.push(delId);
      }
    }
    pendingDeletes = stillPending;
  }

  // 2. Fetch remote state
  const res = await fetch('/api/workouts', {
    headers: { 'X-User-Id': uid }
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();

  const remoteSessions = Array.isArray(data.sessions) ? data.sessions : [];
  const remoteSets = Array.isArray(data.sets) ? data.sets : [];
  const remoteSessionIds = new Set(remoteSessions.map((s) => s.id));
  const deletedSet = new Set(pendingDeletes);

  // 3. Upload local-only sessions
  let uploadedCount = 0;
  let failedUploads = 0;
  for (const localSess of state.sessions) {
    if (!remoteSessionIds.has(localSess.id) && !deletedSet.has(localSess.id)) {
      const localSessSets = state.allSets.filter((st) => st.session_id === localSess.id);
      try {
        await postSessionPayload(uid, localSess, localSessSets);
        uploadedCount++;
      } catch (_) {
        failedUploads++;
      }
    }
  }

  // 4. Non-destructive merge of remote sessions & sets
  const localSessionMap = new Map(state.sessions.map((s) => [s.id, normalizeSessionRecord(s)]));
  let downloadedCount = 0;
  for (const rs of remoteSessions) {
    if (!localSessionMap.has(rs.id) && !deletedSet.has(rs.id)) {
      localSessionMap.set(rs.id, normalizeSessionRecord(rs));
      downloadedCount++;
    }
  }
  const sessions = Array.from(localSessionMap.values());

  const allSets = state.allSets.map(normalizeSetRecord);
  const localSetIds = new Set(allSets.map((st) => st.id));
  const localSetSessionIds = new Set(allSets.map((st) => st.session_id));
  for (const rst of remoteSets) {
    if (deletedSet.has(rst.session_id)) continue;
    if (!localSetIds.has(rst.id) && !localSetSessionIds.has(rst.session_id)) {
      allSets.push(normalizeSetRecord(rst));
      localSetIds.add(rst.id);
    }
  }
  allSets.sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));

  // 5. Bidirectional planConfig sync
  let plans = state.plans;
  let theme = state.theme;
  let accent = state.accent;
  let planUpdatedAt = state.planUpdatedAt;
  let planDirty = state.planDirty;
  let themeChanged = false;

  const remoteCfg = data.planConfig;
  const remotePlansValid = Boolean(remoteCfg?.plans?.A && remoteCfg?.plans?.B);
  const remoteUpdatedAt = Number(remoteCfg?.updatedAt || 0);

  if (planDirty || !remotePlansValid || (planUpdatedAt > 0 && remoteUpdatedAt === 0)) {
    if (!planUpdatedAt) planUpdatedAt = Date.now();
    await postPlanConfigPayload(uid, { plans, theme, accent, planUpdatedAt });
    planDirty = false;
  } else if (remotePlansValid && (planUpdatedAt === 0 || remoteUpdatedAt > planUpdatedAt)) {
    plans = remoteCfg.plans;
    hydratePlanDefaults(plans);
    if (remoteCfg.theme) theme = remoteCfg.theme;
    if (remoteCfg.accent) accent = remoteCfg.accent;
    planUpdatedAt = remoteUpdatedAt || Date.now();
    planDirty = false;
    themeChanged = true;
  }

  return {
    plans,
    sessions,
    allSets,
    pendingDeletes,
    theme,
    accent,
    planUpdatedAt,
    planDirty,
    themeChanged,
    uploadedCount,
    downloadedCount,
    failedUploads
  };
}
