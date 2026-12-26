// Cloudflare Pages Function: /api/workouts
function getUserId(request) {
  return request.headers.get('X-User-Id') || 'anonymous_default';
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Id',
      'Cache-Control': 'no-cache'
    }
  });
}

function toIsoUtc(val, fallbackIso = null) {
  if (!val) return fallbackIso || new Date().toISOString();
  const str = String(val).trim();
  const sqliteLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str);
  const parsed = new Date(sqliteLike ? str.replace(' ', 'T') + 'Z' : str);
  if (Number.isNaN(parsed.getTime())) return fallbackIso || new Date().toISOString();
  return parsed.toISOString();
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true });
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503);
  }

  const userId = getUserId(context.request);
  try {
    // 1. Fetch workout sessions
    const { results: sessions } = await db
      .prepare("SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 500")
      .bind(userId)
      .all();

    // 2. Fetch workout sets bounded to the 500 returned sessions
    const { results: sets } = await db
      .prepare(`
        SELECT * FROM workout_sets
        WHERE user_id = ?
          AND session_id IN (SELECT id FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 500)
        ORDER BY created_at ASC
      `)
      .bind(userId, userId)
      .all();

    // 3. Fetch settings & optional serialized planConfig (stored in custom_gemini_key column)
    const userSettings = await db
      .prepare("SELECT * FROM workout_user_settings WHERE user_id = ?")
      .bind(userId)
      .first();

    let planConfig = null;
    if (userSettings?.custom_gemini_key && userSettings.custom_gemini_key.startsWith('{"v":2')) {
      try {
        planConfig = JSON.parse(userSettings.custom_gemini_key);
      } catch (_) {
        planConfig = null;
      }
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
      settings: userSettings || null,
      planConfig
    });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503);
  }

  const userId = getUserId(context.request);
  try {
    const body = await context.request.json();
    const statements = [];

    // Case 1: Save completed workout session with its sets
    if (body.session) {
      const s = body.session;
      const startedIso = toIsoUtc(s.started_at);
      const endedIso = toIsoUtc(s.ended_at, startedIso);
      const sessionCreatedIso = toIsoUtc(s.created_at, endedIso);

      // Check existing ownership so transferring anonymous_default -> named account succeeds atomically
      const existingSess = await db
        .prepare("SELECT user_id FROM workout_sessions WHERE id = ?")
        .bind(s.id)
        .first();

      if (existingSess && existingSess.user_id !== userId && existingSess.user_id !== 'anonymous_default') {
        return jsonResponse({ error: 'Session ID already belongs to another account' }, 409);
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
            s.name || 'Séance de Musculation',
            startedIso,
            endedIso,
            s.duration_seconds || 0,
            s.notes || '',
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
            s.name || 'Séance de Musculation',
            startedIso,
            endedIso,
            s.duration_seconds || 0,
            s.notes || '',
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
          statements.push(
            db.prepare(`
              INSERT INTO workout_sets (id, session_id, user_id, exercise_id, set_number, weight_kg, reps, is_failure, is_warmup, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).bind(
              set.id || ('set_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
              s.id,
              userId,
              set.exercise_id,
              set.set_number || 1,
              parseFloat(set.weight_kg) || 0,
              parseInt(set.reps, 10) || 0,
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
      const serializedConfig = JSON.stringify({ v: 2, ...body.planConfig });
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

    return jsonResponse({ success: true, count: statements.length });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

export async function onRequestDelete(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503);
  }

  const userId = getUserId(context.request);
  const url = new URL(context.request.url);
  const sessionId = url.searchParams.get('session_id');
  const deleteAll = url.searchParams.get('all') === 'true';

  try {
    if (sessionId) {
      await db.batch([
        db.prepare("DELETE FROM workout_sets WHERE session_id = ? AND user_id = ?").bind(sessionId, userId),
        db.prepare("DELETE FROM workout_sessions WHERE id = ? AND user_id = ?").bind(sessionId, userId)
      ]);
      return jsonResponse({ success: true, deletedSessionId: sessionId });
    }

    if (deleteAll) {
      await db.batch([
        db.prepare("DELETE FROM workout_sets WHERE user_id = ?").bind(userId),
        db.prepare("DELETE FROM workout_sessions WHERE user_id = ?").bind(userId)
      ]);
      return jsonResponse({ success: true, allReset: true });
    }

    return jsonResponse({ error: 'Missing session_id parameter' }, 400);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}
