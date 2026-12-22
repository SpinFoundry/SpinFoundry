// Cloudflare Pages Function: /api/steam-import
// Imports owned games (with playtime) and public wishlist from a Steam profile URL, vanity name, or SteamID64.
// Supports optional STEAM_API_KEY (Cloudflare env or X-Steam-Key header) for full official API access,
// plus public no-key fallback via Steam Community XML + IWishlistService.

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Steam-Key',
      'Cache-Control': 'no-store'
    }
  });
}

function cleanApiKey(raw) {
  return String(raw || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

function getSteamKey(context) {
  const headerKey = cleanApiKey(context.request.headers.get('X-Steam-Key'));
  const envKey = cleanApiKey(context.env?.STEAM_API_KEY || context.env?.STEAM_KEY);
  return headerKey || envKey;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseSteamInput(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) return { kind: 'invalid', value: '' };

  // Direct 17-digit SteamID64
  if (/^\d{17}$/.test(input)) {
    return { kind: 'steamid', value: input };
  }

  // Full URL: https://steamcommunity.com/profiles/7656119.../ or /id/vanity/
  const profilesMatch = input.match(/steamcommunity\.com\/profiles\/(\d{17})/i);
  if (profilesMatch) {
    return { kind: 'steamid', value: profilesMatch[1] };
  }

  const vanityMatch = input.match(/steamcommunity\.com\/id\/([^/?#]+)/i);
  if (vanityMatch) {
    return { kind: 'vanity', value: decodeURIComponent(vanityMatch[1]) };
  }

  // Bare vanity username
  if (/^[a-zA-Z0-9_-]{2,64}$/.test(input)) {
    return { kind: 'vanity', value: input };
  }

  return { kind: 'invalid', value: '' };
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

function extractXmlTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeXmlEntities(m[1]) : '';
}

async function resolveSteamId64(parsed, steamKey) {
  if (parsed.kind === 'steamid') return parsed.value;

  // 1. Official API if key available
  if (steamKey) {
    const res = await fetchWithTimeout(
      `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(steamKey)}&vanityurl=${encodeURIComponent(parsed.value)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.response?.success === 1 && data.response.steamid) {
        return data.response.steamid;
      }
    }
  }

  // 2. Public Community XML fallback (no API key required)
  const xmlRes = await fetchWithTimeout(
    `https://steamcommunity.com/id/${encodeURIComponent(parsed.value)}/?xml=1`,
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SpinFoundry/1.0)' } }
  );
  if (xmlRes.ok) {
    const xml = await xmlRes.text();
    const sid = extractXmlTag(xml, 'steamID64');
    if (/^\d{17}$/.test(sid)) return sid;
  }

  return null;
}

async function fetchOwnedGamesViaApi(steamId, steamKey) {
  const res = await fetchWithTimeout(
    `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(steamKey)}&steamid=${encodeURIComponent(steamId)}&include_appinfo=1&include_played_free_games=1`
  );
  if (!res.ok) {
    let detail = `Steam API HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403) {
      const looksHex32 = /^[a-fA-F0-9]{32}$/.test(steamKey);
      detail = looksHex32
        ? `Steam API HTTP ${res.status} : clé rejetée par Steam (vérifie qu'elle n'est pas révoquée sur steamcommunity.com/dev/apikey et que « Détails des jeux » est Public).`
        : `Steam API HTTP ${res.status} : format de STEAM_API_KEY invalide (reçu ${steamKey.length} caractères ; une clé Web API Steam fait exactement 32 caractères hexadécimaux, sans guillemets ni espace).`;
    }
    return { ok: false, games: [], status: res.status, error: detail };
  }
  const data = await res.json();
  const list = data?.response?.games;
  if (!Array.isArray(list)) {
    return { ok: false, games: [], error: 'Liste de jeux inaccessible (vérifie que "Détails des jeux" est en Public sur Steam).' };
  }
  const games = list.map((g) => ({
    appId: String(g.appid),
    title: g.name || `Steam App ${g.appid}`,
    playtimeHours: Math.round(((Number(g.playtime_forever) || 0) / 60) * 10) / 10,
    lastPlayedUnix: Number(g.rtime_last_played) || 0,
    coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.appid}/library_600x900.jpg`,
    backdropUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg`,
    sourceList: 'owned'
  }));
  return { ok: true, games };
}

async function fetchOwnedGamesViaXml(steamId) {
  const res = await fetchWithTimeout(
    `https://steamcommunity.com/profiles/${encodeURIComponent(steamId)}/games/?tab=all&xml=1`,
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SpinFoundry/1.0)' } }
  );
  if (!res.ok) return { ok: false, games: [] };
  const xml = await res.text();
  if (!/<games>/i.test(xml)) {
    return { ok: false, games: [] };
  }

  const games = [];
  const blocks = xml.match(/<game>[\s\S]*?<\/game>/gi) || [];
  for (const block of blocks) {
    const appId = extractXmlTag(block, 'appID');
    const name = extractXmlTag(block, 'name');
    if (!appId || !name) continue;
    const hoursRaw = extractXmlTag(block, 'hoursOnRecord').replace(/,/g, '');
    const playtimeHours = Math.round((parseFloat(hoursRaw) || 0) * 10) / 10;
    games.push({
      appId,
      title: name,
      playtimeHours,
      lastPlayedUnix: 0,
      coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
      backdropUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
      sourceList: 'owned'
    });
  }
  return { ok: games.length > 0, games };
}

async function fetchWishlistIds(steamId) {
  // New official Steam Wishlist endpoint (works without API key for public wishlists)
  const res = await fetchWithTimeout(
    `https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${encodeURIComponent(steamId)}`
  );
  if (res.ok) {
    const data = await res.json();
    const items = data?.response?.items;
    if (Array.isArray(items) && items.length > 0) {
      return items
        .slice(0, 300)
        .map((it) => String(it.appid))
        .filter(Boolean);
    }
  }

  // Legacy wishlistdata fallback
  const legacyRes = await fetchWithTimeout(
    `https://store.steampowered.com/wishlist/profiles/${encodeURIComponent(steamId)}/wishlistdata/?p=0`,
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SpinFoundry/1.0)' } }
  );
  if (legacyRes.ok) {
    try {
      const legacy = await legacyRes.json();
      if (legacy && typeof legacy === 'object' && legacy.success !== 2) {
        return Object.keys(legacy).slice(0, 300).filter((k) => /^\d+$/.test(k));
      }
    } catch (_) {}
  }

  return [];
}

async function hydrateWishlistTitles(appIds) {
  if (!appIds.length) return [];
  const results = [];
  // Fetch in small batches to avoid hammering Steam store API & stay fast in Workers
  const limited = appIds.slice(0, 60);
  const batchSize = 8;
  for (let i = 0; i < limited.length; i += batchSize) {
    const chunk = limited.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      chunk.map(async (appId) => {
        const res = await fetchWithTimeout(
          `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&l=french&filters=basic,metacritic,genres,developers,release_date`,
          {},
          5000
        );
        if (!res.ok) return null;
        const json = await res.json();
        const entry = json?.[appId];
        if (!entry?.success || !entry.data?.name) return null;
        const d = entry.data;
        const yearMatch = String(d.release_date?.date || '').match(/\b(19|20)\d{2}\b/);
        return {
          appId,
          title: d.name,
          playtimeHours: 0,
          creator: (d.developers || []).slice(0, 2).join(', '),
          releaseYear: yearMatch ? parseInt(yearMatch[0], 10) : null,
          genres: (d.genres || []).map((g) => g.description).slice(0, 4),
          metacritic: Number(d.metacritic?.score) || null,
          coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
          backdropUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
          sourceList: 'wishlist'
        };
      })
    );
    for (const s of settled) {
      if (s.status === 'fulfilled' && s.value) results.push(s.value);
    }
  }
  return results;
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const action = url.searchParams.get('action') || 'import';
  const steamKey = getSteamKey(context);

  if (action === 'config') {
    return jsonResponse({
      ok: true,
      hasSteamKey: Boolean(context.env?.STEAM_API_KEY || context.env?.STEAM_KEY)
    });
  }

  const profileParam = url.searchParams.get('profile') || '';
  const includeOwned = url.searchParams.get('owned') !== '0';
  const includeWishlist = url.searchParams.get('wishlist') !== '0';

  const parsed = parseSteamInput(profileParam);
  if (parsed.kind === 'invalid') {
    return jsonResponse({
      ok: false,
      error: 'URL ou identifiant Steam invalide. Exemple : https://steamcommunity.com/id/tonpseudo ou ton SteamID64.'
    }, 400);
  }

  try {
    const steamId = await resolveSteamId64(parsed, steamKey);
    if (!steamId) {
      return jsonResponse({
        ok: false,
        error: 'Impossible de résoudre ce profil Steam. Vérifie l\'URL (ou indique ton SteamID64 à 17 chiffres).'
      }, 404);
    }

    let ownedGames = [];
    let wishlistGames = [];
    const warnings = [];

    if (includeOwned) {
      if (steamKey) {
        const apiRes = await fetchOwnedGamesViaApi(steamId, steamKey);
        if (apiRes.ok) {
          ownedGames = apiRes.games;
        } else {
          // Try public XML fallback even if API key failed (e.g. invalid/revoked key)
          const xmlFallback = await fetchOwnedGamesViaXml(steamId);
          if (xmlFallback.ok) {
            ownedGames = xmlFallback.games;
            warnings.push(`${apiRes.error} (bascule réussie sur le flux XML public)`);
          } else {
            warnings.push(apiRes.error || 'Bibliothèque Steam non accessible.');
          }
        }
      } else {
        const xmlRes = await fetchOwnedGamesViaXml(steamId);
        if (xmlRes.ok) {
          ownedGames = xmlRes.games;
        } else {
          warnings.push('Jeux possédés non accessibles sans clé API Steam (Steam masque souvent le flux XML public). Ajoute une clé gratuite STEAM_API_KEY dans Cloudflare ou les Réglages, et assure-toi que « Détails des jeux » est Public.');
        }
      }
    }

    if (includeWishlist) {
      const ids = await fetchWishlistIds(steamId);
      if (ids.length > 0) {
        wishlistGames = await hydrateWishlistTitles(ids);
        if (ids.length > 60) {
          warnings.push(`Wishlist limitée aux 60 premiers titres sur ${ids.length} pour éviter un timeout Cloudflare.`);
        }
      } else if (!includeOwned || ownedGames.length === 0) {
        warnings.push('Wishlist vide ou privée sur ce compte Steam.');
      }
    }

    if (ownedGames.length === 0 && wishlistGames.length === 0) {
      return jsonResponse({
        ok: false,
        steamId,
        error: warnings[0] || 'Aucun jeu public trouvé sur ce profil Steam.',
        warnings,
        needsKey: !steamKey
      }, 403);
    }

    return jsonResponse({
      ok: true,
      steamId,
      ownedCount: ownedGames.length,
      wishlistCount: wishlistGames.length,
      games: [...ownedGames, ...wishlistGames],
      warnings
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Erreur lors de la communication avec Steam.'
    }, 502);
  }
}
