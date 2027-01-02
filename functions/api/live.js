// Cloudflare Pages Function: /api/live
// Lightweight live mirror bridge between MonCarnetMuscu PWA and Zepp OS Workout Extension
import { jsonResponse as baseJsonResponse, sanitizeUserId } from '../_shared/http.js';

const STALE_STATE_MS = 6 * 60 * 60 * 1000; // 6h safety cutoff
const STALE_CMD_MS = 2 * 60 * 1000; // 2 min command expiry
const MAX_PENDING_CMDS = 5;
let liveTableEnsured = false;

function getUserId(request) {
  return sanitizeUserId(request, { fallback: 'anonymous_default', strict: true, maxLen: 64 });
}

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, OPTIONS',
    headers: 'Content-Type, X-User-Id, X-Workout-Pin',
    cacheControl: 'no-store'
  });
}

function parseJsonSafe(raw, fallback = null) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

async function verifyOptionalPin(db, userId, request) {
  const row = await db
    .prepare('SELECT custom_gemini_key FROM workout_user_settings WHERE user_id = ?')
    .bind(userId)
    .first();
  const cfg = parseJsonSafe(row?.custom_gemini_key);
  const storedHash = (cfg?.v === 2 && typeof cfg?.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(cfg.pinHash))
    ? cfg.pinHash.toLowerCase()
    : null;
  if (!storedHash) return { ok: true };
  const provided = String(request?.headers?.get('X-Workout-Pin') || '').trim().toLowerCase();
  if (provided && provided === storedHash) return { ok: true };
  return {
    ok: false,
    error: provided ? 'Code PIN incorrect.' : 'Code PIN requis pour accéder à ce compte.'
  };
}

async function ensureLiveTable(db) {
  if (liveTableEnsured) return;
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS workout_live_state (
      user_id TEXT PRIMARY KEY,
      state_json TEXT DEFAULT '{}',
      pending_cmd_json TEXT DEFAULT '',
      updated_at INTEGER DEFAULT 0
    )
  `).run();
  liveTableEnsured = true;
}

function normalizePendingCommands(raw, nowMs) {
  const parsed = parseJsonSafe(raw, null);
  if (!parsed) return [];
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  const seen = new Set();
  const clean = [];
  for (const cmd of arr) {
    if (!cmd || typeof cmd !== 'object' || !cmd.id) continue;
    const id = String(cmd.id).trim();
    if (!id || seen.has(id)) continue;
    const createdAt = Number(cmd.createdAt || 0);
    if (createdAt > 0 && (nowMs - createdAt) > STALE_CMD_MS) continue;
    seen.add(id);
    clean.push(cmd);
  }
  return clean.slice(-MAX_PENDING_CMDS);
}

function readCleanRow(row, nowMs) {
  if (!row) return { state: null, command: null, commands: [] };
  let state = parseJsonSafe(row.state_json, null);
  if (state && typeof state === 'object') {
    const upd = Number(state.updatedAt || row.updated_at || 0);
    if (state.active && upd > 0 && (nowMs - upd) > STALE_STATE_MS) {
      state = { active: false, updatedAt: upd };
    }
  } else {
    state = null;
  }

  const commands = normalizePendingCommands(row.pending_cmd_json, nowMs);
  return { state, command: commands[0] || null, commands };
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context?.request);
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503, context.request);
  }

  const userId = getUserId(context.request);
  try {
    const auth = await verifyOptionalPin(db, userId, context.request);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureLiveTable(db);
    const row = await db
      .prepare('SELECT state_json, pending_cmd_json, updated_at FROM workout_live_state WHERE user_id = ?')
      .bind(userId)
      .first();

    const nowMs = Date.now();
    const { state, command, commands } = readCleanRow(row, nowMs);
    return jsonResponse({ ok: true, serverNowMs: nowMs, state, command, commands }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 is not bound' }, 503, context.request);
  }

  const userId = getUserId(context.request);
  try {
    const auth = await verifyOptionalPin(db, userId, context.request);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureLiveTable(db);
    const body = await context.request.json();
    const nowMs = Date.now();

    const existing = await db
      .prepare('SELECT state_json, pending_cmd_json, updated_at FROM workout_live_state WHERE user_id = ?')
      .bind(userId)
      .first();
    const current = readCleanRow(existing, nowMs);

    // Case 1: Watch sends a lightweight command (complete_set / skip_rest) — appended to FIFO queue
    if (body && body.command && typeof body.command === 'object') {
      const cmd = body.command;
      const type = String(cmd.type || '').trim();
      if (type !== 'complete_set' && type !== 'skip_rest') {
        return jsonResponse({ error: 'Unsupported command type' }, 400, context.request);
      }
      const normalizedCmd = {
        id: String(cmd.id || `cmd_${nowMs}`).slice(0, 64),
        type,
        workoutId: String(cmd.workoutId || '').slice(0, 120),
        exIdx: Number.isInteger(cmd.exIdx) ? cmd.exIdx : parseInt(cmd.exIdx, 10),
        sIdx: Number.isInteger(cmd.sIdx) ? cmd.sIdx : parseInt(cmd.sIdx, 10),
        createdAt: nowMs
      };
      const nextQueue = current.commands
        .filter((c) => c.id !== normalizedCmd.id)
        .concat(normalizedCmd)
        .slice(-MAX_PENDING_CMDS);
      const cmdStr = JSON.stringify(nextQueue);

      await db.prepare(`
        INSERT INTO workout_live_state (user_id, state_json, pending_cmd_json, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          pending_cmd_json = excluded.pending_cmd_json
      `).bind(
        userId,
        existing?.state_json || '{}',
        cmdStr,
        existing?.updated_at || nowMs
      ).run();

      return jsonResponse({ ok: true, serverNowMs: nowMs, command: normalizedCmd, commands: nextQueue }, 200, context.request);
    }

    // Case 2: PWA pushes live workout state (and optionally acknowledges processed command IDs)
    if (body && body.state && typeof body.state === 'object') {
      const statePayload = { ...body.state, updatedAt: nowMs };
      const stateStr = JSON.stringify(statePayload);
      if (new TextEncoder().encode(stateStr).length > 16384) {
        return jsonResponse({ error: 'Live state payload too large' }, 413, context.request);
      }

      const ackSet = new Set();
      if (typeof body.ackCommandId === 'string' && body.ackCommandId.trim()) {
        ackSet.add(body.ackCommandId.trim());
      }
      if (Array.isArray(body.ackCommandIds)) {
        body.ackCommandIds.forEach((id) => {
          if (typeof id === 'string' && id.trim()) ackSet.add(id.trim());
        });
      }
      const nextQueue = ackSet.size > 0
        ? current.commands.filter((c) => !ackSet.has(c.id))
        : current.commands;
      const nextCmdStr = nextQueue.length > 0 ? JSON.stringify(nextQueue) : '';

      await db.prepare(`
        INSERT INTO workout_live_state (user_id, state_json, pending_cmd_json, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          state_json = excluded.state_json,
          pending_cmd_json = excluded.pending_cmd_json,
          updated_at = excluded.updated_at
      `).bind(userId, stateStr, nextCmdStr, nowMs).run();

      return jsonResponse({ ok: true, serverNowMs: nowMs, command: nextQueue[0] || null, commands: nextQueue }, 200, context.request);
    }

    return jsonResponse({ error: 'Missing state or command payload' }, 400, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}
