// Shared Household PIN authentication helper for Cloudflare D1 APIs
// Stores only salted SHA-256 hashes (client hashes 'mpr_pin_v1:' + pin).
// Optional DEFAULT_FAMILLE_PIN_HASH env var seeds 'usr_famille' on fresh D1 databases.
import { sanitizeUserId } from './http.js';

const DEFAULT_HOUSEHOLD_ID = 'usr_famille';

let pinTableEnsured = false;

export async function ensurePinTable(db, env = null) {
  if (pinTableEnsured) return;
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS household_pins (
        user_id TEXT PRIMARY KEY,
        pin_hash TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    const envDefaultHash = String(env?.DEFAULT_FAMILLE_PIN_HASH || '').trim().toLowerCase();
    if (/^[a-f0-9]{64}$/.test(envDefaultHash)) {
      await db.prepare(`
        INSERT OR IGNORE INTO household_pins (user_id, pin_hash)
        VALUES (?, ?)
      `).bind(DEFAULT_HOUSEHOLD_ID, envDefaultHash).run();
    }

    pinTableEnsured = true;
  } catch (_) {
    // Allow caller to handle DB errors gracefully
  }
}

export function getRequestUserId(request) {
  return sanitizeUserId(request, { fallback: 'anonymous_default' });
}

export function getRequestPinHash(request) {
  return (request.headers.get('X-Household-Pin') || '').trim().toLowerCase();
}

export async function verifyHouseholdPin(db, userId, request, env = null) {
  await ensurePinTable(db, env);
  const row = await db
    .prepare('SELECT pin_hash FROM household_pins WHERE user_id = ?')
    .bind(userId)
    .first();

  if (!row || !row.pin_hash) {
    return { ok: true, hasPin: false };
  }

  const provided = getRequestPinHash(request);
  if (provided && provided === String(row.pin_hash).toLowerCase()) {
    return { ok: true, hasPin: true };
  }

  return {
    ok: false,
    hasPin: true,
    status: 401,
    error: provided
      ? 'Code PIN foyer incorrect.'
      : 'Code PIN foyer requis pour accéder à cette base partagée.'
  };
}
