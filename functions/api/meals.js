// Cloudflare Pages Function: /api/meals
import { jsonResponse as baseJsonResponse, toIsoUtc } from '../_shared/http.js';
import { getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, DELETE, OPTIONS',
    headers: 'Content-Type, X-User-Id, X-Household-Pin',
    cacheControl: 'no-cache'
  });
}

function nowIso() {
  return new Date().toISOString();
}

function sanitizeUrl(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : '';
}

function sanitizePhoto(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s) || /^https?:\/\//i.test(s)) {
    return s;
  }
  return '';
}

function serializeListField(val) {
  if (Array.isArray(val)) {
    const clean = val.map((item) => String(item || '').trim()).filter(Boolean);
    return clean.length > 0 ? JSON.stringify(clean) : '';
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return '';
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const clean = parsed.map((item) => String(item || '').trim()).filter(Boolean);
        return clean.length > 0 ? JSON.stringify(clean) : '';
      }
    } catch (_) {}
    const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return lines.length > 0 ? JSON.stringify(lines) : '';
  }
  return '';
}

let mealColumnsEnsured = false;

async function ensureMealColumns(db) {
  if (mealColumnsEnsured) return;
  try {
    const { results } = await db.prepare('PRAGMA table_info(meals)').all();
    const cols = new Set((results || []).map((r) => r.name));
    if (cols.size === 0) return;
    if (!cols.has('ingredients')) {
      await db.prepare("ALTER TABLE meals ADD COLUMN ingredients TEXT DEFAULT ''").run();
    }
    if (!cols.has('steps')) {
      await db.prepare("ALTER TABLE meals ADD COLUMN steps TEXT DEFAULT ''").run();
    }
    if (!cols.has('deleted_at')) {
      await db.prepare('ALTER TABLE meals ADD COLUMN deleted_at DATETIME DEFAULT NULL').run();
    }
    mealColumnsEnsured = true;
  } catch (_) {
    // Table may not exist yet; let the main query surface the error
  }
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

    await ensureMealColumns(db);
    const url = new URL(context.request.url);

    // Lightweight sync fingerprint for fast background polling (normalizes space vs 'T')
    if (url.searchParams.get('checkOnly') === 'true') {
      const [mealMeta, planMeta, settingsMeta] = await Promise.all([
        db.prepare(`
          SELECT
            SUM(CASE WHEN deleted_at IS NULL THEN 1 ELSE 0 END) AS active_count,
            SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) AS trash_count,
            MAX(REPLACE(updated_at, ' ', 'T')) AS last_updated
          FROM meals WHERE user_id = ?
        `).bind(userId).first(),
        db.prepare("SELECT MAX(REPLACE(updated_at, ' ', 'T')) AS last_updated FROM weekly_plans WHERE user_id = ?").bind(userId).first(),
        db.prepare("SELECT REPLACE(updated_at, ' ', 'T') AS last_updated FROM user_settings WHERE user_id = ?").bind(userId).first()
      ]);

      return jsonResponse({
        activeCount: Number(mealMeta?.active_count || 0),
        trashCount: Number(mealMeta?.trash_count || 0),
        mealsLastUpdated: mealMeta?.last_updated || '',
        plansLastUpdated: planMeta?.last_updated || '',
        settingsLastUpdated: settingsMeta?.last_updated || ''
      }, 200, context.request);
    }

    // Fetch trashed meals on demand
    if (url.searchParams.get('trash') === 'true') {
      const { results } = await db
        .prepare('SELECT id, name, type, category, deleted_at, updated_at FROM meals WHERE user_id = ? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC')
        .bind(userId)
        .all();
      return jsonResponse({ trashedMeals: results || [] }, 200, context.request);
    }

    // Default: active meals + trash count
    const [{ results }, trashRow] = await Promise.all([
      db.prepare("SELECT * FROM meals WHERE user_id = ? AND deleted_at IS NULL ORDER BY REPLACE(created_at, ' ', 'T') DESC")
        .bind(userId)
        .all(),
      db.prepare('SELECT COUNT(*) AS cnt FROM meals WHERE user_id = ? AND deleted_at IS NOT NULL')
        .bind(userId)
        .first()
    ]);

    return jsonResponse({
      meals: results || [],
      trashCount: Number(trashRow?.cnt || 0)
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

  const userId = getRequestUserId(context.request);
  try {
    const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error, pinRequired: true }, 401, context.request);
    }

    await ensureMealColumns(db);
    const body = await context.request.json();
    const ts = nowIso();

    // Restore single meal from Trash
    if (body.restoreId) {
      await db.prepare(`
        UPDATE meals
        SET deleted_at = NULL, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).bind(ts, String(body.restoreId), userId).run();
      return jsonResponse({ success: true, restoredId: String(body.restoreId), updatedAt: ts }, 200, context.request);
    }

    // Restore all meals from Trash
    if (body.restoreAll === true) {
      await db.prepare(`
        UPDATE meals
        SET deleted_at = NULL, updated_at = ?
        WHERE user_id = ? AND deleted_at IS NOT NULL
      `).bind(ts, userId).run();
      return jsonResponse({ success: true, restoredAll: true, updatedAt: ts }, 200, context.request);
    }

    const meals = Array.isArray(body.meals) ? body.meals : (body.meal ? [body.meal] : []);
    if (meals.length === 0) {
      return jsonResponse({ error: 'No meals provided' }, 400, context.request);
    }

    const statements = meals.map((m) => {
      const updatedAt = toIsoUtc(m.updatedAt || m.updated_at);

      return db.prepare(`
        INSERT INTO meals (id, user_id, name, type, season, calorie_level, prep_time, category, tags, recipe_url, photo, ingredients, steps, deleted_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          type = excluded.type,
          season = excluded.season,
          calorie_level = excluded.calorie_level,
          prep_time = excluded.prep_time,
          category = excluded.category,
          tags = excluded.tags,
          recipe_url = excluded.recipe_url,
          photo = excluded.photo,
          ingredients = excluded.ingredients,
          steps = excluded.steps,
          deleted_at = NULL,
          updated_at = excluded.updated_at
        WHERE meals.user_id = excluded.user_id
          AND (meals.updated_at IS NULL OR excluded.updated_at >= REPLACE(meals.updated_at, ' ', 'T'))
      `).bind(
        String(m.id || ''),
        userId,
        String(m.name || 'Sans titre').trim() || 'Sans titre',
        String(m.type || 'veggie'),
        String(m.season || 'all'),
        String(m.calorieLevel || m.calorie_level || 'medium'),
        String(m.prepTime || m.prep_time || 'medium'),
        String(m.category || 'main'),
        String(m.tags || ''),
        sanitizeUrl(m.recipeUrl || m.recipe_url),
        sanitizePhoto(m.photo),
        serializeListField(m.ingredients),
        serializeListField(m.steps),
        updatedAt,
        updatedAt
      );
    });

    await db.batch(statements);
    return jsonResponse({ success: true, count: meals.length, updatedAt: ts }, 200, context.request);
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

    await ensureMealColumns(db);
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');
    const all = url.searchParams.get('all') === 'true';
    const trashAll = url.searchParams.get('trash') === 'all';
    const permanent = url.searchParams.get('permanent') === 'true';
    const ts = nowIso();

    if (!id && !all && !trashAll) {
      return jsonResponse({ error: 'Missing meal id, all=true, or trash=all parameter' }, 400, context.request);
    }

    if (trashAll && permanent) {
      await db.prepare('DELETE FROM meals WHERE user_id = ? AND deleted_at IS NOT NULL').bind(userId).run();
      return jsonResponse({ success: true, emptiedTrash: true, updatedAt: ts }, 200, context.request);
    }

    if (all) {
      await db.prepare(`
        UPDATE meals
        SET deleted_at = ?, updated_at = ?
        WHERE user_id = ? AND deleted_at IS NULL
      `).bind(ts, ts, userId).run();
      return jsonResponse({ success: true, softDeletedAll: true, updatedAt: ts }, 200, context.request);
    }

    if (permanent) {
      await db.prepare('DELETE FROM meals WHERE id = ? AND user_id = ?').bind(id, userId).run();
      return jsonResponse({ success: true, permanentlyDeletedId: id, updatedAt: ts }, 200, context.request);
    }

    // Default: Soft-delete single meal with uniform ISO timestamp
    await db.prepare(`
      UPDATE meals
      SET deleted_at = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).bind(ts, ts, id, userId).run();
    return jsonResponse({ success: true, softDeletedId: id, updatedAt: ts }, 200, context.request);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500, context.request);
  }
}
