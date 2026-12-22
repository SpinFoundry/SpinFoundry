// Cloudflare Pages Function: /api/media-search
// Multi-API metadata, artwork & FR watch-provider proxy for MaMédiathèque
// Sources: TMDB (Movies/TV + JustWatch FR providers), AniList (Anime), Google Books + Open Library (Books), RAWG + Steam fallback (Games)

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

const TMDB_GENRES_FR = {
  28: 'Action', 12: 'Aventure', 16: 'Animation', 35: 'Comédie', 80: 'Crime',
  99: 'Documentaire', 18: 'Drame', 10751: 'Familial', 14: 'Fantastique',
  36: 'Histoire', 27: 'Horreur', 10402: 'Musique', 9648: 'Mystère',
  10749: 'Romance', 878: 'Science-Fiction', 10770: 'Téléfilm', 53: 'Thriller',
  10752: 'Guerre', 37: 'Western', 10759: 'Action & Aventure', 10762: 'Enfants',
  10763: 'Actualités', 10764: 'Téléréalité', 10765: 'SF & Fantastique',
  10766: 'Feuilleton', 10767: 'Talk', 10768: 'Guerre & Politique'
};

function jsonResponse(data, status = 200, cacheSeconds = 300) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-TMDB-Key, X-RAWG-Key',
      'Cache-Control': cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : 'no-store'
    }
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

function isTmdbBearer(key) {
  return key.length > 45 || key.includes('.');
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

// ── TMDB Search (Movies & TV) ──────────────────────────────────────────────
async function searchTmdb(type, query, key) {
  if (!key) {
    return {
      results: [],
      needsKey: 'tmdb',
      warning: 'Clé API TMDB requise pour la recherche Films / Séries et les plateformes de streaming FR. Ajoute-la dans Cloudflare (TMDB_API_KEY) ou dans les Réglages.'
    };
  }
  const endpoint = type === 'tv' ? '/search/tv' : '/search/movie';
  const data = await tmdbFetch(
    `${endpoint}?query=${encodeURIComponent(query)}&language=fr-FR&include_adult=false&page=1`,
    key
  );

  const results = (data.results || []).slice(0, 12).map((item) => {
    const isTv = type === 'tv';
    const title = isTv ? (item.name || item.original_name || '') : (item.title || item.original_title || '');
    const originalTitle = isTv ? (item.original_name || '') : (item.original_title || '');
    const year = parseYear(isTv ? item.first_air_date : item.release_date);
    const genres = (item.genre_ids || []).map((id) => TMDB_GENRES_FR[id]).filter(Boolean);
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
      communityScore: item.vote_average ? Math.round(item.vote_average * 10) / 10 : null,
      needsDetails: true
    };
  });

  return { results };
}

async function fetchTmdbDetails(type, id, key) {
  if (!key) return { details: null, needsKey: 'tmdb' };
  const isTv = type === 'tv';
  const endpoint = isTv ? `/tv/${encodeURIComponent(id)}` : `/movie/${encodeURIComponent(id)}`;
  const data = await tmdbFetch(`${endpoint}?language=fr-FR&append_to_response=watch/providers,credits`, key);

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
    if (seasons) parts.push(`${seasons} saison${seasons > 1 ? 's' : ''}`);
    if (episodes) parts.push(`${episodes} ép.`);
    runtimeInfo = parts.join(' · ');
    if (episodes) progressDefaults = { season: 1, episode: 0, totalEpisodes: episodes };
  } else if (data.runtime) {
    const h = Math.floor(data.runtime / 60);
    const m = data.runtime % 60;
    runtimeInfo = h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
  }

  const genres = (data.genres || []).map((g) => g.name).filter(Boolean);
  const watchProviders = extractTmdbProviders(data['watch/providers'], 'FR');

  return {
    details: {
      creator,
      runtimeInfo,
      genres,
      synopsis: data.overview || '',
      coverUrl: data.poster_path ? `${TMDB_IMAGE_BASE}/w500${data.poster_path}` : '',
      backdropUrl: data.backdrop_path ? `${TMDB_IMAGE_BASE}/w780${data.backdrop_path}` : '',
      watchProviders,
      progressDefaults
    }
  };
}

// ── AniList GraphQL Search (Anime — No API Key Required) ───────────────────
async function searchAnilist(query) {
  const gql = `
    query ($search: String) {
      Page(page: 1, perPage: 12) {
        media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
          id
          title { romaji english native }
          seasonYear
          startDate { year }
          episodes
          duration
          genres
          averageScore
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
    if (epCount) runtimeParts.push(`${epCount} ép.`);
    if (item.duration) runtimeParts.push(`${item.duration} min`);

    const streamingLinks = (item.externalLinks || [])
      .filter((l) => l.type === 'STREAMING' || /crunchyroll|netflix|adn|amazon|disney|hidive|youtube|prime/i.test(l.site || ''))
      .map((l) => ({ name: l.site, url: l.url }));

    return {
      mediaType: 'anime',
      externalSource: 'anilist',
      externalId: String(item.id),
      title,
      originalTitle,
      creator: studio,
      releaseYear: year,
      coverUrl: item.coverImage?.extraLarge || item.coverImage?.large || '',
      backdropUrl: item.bannerImage || '',
      synopsis: stripHtml(item.description || ''),
      genres: (item.genres || []).slice(0, 6),
      runtimeInfo: runtimeParts.join(' · '),
      communityScore: item.averageScore ? Math.round((item.averageScore / 10) * 10) / 10 : null,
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

async function fetchAnimeTmdbProviders(title, year, tmdbKey) {
  if (!tmdbKey || !title) return null;
  try {
    const data = await tmdbFetch(
      `/search/tv?query=${encodeURIComponent(title)}&language=fr-FR&include_adult=false&page=1`,
      tmdbKey
    );
    const candidates = (data.results || []).filter((r) => (r.genre_ids || []).includes(16));
    const match = candidates.find((r) => year && parseYear(r.first_air_date) === Number(year)) || candidates[0] || data.results?.[0];
    if (!match) return null;
    const provData = await tmdbFetch(`/tv/${match.id}/watch/providers`, tmdbKey);
    const providers = extractTmdbProviders(provData, 'FR');
    return {
      watchProviders: providers,
      frSynopsis: match.overview || ''
    };
  } catch (_) {
    return null;
  }
}

// ── Books Search (Google Books + Open Library Fallback — No API Key Required) ──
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

  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params.toString()}`, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) return [];
  const data = await res.json();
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
      communityScore: info.averageRating ? Math.round(info.averageRating * 20) / 10 : null,
      progressDefaults: pages ? { page: 0, totalPages: pages } : {},
      needsDetails: false
    };
  });
}

async function searchOpenLibrary(query) {
  const res = await fetch(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=10&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.docs || []).map((doc) => {
    const pages = Number(doc.number_of_pages_median) || 0;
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
      communityScore: null,
      progressDefaults: pages ? { page: 0, totalPages: pages } : {},
      needsDetails: false
    };
  });
}

async function searchBooks(query) {
  let results = await searchGoogleBooks(query, 'fr');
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

// ── Games Search (RAWG + Steam Store Fallback) ─────────────────────────────
async function searchSteamGames(query) {
  const res = await fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=french&cc=FR`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).slice(0, 12).map((g) => ({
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
    runtimeInfo: g.metascore ? `Metacritic ${g.metascore}` : '',
    communityScore: g.metascore ? Math.round((Number(g.metascore) / 10) * 10) / 10 : null,
    watchProviders: {
      country: 'FR',
      externalLinks: [{ name: 'Steam', url: `https://store.steampowered.com/app/${g.id}/` }]
    },
    needsDetails: false
  }));
}

async function searchGames(query, rawgKey) {
  if (!rawgKey) {
    const steamResults = await searchSteamGames(query);
    return {
      results: steamResults,
      warning: 'Clé RAWG non configurée : recherche via Steam (catalogue PC). Ajoute une clé gratuite RAWG dans Cloudflare ou les Réglages pour PS5, Switch, Xbox et rétro.'
    };
  }

  const res = await fetch(
    `https://api.rawg.io/api/games?key=${encodeURIComponent(rawgKey)}&search=${encodeURIComponent(query)}&page_size=12`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    const steamFallback = await searchSteamGames(query);
    return {
      results: steamFallback,
      warning: `RAWG indisponible (HTTP ${res.status}), bascule automatique sur Steam.`
    };
  }
  const data = await res.json();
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
      communityScore: g.metacritic ? Math.round((g.metacritic / 10) * 10) / 10 : (g.rating ? Math.round(g.rating * 20) / 10 : null),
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

async function fetchRawgDetails(id, rawgKey) {
  if (!rawgKey) return { details: null };
  const res = await fetch(
    `https://api.rawg.io/api/games/${encodeURIComponent(id)}?key=${encodeURIComponent(rawgKey)}`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) return { details: null };
  const g = await res.json();
  const devs = (g.developers || []).map((d) => d.name).filter(Boolean).slice(0, 2);
  const platforms = (g.parent_platforms || []).map((p) => p.platform?.name).filter(Boolean).slice(0, 4);
  const playtime = Number(g.playtime) || 0;
  const runtimeParts = [];
  if (playtime) runtimeParts.push(`~${playtime} h`);
  if (platforms.length) runtimeParts.push(platforms.join(', '));

  return {
    details: {
      creator: devs.join(', ') || platforms.join(' · '),
      synopsis: stripHtml(g.description_raw || g.description || ''),
      genres: (g.genres || []).map((gn) => gn.name).slice(0, 5),
      runtimeInfo: runtimeParts.join(' · '),
      progressDefaults: playtime ? { hours: 0, totalHours: playtime } : {}
    }
  };
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true }, 200, 0);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const action = url.searchParams.get('action') || 'search';
  const tmdbKey = getTmdbKey(context);
  const rawgKey = getRawgKey(context);

  try {
    if (action === 'config') {
      return jsonResponse({
        ok: true,
        serverKeys: {
          tmdb: Boolean(getServerTmdbKey(context)),
          rawg: Boolean(context.env?.RAWG_API_KEY || context.env?.RAWG_API)
        }
      }, 200, 0);
    }

    if (action === 'details') {
      const type = url.searchParams.get('type') || 'movie';
      const id = url.searchParams.get('id') || '';
      const title = url.searchParams.get('title') || '';
      const year = url.searchParams.get('year') || '';

      if (type === 'movie' || type === 'tv') {
        if (!id) return jsonResponse({ error: 'id requis' }, 400, 0);
        const data = await fetchTmdbDetails(type, id, tmdbKey);
        return jsonResponse({ ok: true, ...data }, 200, 600);
      }

      if (type === 'anime') {
        const extra = await fetchAnimeTmdbProviders(title, year, tmdbKey);
        return jsonResponse({ ok: true, details: extra }, 200, 600);
      }

      if (type === 'game') {
        if (!id) return jsonResponse({ error: 'id requis' }, 400, 0);
        const data = await fetchRawgDetails(id, rawgKey);
        return jsonResponse({ ok: true, ...data }, 200, 600);
      }

      return jsonResponse({ ok: true, details: null }, 200, 60);
    }

    // Default: search
    const type = url.searchParams.get('type') || 'movie';
    const q = (url.searchParams.get('q') || '').trim();
    if (q.length < 2) {
      return jsonResponse({ ok: true, results: [] }, 200, 0);
    }

    if (type === 'movie' || type === 'tv') {
      const data = await searchTmdb(type, q, tmdbKey);
      return jsonResponse({ ok: true, ...data }, 200, 180);
    }
    if (type === 'anime') {
      const data = await searchAnilist(q);
      return jsonResponse({ ok: true, ...data }, 200, 180);
    }
    if (type === 'book') {
      const data = await searchBooks(q);
      return jsonResponse({ ok: true, ...data }, 200, 180);
    }
    if (type === 'game') {
      const data = await searchGames(q, rawgKey);
      return jsonResponse({ ok: true, ...data }, 200, 180);
    }

    return jsonResponse({ error: 'Type de média non supporté.' }, 400, 0);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Erreur lors de la recherche média.'
    }, err.status === 401 ? 401 : 502, 0);
  }
}
