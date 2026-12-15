// Cloudflare Pages Function: /api/meals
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
    mealColumnsEnsured = true;
  } catch (_) {
    // Table may not exist yet; let the caller surface the SQL error
  }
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
    await ensureMealColumns(db);
    const { results } = await db
      .prepare('SELECT * FROM meals WHERE user_id = ? ORDER BY created_at DESC')
      .bind(userId)
      .all();
    return jsonResponse({ meals: results || [] });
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
    await ensureMealColumns(db);
    const body = await context.request.json();
    const meals = Array.isArray(body.meals) ? body.meals : (body.meal ? [body.meal] : []);

    if (meals.length === 0) {
      return jsonResponse({ error: 'No meals provided' }, 400);
    }

    const statements = meals.map((m) => {
      return db.prepare(`
        INSERT INTO meals (id, user_id, name, type, season, calorie_level, prep_time, category, tags, recipe_url, photo, ingredients, steps, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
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
          updated_at = CURRENT_TIMESTAMP
        WHERE meals.user_id = excluded.user_id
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
        serializeListField(m.steps)
      );
    });

    await db.batch(statements);
    return jsonResponse({ success: true, count: meals.length });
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
  const id = url.searchParams.get('id');
  const all = url.searchParams.get('all') === 'true';

  if (!id && !all) {
    return jsonResponse({ error: 'Missing meal id or all=true parameter' }, 400);
  }

  try {
    if (all) {
      await db.prepare('DELETE FROM meals WHERE user_id = ?').bind(userId).run();
      return jsonResponse({ success: true, clearedAll: true });
    } else {
      await db.prepare('DELETE FROM meals WHERE id = ? AND user_id = ?').bind(id, userId).run();
      return jsonResponse({ success: true, deletedId: id });
    }
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}
