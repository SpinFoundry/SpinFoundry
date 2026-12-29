// Cloudflare Pages Function: /api/media
// CRUD & Cloudflare D1 sync for MaMédiathèque (protected by shared Household PIN)
import { jsonResponse as baseJsonResponse, toIsoUtc } from '../_shared/http.js';
import { getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

const VALID_TYPES = new Set(['movie', 'tv', 'anime', 'book', 'game']);
const VALID_STATUSES = new Set(['wishlist', 'in_progress', 'completed', 'dropped']);
const VALID_LOG_ACTIONS = new Set(['completed', 'rewatch', 'started', 'dropped']);

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, DELETE, OPTIONS',
    headers: 'Content-Type, X-User-Id, X-Household-Pin',
    cacheControl: 'no-store'
  });
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeIso(val) {
  return toIsoUtc(val);
}

function sanitizeImageUrl(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s)) {
    return s.slice(0, 200000);
  }
  return '';
}

function safeJsonParse(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (_) {
    return fallback;
  }
}

function sanitizeStringArray(val, maxItems = 25, maxLen = 60) {
  const arr = Array.isArray(val) ? val : safeJsonParse(val, []);
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const clean = String(item || '').trim().slice(0, maxLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeRating(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (Number.isNaN(n) || n <= 0) return null;
  const clamped = Math.max(0.5, Math.min(5, Math.round(n * 2) / 2));
  return clamped;
}

function sanitizeDateYmd(val) {
  const s = String(val || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

let tablesEnsured = false;

async function ensureMediaTables(db) {
  if (tablesEnsured) return;
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS media_items (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        media_type TEXT NOT NULL,
        title TEXT NOT NULL,
        original_title TEXT DEFAULT '',
        creator TEXT DEFAULT '',
        release_year INTEGER DEFAULT NULL,
        cover_url TEXT DEFAULT '',
        backdrop_url TEXT DEFAULT '',
        synopsis TEXT DEFAULT '',
        genres TEXT DEFAULT '[]',
        runtime_info TEXT DEFAULT '',
        external_source TEXT DEFAULT '',
        external_id TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'wishlist',
        rating REAL DEFAULT NULL,
        is_favorite INTEGER DEFAULT 0,
        review TEXT DEFAULT '',
        tags TEXT DEFAULT '[]',
        progress_json TEXT DEFAULT '{}',
        watch_providers_json TEXT DEFAULT '{}',
        ratings_json TEXT DEFAULT '{}',
        rewatch_count INTEGER DEFAULT 0,
        finished_at TEXT DEFAULT NULL,
        deleted_at DATETIME DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_media_items_user ON media_items(user_id, updated_at)
    `).run();

    await db.prepare(`
      CREATE TABLE IF NOT EXISTS media_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        media_id TEXT NOT NULL,
        logged_date TEXT NOT NULL,
        action TEXT NOT NULL DEFAULT 'completed',
        rating REAL DEFAULT NULL,
        note TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_media_logs_user ON media_logs(user_id, logged_date DESC)
    `).run();

    await db.prepare(`
      CREATE TABLE IF NOT EXISTS media_settings (
        user_id TEXT PRIMARY KEY,
        settings_json TEXT DEFAULT '{}',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    // Auto-migrate existing media_items table to ensure ratings_json column exists
    const { results: colsRes } = await db.prepare('PRAGMA table_info(media_items)').all();
    const cols = new Set((colsRes || []).map((c) => c.name));
    if (cols.size > 0 && !cols.has('ratings_json')) {
      await db.prepare("ALTER TABLE media_items ADD COLUMN ratings_json TEXT DEFAULT '{}'").run();
    }

    tablesEnsured = true;
  } catch (_) {
    // Allow downstream query to report real DB error
  }
}

function serializeItemForDb(userId, raw) {
  const id = String(raw?.id || '').trim().slice(0, 80) || ('med_' + crypto.randomUUID().replace(/-/g, '').slice(0, 14));
  const mediaType = VALID_TYPES.has(raw?.mediaType || raw?.media_type)
    ? (raw.mediaType || raw.media_type)
    : 'movie';
  const status = VALID_STATUSES.has(raw?.status) ? raw.status : 'wishlist';
  const title = String(raw?.title || '').trim().slice(0, 240);
  const originalTitle = String(raw?.originalTitle ?? raw?.original_title ?? '').trim().slice(0, 240);
  const creator = String(raw?.creator || '').trim().slice(0, 180);
  const yearNum = parseInt(raw?.releaseYear ?? raw?.release_year, 10);
  const releaseYear = Number.isFinite(yearNum) && yearNum >= 1800 && yearNum <= 2100 ? yearNum : null;
  const coverUrl = sanitizeImageUrl(raw?.coverUrl ?? raw?.cover_url ?? '');
  const backdropUrl = sanitizeImageUrl(raw?.backdropUrl ?? raw?.backdrop_url ?? '');
  const synopsis = String(raw?.synopsis || '').trim().slice(0, 4000);
  const genres = sanitizeStringArray(raw?.genres, 12, 40);
  const runtimeInfo = String(raw?.runtimeInfo ?? raw?.runtime_info ?? '').trim().slice(0, 120);
  const externalSource = String(raw?.externalSource ?? raw?.external_source ?? '').trim().slice(0, 40);
  const externalId = String(raw?.externalId ?? raw?.external_id ?? '').trim().slice(0, 80);
  const rating = sanitizeRating(raw?.rating);
  const isFavorite = raw?.isFavorite || raw?.is_favorite ? 1 : 0;
  const review = String(raw?.review || '').trim().slice(0, 10000);
  const tags = sanitizeStringArray(raw?.tags, 25, 40);
  const progressObj = safeJsonParse(raw?.progress ?? raw?.progress_json, {});
  const providersObj = safeJsonParse(raw?.watchProviders ?? raw?.watch_providers_json, {});
  const ratingsObj = safeJsonParse(raw?.ratings ?? raw?.ratings_json, {});
  const rewatchCount = Math.max(0, Math.min(999, parseInt(raw?.rewatchCount ?? raw?.rewatch_count ?? 0, 10) || 0));
  const finishedAt = sanitizeDateYmd(raw?.finishedAt ?? raw?.finished_at);
  const createdAt = raw?.createdAt || raw?.created_at ? normalizeIso(raw.createdAt || raw.created_at) : nowIso();
  const updatedAt = nowIso();

  return {
    id,
    userId,
    mediaType,
    title,
    originalTitle,
    creator,
    releaseYear,
    coverUrl,
    backdropUrl,
    synopsis,
    genresJson: JSON.stringify(genres),
    runtimeInfo,
    externalSource,
    externalId,
    status,
    rating,
    isFavorite,
    review,
    tagsJson: JSON.stringify(tags),
    progressJson: JSON.stringify(progressObj && typeof progressObj === 'object' ? progressObj : {}),
    providersJson: JSON.stringify(providersObj && typeof providersObj === 'object' ? providersObj : {}),
    ratingsJson: JSON.stringify(ratingsObj && typeof ratingsObj === 'object' ? ratingsObj : {}),
    rewatchCount,
    finishedAt,
    createdAt,
    updatedAt
  };
}

function hydrateItemRow(row) {
  return {
    id: row.id,
    mediaType: VALID_TYPES.has(row.media_type) ? row.media_type : 'movie',
    title: row.title || '',
    originalTitle: row.original_title || '',
    creator: row.creator || '',
    releaseYear: row.release_year !== null && row.release_year !== undefined ? Number(row.release_year) : null,
    coverUrl: row.cover_url || '',
    backdropUrl: row.backdrop_url || '',
    synopsis: row.synopsis || '',
    genres: safeJsonParse(row.genres, []),
    runtimeInfo: row.runtime_info || '',
    externalSource: row.external_source || '',
    externalId: row.external_id || '',
    status: VALID_STATUSES.has(row.status) ? row.status : 'wishlist',
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    isFavorite: Boolean(row.is_favorite),
    review: row.review || '',
    tags: safeJsonParse(row.tags, []),
    progress: safeJsonParse(row.progress_json, {}),
    watchProviders: safeJsonParse(row.watch_providers_json, {}),
    ratings: safeJsonParse(row.ratings_json, {}),
    rewatchCount: Number(row.rewatch_count) || 0,
    finishedAt: row.finished_at || null,
    createdAt: normalizeIso(row.created_at),
    updatedAt: normalizeIso(row.updated_at)
  };
}

function hydrateLogRow(row) {
  return {
    id: row.id,
    mediaId: row.media_id,
    loggedDate: row.logged_date,
    action: VALID_LOG_ACTIONS.has(row.action) ? row.action : 'completed',
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    note: row.note || '',
    createdAt: normalizeIso(row.created_at)
  };
}

function buildUpsertItemStatement(db, item) {
  return db.prepare(`
    INSERT INTO media_items (
      id, user_id, media_type, title, original_title, creator, release_year,
      cover_url, backdrop_url, synopsis, genres, runtime_info, external_source, external_id,
      status, rating, is_favorite, review, tags, progress_json, watch_providers_json, ratings_json,
      rewatch_count, finished_at, deleted_at, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, NULL, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      media_type = excluded.media_type,
      title = excluded.title,
      original_title = excluded.original_title,
      creator = excluded.creator,
      release_year = excluded.release_year,
      cover_url = excluded.cover_url,
      backdrop_url = excluded.backdrop_url,
      synopsis = excluded.synopsis,
      genres = excluded.genres,
      runtime_info = excluded.runtime_info,
      external_source = excluded.external_source,
      external_id = excluded.external_id,
      status = excluded.status,
      rating = excluded.rating,
      is_favorite = excluded.is_favorite,
      review = excluded.review,
      tags = excluded.tags,
      progress_json = excluded.progress_json,
      watch_providers_json = excluded.watch_providers_json,
      ratings_json = excluded.ratings_json,
      rewatch_count = excluded.rewatch_count,
      finished_at = excluded.finished_at,
      deleted_at = NULL,
      updated_at = excluded.updated_at
    WHERE media_items.user_id = excluded.user_id
  `).bind(
    item.id, item.userId, item.mediaType, item.title, item.originalTitle, item.creator, item.releaseYear,
    item.coverUrl, item.backdropUrl, item.synopsis, item.genresJson, item.runtimeInfo, item.externalSource, item.externalId,
    item.status, item.rating, item.isFavorite, item.review, item.tagsJson, item.progressJson, item.providersJson, item.ratingsJson,
    item.rewatchCount, item.finishedAt, item.createdAt, item.updatedAt
  );
}

function buildScopedId(userId, rawId) {
  const safeUser = String(userId || 'u').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'u';
  const suffix = String(rawId || '').slice(0, 80 - safeUser.length - 2);
  return `${safeUser}__${suffix}`;
}

async function resolveItemIdCollisions(db, userId, serializedItems) {
  const idRemap = {};
  if (!serializedItems.length) return idRemap;

  // Query existing owners of these IDs in chunks of 80 (SQLite bind parameter safety)
  const foreignIds = new Set();
  const uniqueIds = Array.from(new Set(serializedItems.map((it) => it.id)));
  for (let i = 0; i < uniqueIds.length; i += 80) {
    const chunk = uniqueIds.slice(i, i + 80);
    const placeholders = chunk.map(() => '?').join(',');
    const { results } = await db
      .prepare(`SELECT id, user_id FROM media_items WHERE id IN (${placeholders})`)
      .bind(...chunk)
      .all();
    for (const row of (results || [])) {
      if (row.user_id !== userId) {
        foreignIds.add(row.id);
      }
    }
  }

  for (const item of serializedItems) {
    if (foreignIds.has(item.id)) {
      const oldId = item.id;
      const newId = buildScopedId(userId, oldId);
      item.id = newId;
      idRemap[oldId] = newId;
    }
  }
  return idRemap;
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 non configuré sur cet environnement.' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureMediaTables(db);
    const url = new URL(context.request.url);

    if (url.searchParams.get('checkOnly') === 'true') {
      const [itemMeta, logMeta, settingsMeta] = await Promise.all([
        db.prepare(`
          SELECT
            COUNT(*) AS active_count,
            MAX(REPLACE(updated_at, ' ', 'T')) AS last_updated
          FROM media_items
          WHERE user_id = ? AND deleted_at IS NULL
        `).bind(userId).first(),
        db.prepare(`
          SELECT COUNT(*) AS log_count, MAX(REPLACE(created_at, ' ', 'T')) AS last_log
          FROM media_logs
          WHERE user_id = ?
        `).bind(userId).first(),
        db.prepare(`
          SELECT REPLACE(updated_at, ' ', 'T') AS last_settings
          FROM media_settings
          WHERE user_id = ?
        `).bind(userId).first()
      ]);

      return jsonResponse({
        ok: true,
        activeCount: Number(itemMeta?.active_count || 0),
        logCount: Number(logMeta?.log_count || 0),
        lastUpdated: itemMeta?.last_updated || '',
        lastLog: logMeta?.last_log || '',
        lastSettings: settingsMeta?.last_settings || ''
      }, 200, context.request);
    }

    const limitParam = parseInt(url.searchParams.get('limit') || '5000', 10);
    const offsetParam = parseInt(url.searchParams.get('offset') || '0', 10);
    const limit = Number.isFinite(limitParam) ? Math.max(1, Math.min(5000, limitParam)) : 5000;
    const offset = Number.isFinite(offsetParam) ? Math.max(0, offsetParam) : 0;

    const [countRow, itemsRes, logsRes, settingsRow] = await Promise.all([
      db.prepare(`
        SELECT COUNT(*) AS total FROM media_items
        WHERE user_id = ? AND deleted_at IS NULL
      `).bind(userId).first(),
      db.prepare(`
        SELECT * FROM media_items
        WHERE user_id = ? AND deleted_at IS NULL
        ORDER BY updated_at DESC, id ASC
        LIMIT ? OFFSET ?
      `).bind(userId, limit, offset).all(),
      offset === 0
        ? db.prepare(`
            SELECT * FROM media_logs
            WHERE user_id = ?
            ORDER BY logged_date DESC, created_at DESC
            LIMIT 5000
          `).bind(userId).all()
        : Promise.resolve({ results: [] }),
      offset === 0
        ? db.prepare(`
            SELECT settings_json, updated_at FROM media_settings
            WHERE user_id = ?
          `).bind(userId).first()
        : Promise.resolve(null)
    ]);

    const totalCount = Number(countRow?.total || 0);
    const hydratedItems = (itemsRes.results || []).map(hydrateItemRow);
    const hasMore = offset + hydratedItems.length < totalCount;

    return jsonResponse({
      ok: true,
      hasPin: auth.hasPin,
      items: hydratedItems,
      totalCount,
      offset,
      limit,
      hasMore,
      logs: (logsRes.results || []).map(hydrateLogRow),
      settings: safeJsonParse(settingsRow?.settings_json, {}),
      syncedAt: nowIso()
    }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Erreur serveur D1' }, 500, context.request);
  }
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 non configuré sur cet environnement.' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureMediaTables(db);
    const body = await context.request.json();
    const action = body?.action || 'upsert_item';

    if (action === 'upsert_item') {
      const rawItem = body?.item;
      if (!rawItem || !String(rawItem.title || '').trim()) {
        return jsonResponse({ error: 'Le titre du média est requis.' }, 400, context.request);
      }
      const item = serializeItemForDb(userId, rawItem);
      const idRemap = await resolveItemIdCollisions(db, userId, [item]);
      const stmts = [buildUpsertItemStatement(db, item)];

      let createdLog = null;
      if (body?.log) {
        const logId = String(body.log.id || '').trim().slice(0, 80) || ('log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 14));
        const loggedDate = sanitizeDateYmd(body.log.loggedDate) || nowIso().slice(0, 10);
        const logAction = VALID_LOG_ACTIONS.has(body.log.action) ? body.log.action : 'completed';
        const logRating = sanitizeRating(body.log.rating ?? item.rating);
        const logNote = String(body.log.note || '').trim().slice(0, 2000);
        const logCreated = nowIso();

        stmts.push(
          db.prepare(`
            INSERT OR REPLACE INTO media_logs (id, user_id, media_id, logged_date, action, rating, note, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(logId, userId, item.id, loggedDate, logAction, logRating, logNote, logCreated)
        );
        createdLog = {
          id: logId,
          mediaId: item.id,
          loggedDate,
          action: logAction,
          rating: logRating,
          note: logNote,
          createdAt: logCreated
        };
      }

      await db.batch(stmts);
      const savedRow = await db.prepare('SELECT * FROM media_items WHERE id = ? AND user_id = ?').bind(item.id, userId).first();
      return jsonResponse({
        ok: true,
        item: savedRow ? hydrateItemRow(savedRow) : null,
        log: createdLog,
        idRemap
      }, 200, context.request);
    }

    if (action === 'add_log') {
      const log = body?.log;
      if (!log || !log.mediaId) {
        return jsonResponse({ error: 'mediaId requis pour le journal.' }, 400, context.request);
      }
      const logId = String(log.id || '').trim().slice(0, 80) || ('log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 14));
      const loggedDate = sanitizeDateYmd(log.loggedDate) || nowIso().slice(0, 10);
      const logAction = VALID_LOG_ACTIONS.has(log.action) ? log.action : 'rewatch';
      const logRating = sanitizeRating(log.rating);
      const logNote = String(log.note || '').trim().slice(0, 2000);
      const createdAt = nowIso();

      await db.prepare(`
        INSERT OR REPLACE INTO media_logs (id, user_id, media_id, logged_date, action, rating, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(logId, userId, String(log.mediaId), loggedDate, logAction, logRating, logNote, createdAt).run();

      return jsonResponse({
        ok: true,
        log: { id: logId, mediaId: String(log.mediaId), loggedDate, action: logAction, rating: logRating, note: logNote, createdAt }
      }, 200, context.request);
    }

    if (action === 'delete_log') {
      const logId = String(body?.logId || '').trim();
      if (!logId) return jsonResponse({ error: 'logId requis.' }, 400, context.request);
      await db.prepare('DELETE FROM media_logs WHERE id = ? AND user_id = ?').bind(logId, userId).run();
      return jsonResponse({ ok: true, logId }, 200, context.request);
    }

    if (action === 'delete_item') {
      const itemId = String(body?.id || '').trim();
      if (!itemId) return jsonResponse({ error: 'id requis.' }, 400, context.request);
      await db.batch([
        db.prepare('UPDATE media_items SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?')
          .bind(nowIso(), nowIso(), itemId, userId),
        db.prepare('DELETE FROM media_logs WHERE media_id = ? AND user_id = ?')
          .bind(itemId, userId)
      ]);
      return jsonResponse({ ok: true, id: itemId }, 200, context.request);
    }

    if (action === 'save_settings') {
      const settingsObj = body?.settings && typeof body.settings === 'object' ? body.settings : {};
      await db.prepare(`
        INSERT INTO media_settings (user_id, settings_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          settings_json = excluded.settings_json,
          updated_at = excluded.updated_at
      `).bind(userId, JSON.stringify(settingsObj), nowIso()).run();
      return jsonResponse({ ok: true, settings: settingsObj }, 200, context.request);
    }

    if (action === 'bulk_import') {
      const rawItems = Array.isArray(body?.items) ? body.items : [];
      const rawLogs = Array.isArray(body?.logs) ? body.logs : [];
      const settingsObj = body?.settings && typeof body.settings === 'object' ? body.settings : null;

      if (rawItems.length > 500 || rawLogs.length > 1000) {
        return jsonResponse({
          error: `Lot trop volumineux (${rawItems.length} médias, ${rawLogs.length} logs). Utilise des lots de 50 médias max.`
        }, 413, context.request);
      }

      const serializedItems = [];
      for (const rawItem of rawItems) {
        if (!rawItem || !String(rawItem.title || '').trim()) continue;
        serializedItems.push(serializeItemForDb(userId, rawItem));
      }

      // Prevent silent ON CONFLICT no-ops when deterministic IDs (e.g. gr_123) already exist under another user_id
      const idRemap = await resolveItemIdCollisions(db, userId, serializedItems);

      const itemStmts = serializedItems.map((item) => buildUpsertItemStatement(db, item));

      const logStmts = [];
      for (const rawLog of rawLogs) {
        if (!rawLog || !rawLog.mediaId) continue;
        const logId = String(rawLog.id || '').trim().slice(0, 80) || ('log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 14));
        const mappedMediaId = idRemap[String(rawLog.mediaId)] || String(rawLog.mediaId);
        const loggedDate = sanitizeDateYmd(rawLog.loggedDate) || nowIso().slice(0, 10);
        const logAction = VALID_LOG_ACTIONS.has(rawLog.action) ? rawLog.action : 'completed';
        const logRating = sanitizeRating(rawLog.rating);
        const logNote = String(rawLog.note || '').trim().slice(0, 2000);
        const createdAt = rawLog.createdAt ? normalizeIso(rawLog.createdAt) : nowIso();
        logStmts.push(
          db.prepare(`
            INSERT OR REPLACE INTO media_logs (id, user_id, media_id, logged_date, action, rating, note, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(logId, userId, mappedMediaId, loggedDate, logAction, logRating, logNote, createdAt)
        );
      }

      const allStmts = [...itemStmts, ...logStmts];
      if (settingsObj) {
        allStmts.push(
          db.prepare(`
            INSERT INTO media_settings (user_id, settings_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              settings_json = excluded.settings_json,
              updated_at = excluded.updated_at
          `).bind(userId, JSON.stringify(settingsObj), nowIso())
        );
      }

      let totalChanges = 0;
      // Execute in chunks of 50 statements to stay well within D1 batch limits
      for (let i = 0; i < allStmts.length; i += 50) {
        const batchResults = await db.batch(allStmts.slice(i, i + 50));
        for (const r of (batchResults || [])) {
          totalChanges += Number(r?.meta?.changes || 0);
        }
      }

      return jsonResponse({
        ok: true,
        importedItems: itemStmts.length,
        importedLogs: logStmts.length,
        savedItems: itemStmts.length,
        savedLogs: logStmts.length,
        totalChanges,
        remappedCount: Object.keys(idRemap).length,
        idRemap
      }, 200, context.request);
    }

    return jsonResponse({ error: 'Action inconnue.' }, 400, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Erreur serveur D1' }, 500, context.request);
  }
}

export async function onRequestDelete(context) {
  const db = context.env?.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 non configuré sur cet environnement.' }, 503, context.request);
  }

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureMediaTables(db);
    const url = new URL(context.request.url);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) {
      return jsonResponse({ error: 'Paramètre id manquant.' }, 400, context.request);
    }

    await db.batch([
      db.prepare('UPDATE media_items SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?')
        .bind(nowIso(), nowIso(), id, userId),
      db.prepare('DELETE FROM media_logs WHERE media_id = ? AND user_id = ?')
        .bind(id, userId)
    ]);

    return jsonResponse({ ok: true, id }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Erreur serveur D1' }, 500, context.request);
  }
}
