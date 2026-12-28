// Cloudflare Pages Function: /api/workouts
function getUserId(request) {
  const raw = String(request.headers.get('X-User-Id') || '').trim();
  if (!raw || raw.length > 64) return 'anonymous_default';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_') || 'anonymous_default';
}

function getAllowedOrigin(request) {
  const origin = request?.headers?.get('Origin') || '';
  if (
    origin === 'https://spinfoundry.pages.dev'
    || /^https:\/\/[a-z0-9-]+\.spinfoundry\.pages\.dev$/.test(origin)
    || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return origin;
  }
  return 'https://spinfoundry.pages.dev';
}

function jsonResponse(data, status = 200, request = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': getAllowedOrigin(request),
      'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Id, X-Workout-Pin',
      'Cache-Control': 'no-cache'
    }
  });
}

function makeSetFallbackId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'set_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  }
  return 'set_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
}

function toIsoUtc(val, fallbackIso = null) {
  if (!val) return fallbackIso || new Date().toISOString();
  const str = String(val).trim();
  const sqliteLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str);
  const parsed = new Date(sqliteLike ? str.replace(' ', 'T') + 'Z' : str);
  if (Number.isNaN(parsed.getTime())) return fallbackIso || new Date().toISOString();
  return parsed.toISOString();
}

function getRequestPinHash(request) {
  return String(request?.headers?.get('X-Workout-Pin') || '').trim().toLowerCase();
}

function parseStoredPlanConfig(raw) {
  if (!raw || typeof raw !== 'string' || !raw.startsWith('{"v":2')) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

async function verifyOptionalPin(db, userId, request) {
  const row = await db
    .prepare("SELECT custom_gemini_key FROM workout_user_settings WHERE user_id = ?")
    .bind(userId)
    .first();
  const cfg = parseStoredPlanConfig(row?.custom_gemini_key);
  const storedHash = (typeof cfg?.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(cfg.pinHash))
    ? cfg.pinHash.toLowerCase()
    : null;
  if (!storedHash) return { ok: true, storedHash: null, cfg };
  const provided = getRequestPinHash(request);
  if (provided && provided === storedHash) {
    return { ok: true, storedHash, cfg };
  }
  return {
    ok: false,
    storedHash,
    cfg,
    error: provided ? 'Code PIN incorrect.' : 'Code PIN requis pour accéder à ce compte.'
  };
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context?.request);
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getUserId(context.request);
  try {
    const auth = await verifyOptionalPin(db, userId, context.request);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    // 1. Fetch workout sessions (up to 2000 = ~10 years at 4 sessions/week)
    const { results: sessions } = await db
      .prepare("SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 2000")
      .bind(userId)
      .all();

    // 2. Fetch workout sets bounded to returned sessions
    const { results: sets } = await db
      .prepare(`
        SELECT * FROM workout_sets
        WHERE user_id = ?
          AND session_id IN (SELECT id FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 2000)
        ORDER BY created_at ASC
      `)
      .bind(userId, userId)
      .all();

    // 3. Fetch settings & optional serialized planConfig (stored in custom_gemini_key column)
    const userSettings = await db
      .prepare("SELECT default_rest_seconds, custom_gemini_key, updated_at FROM workout_user_settings WHERE user_id = ?")
      .bind(userId)
      .first();

    let planConfig = parseStoredPlanConfig(userSettings?.custom_gemini_key);
    if (planConfig) {
      const hasPin = Boolean(typeof planConfig.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(planConfig.pinHash));
      const { pinHash: _redacted, ...safeCfg } = planConfig;
      planConfig = { ...safeCfg, hasPin };
    }

    const normSessions = (sessions || []).map((s) => ({
      id: s.id,
      name: s.name,
      started_at: toIsoUtc(s.started_at),
      ended_at: s.ended_at ? toIsoUtc(s.ended_at) : null,
      duration_seconds: Number(s.duration_seconds) || 0,
      notes: s.notes || '',
      created_at: toIsoUtc(s.created_at, toIsoUtc(s.started_at))
    }));

    const normSets = (sets || [])
      .map((st) => ({
        id: st.id,
        session_id: st.session_id,
        exercise_id: st.exercise_id,
        set_number: Number(st.set_number) || 1,
        weight_kg: Number(st.weight_kg) || 0,
        reps: parseInt(st.reps, 10) || 0,
        is_failure: st.is_failure ? 1 : 0,
        is_warmup: st.is_warmup ? 1 : 0,
        created_at: toIsoUtc(st.created_at)
      }))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || (a.set_number - b.set_number));

    return jsonResponse({
      sessions: normSessions,
      sets: normSets,
      settings: userSettings
        ? { default_rest_seconds: userSettings.default_rest_seconds, updated_at: userSettings.updated_at }
        : null,
      planConfig
    }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getUserId(context.request);
  try {
    const auth = await verifyOptionalPin(db, userId, context.request);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    const body = await context.request.json();
    const statements = [];

    // Case 1: Save completed workout session with its sets
    if (body.session) {
      const s = body.session;
      if (typeof s.id !== 'string' || !s.id.trim() || s.id.length > 120) {
        return jsonResponse({ error: 'Invalid session.id' }, 400, context.request);
      }
      if (Array.isArray(body.sets) && body.sets.length > 250) {
        return jsonResponse({ error: 'Too many sets in a single session' }, 400, context.request);
      }

      const startedIso = toIsoUtc(s.started_at);
      const endedIso = toIsoUtc(s.ended_at, startedIso);
      const sessionCreatedIso = toIsoUtc(s.created_at, endedIso);

      // Check existing ownership so transferring anonymous_default -> named account succeeds atomically
      const existingSess = await db
        .prepare("SELECT user_id FROM workout_sessions WHERE id = ?")
        .bind(s.id)
        .first();

      if (existingSess && existingSess.user_id !== userId && existingSess.user_id !== 'anonymous_default') {
        return jsonResponse({ error: 'Session ID already belongs to another account' }, 409, context.request);
      }

      const claimingFromAnon = Boolean(
        existingSess && existingSess.user_id === 'anonymous_default' && userId !== 'anonymous_default'
      );

      if (claimingFromAnon) {
        statements.push(
          db.prepare(`
            UPDATE workout_sessions
            SET user_id = ?, name = ?, started_at = ?, ended_at = ?, duration_seconds = ?, notes = ?
            WHERE id = ? AND user_id = 'anonymous_default'
          `).bind(
            userId,
            String(s.name || 'Séance de Musculation').slice(0, 160),
            startedIso,
            endedIso,
            Math.max(0, Number(s.duration_seconds) || 0),
            String(s.notes || '').slice(0, 8000),
            s.id
          )
        );
      } else {
        statements.push(
          db.prepare(`
            INSERT INTO workout_sessions (id, user_id, name, started_at, ended_at, duration_seconds, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              started_at = excluded.started_at,
              ended_at = excluded.ended_at,
              duration_seconds = excluded.duration_seconds,
              notes = excluded.notes
          `).bind(
            s.id,
            userId,
            String(s.name || 'Séance de Musculation').slice(0, 160),
            startedIso,
            endedIso,
            Math.max(0, Number(s.duration_seconds) || 0),
            String(s.notes || '').slice(0, 8000),
            sessionCreatedIso
          )
        );
      }

      // If sets are provided, delete previous sets for this session (including anonymous_default when claiming) and insert new ones
      if (Array.isArray(body.sets) && body.sets.length > 0) {
        if (claimingFromAnon) {
          statements.push(
            db.prepare("DELETE FROM workout_sets WHERE session_id = ? AND user_id IN (?, 'anonymous_default')")
              .bind(s.id, userId)
          );
        } else {
          statements.push(
            db.prepare("DELETE FROM workout_sets WHERE session_id = ? AND user_id = ?").bind(s.id, userId)
          );
        }

        for (const set of body.sets) {
          const exId = String(set.exercise_id || '').trim().slice(0, 120);
          if (!exId) continue;
          const rawSetId = (typeof set.id === 'string' && set.id.trim() && set.id.length <= 120) ? set.id.trim() : makeSetFallbackId();
          statements.push(
            db.prepare(`
              INSERT INTO workout_sets (id, session_id, user_id, exercise_id, set_number, weight_kg, reps, is_failure, is_warmup, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                session_id = excluded.session_id,
                exercise_id = excluded.exercise_id,
                set_number = excluded.set_number,
                weight_kg = excluded.weight_kg,
                reps = excluded.reps,
                is_failure = excluded.is_failure,
                is_warmup = excluded.is_warmup,
                created_at = excluded.created_at
              WHERE workout_sets.user_id = excluded.user_id OR workout_sets.user_id = 'anonymous_default'
            `).bind(
              rawSetId,
              s.id,
              userId,
              exId,
              Math.max(1, parseInt(set.set_number, 10) || 1),
              Math.max(0, parseFloat(set.weight_kg) || 0),
              Math.max(0, parseInt(set.reps, 10) || 0),
              set.is_failure ? 1 : 0,
              set.is_warmup ? 1 : 0,
              toIsoUtc(set.created_at, endedIso)
            )
          );
        }
      }
    }

    // Case 2: Save custom Plan A/B/M & UI preferences inside custom_gemini_key column
    if (body.planConfig && typeof body.planConfig === 'object') {
      const nextCfg = { v: 2, ...body.planConfig };
      // Preserve existing pinHash unless explicitly setting/clearing via body.pinAction
      if (body.pinAction === 'set' && typeof body.newPinHash === 'string' && /^[a-f0-9]{64}$/i.test(body.newPinHash)) {
        nextCfg.pinHash = body.newPinHash.toLowerCase();
      } else if (body.pinAction === 'clear') {
        delete nextCfg.pinHash;
      } else if (auth.storedHash) {
        nextCfg.pinHash = auth.storedHash;
      } else {
        delete nextCfg.pinHash;
      }
      delete nextCfg.hasPin;
      const serializedConfig = JSON.stringify(nextCfg);
      const byteLen = new TextEncoder().encode(serializedConfig).length;
      if (byteLen > 131072) {
        return jsonResponse({ error: 'planConfig payload too large' }, 413, context.request);
      }
      statements.push(
        db.prepare(`
          INSERT INTO workout_user_settings (user_id, default_rest_seconds, custom_gemini_key, updated_at)
          VALUES (?, 90, ?, CURRENT_TIMESTAMP)
          ON CONFLICT(user_id) DO UPDATE SET
            custom_gemini_key = excluded.custom_gemini_key,
            updated_at = CURRENT_TIMESTAMP
        `).bind(userId, serializedConfig)
      );
    }

    if (statements.length > 0) {
      await db.batch(statements);
    }

    return jsonResponse({ success: true, count: statements.length }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestDelete(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getUserId(context.request);
  const url = new URL(context.request.url);
  const sessionId = url.searchParams.get('session_id');

  try {
    const auth = await verifyOptionalPin(db, userId, context.request);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    if (sessionId) {
      await db.batch([
        db.prepare("DELETE FROM workout_sets WHERE session_id = ? AND user_id = ?").bind(sessionId, userId),
        db.prepare("DELETE FROM workout_sessions WHERE id = ? AND user_id = ?").bind(sessionId, userId)
      ]);
      return jsonResponse({ success: true, deletedSessionId: sessionId }, 200, context.request);
    }

    return jsonResponse({ error: 'Missing session_id parameter' }, 400, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}
