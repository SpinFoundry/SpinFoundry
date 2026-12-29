// Cloudflare Pages Function: /api/media-search
// Multi-API metadata, artwork, multi-source ratings + global average & FR watch-provider proxy for MaMédiathèque
// Sources:
// - Movies/TV: TMDB (+ JustWatch FR providers), TVMaze (TV), OMDb (IMDb, Rotten Tomatoes, Metacritic if key configured)
// - Anime: AniList, MyAnimeList (via Jikan v4), TMDB (+ JustWatch FR providers)
// - Books: Google Books, Open Library (with community ratings)
// - Games: RAWG, Metacritic, Steam Store & Steam Reviews
import { jsonResponse as baseJsonResponse } from '../_shared/http.js';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

const TMDB_GENRES_EN = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy',
  36: 'History', 27: 'Horror', 10402: 'Music', 9648: 'Mystery',
  10749: 'Romance', 878: 'Sci-Fi', 10770: 'TV Movie', 53: 'Thriller',
  10752: 'War', 37: 'Western', 10759: 'Action & Adventure', 10762: 'Kids',
  10763: 'News', 10764: 'Reality', 10765: 'Sci-Fi & Fantasy',
  10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics'
};

function jsonResponse(data, status = 200, cacheSeconds = 300, request = null) {
  return baseJsonResponse(data, status, {
    request,
    methods: 'GET, OPTIONS',
    headers: 'Content-Type, X-TMDB-Key, X-RAWG-Key, X-OMDB-Key',
    cacheControl: cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : 'no-store'
  });
}

function getServerTmdbKey(context) {
  return String(
    context.env?.TMDB_ACCESS_TOKEN ||
    context.env?.TMDB_API_KEY ||
    context.env?.TMDB_API ||
    ''
  ).trim();
}

function getTmdbKey(context) {
  const headerKey = (context.request.headers.get('X-TMDB-Key') || '').trim();
  return headerKey || getServerTmdbKey(context);
}

function getRawgKey(context) {
  const headerKey = (context.request.headers.get('X-RAWG-Key') || '').trim();
  const envKey = String(context.env?.RAWG_API_KEY || context.env?.RAWG_API || '').trim();
  return headerKey || envKey;
}

function getOmdbKey(context) {
  const headerKey = (context.request.headers.get('X-OMDB-Key') || '').trim();
  const envKey = String(context.env?.OMDB_API_KEY || context.env?.OMDB_API || '').trim();
  return headerKey || envKey;
}

function isTmdbBearer(key) {
  return key.length > 45 || key.includes('.');
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tmdbFetch(pathWithQuery, key) {
  const headers = { Accept: 'application/json' };
  let url = `https://api.themoviedb.org/3${pathWithQuery}`;
  if (isTmdbBearer(key)) {
    headers.Authorization = `Bearer ${key}`;
  } else {
    url += (url.includes('?') ? '&' : '?') + `api_key=${encodeURIComponent(key)}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`TMDB HTTP ${res.status}${errText ? ': ' + errText.slice(0, 120) : ''}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// ── Rating Aggregation Helper ──────────────────────────────────────────────
function round1(n) {
  return Math.round(Number(n) * 10) / 10;
}

function buildRatingsSummary(rawSources) {
  const bySource = new Map();
  for (const s of (rawSources || [])) {
    if (!s || !s.source) continue;
    const score10 = Number(s.score10);
    if (!Number.isFinite(score10) || score10 <= 0) continue;
    const clamped = Math.max(0.1, Math.min(10, round1(score10)));
    const key = String(s.source).toLowerCase();
    // Prefer entry with more metadata (votes/url) if duplicate
    const existing = bySource.get(key);
    if (!existing || ((s.votes || 0) > (existing.votes || 0))) {
      bySource.set(key, {
        source: String(s.source),
        score10: clamped,
        display: s.display ? String(s.display) : `${clamped}/10`,
        votes: Number.isFinite(Number(s.votes)) && Number(s.votes) > 0 ? Math.round(Number(s.votes)) : null,
        url: s.url && /^https?:\/\//i.test(s.url) ? s.url : ''
      });
    }
  }

  const sources = Array.from(bySource.values());
  const globalAverage10 = sources.length > 0
    ? round1(sources.reduce((sum, item) => sum + item.score10, 0) / sources.length)
    : null;

  return {
    sources,
    globalAverage10,
    updatedAt: new Date().toISOString()
  };
}

function extractTmdbProviders(watchProvidersPayload, country = 'FR') {
  const region = watchProvidersPayload?.results?.[country] || null;
  if (!region) {
    return { country, link: '', flatrate: [], free: [], rent: [], buy: [], updatedAt: new Date().toISOString() };
  }
  const mapList = (arr) => (Array.isArray(arr) ? arr : []).map((p) => ({
    id: p.provider_id,
    name: p.provider_name,
    logo: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : ''
  }));
  const freeCombined = [...(region.free || []), ...(region.ads || [])];
  const seenFree = new Set();
  const dedupFree = freeCombined.filter((p) => {
    if (seenFree.has(p.provider_id)) return false;
    seenFree.add(p.provider_id);
    return true;
  });

  return {
    country,
    link: region.link || '',
    flatrate: mapList(region.flatrate),
    free: mapList(dedupFree),
    rent: mapList(region.rent),
    buy: mapList(region.buy),
    updatedAt: new Date().toISOString()
  };
}

function stripHtml(text) {
  return String(text || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#039;/g, "'")
    .trim();
}

function parseYear(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})/);
  return m ? parseInt(m[1], 10) : null;
}

// ── OMDb Ratings (IMDb, Rotten Tomatoes, Metacritic) ───────────────────────
async function fetchOmdbRatings(imdbId, title, year, omdbKey) {
  if (!omdbKey) return [];
  const params = new URLSearchParams({ apikey: omdbKey });
  if (imdbId) {
    params.set('i', imdbId);
  } else if (title) {
    params.set('t', title);
    if (year) params.set('y', String(year));
  } else {
    return [];
  }

  const data = await fetchJsonWithTimeout(`https://www.omdbapi.com/?${params.toString()}`, {
    headers: { Accept: 'application/json' }
  });
  if (!data || data.Response === 'False') return [];

  const out = [];
  const imdbVal = parseFloat(data.imdbRating);
  const imdbVotes = parseInt(String(data.imdbVotes || '').replace(/,/g, ''), 10);
  if (Number.isFinite(imdbVal) && imdbVal > 0) {
    out.push({
      source: 'IMDb',
      score10: imdbVal,
      display: `${imdbVal.toFixed(1)}/10`,
      votes: Number.isFinite(imdbVotes) ? imdbVotes : null,
      url: data.imdbID ? `https://www.imdb.com/title/${encodeURIComponent(data.imdbID)}/` : ''
    });
  }

  const metaVal = parseInt(data.Metascore, 10);
  if (Number.isFinite(metaVal) && metaVal > 0) {
    out.push({
      source: 'Metacritic',
      score10: metaVal / 10,
      display: `${metaVal}/100`
    });
  }

  for (const r of (data.Ratings || [])) {
    if (r.Source === 'Rotten Tomatoes' && typeof r.Value === 'string') {
      const pct = parseInt(r.Value.replace('%', ''), 10);
      if (Number.isFinite(pct) && pct > 0) {
        out.push({
          source: 'Rotten Tomatoes',
          score10: pct / 10,
          display: `${pct}%`
        });
      }
    }
  }
  return out;
}

// ── TVMaze Rating (TV Series — Free, No API Key) ───────────────────────────
async function fetchTvMazeRating(imdbId, title) {
  let show = null;
  if (imdbId) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`);
  }
  if (!show && title) {
    show = await fetchJsonWithTimeout(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`);
  }
  const avg = Number(show?.rating?.average);
  if (!Number.isFinite(avg) || avg <= 0) return null;
  return {
    source: 'TVMaze',
    score10: avg,
    display: `${avg.toFixed(1)}/10`,
    url: show.url || ''
  };
}

// ── Jikan / MyAnimeList Rating (Anime — Free, No API Key) ──────────────────
async function fetchMalRating(malId, title) {
  let anime = null;
  if (malId) {
    const payload = await fetchJsonWithTimeout(`https://api.jikan.moe/v4/anime/${encodeURIComponent(malId)}`);
    anime = payload?.data || null;
  } else if (title) {
    const payload = await fetchJsonWithTimeout(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=1`);
    anime = payload?.data?.[0] || null;
  }
  const score = Number(anime?.score);
  if (!Number.isFinite(score) || score <= 0) return null;
  return {
    source: 'MyAnimeList',
    score10: score,
    display: `${score.toFixed(2)}/10`,
    votes: Number(anime.scored_by) || null,
    url: anime.url || ''
  };
}

// ── TMDB Search & Details (Movies & TV) ────────────────────────────────────
async function searchTmdb(type, query, key) {
  if (!key) {
    return {
      results: [],
      needsKey: 'tmdb',
      warning: 'TMDB API key required for Movie/Series search and FR streaming providers. Add it in Cloudflare (TMDB_ACCESS_TOKEN / TMDB_API) or in Settings.'
    };
  }
  const endpoint = type === 'tv' ? '/search/tv' : '/search/movie';
  const data = await tmdbFetch(
    `${endpoint}?query=${encodeURIComponent(query)}&language=en-US&include_adult=false&page=1`,
    key
  );

  const results = (data.results || []).slice(0, 12).map((item) => {
    const isTv = type === 'tv';
    const title = isTv ? (item.name || item.original_name || '') : (item.title || item.original_title || '');
    const originalTitle = isTv ? (item.original_name || '') : (item.original_title || '');
    const year = parseYear(isTv ? item.first_air_date : item.release_date);
    const genres = (item.genre_ids || []).map((id) => TMDB_GENRES_EN[id]).filter(Boolean);
    const tmdbScore = Number(item.vote_average) > 0 ? round1(item.vote_average) : null;
    const ratings = tmdbScore
      ? buildRatingsSummary([{
          source: 'TMDB',
          score10: tmdbScore,
          display: `${tmdbScore.toFixed(1)}/10`,
          votes: Number(item.vote_count) || null,
          url: `https://www.themoviedb.org/${isTv ? 'tv' : 'movie'}/${item.id}`
        }])
      : buildRatingsSummary([]);

    return {
      mediaType: type,
      externalSource: 'tmdb',
      externalId: String(item.id),
      title,
      originalTitle: originalTitle !== title ? originalTitle : '',
      creator: '',
      releaseYear: year,
      coverUrl: item.poster_path ? `${TMDB_IMAGE_BASE}/w500${item.poster_path}` : '',
      backdropUrl: item.backdrop_path ? `${TMDB_IMAGE_BASE}/w780${item.backdrop_path}` : '',
      synopsis: item.overview || '',
      genres,
      runtimeInfo: '',
      communityScore: ratings.globalAverage10,
      ratings,
      needsDetails: true
    };
  });

  return { results };
}

async function fetchTmdbDetails(type, id, imdbIdParam, title, year, tmdbKey, omdbKey) {
  if (!tmdbKey) return { details: null, needsKey: 'tmdb' };
  const isTv = type === 'tv';
  let resolvedId = id;

  // Exact lookup by IMDb ID (tt...) when enriching IMDb CSV imports
  if (!resolvedId && imdbIdParam && /^tt\d+$/i.test(imdbIdParam)) {
    const findRes = await tmdbFetch(
      `/find/${encodeURIComponent(imdbIdParam)}?external_source=imdb_id&language=en-US`,
      tmdbKey
    ).catch(() => null);
    if (findRes) {
      const hit = isTv
        ? (findRes.tv_results?.[0] || findRes.movie_results?.[0])
        : (findRes.movie_results?.[0] || findRes.tv_results?.[0]);
      if (hit) resolvedId = String(hit.id);
    }
  }

  // Allow refreshing manually-added movies/TV by resolving TMDB ID via title
  if (!resolvedId && title) {
    const searchEndpoint = isTv ? '/search/tv' : '/search/movie';
    const searchRes = await tmdbFetch(
      `${searchEndpoint}?query=${encodeURIComponent(title)}&language=en-US&include_adult=false&page=1`,
      tmdbKey
    );
    const list = searchRes?.results || [];
    const match = list.find((r) => year && parseYear(isTv ? r.first_air_date : r.release_date) === Number(year)) || list[0];
    if (match) resolvedId = String(match.id);
  }
  if (!resolvedId) return { details: null };

  const endpoint = isTv ? `/tv/${encodeURIComponent(resolvedId)}` : `/movie/${encodeURIComponent(resolvedId)}`;
  const data = await tmdbFetch(`${endpoint}?language=en-US&append_to_response=watch/providers,credits,external_ids`, tmdbKey);

  let creator = '';
  if (isTv) {
    const creators = (data.created_by || []).map((c) => c.name).filter(Boolean);
    creator = creators.slice(0, 2).join(', ');
    if (!creator && Array.isArray(data.networks) && data.networks.length) {
      creator = data.networks[0].name;
    }
  } else {
    const directors = (data.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);
    creator = directors.slice(0, 2).join(', ');
  }

  let runtimeInfo = '';
  let progressDefaults = {};
  if (isTv) {
    const seasons = Number(data.number_of_seasons) || 0;
    const episodes = Number(data.number_of_episodes) || 0;
    const parts = [];
    if (seasons) parts.push(`${seasons} season${seasons > 1 ? 's' : ''}`);
    if (episodes) parts.push(`${episodes} ep.`);
    runtimeInfo = parts.join(' · ');
    if (episodes) progressDefaults = { season: 1, episode: 0, totalEpisodes: episodes };
  } else if (data.runtime) {
    const h = Math.floor(data.runtime / 60);
    const m = data.runtime % 60;
    runtimeInfo = h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
  }

  const genres = (data.genres || []).map((g) => g.name).filter(Boolean);
  const watchProviders = extractTmdbProviders(data['watch/providers'], 'FR');
  const imdbId = data.imdb_id || data.external_ids?.imdb_id || '';
  const resolvedTitle = isTv ? (data.original_name || data.name || title) : (data.original_title || data.title || title);
  const resolvedYear = parseYear(isTv ? data.first_air_date : data.release_date) || year;

  // Gather multi-source ratings in parallel
  const ratingSources = [];
  if (Number(data.vote_average) > 0) {
    const roundedVote = round1(data.vote_average);
    ratingSources.push({
      source: 'TMDB',
      score10: roundedVote,
      display: `${roundedVote.toFixed(1)}/10`,
      votes: Number(data.vote_count) || null,
      url: `https://www.themoviedb.org/${isTv ? 'tv' : 'movie'}/${data.id}`
    });
  }

  const extraTasks = [];
  if (omdbKey && (imdbId || resolvedTitle)) {
    extraTasks.push(fetchOmdbRatings(imdbId, resolvedTitle, resolvedYear, omdbKey));
  }
  if (isTv) {
    extraTasks.push(fetchTvMazeRating(imdbId, resolvedTitle).then((r) => (r ? [r] : [])));
  }

  // If it's an Animation movie/TV show, also try MyAnimeList / AniList if relevant?
  // Keep fast and targeted: only cross-fetch if explicitly Animation & Japanese origin
  const isJpAnime = (data.genres || []).some((g) => g.id === 16) && (data.original_language === 'ja');
  if (isJpAnime && resolvedTitle) {
    extraTasks.push(fetchMalRating(null, resolvedTitle).then((r) => (r ? [r] : [])));
  }

  const settled = await Promise.allSettled(extraTasks);
  for (const res of settled) {
    if (res.status === 'fulfilled' && Array.isArray(res.value)) {
      ratingSources.push(...res.value);
    }
  }

  const ratings = buildRatingsSummary(ratingSources);

  return {
    details: {
      externalSource: 'tmdb',
      externalId: String(data.id),
      creator,
      runtimeInfo,
      genres,
      synopsis: data.overview || '',
      coverUrl: data.poster_path ? `${TMDB_IMAGE_BASE}/w500${data.poster_path}` : '',
      backdropUrl: data.backdrop_path ? `${TMDB_IMAGE_BASE}/w780${data.backdrop_path}` : '',
      watchProviders,
      ratings,
      progressDefaults
    }
  };
}

// ── AniList GraphQL Search + MAL (Jikan) + TMDB Details (Anime) ────────────
async function searchAnilist(query) {
  const gql = `
    query ($search: String) {
      Page(page: 1, perPage: 12) {
        media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
          id
          idMal
          title { romaji english native }
          seasonYear
          startDate { year }
          episodes
          duration
          genres
          averageScore
          meanScore
          popularity
          description(asHtml: false)
          coverImage { extraLarge large }
          bannerImage
          studios(isMain: true) { nodes { name } }
          externalLinks { site url type }
        }
      }
    }
  `;

  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ query: gql, variables: { search: query } })
  });

  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}`);
  }
  const payload = await res.json();
  const list = payload?.data?.Page?.media || [];

  const results = list.map((item) => {
    const title = item.title?.english || item.title?.romaji || item.title?.native || '';
    const originalTitle = item.title?.romaji && item.title.romaji !== title
      ? item.title.romaji
      : (item.title?.native || '');
    const studio = item.studios?.nodes?.[0]?.name || '';
    const year = item.seasonYear || item.startDate?.year || null;
    const epCount = item.episodes || null;
    const runtimeParts = [];
    if (epCount) runtimeParts.push(`${epCount} ep.`);
    if (item.duration) runtimeParts.push(`${item.duration} min`);

    const streamingLinks = (item.externalLinks || [])
      .filter((l) => l.type === 'STREAMING' || /crunchyroll|netflix|adn|amazon|disney|hidive|youtube|prime/i.test(l.site || ''))
      .map((l) => ({ name: l.site, url: l.url }));

    const aniScore = item.averageScore || item.meanScore || null;
    const ratings = aniScore
      ? buildRatingsSummary([{
          source: 'AniList',
          score10: aniScore / 10,
          display: `${aniScore}%`,
          votes: Number(item.popularity) || null,
          url: `https://anilist.co/anime/${item.id}`
        }])
      : buildRatingsSummary([]);

    return {
      mediaType: 'anime',
      externalSource: 'anilist',
      externalId: String(item.id),
      malId: item.idMal ? String(item.idMal) : '',
      title,
      originalTitle,
      creator: studio,
      releaseYear: year,
      coverUrl: item.coverImage?.extraLarge || item.coverImage?.large || '',
      backdropUrl: item.bannerImage || '',
      synopsis: stripHtml(item.description || ''),
      genres: (item.genres || []).slice(0, 6),
      runtimeInfo: runtimeParts.join(' · '),
      communityScore: ratings.globalAverage10,
      ratings,
      progressDefaults: epCount ? { season: 1, episode: 0, totalEpisodes: epCount } : {},
      watchProviders: {
        country: 'FR',
        link: '',
        flatrate: [],
        free: [],
        rent: [],
        buy: [],
        externalLinks: streamingLinks,
        updatedAt: new Date().toISOString()
      },
      needsDetails: true
    };
  });

  return { results };
}

async function fetchAnilistByIdOrTitle(id, title) {
  const gql = id
    ? `query ($id: Int) { Media(id: $id, type: ANIME) { id idMal averageScore meanScore popularity title { romaji english } } }`
    : `query ($search: String) { Media(search: $search, type: ANIME) { id idMal averageScore meanScore popularity title { romaji english } } }`;
  const variables = id ? { id: parseInt(id, 10) } : { search: title };
  const payload = await fetchJsonWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: gql, variables })
  });
  return payload?.data?.Media || null;
}

async function fetchAnimeDetails(id, malIdParam, title, year, tmdbKey) {
  const ratingSources = [];
  let watchProviders = null;
  let frSynopsis = '';
  let resolvedMalId = malIdParam || '';

  // 1. AniList score & idMal
  const aniPromise = fetchAnilistByIdOrTitle(id && /^\d+$/.test(id) ? id : null, title);
  // 2. TMDB cross-lookup (providers FR + TMDB score)
  const tmdbPromise = (async () => {
    if (!tmdbKey || !title) return null;
    try {
      const data = await tmdbFetch(
        `/search/tv?query=${encodeURIComponent(title)}&language=en-US&include_adult=false&page=1`,
        tmdbKey
      );
      const candidates = (data.results || []).filter((r) => (r.genre_ids || []).includes(16));
      const match = candidates.find((r) => year && parseYear(r.first_air_date) === Number(year)) || candidates[0] || data.results?.[0];
      if (!match) return null;
      const provData = await tmdbFetch(`/tv/${match.id}/watch/providers`, tmdbKey);
      return {
        match,
        providers: extractTmdbProviders(provData, 'FR')
      };
    } catch (_) {
      return null;
    }
  })();

  const [aniRes, tmdbRes] = await Promise.allSettled([aniPromise, tmdbPromise]);
  if (aniRes.status === 'fulfilled' && aniRes.value) {
    const ani = aniRes.value;
    if (ani.idMal && !resolvedMalId) resolvedMalId = String(ani.idMal);
    const sc = ani.averageScore || ani.meanScore;
    if (sc > 0) {
      ratingSources.push({
        source: 'AniList',
        score10: sc / 10,
        display: `${sc}%`,
        votes: Number(ani.popularity) || null,
        url: `https://anilist.co/anime/${ani.id}`
      });
    }
  }

  if (tmdbRes.status === 'fulfilled' && tmdbRes.value) {
    const { match, providers } = tmdbRes.value;
    watchProviders = providers;
    frSynopsis = match.overview || '';
    if (Number(match.vote_average) > 0) {
      const roundedVote = round1(match.vote_average);
      ratingSources.push({
        source: 'TMDB',
        score10: roundedVote,
        display: `${roundedVote.toFixed(1)}/10`,
        votes: Number(match.vote_count) || null,
        url: `https://www.themoviedb.org/tv/${match.id}`
      });
    }
  }

  // 3. MyAnimeList via Jikan v4 (using resolved idMal or title)
  const malRating = await fetchMalRating(resolvedMalId || null, title).catch(() => null);
  if (malRating) ratingSources.push(malRating);

  const ratings = buildRatingsSummary(ratingSources);
  return {
    details: {
      watchProviders,
      frSynopsis,
      ratings
    }
  };
}

// ── Books Search & Multi-Source Ratings (Google Books + Open Library) ──────
function normalizeGoogleCover(imageLinks) {
  const raw = imageLinks?.extraLarge || imageLinks?.large || imageLinks?.medium || imageLinks?.thumbnail || imageLinks?.smallThumbnail || '';
  if (!raw) return '';
  return raw
    .replace(/^http:\/\//i, 'https://')
    .replace(/&edge=curl/gi, '');
}

async function searchGoogleBooks(query, langRestrict) {
  const params = new URLSearchParams({
    q: query,
    maxResults: '12',
    printType: 'books'
  });
  if (langRestrict) params.set('langRestrict', langRestrict);

  const data = await fetchJsonWithTimeout(`https://www.googleapis.com/books/v1/volumes?${params.toString()}`, {
    headers: { Accept: 'application/json' }
  });
  if (!data) return [];

  return (data.items || []).map((vol) => {
    const info = vol.volumeInfo || {};
    const authors = (info.authors || []).slice(0, 2).join(', ');
    const pages = Number(info.pageCount) || 0;
    const year = parseYear(info.publishedDate);
    const isbnObj = (info.industryIdentifiers || []).find((i) => i.type === 'ISBN_13')
      || (info.industryIdentifiers || []).find((i) => i.type === 'ISBN_10');
    let coverUrl = normalizeGoogleCover(info.imageLinks);
    if (!coverUrl && isbnObj?.identifier) {
      coverUrl = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbnObj.identifier)}-L.jpg?default=false`;
    }

    const gRating = Number(info.averageRating);
    const ratings = gRating > 0
      ? buildRatingsSummary([{
          source: 'Google Books',
          score10: gRating * 2,
          display: `${gRating.toFixed(1)}/5`,
          votes: Number(info.ratingsCount) || null,
          url: info.infoLink || ''
        }])
      : buildRatingsSummary([]);

    return {
      mediaType: 'book',
      externalSource: 'google_books',
      externalId: String(vol.id),
      title: info.title || '',
      originalTitle: info.subtitle || '',
      creator: authors || info.publisher || '',
      releaseYear: year,
      coverUrl,
      backdropUrl: '',
      synopsis: stripHtml(info.description || ''),
      genres: (info.categories || []).slice(0, 4),
      runtimeInfo: pages ? `${pages} pages` : '',
      communityScore: ratings.globalAverage10,
      ratings,
      progressDefaults: pages ? { page: 0, totalPages: pages } : {},
      needsDetails: true
    };
  });
}

async function searchOpenLibrary(query) {
  const data = await fetchJsonWithTimeout(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=10&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject,ratings_average,ratings_count`,
    { headers: { Accept: 'application/json' } }
  );
  if (!data) return [];

  return (data.docs || []).map((doc) => {
    const pages = Number(doc.number_of_pages_median) || 0;
    const olAvg = Number(doc.ratings_average);
    const ratings = olAvg > 0
      ? buildRatingsSummary([{
          source: 'Open Library',
          score10: olAvg * 2,
          display: `${olAvg.toFixed(1)}/5`,
          votes: Number(doc.ratings_count) || null,
          url: doc.key ? `https://openlibrary.org${doc.key}` : ''
        }])
      : buildRatingsSummary([]);

    return {
      mediaType: 'book',
      externalSource: 'open_library',
      externalId: String(doc.key || '').replace('/works/', ''),
      title: doc.title || '',
      originalTitle: '',
      creator: (doc.author_name || []).slice(0, 2).join(', '),
      releaseYear: doc.first_publish_year || null,
      coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : '',
      backdropUrl: '',
      synopsis: '',
      genres: (doc.subject || []).slice(0, 4),
      runtimeInfo: pages ? `${pages} pages` : '',
      communityScore: ratings.globalAverage10,
      ratings,
      progressDefaults: pages ? { page: 0, totalPages: pages } : {},
      needsDetails: true
    };
  });
}

async function searchBooks(query) {
  let results = await searchGoogleBooks(query, 'en');
  if (results.length < 4) {
    const globalRes = await searchGoogleBooks(query, '');
    const seen = new Set(results.map((r) => `${r.title.toLowerCase()}::${r.creator.toLowerCase()}`));
    for (const item of globalRes) {
      const k = `${item.title.toLowerCase()}::${item.creator.toLowerCase()}`;
      if (!seen.has(k)) {
        seen.add(k);
        results.push(item);
      }
    }
  }
  if (results.length < 2) {
    const olRes = await searchOpenLibrary(query);
    results = [...results, ...olRes];
  }
  return { results: results.slice(0, 12) };
}

function cleanBookSearchTitle(title) {
  // Strip Goodreads series suffix like "The Infinite Extent (Bobiverse, #6)" for cleaner API lookups
  return String(title || '').replace(/\s*\([^)]*#\d+[^)]*\)\s*$/g, '').trim() || String(title || '').trim();
}

async function fetchBookDetails(id, title, creator) {
  const sources = [];
  const cleanTitle = cleanBookSearchTitle(title);
  const mainAuthor = String(creator || '').split(',')[0].trim();

  const olParams = new URLSearchParams({ limit: '4', fields: 'key,title,cover_i,ratings_average,ratings_count,subject' });
  if (cleanTitle) olParams.set('title', cleanTitle);
  if (mainAuthor) olParams.set('author', mainAuthor);

  const olTask = fetchJsonWithTimeout(`https://openlibrary.org/search.json?${olParams.toString()}`);
  const gbQuery = cleanTitle ? `${cleanTitle}${mainAuthor ? ' ' + mainAuthor : ''}` : '';
  const gbTask = gbQuery
    ? fetchJsonWithTimeout(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(gbQuery)}&maxResults=6&printType=books`)
    : Promise.resolve(null);

  const [olRes, gbRes] = await Promise.allSettled([olTask, gbTask]);

  let coverUrl = '';
  let synopsis = '';
  let genres = [];

  if (gbRes.status === 'fulfilled' && gbRes.value?.items?.length) {
    const items = gbRes.value.items;
    const withCover = items.find((v) => normalizeGoogleCover(v.volumeInfo?.imageLinks));
    if (withCover) {
      coverUrl = normalizeGoogleCover(withCover.volumeInfo.imageLinks);
    }
    const withDesc = items.find((v) => v.volumeInfo?.description);
    if (withDesc) {
      synopsis = stripHtml(withDesc.volumeInfo.description);
    }
    const withCats = items.find((v) => Array.isArray(v.volumeInfo?.categories) && v.volumeInfo.categories.length);
    if (withCats) {
      genres = withCats.volumeInfo.categories.slice(0, 4);
    }
    const vol = items.find((v) => Number(v.volumeInfo?.averageRating) > 0);
    if (vol) {
      const avg = Number(vol.volumeInfo.averageRating);
      sources.push({
        source: 'Google Books',
        score10: avg * 2,
        display: `${avg.toFixed(1)}/5`,
        votes: Number(vol.volumeInfo.ratingsCount) || null,
        url: vol.volumeInfo.infoLink || ''
      });
    }
  }

  if (olRes.status === 'fulfilled' && olRes.value?.docs?.length) {
    const docs = olRes.value.docs;
    if (!coverUrl) {
      const withOlCover = docs.find((d) => d.cover_i);
      if (withOlCover) {
        coverUrl = `https://covers.openlibrary.org/b/id/${withOlCover.cover_i}-L.jpg`;
      }
    }
    if (!genres.length) {
      const withSubj = docs.find((d) => Array.isArray(d.subject) && d.subject.length);
      if (withSubj) genres = withSubj.subject.slice(0, 4);
    }
    const doc = docs.find((d) => Number(d.ratings_average) > 0) || docs[0];
    const avg = Number(doc?.ratings_average);
    if (avg > 0) {
      sources.push({
        source: 'Open Library',
        score10: avg * 2,
        display: `${avg.toFixed(1)}/5`,
        votes: Number(doc.ratings_count) || null,
        url: doc.key ? `https://openlibrary.org${doc.key}` : ''
      });
    }
  }

  return {
    details: {
      coverUrl,
      synopsis,
      genres,
      ratings: buildRatingsSummary(sources)
    }
  };
}

// ── Games Search & Multi-Source Ratings (RAWG + Steam Reviews + Metacritic) ─
async function searchSteamGames(query) {
  const data = await fetchJsonWithTimeout(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=FR`,
    { headers: { Accept: 'application/json' } }
  );
  if (!data) return [];

  return (data.items || []).slice(0, 12).map((g) => {
    const metaScore = Number(g.metascore);
    const ratings = metaScore > 0
      ? buildRatingsSummary([{
          source: 'Metacritic',
          score10: metaScore / 10,
          display: `${metaScore}/100`
        }])
      : buildRatingsSummary([]);

    return {
      mediaType: 'game',
      externalSource: 'steam',
      externalId: String(g.id),
      title: g.name || '',
      originalTitle: '',
      creator: 'Steam / PC',
      releaseYear: null,
      coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/library_600x900.jpg`,
      fallbackCoverUrl: g.tiny_image || `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/header.jpg`,
      backdropUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/header.jpg`,
      synopsis: '',
      genres: [],
      runtimeInfo: metaScore ? `Metacritic ${metaScore}` : '',
      communityScore: ratings.globalAverage10,
      ratings,
      watchProviders: {
        country: 'FR',
        externalLinks: [{ name: 'Steam', url: `https://store.steampowered.com/app/${g.id}/` }]
      },
      needsDetails: true
    };
  });
}

async function searchGames(query, rawgKey) {
  if (!rawgKey) {
    const steamResults = await searchSteamGames(query);
    return {
      results: steamResults,
      warning: 'RAWG key not configured: using Steam Store (PC catalog). Add a free RAWG API key in Cloudflare or Settings for PS5, Switch, Xbox, and retro games.'
    };
  }

  const data = await fetchJsonWithTimeout(
    `https://api.rawg.io/api/games?key=${encodeURIComponent(rawgKey)}&search=${encodeURIComponent(query)}&page_size=12`,
    { headers: { Accept: 'application/json' } }
  );
  if (!data) {
    const steamFallback = await searchSteamGames(query);
    return {
      results: steamFallback,
      warning: 'RAWG unavailable, automatically fell back to Steam.'
    };
  }

  const results = (data.results || []).map((g) => {
    const platforms = (g.parent_platforms || []).map((p) => p.platform?.name).filter(Boolean).slice(0, 4);
    const playtime = Number(g.playtime) || 0;
    const runtimeParts = [];
    if (playtime) runtimeParts.push(`~${playtime} h`);
    if (platforms.length) runtimeParts.push(platforms.join(', '));
    const stores = (g.stores || []).map((s) => ({
      name: s.store?.name || 'Store',
      url: s.store?.domain ? `https://${s.store.domain}` : ''
    })).filter((s) => s.url);

    const ratingSources = [];
    if (Number(g.metacritic) > 0) {
      ratingSources.push({
        source: 'Metacritic',
        score10: Number(g.metacritic) / 10,
        display: `${g.metacritic}/100`
      });
    }
    if (Number(g.rating) > 0) {
      ratingSources.push({
        source: 'RAWG',
        score10: Number(g.rating) * 2,
        display: `${Number(g.rating).toFixed(2)}/5`,
        votes: Number(g.ratings_count) || null,
        url: g.slug ? `https://rawg.io/games/${g.slug}` : ''
      });
    }
    const ratings = buildRatingsSummary(ratingSources);

    return {
      mediaType: 'game',
      externalSource: 'rawg',
      externalId: String(g.id),
      title: g.name || '',
      originalTitle: '',
      creator: platforms.join(' · '),
      releaseYear: parseYear(g.released),
      coverUrl: g.background_image || '',
      backdropUrl: g.background_image || '',
      synopsis: '',
      genres: (g.genres || []).map((gn) => gn.name).slice(0, 5),
      runtimeInfo: runtimeParts.join(' · '),
      communityScore: ratings.globalAverage10,
      ratings,
      progressDefaults: playtime ? { hours: 0, totalHours: playtime } : {},
      watchProviders: {
        country: 'FR',
        externalLinks: stores
      },
      needsDetails: true
    };
  });

  return { results };
}

async function fetchSteamRatingsAndMeta(steamAppId, title) {
  let appId = steamAppId;
  if (!appId && title) {
    const found = await fetchJsonWithTimeout(
      `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&l=english&cc=FR`
    );
    const items = found?.items || [];
    const normTitle = title.toLowerCase().trim();
    const match = items.find((it) => String(it.name || '').toLowerCase().trim() === normTitle) || items[0];
    if (match) appId = String(match.id);
  }
  if (!appId) return { sources: [], meta: null };

  const [revRes, detRes] = await Promise.allSettled([
    fetchJsonWithTimeout(`https://store.steampowered.com/appreviews/${encodeURIComponent(appId)}?json=1&language=all&purchase_type=all&num_per_page=0`),
    fetchJsonWithTimeout(`https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&l=english`)
  ]);

  const sources = [];
  if (revRes.status === 'fulfilled' && revRes.value?.query_summary) {
    const qs = revRes.value.query_summary;
    const total = Number(qs.total_reviews) || 0;
    const positive = Number(qs.total_positive) || 0;
    if (total > 0) {
      const pct = Math.round((positive / total) * 100);
      sources.push({
        source: 'Steam',
        score10: pct / 10,
        display: `${pct}% positive`,
        votes: total,
        url: `https://store.steampowered.com/app/${appId}/`
      });
    }
  }

  let meta = null;
  if (detRes.status === 'fulfilled' && detRes.value?.[appId]?.success) {
    const d = detRes.value[appId].data;
    if (Number(d.metacritic?.score) > 0) {
      sources.push({
        source: 'Metacritic',
        score10: Number(d.metacritic.score) / 10,
        display: `${d.metacritic.score}/100`,
        url: d.metacritic.url || ''
      });
    }
    meta = {
      creator: (d.developers || []).slice(0, 2).join(', '),
      synopsis: stripHtml(d.short_description || ''),
      genres: (d.genres || []).map((g) => g.description).slice(0, 5),
      releaseYear: parseYear(d.release_date?.date?.match(/\d{4}/)?.[0] || '')
    };
  }

  return { sources, meta };
}

async function fetchGameDetails(id, externalSource, title, rawgKey) {
  const sources = [];
  let details = {};

  const isSteam = externalSource === 'steam';
  const rawgTask = (!isSteam && id && rawgKey)
    ? fetchJsonWithTimeout(`https://api.rawg.io/api/games/${encodeURIComponent(id)}?key=${encodeURIComponent(rawgKey)}`)
    : Promise.resolve(null);

  const steamTask = fetchSteamRatingsAndMeta(isSteam ? id : null, title);

  const [rawgRes, steamRes] = await Promise.allSettled([rawgTask, steamTask]);

  if (rawgRes.status === 'fulfilled' && rawgRes.value) {
    const g = rawgRes.value;
    const devs = (g.developers || []).map((d) => d.name).filter(Boolean).slice(0, 2);
    const platforms = (g.parent_platforms || []).map((p) => p.platform?.name).filter(Boolean).slice(0, 4);
    const playtime = Number(g.playtime) || 0;
    const runtimeParts = [];
    if (playtime) runtimeParts.push(`~${playtime} h`);
    if (platforms.length) runtimeParts.push(platforms.join(', '));

    if (Number(g.metacritic) > 0) {
      sources.push({
        source: 'Metacritic',
        score10: Number(g.metacritic) / 10,
        display: `${g.metacritic}/100`,
        url: g.metacritic_url || ''
      });
    }
    if (Number(g.rating) > 0) {
      sources.push({
        source: 'RAWG',
        score10: Number(g.rating) * 2,
        display: `${Number(g.rating).toFixed(2)}/5`,
        votes: Number(g.ratings_count) || null,
        url: g.slug ? `https://rawg.io/games/${g.slug}` : ''
      });
    }

    details = {
      creator: devs.join(', ') || platforms.join(' · '),
      synopsis: stripHtml(g.description_raw || g.description || ''),
      genres: (g.genres || []).map((gn) => gn.name).slice(0, 5),
      runtimeInfo: runtimeParts.join(' · '),
      progressDefaults: playtime ? { hours: 0, totalHours: playtime } : {}
    };
  }

  if (steamRes.status === 'fulfilled' && steamRes.value) {
    sources.push(...(steamRes.value.sources || []));
    const sm = steamRes.value.meta;
    if (sm) {
      if (!details.creator && sm.creator) details.creator = sm.creator;
      if (!details.synopsis && sm.synopsis) details.synopsis = sm.synopsis;
      if ((!details.genres || !details.genres.length) && sm.genres?.length) details.genres = sm.genres;
      if (!details.releaseYear && sm.releaseYear) details.releaseYear = sm.releaseYear;
    }
  }

  details.ratings = buildRatingsSummary(sources);
  return { details };
}

export async function onRequestOptions(context) {
  return jsonResponse({ ok: true }, 200, 0, context.request);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const action = url.searchParams.get('action') || 'search';
  const tmdbKey = getTmdbKey(context);
  const rawgKey = getRawgKey(context);
  const omdbKey = getOmdbKey(context);

  try {
    if (action === 'config') {
      return jsonResponse({
        ok: true,
        serverKeys: {
          tmdb: Boolean(getServerTmdbKey(context)),
          rawg: Boolean(context.env?.RAWG_API_KEY || context.env?.RAWG_API),
          omdb: Boolean(context.env?.OMDB_API_KEY || context.env?.OMDB_API)
        }
      }, 200, 0, context.request);
    }

    if (action === 'details') {
      const type = url.searchParams.get('type') || 'movie';
      const id = url.searchParams.get('id') || '';
      const imdbId = url.searchParams.get('imdbId') || '';
      const source = url.searchParams.get('source') || '';
      const malId = url.searchParams.get('malId') || '';
      const title = url.searchParams.get('title') || '';
      const creator = url.searchParams.get('creator') || '';
      const year = url.searchParams.get('year') || '';

      if (type === 'movie' || type === 'tv') {
        const data = await fetchTmdbDetails(type, id, imdbId, title, year, tmdbKey, omdbKey);
        return jsonResponse({ ok: true, ...data }, 200, 600, context.request);
      }

      if (type === 'anime') {
        const data = await fetchAnimeDetails(id, malId, title, year, tmdbKey);
        return jsonResponse({ ok: true, ...data }, 200, 600, context.request);
      }

      if (type === 'book') {
        const data = await fetchBookDetails(id, title, creator);
        return jsonResponse({ ok: true, ...data }, 200, 600, context.request);
      }

      if (type === 'game') {
        const data = await fetchGameDetails(id, source, title, rawgKey);
        return jsonResponse({ ok: true, ...data }, 200, 600, context.request);
      }

      return jsonResponse({ ok: true, details: null }, 200, 60, context.request);
    }

    // Default: search
    const type = url.searchParams.get('type') || 'movie';
    const q = (url.searchParams.get('q') || '').trim();
    if (q.length < 2) {
      return jsonResponse({ ok: true, results: [] }, 200, 0, context.request);
    }

    if (type === 'movie' || type === 'tv') {
      const data = await searchTmdb(type, q, tmdbKey);
      return jsonResponse({ ok: true, ...data }, 200, 180, context.request);
    }
    if (type === 'anime') {
      const data = await searchAnilist(q);
      return jsonResponse({ ok: true, ...data }, 200, 180, context.request);
    }
    if (type === 'book') {
      const data = await searchBooks(q);
      return jsonResponse({ ok: true, ...data }, 200, 180, context.request);
    }
    if (type === 'game') {
      const data = await searchGames(q, rawgKey);
      return jsonResponse({ ok: true, ...data }, 200, 180, context.request);
    }

    return jsonResponse({ error: 'Unsupported media type.' }, 400, 0, context.request);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Media search error.'
    }, err.status === 401 ? 401 : 502, 0, context.request);
  }
}
