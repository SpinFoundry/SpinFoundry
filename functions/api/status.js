// Cloudflare Pages Function: /api/status
import { jsonResponse as baseJsonResponse } from '../_shared/http.js';

const APP_TABLES = {
  monPlanningRepas: ['meals', 'weekly_plans', 'user_settings', 'household_pins'],
  monCarnetMuscu: ['workout_sessions', 'workout_sets', 'workout_custom_exercises', 'workout_user_settings'],
  papaRaconte: ['story_books', 'story_pages', 'story_settings'],
  maMediatheque: ['media_items', 'media_logs', 'media_settings']
};

const LEGACY_REQUIRED_TABLES = ['meals', 'weekly_plans', 'user_settings'];
const ALL_EXPECTED_TABLES = Object.values(APP_TABLES).flat();

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, OPTIONS',
    headers: 'Content-Type, X-User-Id',
    cacheControl: 'no-cache'
  });
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestGet(context) {
  const hasDB = !!context.env && !!context.env.DB;
  let dbWorking = false;
  let errorMsg = null;
  let tablesExist = false;
  let allTablesCreated = false;
  let missingTables = [];
  const apps = {};

  if (hasDB) {
    try {
      const res = await context.env.DB.prepare('SELECT 1 as alive').first();
      dbWorking = !!res && res.alive === 1;

      const placeholders = ALL_EXPECTED_TABLES.map(() => '?').join(', ');
      const { results } = await context.env.DB.prepare(
        `SELECT name FROM sqlite_master WHERE type='table' AND name IN (${placeholders})`
      ).bind(...ALL_EXPECTED_TABLES).all();

      const existing = new Set((results || []).map((r) => r.name));
      missingTables = LEGACY_REQUIRED_TABLES.filter((t) => !existing.has(t));
      tablesExist = missingTables.length === 0;

      allTablesCreated = true;
      for (const [appKey, tables] of Object.entries(APP_TABLES)) {
        const missing = tables.filter((t) => !existing.has(t));
        apps[appKey] = { ready: missing.length === 0, missing };
        if (missing.length > 0) allTablesCreated = false;
      }
    } catch (err) {
      errorMsg = err.message;
    }
  }

  return jsonResponse({
    status: 'ok',
    d1Bound: hasDB,
    d1Connected: dbWorking,
    tablesCreated: tablesExist,
    allTablesCreated,
    missingTables,
    apps,
    error: errorMsg,
    timestamp: new Date().toISOString()
  }, 200, context.request);
}
