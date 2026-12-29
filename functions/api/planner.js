// Cloudflare Pages Function: /api/planner
import { jsonResponse as baseJsonResponse } from '../_shared/http.js';
import { getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, DELETE, OPTIONS',
    headers: 'Content-Type, X-User-Id, X-Household-Pin',
    cacheControl: 'no-cache'
  });
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    const { results } = await db
      .prepare('SELECT * FROM weekly_plans WHERE user_id = ? ORDER BY day_index ASC, slot ASC')
      .bind(userId)
      .all();
    return jsonResponse({ plans: results || [] }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    const body = await context.request.json();
    const plans = Array.isArray(body.plans) ? body.plans : [];

    if (plans.length === 0) {
      return jsonResponse({ error: 'No plans provided' }, 400, context.request);
    }

    const ts = new Date().toISOString();
    const statements = plans.map((p) => {
      const planId = `${userId}_${p.dayIndex ?? p.day_index}_${p.slot}`;
      return db.prepare(`
        INSERT INTO weekly_plans (id, user_id, day_index, slot, meal_id, is_locked, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          meal_id = excluded.meal_id,
          is_locked = excluded.is_locked,
          updated_at = excluded.updated_at
        WHERE weekly_plans.user_id = excluded.user_id
      `).bind(
        planId,
        userId,
        p.dayIndex ?? p.day_index,
        p.slot,
        p.mealId ?? p.meal_id ?? null,
        p.isLocked || p.is_locked ? 1 : 0,
        ts
      );
    });

    await db.batch(statements);
    return jsonResponse({ success: true, count: plans.length, updatedAt: ts }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestDelete(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound to this Pages environment' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await db.prepare('DELETE FROM weekly_plans WHERE user_id = ?').bind(userId).run();
    return jsonResponse({ success: true, clearedAll: true }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}
