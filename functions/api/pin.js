// Cloudflare Pages Function: /api/pin
import { ensurePinTable, getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Id, X-Household-Pin',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true });
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503);
  }
  const userId = getRequestUserId(context.request);
  try {
    const check = await verifyHouseholdPin(db, userId, context.request);
    return jsonResponse({ hasPin: check.hasPin, verified: check.ok });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503);
  }
  const userId = getRequestUserId(context.request);
  try {
    await ensurePinTable(db);
    const body = await context.request.json();
    const action = body?.action || 'verify';
    const check = await verifyHouseholdPin(db, userId, context.request);

    if (action === 'verify') {
      if (!check.ok) {
        return jsonResponse({ ok: false, hasPin: check.hasPin, error: check.error, pinRequired: true }, 401);
      }
      return jsonResponse({ ok: true, hasPin: check.hasPin });
    }

    if (!check.ok) {
      return jsonResponse({ ok: false, error: check.error, pinRequired: true }, 401);
    }

    if (action === 'set') {
      const newPinHash = String(body?.newPinHash || '').trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(newPinHash)) {
        return jsonResponse({ error: 'Format de hash PIN invalide.' }, 400);
      }
      await db.prepare(`
        INSERT INTO household_pins (user_id, pin_hash, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
          pin_hash = excluded.pin_hash,
          updated_at = CURRENT_TIMESTAMP
      `).bind(userId, newPinHash).run();
      return jsonResponse({ ok: true, hasPin: true });
    }

    if (action === 'clear') {
      await db.prepare('DELETE FROM household_pins WHERE user_id = ?').bind(userId).run();
      return jsonResponse({ ok: true, hasPin: false });
    }

    return jsonResponse({ error: 'Action inconnue' }, 400);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}
