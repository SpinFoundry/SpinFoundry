// Cloudflare Pages Function: /api/pin
import { jsonResponse as baseJsonResponse } from '../_shared/http.js';
import { ensurePinTable, getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, OPTIONS',
    headers: 'Content-Type, X-User-Id, X-Household-Pin',
    cacheControl: 'no-store'
  });
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503, context.request);
  }
  const userId = getRequestUserId(context.request);
  try {
    const check = await verifyHouseholdPin(db, userId, context.request, context.env);
    return jsonResponse({ hasPin: check.hasPin, verified: check.ok }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503, context.request);
  }
  const userId = getRequestUserId(context.request);
  try {
    await ensurePinTable(db, context.env);
    const body = await context.request.json();
    const action = body?.action || 'verify';
    const check = await verifyHouseholdPin(db, userId, context.request, context.env);

    if (action === 'verify') {
      if (!check.ok) {
        return jsonResponse({ ok: false, hasPin: check.hasPin, error: check.error, pinRequired: true }, 401, context.request);
      }
      return jsonResponse({ ok: true, hasPin: check.hasPin }, 200, context.request);
    }

    if (!check.ok) {
      return jsonResponse({ ok: false, error: check.error, pinRequired: true }, 401, context.request);
    }

    if (action === 'set') {
      const newPinHash = String(body?.newPinHash || '').trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(newPinHash)) {
        return jsonResponse({ error: 'Format de hash PIN invalide.' }, 400, context.request);
      }
      await db.prepare(`
        INSERT INTO household_pins (user_id, pin_hash, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
          pin_hash = excluded.pin_hash,
          updated_at = CURRENT_TIMESTAMP
      `).bind(userId, newPinHash).run();
      return jsonResponse({ ok: true, hasPin: true }, 200, context.request);
    }

    if (action === 'clear') {
      await db.prepare('DELETE FROM household_pins WHERE user_id = ?').bind(userId).run();
      return jsonResponse({ ok: true, hasPin: false }, 200, context.request);
    }

    return jsonResponse({ error: 'Action inconnue' }, 400, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}
