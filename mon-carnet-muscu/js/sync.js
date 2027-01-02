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

export async function hashWorkoutPin(pin) {
  const clean = String(pin || '').trim();
  if (!clean) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode('mcm_pin_v1:' + clean);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return '';
}

export function getPinKeyForUser(username) {
  return `spinfoundry_mcm_pin__${getEffectiveUserId(username)}`;
}

export function loadUserPinHash(username) {
  try {
    return localStorage.getItem(getPinKeyForUser(username)) || '';
  } catch (_) {
    return '';
  }
}

export function saveUserPinHash(username, pinHash) {
  try {
    const key = getPinKeyForUser(username);
    if (pinHash) localStorage.setItem(key, pinHash);
    else localStorage.removeItem(key);
  } catch (_) {}
}

function buildAuthHeaders(uid, pinHash = '', withJson = false) {
  const h = { 'X-User-Id': uid };
  if (withJson) h['Content-Type'] = 'application/json';
  if (pinHash) h['X-Workout-Pin'] = pinHash;
  return h;
}

export function isQuotaExceededError(err) {
  if (!err) return false;
  return err.name === 'QuotaExceededError'
    || err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || err.code === 22
    || err.code === 1014;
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
      accent: state.accent,
      bodyweightKg: state.bodyweightKg ?? 90,
      longevityTests: state.longevityTests || [],
      bureauPauses: state.bureauPauses || []
    }));
    return { ok: true, quotaExceeded: false, error: null };
  } catch (err) {
    console.error('Cache write failed', err);
    return { ok: false, quotaExceeded: isQuotaExceededError(err), error: err };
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
    accent: localStorage.getItem(KEYS.ACCENT) || '#2563eb',
    bodyweightKg: 90,
    longevityTests: [],
    bureauPauses: [],
    corruptBackupKey: null,
    corruptRaw: null
  };

  let raw = null;
  let scopedKey = getCacheKeyForUser(username);
  try {
    const uid = getEffectiveUserId(username);
    raw = localStorage.getItem(scopedKey);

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
      if (typeof parsed.bodyweightKg === 'number' && parsed.bodyweightKg >= 35 && parsed.bodyweightKg <= 220) {
        result.bodyweightKg = parsed.bodyweightKg;
      }
      if (Array.isArray(parsed.longevityTests)) result.longevityTests = parsed.longevityTests;
      if (Array.isArray(parsed.bureauPauses)) result.bureauPauses = parsed.bureauPauses;
    }
  } catch (err) {
    console.error('Cache read failed — preserving raw backup', err);
    if (raw) {
      const backupKey = `${scopedKey}__corrupt_${Date.now()}`;
      try {
        localStorage.setItem(backupKey, raw);
      } catch (_) {}
      result.corruptBackupKey = backupKey;
      result.corruptRaw = raw;
    }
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
  try {
    const scopedKey = getActiveWorkoutKeyForUser(username);
    if (activeWorkout) {
      localStorage.setItem(scopedKey, JSON.stringify(activeWorkout));
    } else {
      localStorage.removeItem(scopedKey);
    }
    return { ok: true, quotaExceeded: false, error: null };
  } catch (err) {
    console.error('Active workout storage write failed', err);
    return { ok: false, quotaExceeded: isQuotaExceededError(err), error: err };
  }
}

export async function postSessionPayload(uid, session, sets, pinHash = '') {
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: buildAuthHeaders(uid, pinHash, true),
    body: JSON.stringify({ session, sets })
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    try {
      const j = await res.json();
      if (j?.pinRequired) err.pinRequired = true;
      if (j?.error) err.message = `HTTP ${res.status}: ${j.error}`;
    } catch (_) {}
    throw err;
  }
}

export async function postPlanConfigPayload(uid, config, pinHash = '', pinOptions = null) {
  const payload = {
    planConfig: {
      plans: config.plans,
      theme: config.theme,
      accent: config.accent,
      bodyweightKg: config.bodyweightKg ?? 90,
      longevityTests: (config.longevityTests || []).slice(-60),
      bureauPauses: (config.bureauPauses || []).slice(-200),
      deletedTombstones: (config.deletedTombstones || []).slice(-200),
      updatedAt: config.planUpdatedAt || Date.now()
    }
  };
  if (pinOptions?.pinAction) {
    payload.pinAction = pinOptions.pinAction;
    if (pinOptions.newPinHash) payload.newPinHash = pinOptions.newPinHash;
  }
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: buildAuthHeaders(uid, pinHash, true),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = new Error('HTTP ' + res.status);
    err.status = res.status;
    try {
      const j = await res.json();
      if (j?.pinRequired) err.pinRequired = true;
    } catch (_) {}
    throw err;
  }
}

export async function deleteSessionRemote(uid, sessionId, pinHash = '') {
  const res = await fetch(`/api/workouts?session_id=${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(uid, pinHash, false)
  });
  if (!res.ok) {
    const err = new Error('HTTP ' + res.status);
    err.status = res.status;
    throw err;
  }
}

export async function postLiveState(uid, statePayload, pinHash = '', ackCommandIds = []) {
  const body = { state: statePayload };
  if (Array.isArray(ackCommandIds)) {
    const clean = ackCommandIds.filter((id) => typeof id === 'string' && id.trim());
    if (clean.length === 1) body.ackCommandId = clean[0];
    if (clean.length > 0) body.ackCommandIds = clean;
  } else if (typeof ackCommandIds === 'string' && ackCommandIds.trim()) {
    body.ackCommandId = ackCommandIds.trim();
    body.ackCommandIds = [ackCommandIds.trim()];
  }
  const res = await fetch('/api/live', {
    method: 'POST',
    headers: buildAuthHeaders(uid, pinHash, true),
    body: JSON.stringify(body)
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
}

export async function fetchLiveState(uid, pinHash = '') {
  const res = await fetch('/api/live', {
    headers: buildAuthHeaders(uid, pinHash, false)
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
}

/**
 * Bidirectional non-destructive D1 sync with:
 * - Offline edit queue (`pendingUpserts`) + strict Last-Write-Wins via `meta.updatedAt`
 * - Cross-device deletion tombstones (Set-diffed so cap 200 never loses new deletions)
 * - Safe merge of plans, longevityTests & bureauPauses without clobbering newer remote edits
 */
export async function syncCloudState(uid, state) {
  const pinHash = state.pinHash || '';
  let pendingDeletes = [...(state.pendingDeletes || [])];
  let pendingUpserts = [...(state.pendingUpserts || [])];
  const localTombstones = Array.isArray(state.deletedTombstones) ? state.deletedTombstones : [];

  // 1. Flush explicit offline deletions
  if (pendingDeletes.length > 0) {
    const stillPending = [];
    for (const delId of pendingDeletes) {
      try {
        await deleteSessionRemote(uid, delId, pinHash);
      } catch (_) {
        stillPending.push(delId);
      }
    }
    pendingDeletes = stillPending;
  }

  // 2. Fetch remote state
  const res = await fetch('/api/workouts', {
    headers: buildAuthHeaders(uid, pinHash, false)
  });
  if (!res.ok) {
    const err = new Error('HTTP ' + res.status);
    err.status = res.status;
    try {
      const j = await res.json();
      if (j?.pinRequired) err.pinRequired = true;
      if (j?.error) err.message = j.error;
    } catch (_) {}
    throw err;
  }
  const data = await res.json();

  const remoteCfg = data.planConfig;
  const remoteHasPin = Boolean(remoteCfg?.hasPin);
  const remoteTombstones = Array.isArray(remoteCfg?.deletedTombstones) ? remoteCfg.deletedTombstones : [];
  const remoteTombstoneSet = new Set(remoteTombstones);
  const tombstoneSet = new Set([...localTombstones, ...remoteTombstones, ...pendingDeletes]);
  const deletedTombstones = Array.from(tombstoneSet).slice(-200);
  const tombstonesChangedRemotely = deletedTombstones.some((id) => !remoteTombstoneSet.has(id));

  const remoteSessions = Array.isArray(data.sessions) ? data.sessions : [];
  const remoteSets = Array.isArray(data.sets) ? data.sets : [];
  const remoteSessionMap = new Map(remoteSessions.map((s) => [s.id, normalizeSessionRecord(s)]));
  const upsertSet = new Set(pendingUpserts);

  // 3. Upload local-only OR locally newer edited (`pendingUpserts`) sessions (never clobbering newer remote LWW)
  let uploadedCount = 0;
  let failedUploads = 0;
  const remainingUpserts = [];
  for (const localSess of state.sessions) {
    if (tombstoneSet.has(localSess.id)) continue;
    const remoteSess = remoteSessionMap.get(localSess.id);
    const isRemote = Boolean(remoteSess);
    const needsUpsert = upsertSet.has(localSess.id);
    if (!isRemote) {
      const localSessSets = state.allSets.filter((st) => st.session_id === localSess.id);
      try {
        await postSessionPayload(uid, localSess, localSessSets, pinHash);
        uploadedCount++;
      } catch (_) {
        failedUploads++;
        if (needsUpsert) remainingUpserts.push(localSess.id);
      }
    } else if (needsUpsert) {
      const locUpd = parseSessionMeta(localSess).updatedAt || 0;
      const remUpd = parseSessionMeta(remoteSess).updatedAt || 0;
      if (locUpd >= remUpd) {
        const localSessSets = state.allSets.filter((st) => st.session_id === localSess.id);
        try {
          await postSessionPayload(uid, localSess, localSessSets, pinHash);
          uploadedCount++;
        } catch (_) {
          failedUploads++;
          remainingUpserts.push(localSess.id);
        }
      }
      // If remUpd > locUpd, remote wins cleanly in step 4 without clobbering D1!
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

  // 5. Bidirectional planConfig sync (union longevityTests & bureauPauses, never clobber newer remote plans when only tombstones changed)
  let plans = state.plans;
  let theme = state.theme;
  let accent = state.accent;
  let bodyweightKg = state.bodyweightKg ?? 90;
  let planUpdatedAt = state.planUpdatedAt;
  let planDirty = state.planDirty;
  let themeChanged = false;

  const mergeById = (a = [], b = [], cap = 200) => {
    const map = new Map();
    [...a, ...b].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values())
      .sort((x, y) => new Date(x.date || x.created_at || 0) - new Date(y.date || y.created_at || 0))
      .slice(-cap);
  };

  const remoteLongevity = Array.isArray(remoteCfg?.longevityTests) ? remoteCfg.longevityTests : [];
  const remoteBureau = Array.isArray(remoteCfg?.bureauPauses) ? remoteCfg.bureauPauses : [];
  const longevityTests = mergeById(state.longevityTests || [], remoteLongevity, 60);
  const bureauPauses = mergeById(state.bureauPauses || [], remoteBureau, 200);
  const extrasChangedRemotely = longevityTests.length > remoteLongevity.length || bureauPauses.length > remoteBureau.length;

  const remotePlansValid = Boolean(remoteCfg?.plans?.A && remoteCfg?.plans?.B);
  const remoteUpdatedAt = Number(remoteCfg?.updatedAt || 0);

  // Adopt newer remote plans FIRST if local plans aren't dirty
  if (remotePlansValid && !planDirty && (planUpdatedAt === 0 || remoteUpdatedAt > planUpdatedAt)) {
    plans = remoteCfg.plans;
    hydratePlanDefaults(plans);
    if (remoteCfg.theme) theme = remoteCfg.theme;
    if (remoteCfg.accent) accent = remoteCfg.accent;
    if (typeof remoteCfg.bodyweightKg === 'number') bodyweightKg = remoteCfg.bodyweightKg;
    planUpdatedAt = remoteUpdatedAt || Date.now();
    themeChanged = true;
  }

  const shouldPushConfig = planDirty
    || tombstonesChangedRemotely
    || extrasChangedRemotely
    || !remotePlansValid
    || (planUpdatedAt > remoteUpdatedAt);

  if (shouldPushConfig) {
    if (!planUpdatedAt) planUpdatedAt = Date.now();
    await postPlanConfigPayload(
      uid,
      { plans, theme, accent, bodyweightKg, longevityTests, bureauPauses, deletedTombstones, planUpdatedAt },
      pinHash
    );
    planDirty = false;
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
    bodyweightKg,
    longevityTests,
    bureauPauses,
    remoteHasPin,
    planUpdatedAt,
    planDirty,
    themeChanged,
    uploadedCount,
    downloadedCount,
    failedUploads
  };
}
