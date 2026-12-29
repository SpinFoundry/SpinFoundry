// Cloudflare Pages Function: /api/media-recommend
// Personalized AI recommendations & advisor for MyMediaShelf powered by DeepSeek (DEEPSEEK_API env var).
import { isAllowedOrigin, jsonResponse as baseJsonResponse } from '../_shared/http.js';
import { getRequestUserId, verifyHouseholdPin } from '../_shared/pin-auth.js';

const VALID_TYPES = new Set(['all', 'movie', 'tv', 'anime', 'book', 'game']);
const TYPE_LABELS_EN = {
  all: 'all media types (movie, TV series, anime, book, video game)',
  movie: 'movie',
  tv: 'TV series',
  anime: 'anime',
  book: 'book',
  game: 'video game'
};

function jsonResponse(data, status = 200, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, POST, OPTIONS',
    headers: 'Content-Type, X-DeepSeek-Key, X-User-Id, X-Household-Pin',
    cacheControl: 'no-store'
  });
}

function getServerDeepSeekKey(context) {
  return String(
    context.env?.DEEPSEEK_API ||
    context.env?.DEEPSEEK_API_KEY ||
    context.env?.DEEPSEEK_KEY ||
    ''
  ).trim();
}

function sanitizeJsonString(raw) {
  let s = String(raw || '').trim();
  if (s.startsWith('```')) {
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return s;
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (url.searchParams.get('action') === 'config') {
    return jsonResponse({
      ok: true,
      hasDeepSeekKey: Boolean(getServerDeepSeekKey(context)),
      hasSteamKey: Boolean(context.env?.STEAM_API_KEY || context.env?.STEAM_KEY)
    }, 200, context.request);
  }
  return jsonResponse({ ok: true }, 200, context.request);
}

export async function onRequestPost(context) {
  const headerKey = (context.request.headers.get('X-DeepSeek-Key') || '').trim();
  const apiKey = headerKey || getServerDeepSeekKey(context);
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      needsKey: 'deepseek',
      error: 'DeepSeek key not configured. Check the DEEPSEEK_API variable in Cloudflare Pages or enter one in Settings.'
    }, 401, context.request);
  }

  // Guard server-side DEEPSEEK_API key against third-party origins and unauthenticated direct abuse
  if (!headerKey) {
    const origin = context.request.headers.get('Origin') || '';
    if (origin && !isAllowedOrigin(origin)) {
      return jsonResponse({ ok: false, error: 'Forbidden origin.' }, 403, context.request);
    }

    const db = context.env?.DB;
    const hasUserIdHeader = Boolean((context.request.headers.get('X-User-Id') || '').trim());
    if (db && (!origin || hasUserIdHeader)) {
      try {
        const userId = getRequestUserId(context.request);
        const auth = await verifyHouseholdPin(db, userId, context.request, context.env);
        if (!auth.ok) {
          return jsonResponse({ ok: false, error: auth.error, pinRequired: true }, 401, context.request);
        }
        if (!origin && !auth.hasPin) {
          return jsonResponse({ ok: false, error: 'Direct server-key requests require a PIN-protected account.' }, 403, context.request);
        }
      } catch (_) {
        if (!origin) {
          return jsonResponse({ ok: false, error: 'Unable to verify authorization.' }, 503, context.request);
        }
      }
    }
  }

  try {
    const body = await context.request.json();
    const mode = body?.mode === 'backlog' ? 'backlog' : 'discover';
    const targetType = VALID_TYPES.has(body?.mediaType) ? body.mediaType : 'all';
    const mood = String(body?.mood || '').trim().slice(0, 600);
    const subscriptions = Array.isArray(body?.subscriptions) ? body.subscriptions.slice(0, 15) : [];
    const profile = body?.profile && typeof body.profile === 'object' ? body.profile : {};

    const loved = Array.isArray(profile.loved) ? profile.loved.slice(0, 40) : [];
    const liked = Array.isArray(profile.liked) ? profile.liked.slice(0, 30) : [];
    const disliked = Array.isArray(profile.disliked) ? profile.disliked.slice(0, 20) : [];
    const recent = Array.isArray(profile.recent) ? profile.recent.slice(0, 20) : [];
    const excludedTitles = Array.isArray(profile.excludedTitles) ? profile.excludedTitles.slice(0, 250) : [];
    const wishlistCandidates = Array.isArray(profile.wishlistCandidates) ? profile.wishlistCandidates.slice(0, 80) : [];

    const fmtList = (arr) => (arr.length ? arr.map((x) => `- ${x}`).join('\n') : '(none)');

    let systemPrompt = '';
    let userPrompt = '';

    if (mode === 'backlog') {
      if (!wishlistCandidates.length) {
        return jsonResponse({
          ok: false,
          error: 'No items in your Backlog / In Progress list matching this filter.'
        }, 400, context.request);
      }

      systemPrompt = [
        'You are a sharp, discerning media curator (movies, TV series, anime, books, video games).',
        'The user wants to pick what to start next FROM their own backlog / in-progress list.',
        'You MUST only recommend works present in the provided candidates list, copying their exact `id`.',
        'Respond strictly in valid JSON in English, with no markdown or surrounding text.'
      ].join(' ');

      userPrompt = [
        `Requested type: ${TYPE_LABELS_EN[targetType]}.`,
        mood ? `Current mood / constraint: "${mood}".` : 'Current mood: pick the single best matches based on taste.',
        subscriptions.length ? `Active streaming subscriptions (FR): ${subscriptions.join(', ')}.` : '',
        '',
        'Loved works (4.5-5/5 or favorites):',
        fmtList(loved),
        '',
        'Lower-rated works (≤ 2.5/5):',
        fmtList(disliked),
        '',
        'Candidates available in THEIR library (pick 3 to 5 from this list only):',
        wishlistCandidates.map((c) => `- [id=${c.id}] (${c.type}) ${c.title}${c.year ? ` (${c.year})` : ''}${c.rating ? ` [public ${c.rating}/10]` : ''}${c.subs ? ` [avail: ${c.subs}]` : ''}${c.tags ? ` [tags: ${c.tags}]` : ''}`).join('\n'),
        '',
        'Required JSON format:',
        '{',
        '  "summary": "1-2 sentences explaining the best pick right now",',
        '  "recommendations": [',
        '    {',
        '      "id": "EXACT candidate id",',
        '      "title": "exact title",',
        '      "mediaType": "movie|tv|anime|book|game",',
        '      "pitch": "spoiler-free hook (1-2 sentences)",',
        '      "reason": "why it fits their taste and mood right now",',
        '      "similarTo": ["1-2 loved titles from their profile"]',
        '    }',
        '  ]',
        '}'
      ].filter(Boolean).join('\n');
    } else {
      systemPrompt = [
        'You are a sharp, opinionated media curator who avoids generic clichés (movies, TV series, anime, books, video games).',
        'Analyze the user\'s taste deeply (high ratings, review notes, dislikes) and recommend 6 NEW discoveries NOT already in their library.',
        'Do not suggest any title listed in the exclusion list. Use exact official English/original titles recognized by TMDB/AniList/Google Books/Steam and accurate release years.',
        'Respond strictly in valid JSON in English, with no markdown or surrounding text.'
      ].join(' ');

      userPrompt = [
        `Requested type: ${TYPE_LABELS_EN[targetType]}.`,
        mood ? `Specific request / mood: "${mood}".` : 'No specific constraint — surprise them with hyper-targeted recommendations based on their taste.',
        subscriptions.length ? `Active streaming subscriptions (FR): ${subscriptions.join(', ')}.` : '',
        '',
        'Loved works (4.5-5/5, favorites & review snippets):',
        fmtList(loved),
        '',
        'Liked works (3.5-4/5):',
        fmtList(liked),
        '',
        'Disliked / disappointing works (≤ 2.5/5 — avoid similar flaws/styles):',
        fmtList(disliked),
        '',
        'Recently completed:',
        fmtList(recent),
        '',
        excludedTitles.length ? `Already in library (DO NOT recommend these): ${excludedTitles.join(' | ')}` : '',
        '',
        'Required JSON format:',
        '{',
        '  "summary": "2 sentences reading their taste profile and recommendation angle",',
        '  "recommendations": [',
        '    {',
        '      "title": "Exact title",',
        '      "originalTitle": "Original title if different",',
        '      "mediaType": "movie|tv|anime|book|game",',
        '      "year": 2021,',
        '      "creator": "Director / Author / Studio",',
        '      "pitch": "Spoiler-free hook (1-2 sentences)",',
        '      "reason": "Concrete link to their favorites, reviews, or prompt",',
        '      "similarTo": ["1-2 titles from their profile"]',
        '    }',
        '  ]',
        '}'
      ].filter(Boolean).join('\n');
    }

    const upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: mode === 'backlog' ? 0.5 : 0.75,
        max_tokens: 1800,
        response_format: { type: 'json_object' }
      })
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      let msg = `HTTP ${upstream.status}`;
      try {
        const parsedErr = JSON.parse(errText);
        msg = parsedErr?.error?.message || parsedErr?.message || msg;
      } catch (_) {}
      return jsonResponse({ ok: false, error: `DeepSeek API: ${msg}` }, upstream.status === 401 ? 401 : 502, context.request);
    }

    const data = await upstream.json();
    const rawContent = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(sanitizeJsonString(rawContent));
    const recs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];

    return jsonResponse({
      ok: true,
      mode,
      model: data?.model || 'deepseek-chat',
      summary: String(parsed.summary || '').trim(),
      recommendations: recs.slice(0, 8)
    }, 200, context.request);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Error generating AI recommendations.'
    }, 500, context.request);
  }
}
