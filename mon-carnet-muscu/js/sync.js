/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Scoped Local Cache & Cloudflare D1 Sync
   ═══════════════════════════════════════════════ */
import {
  KEYS,
  cloneDefaultPlans,
  hydratePlanDefaults,
  normalizeSessionRecord,
  normalizeSetRecord,
  parseSessionMeta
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
      pendingUpserts: state.pendingUpserts || [],
      deletedTombstones: (state.deletedTombstones || []).slice(-200),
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
    pendingUpserts: [],
    deletedTombstones: [],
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
      if (Array.isArray(parsed.pendingUpserts)) result.pendingUpserts = parsed.pendingUpserts;
      if (Array.isArray(parsed.deletedTombstones)) result.deletedTombstones = parsed.deletedTombstones;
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

export function getActiveWorkoutKeyForUser(username) {
  if (!username || !username.trim()) return KEYS.ACTIVE_WORKOUT;
  return `${KEYS.ACTIVE_WORKOUT}__${getEffectiveUserId(username)}`;
}

export function loadActiveWorkoutStorage(username = '') {
  try {
    const scopedKey = getActiveWorkoutKeyForUser(username);
    const rawActive = localStorage.getItem(scopedKey);
    if (!rawActive) return null;
    const parsed = JSON.parse(rawActive);
    if (parsed && parsed.id && Array.isArray(parsed.exercises)) {
      return parsed;
    }
  } catch (_) {}
  return null;
}

export function saveActiveWorkoutStorage(activeWorkout, username = '') {
  const scopedKey = getActiveWorkoutKeyForUser(username);
  if (activeWorkout) {
    localStorage.setItem(scopedKey, JSON.stringify(activeWorkout));
  } else {
    localStorage.removeItem(scopedKey);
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
        deletedTombstones: (config.deletedTombstones || []).slice(-200),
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
 * Bidirectional non-destructive D1 sync with:
 * - Offline edit queue (`pendingUpserts`) + Last-Write-Wins via `meta.updatedAt`
 * - Cross-device deletion tombstones (`deletedTombstones` in `planConfig`) so deleted sessions never resurrect
 * - Non-destructive union of sessions & sets
 */
export async function syncCloudState(uid, state) {
  let pendingDeletes = [...(state.pendingDeletes || [])];
  let pendingUpserts = [...(state.pendingUpserts || [])];
  const localTombstones = Array.isArray(state.deletedTombstones) ? state.deletedTombstones : [];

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

  const remoteCfg = data.planConfig;
  const remoteTombstones = Array.isArray(remoteCfg?.deletedTombstones) ? remoteCfg.deletedTombstones : [];
  const tombstoneSet = new Set([...localTombstones, ...remoteTombstones, ...pendingDeletes]);
  const deletedTombstones = Array.from(tombstoneSet).slice(-200);
  const tombstonesChangedRemotely = deletedTombstones.length > remoteTombstones.length;

  const remoteSessions = Array.isArray(data.sessions) ? data.sessions : [];
  const remoteSets = Array.isArray(data.sets) ? data.sets : [];
  const remoteSessionMap = new Map(remoteSessions.map((s) => [s.id, normalizeSessionRecord(s)]));
  const upsertSet = new Set(pendingUpserts);

  // 3. Upload local-only OR locally edited (`pendingUpserts`) sessions (skipping tombstoned ones)
  let uploadedCount = 0;
  let failedUploads = 0;
  const remainingUpserts = [];
  for (const localSess of state.sessions) {
    if (tombstoneSet.has(localSess.id)) continue;
    const isRemote = remoteSessionMap.has(localSess.id);
    const needsUpsert = upsertSet.has(localSess.id);
    if (!isRemote || needsUpsert) {
      const localSessSets = state.allSets.filter((st) => st.session_id === localSess.id);
      try {
        await postSessionPayload(uid, localSess, localSessSets);
        uploadedCount++;
      } catch (_) {
        failedUploads++;
        if (needsUpsert) remainingUpserts.push(localSess.id);
      }
    }
  }
  pendingUpserts = remainingUpserts;

  // 4. Merge remote sessions & sets (applying remote edits when remote.updatedAt > local.updatedAt, pruning tombstones)
  const localSessionMap = new Map();
  state.sessions.forEach((s) => {
    if (!tombstoneSet.has(s.id)) {
      localSessionMap.set(s.id, normalizeSessionRecord(s));
    }
  });

  let downloadedCount = 0;
  const replacedSessionIds = new Set();
  for (const rs of remoteSessions) {
    if (tombstoneSet.has(rs.id)) continue;
    const normRemote = normalizeSessionRecord(rs);
    const localExisting = localSessionMap.get(rs.id);
    if (!localExisting) {
      localSessionMap.set(rs.id, normRemote);
      downloadedCount++;
    } else if (!remainingUpserts.includes(rs.id)) {
      const remUpd = parseSessionMeta(normRemote).updatedAt || 0;
      const locUpd = parseSessionMeta(localExisting).updatedAt || 0;
      if (remUpd > locUpd) {
        localSessionMap.set(rs.id, normRemote);
        replacedSessionIds.add(rs.id);
        downloadedCount++;
      }
    }
  }
  const sessions = Array.from(localSessionMap.values());

  const allSets = state.allSets
    .filter((st) => !tombstoneSet.has(st.session_id) && !replacedSessionIds.has(st.session_id))
    .map(normalizeSetRecord);
  const localSetIds = new Set(allSets.map((st) => st.id));
  const localSetSessionIds = new Set(allSets.map((st) => st.session_id));
  for (const rst of remoteSets) {
    if (tombstoneSet.has(rst.session_id)) continue;
    if (!localSetIds.has(rst.id) && (replacedSessionIds.has(rst.session_id) || !localSetSessionIds.has(rst.session_id))) {
      allSets.push(normalizeSetRecord(rst));
      localSetIds.add(rst.id);
    }
  }
  allSets.sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));

  // 5. Bidirectional planConfig sync (also persists merged tombstones)
  let plans = state.plans;
  let theme = state.theme;
  let accent = state.accent;
  let planUpdatedAt = state.planUpdatedAt;
  let planDirty = state.planDirty;
  let themeChanged = false;

  const remotePlansValid = Boolean(remoteCfg?.plans?.A && remoteCfg?.plans?.B);
  const remoteUpdatedAt = Number(remoteCfg?.updatedAt || 0);

  if (planDirty || tombstonesChangedRemotely || !remotePlansValid || (planUpdatedAt > 0 && remoteUpdatedAt === 0)) {
    if (!planUpdatedAt) planUpdatedAt = Date.now();
    await postPlanConfigPayload(uid, { plans, theme, accent, deletedTombstones, planUpdatedAt });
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
    pendingUpserts,
    deletedTombstones,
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
