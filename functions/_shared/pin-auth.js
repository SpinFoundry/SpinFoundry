// Shared Household PIN authentication helper for MonPlanningRepas D1 APIs
// Stores only salted SHA-256 hashes (client hashes 'mpr_pin_v1:' + pin).

const DEFAULT_HOUSEHOLD_ID = 'usr_famille';
const DEFAULT_FAMILLE_PIN_HASH = 'e11f555405ff846172a38d2d083e1ebfc6a410380c7cfb30e16f7bd401f9689a';

let pinTableEnsured = false;

export async function ensurePinTable(db) {
  if (pinTableEnsured) return;
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS household_pins (
        user_id TEXT PRIMARY KEY,
        pin_hash TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    // Seed default PIN hash for 'usr_famille' if not already set
    await db.prepare(`
      INSERT OR IGNORE INTO household_pins (user_id, pin_hash)
      VALUES (?, ?)
    `).bind(DEFAULT_HOUSEHOLD_ID, DEFAULT_FAMILLE_PIN_HASH).run();

    pinTableEnsured = true;
  } catch (_) {
    // Allow caller to handle DB errors gracefully
  }
}

export function getRequestUserId(request) {
  return (request.headers.get('X-User-Id') || 'anonymous_default').trim();
}

export function getRequestPinHash(request) {
  return (request.headers.get('X-Household-Pin') || '').trim().toLowerCase();
}

export async function verifyHouseholdPin(db, userId, request) {
  await ensurePinTable(db);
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
