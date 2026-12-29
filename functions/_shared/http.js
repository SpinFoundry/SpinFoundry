// Shared HTTP, CORS, user-ID, and timestamp helpers for Cloudflare Pages Functions.

export function isAllowedOrigin(origin) {
  if (!origin) return false;
  return (
    origin === 'https://spinfoundry.pages.dev'
    || /^https:\/\/[a-z0-9-]+\.spinfoundry\.pages\.dev$/.test(origin)
    || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}

export function getAllowedOrigin(request) {
  const origin = request?.headers?.get('Origin') || '';
  return isAllowedOrigin(origin) ? origin : 'https://spinfoundry.pages.dev';
}

export function jsonResponse(data, status = 200, options = {}) {
  const {
    request = null,
    methods = 'GET, POST, OPTIONS',
    headers = 'Content-Type, X-User-Id',
    cacheControl = 'no-store'
  } = options;

  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': getAllowedOrigin(request),
      'Vary': 'Origin',
      'Access-Control-Allow-Methods': methods,
      'Access-Control-Allow-Headers': headers,
      'Cache-Control': cacheControl
    }
  });
}

export function toIsoUtc(val, fallbackIso = null) {
  if (!val) return fallbackIso || new Date().toISOString();
  const str = String(val).trim();
  if (!str) return fallbackIso || new Date().toISOString();
  const sqliteLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str);
  const normalized = sqliteLike ? str.replace(' ', 'T') + (str.endsWith('Z') ? '' : 'Z') : str;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return fallbackIso || new Date().toISOString();
  return parsed.toISOString();
}

export function sanitizeUserId(request, { fallback = 'anonymous_default', strict = false, maxLen = 128 } = {}) {
  const raw = String(request?.headers?.get('X-User-Id') || '')
    .replace(/[\x00-\x1f\x7f]/g, '')
    .trim();
  if (!raw || raw.length > maxLen) return fallback;
  if (strict) {
    return raw.replace(/[^a-zA-Z0-9_-]/g, '_') || fallback;
  }
  return raw;
}
