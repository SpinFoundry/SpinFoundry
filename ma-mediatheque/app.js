/* ═══════════════════════════════════════════════════════════════
   MyMediaShelf — Client Application (Vanilla ES6, Zero Runtime)
   Sync: Cloudflare D1 + Shared PIN + LocalStorage instant cache
   APIs: /api/media & /api/media-search (TMDB, AniList, Books, RAWG)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const STORAGE_KEY = 'spinfoundry_ma_mediatheque_v1';

  const MEDIA_TYPES = {
    movie: { label: 'Movie', plural: 'Movies', icon: '🎬', short: 'Movie' },
    tv: { label: 'Series', plural: 'Series', icon: '📺', short: 'Series' },
    anime: { label: 'Anime', plural: 'Anime', icon: '⛩️', short: 'Anime' },
    book: { label: 'Book', plural: 'Books', icon: '📚', short: 'Book' },
    game: { label: 'Game', plural: 'Games', icon: '🎮', short: 'Game' }
  };

  const STATUS_META = {
    wishlist: { label: 'Backlog', short: 'Backlog', cls: 'mm-status-wishlist' },
    in_progress: { label: 'In Progress', short: 'In Progress', cls: 'mm-status-in_progress' },
    completed: { label: 'Completed', short: 'Done', cls: 'mm-status-completed' },
    dropped: { label: 'Paused / Dropped', short: 'Paused', cls: 'mm-status-dropped' }
  };

  const FR_SUBSCRIPTIONS = [
    { id: 'netflix', label: 'Netflix', aliases: ['netflix'] },
    { id: 'prime', label: 'Prime Video', aliases: ['amazon prime', 'prime video', 'amazon video'] },
    { id: 'disney', label: 'Disney+', aliases: ['disney plus', 'disney+'] },
    { id: 'canal', label: 'Canal+', aliases: ['canal+', 'canal plus', 'mycanal', 'canalplus'] },
    { id: 'max', label: 'Max', aliases: ['max', 'hbo max'] },
    { id: 'apple', label: 'Apple TV+', aliases: ['apple tv+', 'apple tv plus'] },
    { id: 'crunchyroll', label: 'Crunchyroll', aliases: ['crunchyroll'] },
    { id: 'adn', label: 'ADN', aliases: ['animation digital network', 'adn'] },
    { id: 'paramount', label: 'Paramount+', aliases: ['paramount+', 'paramount plus'] },
    { id: 'arte', label: 'Arte', aliases: ['arte'] },
    { id: 'francetv', label: 'France TV', aliases: ['france tv', 'france.tv'] },
    { id: 'ocs', label: 'OCS', aliases: ['ocs'] },
    { id: 'mubi', label: 'MUBI', aliases: ['mubi'] },
    { id: 'gamepass', label: 'Xbox Game Pass', aliases: ['game pass', 'xbox'] },
    { id: 'psplus', label: 'PlayStation Plus', aliases: ['playstation', 'ps plus'] }
  ];

  const DEFAULT_SETTINGS = {
    subscriptions: ['netflix', 'prime', 'crunchyroll'],
    customShortcuts: [],
    tmdbKeyOverride: '',
    rawgKeyOverride: '',
    omdbKeyOverride: '',
    steamProfileUrl: '',
    steamKeyOverride: '',
    deepseekKeyOverride: ''
  };

  const state = {
    items: [],
    logs: [],
    settings: { ...DEFAULT_SETTINGS },
    userId: 'usr_perso',
    pinHash: '',
    pendingSync: false,
    syncStatus: 'local', // local | syncing | synced | locked
    serverKeys: { tmdb: false, rawg: false, omdb: false, steam: false, deepseek: false },
    activeTab: 'library',
    viewMode: 'grid', // grid | list
    filters: {
      type: 'all',
      status: 'all',
      search: '',
      subsOnly: false,
      favsOnly: false,
      tag: '',
      sort: 'updated_desc'
    },
    diaryFilter: { year: 'all', type: 'all' },
    statsYear: 'all',
    picker: {
      type: 'all',
      status: 'wishlist',
      tag: '',
      subsOnly: false,
      duel: null // { queue, currentA, currentB, round, totalDuels }
    },
    ai: {
      mode: 'discover', // discover | backlog
      mediaType: 'all',
      mood: '',
      loading: false,
      summary: '',
      recommendations: [],
      error: '',
      ratingIdx: null,
      draftRating: null,
      draftFav: false
    },
    rate: {
      scope: 'active_and_done', // active_and_done | completed | in_progress | all
      type: 'all',
      currentId: null,
      draftStatus: 'completed',
      draftRating: null,
      draftFavorite: false,
      draftReview: '',
      skippedIds: [],
      historyIds: [],
      sessionRatedCount: 0
    },
    addModal: {
      mode: 'search', // search | manual
      type: 'movie',
      results: [],
      loading: false
    },
    detail: {
      itemId: null,
      draft: null
    },
    deferredPwaPrompt: null
  };

  // ── Utilities ────────────────────────────────────────────────
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s)) {
      return s;
    }
    return '';
  }

  function todayYmd() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function generateId(prefix = 'med') {
    if (window.crypto && crypto.randomUUID) {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('mmToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  async function copyToClipboard(text, successMsg = 'Copied to clipboard!') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(successMsg);
    }
  }

  async function hashPin(pin) {
    const raw = 'mpr_pin_v1:' + String(pin || '').trim();
    const data = new TextEncoder().encode(raw);
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return '';
  }

  function getAuthHeaders(extra = {}) {
    const headers = { ...extra };
    if (state.userId) headers['X-User-Id'] = state.userId;
    if (state.pinHash) headers['X-Household-Pin'] = state.pinHash;
    return headers;
  }

  function getSearchHeaders() {
    const headers = {};
    if (state.settings.tmdbKeyOverride) headers['X-TMDB-Key'] = state.settings.tmdbKeyOverride.trim();
    if (state.settings.rawgKeyOverride) headers['X-RAWG-Key'] = state.settings.rawgKeyOverride.trim();
    if (state.settings.omdbKeyOverride) headers['X-OMDB-Key'] = state.settings.omdbKeyOverride.trim();
    return headers;
  }

  // ── Persistence (localStorage) ───────────────────────────────
  function saveLocalState() {
    try {
      const payload = {
        items: state.items,
        logs: state.logs,
        settings: state.settings,
        userId: state.userId,
        pinHash: state.pinHash,
        viewMode: state.viewMode,
        pendingSync: Boolean(state.pendingSync)
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      showToast('Warning: browser localStorage is full — please push to Cloudflare D1.');
      return false;
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.items)) state.items = parsed.items;
      if (Array.isArray(parsed.logs)) state.logs = parsed.logs;
      if (parsed.pendingSync) state.pendingSync = true;
      if (parsed.settings && typeof parsed.settings === 'object') {
        state.settings = {
          ...DEFAULT_SETTINGS,
          ...parsed.settings,
          subscriptions: Array.isArray(parsed.settings.subscriptions)
            ? parsed.settings.subscriptions
            : DEFAULT_SETTINGS.subscriptions,
          customShortcuts: Array.isArray(parsed.settings.customShortcuts)
            ? parsed.settings.customShortcuts
            : []
        };
      }
      if (parsed.userId) state.userId = String(parsed.userId);
      if (parsed.pinHash) state.pinHash = String(parsed.pinHash);
      if (parsed.viewMode === 'list' || parsed.viewMode === 'grid') state.viewMode = parsed.viewMode;
    } catch (_) {
      // Ignore corrupt cache
    }
  }

  // ── Sync Status UI ───────────────────────────────────────────
  function setSyncStatus(status, labelOverride = null) {
    state.syncStatus = status;
    const dot = $('syncDot');
    const lbl = $('syncLabel');
    const badge = $('settingsSyncBadge');
    const labels = {
      local: 'Local',
      syncing: 'Syncing…',
      synced: 'D1 Sync',
      locked: 'PIN required'
    };
    const text = labelOverride || labels[status] || 'Local';
    if (dot) dot.className = `mm-sync-dot ${status}`;
    if (lbl) lbl.textContent = text;
    if (badge) {
      badge.textContent = `${text} (${state.userId})`;
      badge.style.color = status === 'synced' ? 'var(--mm-accent)' : status === 'locked' ? 'var(--mm-amber)' : 'var(--mm-muted)';
    }
  }

  // ── Cloudflare D1 Sync API ───────────────────────────────────
  async function syncPullFromCloud(silent = true) {
    setSyncStatus('syncing');
    try {
      const allCloudItems = [];
      let cloudLogs = [];
      let cloudSettings = {};
      let offset = 0;
      const pageLimit = 5000;
      let hasMore = true;

      while (hasMore) {
        const res = await fetch(`/api/media?limit=${pageLimit}&offset=${offset}&_t=${Date.now()}`, {
          headers: getAuthHeaders(),
          cache: 'no-store'
        });
        if (res.status === 401) {
          setSyncStatus('locked');
          if (!silent) {
            showToast('PIN code required for this D1 database.');
            openSettingsModal();
          }
          return false;
        }
        if (!res.ok) {
          setSyncStatus('local');
          if (!silent) showToast(`Local mode (D1 HTTP ${res.status}).`);
          return false;
        }
        const data = await res.json();
        if (!data.ok) {
          setSyncStatus('local');
          return false;
        }
        const batch = Array.isArray(data.items) ? data.items : [];
        allCloudItems.push(...batch);
        if (offset === 0) {
          cloudLogs = Array.isArray(data.logs) ? data.logs : [];
          cloudSettings = data.settings && typeof data.settings === 'object' ? data.settings : {};
        }
        hasMore = Boolean(data.hasMore) && batch.length > 0;
        offset += batch.length;
      }

      // Preserve local items if cloud is empty
      if (allCloudItems.length === 0 && state.items.length > 0) {
        state.pendingSync = true;
        saveLocalState();
        setSyncStatus('synced', 'D1 ready');
        if (!silent) showToast('Connected to D1 (empty DB — click "Push local DB → D1").');
        return true;
      }

      // If previous sync failed/was interrupted, merge instead of wiping local-only items!
      if (state.pendingSync && state.items.length > 0) {
        const byId = new Map(allCloudItems.map((it) => [it.id, it]));
        let localOnlyCount = 0;
        for (const loc of state.items) {
          if (!loc || !loc.id) continue;
          const cld = byId.get(loc.id);
          if (!cld) {
            byId.set(loc.id, loc);
            localOnlyCount++;
          } else if (String(loc.updatedAt || '') > String(cld.updatedAt || '')) {
            byId.set(loc.id, loc);
          }
        }
        state.items = Array.from(byId.values());

        const logById = new Map(cloudLogs.map((l) => [l.id, l]));
        for (const locLog of state.logs) {
          if (locLog && locLog.id && !logById.has(locLog.id)) {
            logById.set(locLog.id, locLog);
          }
        }
        state.logs = Array.from(logById.values());

        if (localOnlyCount > 0) {
          showToast(`${localOnlyCount} unsynced local item${localOnlyCount > 1 ? 's' : ''} kept — open Settings → “Push local DB → D1”.`);
        } else {
          state.pendingSync = false;
        }
      } else {
        state.items = allCloudItems;
        state.logs = cloudLogs;
        state.pendingSync = false;
      }

      if (cloudSettings && Object.keys(cloudSettings).length > 0) {
        state.settings = {
          ...DEFAULT_SETTINGS,
          ...state.settings,
          ...cloudSettings,
          // Preserve local API key overrides if cloud doesn't store them
          tmdbKeyOverride: cloudSettings.tmdbKeyOverride ?? state.settings.tmdbKeyOverride ?? '',
          rawgKeyOverride: cloudSettings.rawgKeyOverride ?? state.settings.rawgKeyOverride ?? '',
          omdbKeyOverride: cloudSettings.omdbKeyOverride ?? state.settings.omdbKeyOverride ?? '',
          steamProfileUrl: cloudSettings.steamProfileUrl ?? state.settings.steamProfileUrl ?? '',
          steamKeyOverride: cloudSettings.steamKeyOverride ?? state.settings.steamKeyOverride ?? '',
          deepseekKeyOverride: cloudSettings.deepseekKeyOverride ?? state.settings.deepseekKeyOverride ?? ''
        };
      }
      saveLocalState();
      setSyncStatus(state.pendingSync ? 'local' : 'synced', state.pendingSync ? 'Unsynced' : null);
      renderAll();
      if (!silent) showToast(`Synced (${state.items.length} items)`);
      return true;
    } catch (_) {
      setSyncStatus('local');
      if (!silent) showToast('Offline / local mode.');
    }
    return false;
  }

  async function syncPostAction(payload) {
    if (state.syncStatus === 'locked') {
      state.pendingSync = true;
      saveLocalState();
      return { ok: false, error: 'PIN required to sync with D1.' };
    }
    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      if (res.status === 401) {
        state.pendingSync = true;
        saveLocalState();
        setSyncStatus('locked');
        showToast('PIN required to sync with D1.');
        return { ok: false, error: 'PIN required (HTTP 401).' };
      }
      let data = null;
      try { data = await res.json(); } catch (_) {}
      if (res.ok && data?.ok !== false) {
        setSyncStatus('synced');
        return data || { ok: true };
      }
      state.pendingSync = true;
      saveLocalState();
      const errMsg = data?.error || `D1 HTTP ${res.status}`;
      setSyncStatus('local', 'Sync error');
      return { ok: false, status: res.status, error: errMsg };
    } catch (err) {
      state.pendingSync = true;
      saveLocalState();
      setSyncStatus('local', 'Unsynced');
      return { ok: false, error: err.message || 'Network error' };
    }
  }

  async function syncBulkImport(items, logs = [], settings = null, onProgress = null) {
    if (state.syncStatus === 'locked') {
      state.pendingSync = true;
      saveLocalState();
      return { ok: false, savedItems: 0, savedLogs: 0, error: 'PIN required to sync with D1.' };
    }

    const ITEM_CHUNK = 50;
    const LOG_CHUNK = 100;
    const itemList = Array.isArray(items) ? items : [];
    const logList = Array.isArray(logs) ? logs : [];
    const globalRemap = {};
    let savedItems = 0;
    let savedLogs = 0;

    try {
      for (let i = 0; i < itemList.length; i += ITEM_CHUNK) {
        const chunk = itemList.slice(i, i + ITEM_CHUNK);
        if (onProgress) onProgress(`Syncing D1… ${savedItems}/${itemList.length} items`);
        const res = await syncPostAction({
          action: 'bulk_import',
          items: chunk
        });
        if (!res || !res.ok) {
          state.pendingSync = true;
          saveLocalState();
          return {
            ok: false,
            savedItems,
            savedLogs,
            error: res?.error || `Failed at item ${i + 1}`
          };
        }
        if (res.idRemap && typeof res.idRemap === 'object') {
          Object.assign(globalRemap, res.idRemap);
        }
        savedItems += Number(res.savedItems ?? res.importedItems ?? chunk.length);
      }

      // Apply any remapped IDs (from cross-user PK collision resolution) locally and on pending logs
      if (Object.keys(globalRemap).length > 0) {
        for (const it of state.items) {
          if (globalRemap[it.id]) it.id = globalRemap[it.id];
        }
        for (const l of state.logs) {
          if (globalRemap[l.mediaId]) l.mediaId = globalRemap[l.mediaId];
        }
        for (const l of logList) {
          if (globalRemap[l.mediaId]) l.mediaId = globalRemap[l.mediaId];
        }
      }

      for (let i = 0; i < logList.length; i += LOG_CHUNK) {
        const chunk = logList.slice(i, i + LOG_CHUNK);
        const res = await syncPostAction({
          action: 'bulk_import',
          logs: chunk
        });
        if (!res || !res.ok) {
          state.pendingSync = true;
          saveLocalState();
          return {
            ok: false,
            savedItems,
            savedLogs,
            error: res?.error || `Failed at log ${i + 1}`
          };
        }
        savedLogs += Number(res.savedLogs ?? res.importedLogs ?? chunk.length);
      }

      if (settings) {
        const res = await syncPostAction({ action: 'save_settings', settings });
        if (!res || !res.ok) {
          state.pendingSync = true;
          saveLocalState();
          return {
            ok: false,
            savedItems,
            savedLogs,
            error: res?.error || 'Failed saving settings to D1.'
          };
        }
      }

      state.pendingSync = false;
      saveLocalState();
      setSyncStatus('synced');
      return { ok: true, savedItems, savedLogs };
    } catch (err) {
      state.pendingSync = true;
      saveLocalState();
      return { ok: false, savedItems, savedLogs, error: err.message || 'Sync error' };
    }
  }

  async function checkServerApiConfig() {
    try {
      const [searchRes, recRes] = await Promise.allSettled([
        fetch('/api/media-search?action=config'),
        fetch('/api/media-recommend?action=config')
      ]);
      if (searchRes.status === 'fulfilled' && searchRes.value.ok) {
        const data = await searchRes.value.json();
        if (data.ok && data.serverKeys) {
          state.serverKeys = { ...state.serverKeys, ...data.serverKeys };
        }
      }
      if (recRes.status === 'fulfilled' && recRes.value.ok) {
        const recData = await recRes.value.json();
        if (recData.ok) {
          state.serverKeys.deepseek = Boolean(recData.hasDeepSeekKey);
          state.serverKeys.steam = Boolean(recData.hasSteamKey);
        }
      }
      updateApiConfigDisplay();
    } catch (_) {}
  }

  function updateApiConfigDisplay() {
    const el = $('apiKeyServerStatus');
    if (!el) return;
    const tmdbReady = state.serverKeys.tmdb || Boolean(state.settings.tmdbKeyOverride);
    const rawgReady = state.serverKeys.rawg || Boolean(state.settings.rawgKeyOverride);
    const omdbReady = state.serverKeys.omdb || Boolean(state.settings.omdbKeyOverride);
    const steamReady = state.serverKeys.steam || Boolean(state.settings.steamKeyOverride);
    const aiReady = state.serverKeys.deepseek || Boolean(state.settings.deepseekKeyOverride);
    el.innerHTML = [
      `<span style="margin-right:0.75rem;">TMDB: <strong style="color:${tmdbReady ? 'var(--mm-accent)' : 'var(--mm-amber)'};">${state.serverKeys.tmdb ? 'Cloudflare ✓' : tmdbReady ? 'Custom key ✓' : 'Missing'}</strong></span>`,
      `<span style="margin-right:0.75rem;">Steam: <strong style="color:${steamReady ? 'var(--mm-accent)' : 'var(--mm-muted)'};">${state.serverKeys.steam ? 'Cloudflare ✓' : steamReady ? 'Custom key ✓' : 'XML fallback'}</strong></span>`,
      `<span style="margin-right:0.75rem;">DeepSeek AI: <strong style="color:${aiReady ? 'var(--mm-accent)' : 'var(--mm-amber)'};">${state.serverKeys.deepseek ? 'Cloudflare ✓' : aiReady ? 'Custom key ✓' : 'Missing'}</strong></span>`,
      `<span style="margin-right:0.75rem;">OMDb: <strong style="color:${omdbReady ? 'var(--mm-accent)' : 'var(--mm-muted)'};">${state.serverKeys.omdb ? 'Cloudflare ✓' : omdbReady ? 'Custom key ✓' : 'Optional'}</strong></span>`,
      `<span>RAWG: <strong style="color:${rawgReady ? 'var(--mm-accent)' : 'var(--mm-muted)'};">${state.serverKeys.rawg ? 'Cloudflare ✓' : rawgReady ? 'Custom key ✓' : 'Steam fallback'}</strong></span>`
    ].join('');
  }

  // ── Community Ratings & Global Average Helpers ───────────────
  function formatVotes(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num <= 0) return '';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return String(Math.round(num));
  }

  function scoreTierClass(score10) {
    const s = Number(score10);
    if (!Number.isFinite(s) || s <= 0) return '';
    if (s >= 7.5) return 'mm-score-high';
    if (s >= 5.5) return 'mm-score-mid';
    return 'mm-score-low';
  }

  function mergeRatingsPayload(existing, incoming) {
    const bySource = new Map();
    const ingest = (arr) => {
      for (const s of (arr || [])) {
        if (!s || !s.source) continue;
        const sc = Number(s.score10);
        if (!Number.isFinite(sc) || sc <= 0) continue;
        bySource.set(String(s.source).toLowerCase(), {
          source: String(s.source),
          score10: Math.round(sc * 10) / 10,
          display: s.display || `${(Math.round(sc * 10) / 10).toFixed(1)}/10`,
          votes: Number(s.votes) > 0 ? Math.round(Number(s.votes)) : null,
          url: safeUrl(s.url || '')
        });
      }
    };
    ingest(existing?.sources);
    ingest(incoming?.sources);
    const sources = Array.from(bySource.values());
    const globalAverage10 = sources.length > 0
      ? Math.round((sources.reduce((sum, s) => sum + s.score10, 0) / sources.length) * 10) / 10
      : null;
    return {
      sources,
      globalAverage10,
      updatedAt: new Date().toISOString()
    };
  }

  function getGlobalRatingInfo(item) {
    const r = item?.ratings || {};
    const sources = Array.isArray(r.sources) ? r.sources : [];
    let avg = Number(r.globalAverage10);
    if ((!Number.isFinite(avg) || avg <= 0) && sources.length > 0) {
      avg = Math.round((sources.reduce((sum, s) => sum + (Number(s.score10) || 0), 0) / sources.length) * 10) / 10;
    }
    if (!Number.isFinite(avg) || avg <= 0) return null;
    return {
      avg,
      count: sources.length || 1,
      tier: scoreTierClass(avg)
    };
  }

  // ── Subscription Matching Helpers ────────────────────────────
  function normalizeProviderName(name) {
    return String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function getActiveSubAliases() {
    const activeIds = new Set(state.settings.subscriptions || []);
    const aliases = [];
    for (const sub of FR_SUBSCRIPTIONS) {
      if (activeIds.has(sub.id)) {
        aliases.push(...sub.aliases);
      }
    }
    return aliases;
  }

  function isProviderSubscribed(providerName, aliases = null) {
    const norm = normalizeProviderName(providerName);
    if (!norm) return false;
    const list = aliases || getActiveSubAliases();
    return list.some((alias) => norm.includes(alias) || alias.includes(norm));
  }

  function getMatchingUserProviders(item) {
    const aliases = getActiveSubAliases();
    if (!aliases.length) return [];
    const wp = item.watchProviders || {};
    const flat = [...(wp.flatrate || []), ...(wp.free || [])];
    const matches = [];
    const seen = new Set();

    for (const p of flat) {
      if (isProviderSubscribed(p.name, aliases) && !seen.has(normalizeProviderName(p.name))) {
        seen.add(normalizeProviderName(p.name));
        matches.push(p);
      }
    }

    for (const link of (wp.externalLinks || [])) {
      if (isProviderSubscribed(link.name, aliases) && !seen.has(normalizeProviderName(link.name))) {
        seen.add(normalizeProviderName(link.name));
        matches.push({ name: link.name, logo: '', url: link.url });
      }
    }
    return matches;
  }

  // ── Progress Formatting ──────────────────────────────────────
  function getProgressSummary(item) {
    const p = item.progress || {};
    if (item.mediaType === 'tv' || item.mediaType === 'anime') {
      const s = Number(p.season) || 1;
      const e = Number(p.episode) || 0;
      const tot = Number(p.totalEpisodes) || 0;
      if (e > 0 || tot > 0) {
        const prefix = item.mediaType === 'tv' ? `S${String(s).padStart(2, '0')} · ` : '';
        const text = `${prefix}Ep. ${e}${tot ? '/' + tot : ''}`;
        const pct = tot > 0 ? Math.min(100, Math.round((e / tot) * 100)) : 0;
        return { text, pct };
      }
    } else if (item.mediaType === 'book') {
      const page = Number(p.page) || 0;
      const tot = Number(p.totalPages) || 0;
      if (page > 0 || tot > 0) {
        const pct = tot > 0 ? Math.min(100, Math.round((page / tot) * 100)) : 0;
        return { text: `p. ${page}${tot ? '/' + tot : ''}${pct ? ' (' + pct + '%)' : ''}`, pct };
      }
    } else if (item.mediaType === 'game') {
      const h = Number(p.hours) || 0;
      const tot = Number(p.totalHours) || 0;
      if (h > 0 || tot > 0) {
        const pct = tot > 0 ? Math.min(100, Math.round((h / tot) * 100)) : 0;
        return { text: `${h}h${tot ? ' / ~' + tot + 'h' : ''}`, pct };
      }
    }
    return null;
  }

  // ── Star Rendering ───────────────────────────────────────────
  function renderStarsText(rating) {
    if (!rating) return '';
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    return '★'.repeat(full) + (half ? '½' : '');
  }

  function renderHalfStarSvg(fillState, uid) {
    // fillState: 'full' | 'half' | 'empty'
    const starPath = 'M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z';
    if (fillState === 'full') {
      return `<svg viewBox="0 0 24 24"><path d="${starPath}" fill="var(--mm-accent)"/></svg>`;
    }
    if (fillState === 'half') {
      return `<svg viewBox="0 0 24 24">
        <defs><linearGradient id="hg_${uid}"><stop offset="50%" stop-color="var(--mm-accent)"/><stop offset="50%" stop-color="#35404d"/></linearGradient></defs>
        <path d="${starPath}" fill="url(#hg_${uid})"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 24 24"><path d="${starPath}" fill="#35404d"/></svg>`;
  }

  // ── Contextual Quick Links ───────────────────────────────────
  function getContextualLinks(item) {
    const q = encodeURIComponent(item.title || '');
    const links = [];
    if (item.mediaType === 'movie' || item.mediaType === 'tv') {
      links.push({ label: 'JustWatch FR', url: `https://www.justwatch.com/fr/recherche?q=${q}` });
      links.push({ label: 'AlloCiné', url: `https://www.allocine.fr/rechercher/?q=${q}` });
      links.push({ label: 'SensCritique', url: `https://www.senscritique.com/search?query=${q}` });
      if (item.mediaType === 'movie') {
        links.push({ label: 'Letterboxd', url: `https://letterboxd.com/search/${q}/` });
      }
    } else if (item.mediaType === 'anime') {
      links.push({ label: 'JustWatch FR', url: `https://www.justwatch.com/fr/recherche?q=${q}` });
      links.push({ label: 'AniList', url: item.externalSource === 'anilist' && item.externalId ? `https://anilist.co/anime/${encodeURIComponent(item.externalId)}` : `https://anilist.co/search/anime?search=${q}` });
      links.push({ label: 'Crunchyroll', url: `https://www.crunchyroll.com/fr/search?q=${q}` });
      links.push({ label: 'ADN', url: `https://animationdigitalnetwork.com/recherche?q=${q}` });
      links.push({ label: 'SensCritique', url: `https://www.senscritique.com/search?query=${q}` });
    } else if (item.mediaType === 'book') {
      links.push({ label: 'Babelio', url: `https://www.babelio.com/recherche.php?Recherche=${q}` });
      links.push({ label: 'Place des Libraires', url: `https://www.placedeslibraires.fr/listeliv.php?mots_recherche=${q}` });
      links.push({ label: 'SensCritique', url: `https://www.senscritique.com/search?query=${q}` });
      links.push({ label: 'Goodreads', url: `https://www.goodreads.com/search?q=${q}` });
    } else if (item.mediaType === 'game') {
      links.push({ label: 'Steam', url: `https://store.steampowered.com/search/?term=${q}` });
      links.push({ label: 'Deku Deals', url: `https://www.dekudeals.com/search?q=${q}` });
      links.push({ label: 'IsThereAnyDeal', url: `https://isthereanydeal.com/search/?q=${q}` });
      links.push({ label: 'HowLongToBeat', url: `https://howlongtobeat.com/?q=${q}` });
      links.push({ label: 'SensCritique', url: `https://www.senscritique.com/search?query=${q}` });
    }

    // User custom shortcuts
    for (const sc of (state.settings.customShortcuts || [])) {
      if (!sc || !sc.label || !sc.url) continue;
      if (sc.type && sc.type !== 'all' && sc.type !== item.mediaType) continue;
      const finalUrl = sc.url.includes('{title}')
        ? sc.url.replace(/\{title\}/g, q)
        : sc.url + q;
      if (safeUrl(finalUrl)) {
        links.push({ label: sc.label, url: finalUrl, custom: true });
      }
    }
    return links;
  }

  // ── Library Filtering & Sorting ──────────────────────────────
  function getAllTags() {
    const map = new Map();
    for (const item of state.items) {
      for (const tag of (item.tags || [])) {
        const key = tag.toLowerCase();
        if (!map.has(key)) map.set(key, tag);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'en'));
  }

  function getFilteredItems() {
    const f = state.filters;
    const q = f.search.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      if (f.type !== 'all' && item.mediaType !== f.type) return false;
      if (f.status !== 'all' && item.status !== f.status) return false;
      if (f.favsOnly && !item.isFavorite) return false;
      if (f.tag && !(item.tags || []).some((t) => t.toLowerCase() === f.tag.toLowerCase())) return false;
      if (f.subsOnly && getMatchingUserProviders(item).length === 0) return false;

      if (q) {
        const hay = [
          item.title,
          item.originalTitle,
          item.creator,
          (item.tags || []).join(' '),
          (item.genres || []).join(' '),
          item.review
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (f.sort) {
        case 'created_desc':
          return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        case 'rating_desc':
          return (Number(b.rating) || 0) - (Number(a.rating) || 0) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        case 'global_rating_desc':
          return (getGlobalRatingInfo(b)?.avg || 0) - (getGlobalRatingInfo(a)?.avg || 0) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        case 'finished_desc':
          return String(b.finishedAt || '').localeCompare(String(a.finishedAt || ''));
        case 'year_desc':
          return (Number(b.releaseYear) || 0) - (Number(a.releaseYear) || 0);
        case 'title_asc':
          return String(a.title || '').localeCompare(String(b.title || ''), 'en');
        case 'updated_desc':
        default:
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      }
    });

    return filtered;
  }

  // ── Rendering: Library ───────────────────────────────────────
  function renderTagSelectors() {
    const tags = getAllTags();
    const libSel = $('tagFilterSelect');
    const pickSel = $('pickerTagSelect');
    const datalist = $('existingTagsDatalist');

    const buildOpts = (sel, currentVal) => {
      if (!sel) return;
      sel.innerHTML = '<option value="">All tags</option>' +
        tags.map((t) => `<option value="${escapeHtml(t)}">#${escapeHtml(t)}</option>`).join('');
      sel.value = tags.some((t) => t === currentVal) ? currentVal : '';
    };

    buildOpts(libSel, state.filters.tag);
    buildOpts(pickSel, state.picker.tag);

    if (datalist) {
      datalist.innerHTML = tags.map((t) => `<option value="${escapeHtml(t)}"></option>`).join('');
    }
  }

  function renderTypeCounts() {
    const counts = { all: state.items.length, movie: 0, tv: 0, anime: 0, book: 0, game: 0 };
    for (const item of state.items) {
      if (counts[item.mediaType] !== undefined) counts[item.mediaType]++;
    }
    if ($('countTypeAll')) $('countTypeAll').textContent = counts.all;
    if ($('countTypeMovie')) $('countTypeMovie').textContent = counts.movie;
    if ($('countTypeTv')) $('countTypeTv').textContent = counts.tv;
    if ($('countTypeAnime')) $('countTypeAnime').textContent = counts.anime;
    if ($('countTypeBook')) $('countTypeBook').textContent = counts.book;
    if ($('countTypeGame')) $('countTypeGame').textContent = counts.game;
  }

  function renderPosterInner(item) {
    const cover = safeUrl(item.coverUrl);
    const meta = MEDIA_TYPES[item.mediaType] || MEDIA_TYPES.movie;
    if (!cover) {
      return `<div class="mm-poster-fallback"><span class="mm-poster-fallback-icon">${meta.icon}</span><span class="mm-poster-fallback-title">${escapeHtml(item.title)}</span></div>`;
    }
    const fallbackSrc = item.backdropUrl && safeUrl(item.backdropUrl) && item.backdropUrl !== cover
      ? safeUrl(item.backdropUrl)
      : '';
    return `<img class="mm-poster-img" src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" data-mm-poster="1" data-fallback-src="${escapeHtml(fallbackSrc)}" data-fallback-icon="${escapeHtml(meta.icon)}" data-fallback-title="${escapeHtml(item.title)}">`;
  }

  function renderLibrary() {
    renderTypeCounts();
    renderTagSelectors();

    const container = $('libraryContainer');
    if (!container) return;

    const items = getFilteredItems();

    if (state.items.length === 0) {
      container.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">🎬</div>
          <h3>Your shelf is empty</h3>
          <p>Add your first movie, series, anime, book, or game — posters, ratings, and FR streaming badges load automatically.</p>
          <button type="button" class="mm-btn mm-btn-primary" id="btnEmptyAdd">+ Add my first item</button>
        </div>
      `;
      const btn = $('btnEmptyAdd');
      if (btn) btn.addEventListener('click', () => openAddModal());
      return;
    }

    if (items.length === 0) {
      container.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">🔍</div>
          <h3>No items match these filters</h3>
          <p>Try widening your search or resetting active filters.</p>
          <button type="button" class="mm-btn" id="btnResetFilters">Reset filters</button>
        </div>
      `;
      const btn = $('btnResetFilters');
      if (btn) btn.addEventListener('click', resetLibraryFilters);
      return;
    }

    if (state.viewMode === 'list') {
      container.innerHTML = `<div class="mm-list-view">${items.map((item) => {
        const meta = MEDIA_TYPES[item.mediaType] || MEDIA_TYPES.movie;
        const st = STATUS_META[item.status] || STATUS_META.wishlist;
        const prog = item.status === 'in_progress' ? getProgressSummary(item) : null;
        const matchedSubs = getMatchingUserProviders(item);
        const subText = matchedSubs.length ? `· ▶ ${matchedSubs.slice(0, 2).map((p) => p.name).join(', ')}` : '';
        const gInfo = getGlobalRatingInfo(item);
        return `
          <article class="mm-list-row" data-open-id="${escapeHtml(item.id)}" tabindex="0">
            <div class="mm-list-thumb">${safeUrl(item.coverUrl) ? `<img src="${escapeHtml(safeUrl(item.coverUrl))}" alt="" loading="lazy">` : meta.icon}</div>
            <div class="mm-list-main">
              <div class="mm-list-title-row">
                <span class="mm-list-title">${escapeHtml(item.title)}</span>
                ${item.releaseYear ? `<span style="font-size:0.75rem;color:var(--mm-muted);">${item.releaseYear}</span>` : ''}
                <span class="mm-status-chip ${st.cls}">${st.short}</span>
              </div>
              <div class="mm-list-sub">
                <span>${meta.icon} ${meta.short}</span>
                ${item.creator ? `<span>· ${escapeHtml(item.creator)}</span>` : ''}
                ${prog ? `<span style="color:var(--mm-amber);">· ${escapeHtml(prog.text)}</span>` : ''}
                ${subText ? `<span style="color:var(--mm-accent);">${escapeHtml(subText)}</span>` : ''}
              </div>
            </div>
            <div class="mm-list-right">
              <div class="mm-stars-inline">
                ${item.rating ? renderStarsText(item.rating) : '<span style="color:var(--mm-muted);font-weight:500;">—</span>'}
                ${item.isFavorite ? '<span class="mm-heart-mini">♥</span>' : ''}
              </div>
              ${gInfo ? `<span class="mm-global-inline ${gInfo.tier}" title="Global average (${gInfo.count} source${gInfo.count > 1 ? 's' : ''})">Avg ${gInfo.avg.toFixed(1)}/10</span>` : ''}
              ${item.finishedAt ? `<span style="font-size:0.7rem;color:var(--mm-muted);">${escapeHtml(item.finishedAt)}</span>` : ''}
            </div>
          </article>
        `;
      }).join('')}</div>`;
    } else {
      container.innerHTML = `<div class="mm-poster-grid">${items.map((item) => {
        const meta = MEDIA_TYPES[item.mediaType] || MEDIA_TYPES.movie;
        const st = STATUS_META[item.status] || STATUS_META.wishlist;
        const prog = item.status === 'in_progress' ? getProgressSummary(item) : null;
        const matchedSubs = getMatchingUserProviders(item).slice(0, 2);
        const gInfo = getGlobalRatingInfo(item);

        return `
          <article class="mm-card" data-open-id="${escapeHtml(item.id)}" tabindex="0">
            <div class="mm-poster-box">
              ${renderPosterInner(item)}
              <span class="mm-badge-top-left">${meta.icon} ${meta.short}</span>
              ${matchedSubs.length ? `
                <div class="mm-badge-top-right" title="Available on: ${escapeHtml(matchedSubs.map((s) => s.name).join(', '))}">
                  ${matchedSubs.map((p) => `<span class="mm-sub-dot">${safeUrl(p.logo) ? `<img src="${escapeHtml(safeUrl(p.logo))}" alt="${escapeHtml(p.name)}">` : '▶'}</span>`).join('')}
                </div>
              ` : ''}
              ${gInfo ? `<span class="mm-global-badge ${gInfo.tier} ${prog ? 'has-progress' : ''}" title="Global average (${gInfo.count} source${gInfo.count > 1 ? 's' : ''})">${gInfo.avg.toFixed(1)}</span>` : ''}
              ${prog ? `
                <div class="mm-progress-strip">
                  <div>${escapeHtml(prog.text)}</div>
                  ${prog.pct > 0 ? `<div class="mm-progress-bar-bg"><div class="mm-progress-bar-fill" style="width:${prog.pct}%"></div></div>` : ''}
                </div>
              ` : ''}
            </div>
            <div class="mm-card-meta">
              <div class="mm-card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
              <div class="mm-card-sub">
                ${item.rating
                  ? `<span class="mm-stars-inline">${renderStarsText(item.rating)} ${item.isFavorite ? '<span class="mm-heart-mini">♥</span>' : ''}</span>`
                  : `<span class="mm-status-chip ${st.cls}">${st.short}</span>${item.isFavorite ? '<span class="mm-heart-mini">♥</span>' : ''}`
                }
                <span>${item.releaseYear || ''}</span>
              </div>
            </div>
          </article>
        `;
      }).join('')}</div>`;
    }

    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => openDetailModal(el.dataset.openId));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openDetailModal(el.dataset.openId);
        }
      });
    });
  }

  function resetLibraryFilters() {
    state.filters = {
      type: 'all',
      status: 'all',
      search: '',
      subsOnly: false,
      favsOnly: false,
      tag: '',
      sort: 'updated_desc'
    };
    if ($('librarySearch')) $('librarySearch').value = '';
    if ($('tagFilterSelect')) $('tagFilterSelect').value = '';
    if ($('sortSelect')) $('sortSelect').value = 'updated_desc';
    syncFilterButtonsUi();
    renderLibrary();
  }

  function syncFilterButtonsUi() {
    document.querySelectorAll('#typeFilterPills [data-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.type === state.filters.type);
    });
    document.querySelectorAll('#statusFilterPills [data-status]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.status === state.filters.status);
    });
    if ($('btnFilterSubs')) $('btnFilterSubs').classList.toggle('active-green', state.filters.subsOnly);
    if ($('btnFilterFavs')) $('btnFilterFavs').classList.toggle('active-heart', state.filters.favsOnly);
    if ($('btnViewGrid')) $('btnViewGrid').classList.toggle('active', state.viewMode === 'grid');
    if ($('btnViewList')) $('btnViewList').classList.toggle('active', state.viewMode === 'list');
  }

  // ── Rendering: Diary (Journal) ───────────────────────────────
  function buildDiaryEntries() {
    const itemsById = new Map(state.items.map((it) => [it.id, it]));
    const entries = [];
    const loggedItemDates = new Set();

    for (const log of state.logs) {
      const item = itemsById.get(log.mediaId);
      if (!item) continue;
      loggedItemDates.add(`${item.id}::${log.loggedDate}`);
      entries.push({
        id: log.id,
        isRealLog: true,
        item,
        date: log.loggedDate,
        action: log.action || 'completed',
        rating: log.rating ?? item.rating,
        note: log.note || item.review
      });
    }

    // Also include completed items that have finishedAt without a duplicate explicit log
    for (const item of state.items) {
      if (item.finishedAt && !loggedItemDates.has(`${item.id}::${item.finishedAt}`)) {
        entries.push({
          id: `implicit_${item.id}`,
          isRealLog: false,
          item,
          date: item.finishedAt,
          action: 'completed',
          rating: item.rating,
          note: item.review
        });
      }
    }

    entries.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return entries;
  }

  function renderDiary() {
    const container = $('diaryContainer');
    const yearSel = $('diaryYearSelect');
    if (!container) return;

    const allEntries = buildDiaryEntries();
    const years = Array.from(new Set(allEntries.map((e) => String(e.date || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y))))
      .sort((a, b) => b.localeCompare(a));

    if (yearSel) {
      const prev = state.diaryFilter.year;
      yearSel.innerHTML = '<option value="all">All years</option>' +
        years.map((y) => `<option value="${y}">${y}</option>`).join('');
      yearSel.value = prev === 'all' || years.includes(prev) ? prev : 'all';
      state.diaryFilter.year = yearSel.value;
    }

    const filtered = allEntries.filter((e) => {
      if (state.diaryFilter.year !== 'all' && !String(e.date || '').startsWith(state.diaryFilter.year)) return false;
      if (state.diaryFilter.type !== 'all' && e.item.mediaType !== state.diaryFilter.type) return false;
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">📅</div>
          <h3>No diary entries yet</h3>
          <p>Mark a title as Completed with a date or click “+ Log today” on its card to populate your timeline.</p>
        </div>
      `;
      return;
    }

    const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
    const shortMonFmt = new Intl.DateTimeFormat('en-US', { month: 'short' });
    const groups = new Map();

    for (const entry of filtered) {
      const d = new Date(entry.date + 'T12:00:00');
      const key = Number.isNaN(d.getTime()) ? 'Undated' : monthFmt.format(d);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ ...entry, parsedDate: d });
    }

    const actionLabels = {
      completed: 'Completed',
      rewatch: 'Rewatch / Reread',
      started: 'Started',
      dropped: 'Paused'
    };

    let html = '';
    for (const [monthTitle, rows] of groups.entries()) {
      html += `<div class="mm-diary-group"><div class="mm-diary-month">${escapeHtml(monthTitle)} (${rows.length})</div>`;
      for (const row of rows) {
        const meta = MEDIA_TYPES[row.item.mediaType] || MEDIA_TYPES.movie;
        const dayNum = Number.isNaN(row.parsedDate.getTime()) ? '--' : String(row.parsedDate.getDate()).padStart(2, '0');
        const monShort = Number.isNaN(row.parsedDate.getTime()) ? '' : shortMonFmt.format(row.parsedDate).replace('.', '');
        html += `
          <div class="mm-diary-row" data-open-id="${escapeHtml(row.item.id)}">
            <div class="mm-diary-day">
              <div class="mm-diary-day-num">${dayNum}</div>
              <div class="mm-diary-day-mon">${escapeHtml(monShort)}</div>
            </div>
            <div class="mm-list-thumb">${safeUrl(row.item.coverUrl) ? `<img src="${escapeHtml(safeUrl(row.item.coverUrl))}" alt="" loading="lazy">` : meta.icon}</div>
            <div class="mm-list-main">
              <div class="mm-list-title-row">
                <span class="mm-list-title">${escapeHtml(row.item.title)}</span>
                <span class="mm-status-chip ${row.action === 'rewatch' ? 'mm-status-wishlist' : 'mm-status-completed'}">${actionLabels[row.action] || 'Completed'}</span>
              </div>
              <div class="mm-list-sub">
                <span>${meta.icon} ${meta.short}</span>
                ${row.item.releaseYear ? `<span>· ${row.item.releaseYear}</span>` : ''}
                ${row.note ? `<span style="color:var(--mm-ink-2);">· ${escapeHtml(row.note.slice(0, 90))}${row.note.length > 90 ? '…' : ''}</span>` : ''}
              </div>
            </div>
            <div class="mm-list-right">
              <div class="mm-stars-inline">
                ${row.rating ? renderStarsText(row.rating) : ''}
                ${row.item.isFavorite ? '<span class="mm-heart-mini">♥</span>' : ''}
              </div>
              ${row.isRealLog ? `<button type="button" class="mm-btn mm-btn-sm mm-btn-ghost" data-del-log="${escapeHtml(row.id)}" title="Delete diary entry">&times;</button>` : ''}
            </div>
          </div>
        `;
      }
      html += '</div>';
    }

    container.innerHTML = html;

    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-del-log]')) return;
        openDetailModal(el.dataset.openId);
      });
    });

    container.querySelectorAll('[data-del-log]').forEach((btn) => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const logId = btn.dataset.delLog;
        state.logs = state.logs.filter((l) => l.id !== logId);
        saveLocalState();
        renderDiary();
        await syncPostAction({ action: 'delete_log', logId });
        showToast('Entry removed from diary.');
      });
    });
  }

  // ── Rendering: Stats ─────────────────────────────────────────
  function renderStats() {
    const container = $('statsContainer');
    const yearSel = $('statsYearSelect');
    if (!container) return;

    const yearsSet = new Set();
    for (const item of state.items) {
      if (item.finishedAt) yearsSet.add(item.finishedAt.slice(0, 4));
    }
    for (const log of state.logs) {
      if (log.loggedDate) yearsSet.add(log.loggedDate.slice(0, 4));
    }
    const years = Array.from(yearsSet).filter((y) => /^\d{4}$/.test(y)).sort((a, b) => b.localeCompare(a));

    if (yearSel) {
      const prev = state.statsYear;
      yearSel.innerHTML = '<option value="all">All years</option>' +
        years.map((y) => `<option value="${y}">${y}</option>`).join('');
      yearSel.value = prev === 'all' || years.includes(prev) ? prev : 'all';
      state.statsYear = yearSel.value;
    }

    const year = state.statsYear;
    const completed = state.items.filter((it) => {
      if (it.status !== 'completed') return false;
      if (year !== 'all') return String(it.finishedAt || '').startsWith(year);
      return true;
    });

    const rated = completed.filter((it) => Number(it.rating) > 0);
    const avgRating = rated.length
      ? (rated.reduce((acc, it) => acc + Number(it.rating), 0) / rated.length).toFixed(2)
      : '—';
    const withPublicScore = (year === 'all' ? state.items : completed).map((it) => getGlobalRatingInfo(it)).filter(Boolean);
    const avgPublic10 = withPublicScore.length
      ? (withPublicScore.reduce((acc, g) => acc + g.avg, 0) / withPublicScore.length).toFixed(1)
      : '—';
    const favCount = (year === 'all' ? state.items : completed).filter((it) => it.isFavorite).length;
    const inProgressCount = state.items.filter((it) => it.status === 'in_progress').length;
    const wishlistCount = state.items.filter((it) => it.status === 'wishlist').length;

    const typeCounts = { movie: 0, tv: 0, anime: 0, book: 0, game: 0 };
    for (const it of completed) {
      if (typeCounts[it.mediaType] !== undefined) typeCounts[it.mediaType]++;
    }
    const maxType = Math.max(1, ...Object.values(typeCounts));

    // Half-star histogram (0.5 .. 5.0)
    const buckets = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
    const histCounts = buckets.map((b) => rated.filter((it) => Number(it.rating) === b).length);
    const maxHist = Math.max(1, ...histCounts);

    const topFavs = (year === 'all' ? state.items : completed)
      .filter((it) => it.isFavorite || Number(it.rating) >= 4.5)
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
      .slice(0, 6);

    container.innerHTML = `
      <div class="mm-kpi-grid">
        <div class="mm-kpi-card">
          <div class="mm-kpi-label">Completed${year !== 'all' ? ' (' + year + ')' : ''}</div>
          <div class="mm-kpi-value" style="color:var(--mm-accent);">${completed.length}</div>
        </div>
        <div class="mm-kpi-card">
          <div class="mm-kpi-label">My Average</div>
          <div class="mm-kpi-value">${avgRating}<span style="font-size:0.9rem;color:var(--mm-muted);">/5</span></div>
          ${avgPublic10 !== '—' ? `<div style="font-size:0.68rem;color:var(--mm-muted);margin-top:0.2rem;">Public: ${avgPublic10}/10</div>` : ''}
        </div>
        <div class="mm-kpi-card">
          <div class="mm-kpi-label">Favorites ♥</div>
          <div class="mm-kpi-value" style="color:var(--mm-heart);">${favCount}</div>
        </div>
        <div class="mm-kpi-card">
          <div class="mm-kpi-label">In Progress</div>
          <div class="mm-kpi-value" style="color:var(--mm-amber);">${inProgressCount}</div>
        </div>
        <div class="mm-kpi-card">
          <div class="mm-kpi-label">Backlog</div>
          <div class="mm-kpi-value" style="color:var(--mm-blue);">${wishlistCount}</div>
        </div>
      </div>

      <div class="mm-stats-cols">
        <div class="mm-panel">
          <h2 class="mm-panel-title"><span>Breakdown by Type (completed)</span></h2>
          ${Object.entries(MEDIA_TYPES).map(([k, m]) => {
            const val = typeCounts[k];
            const pct = Math.round((val / maxType) * 100);
            return `
              <div class="mm-bar-row">
                <span class="mm-bar-label">${m.icon} ${m.plural}</span>
                <div class="mm-bar-track"><div class="mm-bar-fill" style="width:${pct}%"></div></div>
                <span class="mm-bar-val">${val}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div class="mm-panel">
          <h2 class="mm-panel-title"><span>Rating Distribution</span><span style="font-size:0.74rem;color:var(--mm-muted);">${rated.length} rated</span></h2>
          <div class="mm-histogram">
            ${buckets.map((b, idx) => {
              const count = histCounts[idx];
              const hPct = count > 0 ? Math.max(8, Math.round((count / maxHist) * 100)) : 3;
              return `
                <div class="mm-hist-col" title="${b}★: ${count}">
                  <span class="mm-hist-lbl">${count || ''}</span>
                  <div class="mm-hist-bar" style="height:${hPct}%;opacity:${count ? 1 : 0.2}"></div>
                  <span class="mm-hist-lbl">${b}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      ${topFavs.length ? `
        <div class="mm-panel">
          <h2 class="mm-panel-title"><span>Favorites &amp; Highest Rated</span></h2>
          <div class="mm-poster-grid">
            ${topFavs.map((item) => `
              <article class="mm-card" data-open-id="${escapeHtml(item.id)}">
                <div class="mm-poster-box">${renderPosterInner(item)}</div>
                <div class="mm-card-meta">
                  <div class="mm-card-title">${escapeHtml(item.title)}</div>
                  <div class="mm-card-sub">
                    <span class="mm-stars-inline">${renderStarsText(item.rating)} ${item.isFavorite ? '<span class="mm-heart-mini">♥</span>' : ''}</span>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;

    container.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => openDetailModal(el.dataset.openId));
    });
  }

  // ── Rendering: Picker & 1v1 Duel ─────────────────────────────
  function getPickerPool() {
    const p = state.picker;
    return state.items.filter((item) => {
      if (p.type !== 'all' && item.mediaType !== p.type) return false;
      if (p.status === 'wishlist' && item.status !== 'wishlist') return false;
      if (p.status === 'in_progress' && item.status !== 'in_progress') return false;
      if (p.status === 'active' && item.status !== 'wishlist' && item.status !== 'in_progress') return false;
      if (p.tag && !(item.tags || []).some((t) => t.toLowerCase() === p.tag.toLowerCase())) return false;
      if (p.subsOnly && getMatchingUserProviders(item).length === 0) return false;
      return true;
    });
  }

  function updatePickerPoolBadge() {
    const pool = getPickerPool();
    const el = $('pickerPoolCount');
    if (el) el.textContent = `${pool.length} candidate${pool.length !== 1 ? 's' : ''}`;
    if ($('btnPickerSubsOnly')) $('btnPickerSubsOnly').classList.toggle('active-green', state.picker.subsOnly);
  }

  function renderPickerWinner(item, subtitle = 'Picked for you') {
    const stage = $('pickerStage');
    if (!stage) return;
    const meta = MEDIA_TYPES[item.mediaType] || MEDIA_TYPES.movie;
    const subs = getMatchingUserProviders(item);
    const gInfo = getGlobalRatingInfo(item);

    stage.innerHTML = `
      <div class="mm-winner-card">
        <span class="mm-status-chip mm-status-completed">${escapeHtml(subtitle)}</span>
        <div class="mm-duel-poster" style="width:180px;">${renderPosterInner(item)}</div>
        <div>
          <h2 style="margin:0;font-size:1.25rem;">${escapeHtml(item.title)}</h2>
          <div style="font-size:0.8rem;color:var(--mm-muted);margin-top:0.25rem;">
            ${meta.icon} ${meta.label}${item.releaseYear ? ' · ' + item.releaseYear : ''}${item.runtimeInfo ? ' · ' + escapeHtml(item.runtimeInfo) : ''}
            ${gInfo ? ` · <span class="mm-global-inline ${gInfo.tier}">Avg ${gInfo.avg.toFixed(1)}/10</span>` : ''}
          </div>
          ${subs.length ? `
            <div style="margin-top:0.6rem;display:flex;justify-content:center;flex-wrap:wrap;gap:0.4rem;">
              ${subs.map((p) => `<span class="mm-provider-badge is-subscribed">${safeUrl(p.logo) ? `<img src="${escapeHtml(safeUrl(p.logo))}" alt="">` : ''}${escapeHtml(p.name)}</span>`).join('')}
            </div>
          ` : ''}
          ${item.synopsis ? `<p style="font-size:0.8rem;color:var(--mm-ink-2);line-height:1.5;margin:0.75rem 0 0;max-width:460px;">${escapeHtml(item.synopsis.slice(0, 220))}${item.synopsis.length > 220 ? '…' : ''}</p>` : ''}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:center;margin-top:0.25rem;">
          <button type="button" class="mm-btn mm-btn-primary" id="btnWinnerStart">▶ Move to “In Progress”</button>
          <button type="button" class="mm-btn" id="btnWinnerOpen">Open card</button>
          <button type="button" class="mm-btn mm-btn-ghost" id="btnWinnerAgain">Pick again</button>
        </div>
      </div>
    `;

    $('btnWinnerStart')?.addEventListener('click', async () => {
      item.status = 'in_progress';
      item.updatedAt = new Date().toISOString();
      saveLocalState();
      renderLibrary();
      updatePickerPoolBadge();
      await syncPostAction({ action: 'upsert_item', item });
      showToast(`"${item.title}" moved to In Progress!`);
      openDetailModal(item.id);
    });
    $('btnWinnerOpen')?.addEventListener('click', () => openDetailModal(item.id));
    $('btnWinnerAgain')?.addEventListener('click', () => runRandomPick());
  }

  function runRandomPick() {
    state.picker.duel = null;
    const pool = getPickerPool();
    const stage = $('pickerStage');
    if (!stage) return;

    if (pool.length === 0) {
      stage.innerHTML = `<div class="mm-empty"><div class="mm-empty-icon">🎲</div><h3>No candidates match these filters</h3><p>Add titles to your Backlog or broaden the filters above.</p></div>`;
      return;
    }
    if (pool.length === 1) {
      renderPickerWinner(pool[0], 'Only matching candidate');
      return;
    }

    let ticks = 0;
    const maxTicks = 10;
    const interval = setInterval(() => {
      const sample = pool[Math.floor(Math.random() * pool.length)];
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        const winner = pool[Math.floor(Math.random() * pool.length)];
        renderPickerWinner(winner, 'Random pick winner');
      } else {
        stage.innerHTML = `
          <div class="mm-winner-card" style="opacity:0.8;">
            <span class="mm-status-chip mm-status-wishlist">Rolling…</span>
            <div class="mm-duel-poster" style="width:150px;">${renderPosterInner(sample)}</div>
            <strong>${escapeHtml(sample.title)}</strong>
          </div>
        `;
      }
    }, 65);
  }

  function startDuelTournament() {
    const pool = getPickerPool();
    const stage = $('pickerStage');
    if (!stage) return;
    if (pool.length < 2) {
      stage.innerHTML = `<div class="mm-empty"><div class="mm-empty-icon">⚔️</div><h3>Need at least 2 candidates</h3><p>Broaden the filters or add more items to your backlog to start a 1v1 duel.</p></div>`;
      return;
    }

    // Shuffle and cap at 16 for crisp rapid elimination
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 16);
    const currentA = shuffled.shift();
    const currentB = shuffled.shift();
    state.picker.duel = {
      queue: shuffled,
      currentA,
      currentB,
      round: 1,
      totalDuels: shuffled.length + 1
    };
    renderDuelArena();
  }

  function renderDuelArena() {
    const stage = $('pickerStage');
    const duel = state.picker.duel;
    if (!stage || !duel) return;

    const cardHtml = (item, side) => {
      const meta = MEDIA_TYPES[item.mediaType] || MEDIA_TYPES.movie;
      const subs = getMatchingUserProviders(item);
      const gInfo = getGlobalRatingInfo(item);
      return `
        <button type="button" class="mm-duel-card" data-duel-pick="${side}">
          <div class="mm-duel-poster">${renderPosterInner(item)}</div>
          <strong style="font-size:0.98rem;color:var(--mm-ink);">${escapeHtml(item.title)}</strong>
          <span style="font-size:0.75rem;color:var(--mm-muted);margin-top:0.2rem;">
            ${meta.icon} ${meta.short}${item.releaseYear ? ' · ' + item.releaseYear : ''}${item.runtimeInfo ? ' · ' + escapeHtml(item.runtimeInfo) : ''}
          </span>
          ${gInfo ? `<span class="mm-global-inline ${gInfo.tier}" style="margin-top:0.35rem;">Avg ${gInfo.avg.toFixed(1)}/10 (${gInfo.count} src)</span>` : ''}
          ${subs.length ? `<span style="font-size:0.72rem;color:var(--mm-accent);margin-top:0.35rem;">▶ ${escapeHtml(subs.map((s) => s.name).join(', '))}</span>` : ''}
          <span style="font-size:0.68rem;color:var(--mm-muted);margin-top:0.55rem;">Key ${side === 'A' ? '←' : '→'}</span>
        </button>
      `;
    };

    stage.innerHTML = `
      <div style="text-align:center;margin-bottom:0.85rem;font-size:0.8rem;color:var(--mm-muted);">
        Duel <strong>${duel.round} / ${duel.totalDuels}</strong> — Pick the one you want more right now!
      </div>
      <div class="mm-duel-arena">
        ${cardHtml(duel.currentA, 'A')}
        <div class="mm-vs-badge">VS</div>
        ${cardHtml(duel.currentB, 'B')}
      </div>
    `;

    stage.querySelectorAll('[data-duel-pick]').forEach((btn) => {
      btn.addEventListener('click', () => resolveDuelStep(btn.dataset.duelPick));
    });
  }

  function resolveDuelStep(choice) {
    const duel = state.picker.duel;
    if (!duel) return;
    const winner = choice === 'A' ? duel.currentA : duel.currentB;
    if (duel.queue.length === 0) {
      state.picker.duel = null;
      renderPickerWinner(winner, '🏆 1v1 Duel Champion');
      return;
    }
    const nextChallenger = duel.queue.shift();
    duel.currentA = winner;
    duel.currentB = nextChallenger;
    duel.round++;
    renderDuelArena();
  }

  // ── Modal Management ─────────────────────────────────────────
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add('hidden');
    if (!document.querySelector('.mm-modal-backdrop:not(.hidden)')) {
      document.body.style.overflow = '';
    }
  }

  // ── Add / Auto-Search Modal ──────────────────────────────────
  function setAddMode(mode) {
    state.addModal.mode = mode;
    const isSearch = mode === 'search';
    $('panelAddSearch').classList.toggle('hidden', !isSearch);
    $('panelAddManual').classList.toggle('hidden', isSearch);
    $('btnAddModeSearch').classList.toggle('mm-btn-primary', isSearch);
    $('btnAddModeManual').classList.toggle('mm-btn-primary', !isSearch);
  }

  function setAddType(type) {
    state.addModal.type = type;
    document.querySelectorAll('#addTypeSelector [data-add-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.addType === type);
    });
    const placeholders = {
      movie: 'e.g. Dune, Parasite, Interstellar, Arrival…',
      tv: 'e.g. Severance, Breaking Bad, The Bear, Dark…',
      anime: 'e.g. Frieren, Cowboy Bebop, Jujutsu Kaisen, Vinland Saga…',
      book: 'e.g. Project Hail Mary, Dune, Hyperion, The Name of the Wind…',
      game: 'e.g. Hollow Knight, Elden Ring, Clair Obscur, Hades…'
    };
    const inp = $('inputAutoSearch');
    if (inp) inp.placeholder = placeholders[type] || 'Search…';
  }

  function openAddModal(editItem = null) {
    $('manualEditId').value = '';
    $('searchResultsList').innerHTML = '';
    $('searchHintBox').innerHTML = '';

    if (editItem) {
      $('modalAddTitle').textContent = 'Edit Item Info';
      setAddType(editItem.mediaType || 'movie');
      setAddMode('manual');
      $('manualEditId').value = editItem.id;
      $('manualTitle').value = editItem.title || '';
      $('manualOriginalTitle').value = editItem.originalTitle || '';
      $('manualCreator').value = editItem.creator || '';
      $('manualYear').value = editItem.releaseYear || '';
      $('manualRuntime').value = editItem.runtimeInfo || '';
      $('manualStatus').value = editItem.status || 'wishlist';
      $('manualCoverUrl').value = editItem.coverUrl || '';
      $('manualGenres').value = (editItem.genres || []).join(', ');
      $('manualSynopsis').value = editItem.synopsis || '';
      updateManualCoverPreview();
    } else {
      $('modalAddTitle').textContent = 'Add Media';
      const defaultType = state.filters.type !== 'all' ? state.filters.type : state.addModal.type;
      setAddType(defaultType);
      setAddMode('search');
      $('panelAddManual').reset();
      $('manualCoverPreview').style.display = 'none';
      $('inputAutoSearch').value = '';
    }

    openModal('modalAdd');
    setTimeout(() => {
      if (state.addModal.mode === 'search') $('inputAutoSearch')?.focus();
      else $('manualTitle')?.focus();
    }, 60);
  }

  function updateManualCoverPreview() {
    const url = safeUrl($('manualCoverUrl')?.value || '');
    const img = $('manualCoverPreview');
    if (!img) return;
    if (url) {
      img.src = url;
      img.style.display = 'block';
    } else {
      img.style.display = 'none';
    }
  }

  async function runAutoSearch(ev) {
    if (ev) ev.preventDefault();
    const q = ($('inputAutoSearch')?.value || '').trim();
    const listEl = $('searchResultsList');
    const hintEl = $('searchHintBox');
    if (!listEl || !hintEl) return;

    if (q.length < 2) {
      hintEl.innerHTML = `<div class="mm-alert mm-alert-info">Enter at least 2 characters to search.</div>`;
      return;
    }

    hintEl.innerHTML = '';
    listEl.innerHTML = `<div style="text-align:center;padding:1.5rem;color:var(--mm-muted);font-size:0.84rem;">Searching…</div>`;

    try {
      const url = `/api/media-search?type=${encodeURIComponent(state.addModal.type)}&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: getSearchHeaders() });
      const data = await res.json();

      if (!res.ok || data.ok === false) {
        hintEl.innerHTML = `<div class="mm-alert mm-alert-warn">${escapeHtml(data.error || 'API search error.')}</div>`;
        listEl.innerHTML = '';
        return;
      }

      if (data.warning) {
        hintEl.innerHTML = `
          <div class="mm-alert mm-alert-warn">
            ${escapeHtml(data.warning)}
            ${data.needsKey ? ' <button type="button" class="mm-btn mm-btn-sm" id="btnOpenSettingsFromSearch" style="margin-left:0.4rem;">Open Settings</button>' : ''}
          </div>
        `;
        $('btnOpenSettingsFromSearch')?.addEventListener('click', () => {
          closeModal('modalAdd');
          openSettingsModal();
        });
      }

      const results = data.results || [];
      state.addModal.results = results;

      if (results.length === 0) {
        listEl.innerHTML = `
          <div class="mm-empty" style="padding:1.5rem;">
            <p style="margin-bottom:0.75rem;">No results found for “${escapeHtml(q)}”.</p>
            <button type="button" class="mm-btn mm-btn-sm" id="btnSwitchManualNotFound">Add manually</button>
          </div>
        `;
        $('btnSwitchManualNotFound')?.addEventListener('click', () => {
          $('manualTitle').value = q;
          setAddMode('manual');
        });
        return;
      }

      listEl.innerHTML = results.map((r, idx) => {
        const meta = MEDIA_TYPES[r.mediaType] || MEDIA_TYPES.movie;
        const already = findExistingItem(r);
        const cover = safeUrl(r.coverUrl);
        return `
          <div class="mm-result-card">
            <div class="mm-result-poster">
              ${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy" data-mm-poster="1" data-fallback-src="${escapeHtml(safeUrl(r.fallbackCoverUrl || ''))}" data-fallback-icon="${escapeHtml(meta.icon)}" data-fallback-title="${escapeHtml(r.title)}">` : meta.icon}
            </div>
            <div class="mm-result-info">
              <div class="mm-result-title">${escapeHtml(r.title)} ${r.releaseYear ? `<span style="color:var(--mm-muted);font-weight:500;">(${r.releaseYear})</span>` : ''}</div>
              <div class="mm-result-meta">
                ${meta.icon} ${meta.short}
                ${r.creator ? ` · ${escapeHtml(r.creator)}` : ''}
                ${r.runtimeInfo ? ` · ${escapeHtml(r.runtimeInfo)}` : ''}
                ${r.communityScore ? ` · ★ ${r.communityScore}/10` : ''}
              </div>
              ${r.synopsis ? `<div class="mm-result-desc">${escapeHtml(r.synopsis)}</div>` : ''}
              <div class="mm-result-actions">
                ${already
                  ? `<button type="button" class="mm-btn mm-btn-sm" data-open-existing="${escapeHtml(already.id)}">Already in library — Open</button>`
                  : `
                    <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" data-pick-idx="${idx}" data-pick-status="wishlist">+ Backlog</button>
                    <button type="button" class="mm-btn mm-btn-sm" data-pick-idx="${idx}" data-pick-status="completed">✓ Completed / Rate</button>
                    <button type="button" class="mm-btn mm-btn-sm mm-btn-ghost" data-pick-idx="${idx}" data-pick-status="in_progress">▶ In Progress</button>
                  `
                }
              </div>
            </div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('[data-open-existing]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeModal('modalAdd');
          openDetailModal(btn.dataset.openExisting);
        });
      });

      listEl.querySelectorAll('[data-pick-idx]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idx = Number(btn.dataset.pickIdx);
          const status = btn.dataset.pickStatus;
          const result = state.addModal.results[idx];
          if (!result) return;
          btn.disabled = true;
          btn.textContent = 'Adding…';
          await addItemFromSearchResult(result, status);
        });
      });
    } catch (_) {
      hintEl.innerHTML = `<div class="mm-alert mm-alert-warn">Could not reach <code>/api/media-search</code> (offline?). Switch to “Manual Entry”.</div>`;
      listEl.innerHTML = '';
    }
  }

  function findExistingItem(candidate) {
    return state.items.find((it) => {
      if (candidate.externalSource && candidate.externalId &&
          it.externalSource === candidate.externalSource &&
          String(it.externalId) === String(candidate.externalId) &&
          it.mediaType === candidate.mediaType) {
        return true;
      }
      return it.mediaType === candidate.mediaType &&
        it.title.toLowerCase().trim() === String(candidate.title || '').toLowerCase().trim() &&
        (!candidate.releaseYear || !it.releaseYear || Number(candidate.releaseYear) === Number(it.releaseYear));
    });
  }

  async function enrichItemDetails(item, extra = {}) {
    if (!item.externalId && !item.title) return item;
    try {
      const isImdbSource = item.externalSource === 'imdb' && /^tt\d+$/i.test(item.externalId || '');
      const params = new URLSearchParams({
        action: 'details',
        type: item.mediaType,
        id: isImdbSource ? '' : (item.externalId || ''),
        imdbId: isImdbSource ? item.externalId : '',
        source: item.externalSource || '',
        malId: extra.malId || '',
        title: item.title || '',
        creator: item.creator || '',
        year: item.releaseYear ? String(item.releaseYear) : ''
      });
      const res = await fetch(`/api/media-search?${params.toString()}`, { headers: getSearchHeaders() });
      if (!res.ok) return item;
      const data = await res.json();
      const d = data?.details;
      if (!d) return item;

      // Preserve IMDb ID if item came from IMDb CSV; otherwise store resolved source/id
      if (!isImdbSource) {
        if (d.externalSource && !item.externalSource) item.externalSource = d.externalSource;
        if (d.externalId && !item.externalId) item.externalId = d.externalId;
      }
      if (d.creator && !item.creator) item.creator = d.creator;
      if (d.runtimeInfo && !item.runtimeInfo) item.runtimeInfo = d.runtimeInfo;
      if (d.releaseYear && !item.releaseYear) item.releaseYear = d.releaseYear;
      if (d.synopsis && (!item.synopsis || item.mediaType === 'movie' || item.mediaType === 'tv')) item.synopsis = d.synopsis;
      if (d.frSynopsis && item.mediaType === 'anime') item.synopsis = d.frSynopsis;
      if (Array.isArray(d.genres) && d.genres.length) item.genres = d.genres;
      if (d.coverUrl && (!item.coverUrl || item.coverUrl.includes('covers.openlibrary.org/b/isbn/'))) item.coverUrl = d.coverUrl;
      if (d.backdropUrl && !item.backdropUrl) item.backdropUrl = d.backdropUrl;
      if (d.progressDefaults && Object.keys(d.progressDefaults).length) {
        item.progress = { ...d.progressDefaults, ...(item.progress || {}) };
      }
      if (d.watchProviders) {
        const existingLinks = item.watchProviders?.externalLinks || [];
        item.watchProviders = {
          ...d.watchProviders,
          externalLinks: d.watchProviders.externalLinks || existingLinks
        };
      }
      if (d.ratings) {
        item.ratings = mergeRatingsPayload(item.ratings, d.ratings);
      }
    } catch (_) {
      // Non-blocking enrichment
    }
    return item;
  }

  async function addItemFromSearchResult(result, status) {
    const now = new Date().toISOString();
    let newItem = {
      id: generateId('med'),
      mediaType: result.mediaType,
      title: result.title,
      originalTitle: result.originalTitle || '',
      creator: result.creator || '',
      releaseYear: result.releaseYear || null,
      coverUrl: result.coverUrl || result.fallbackCoverUrl || '',
      backdropUrl: result.backdropUrl || result.fallbackCoverUrl || '',
      synopsis: result.synopsis || '',
      genres: result.genres || [],
      runtimeInfo: result.runtimeInfo || '',
      externalSource: result.externalSource || '',
      externalId: result.externalId || '',
      status,
      rating: null,
      isFavorite: false,
      review: '',
      tags: [],
      progress: result.progressDefaults ? { ...result.progressDefaults } : {},
      watchProviders: result.watchProviders || {},
      ratings: result.ratings || { sources: [], globalAverage10: null },
      rewatchCount: 0,
      finishedAt: status === 'completed' ? todayYmd() : null,
      createdAt: now,
      updatedAt: now
    };

    if (result.needsDetails) {
      newItem = await enrichItemDetails(newItem, { malId: result.malId || '' });
    }

    state.items.unshift(newItem);
    let createdLog = null;
    if (status === 'completed') {
      createdLog = {
        id: generateId('log'),
        mediaId: newItem.id,
        loggedDate: newItem.finishedAt,
        action: 'completed',
        rating: null,
        note: '',
        createdAt: now
      };
      state.logs.unshift(createdLog);
    }

    saveLocalState();
    renderAll();
    closeModal('modalAdd');

    await syncPostAction({ action: 'upsert_item', item: newItem, log: createdLog });
    showToast(`"${newItem.title}" added!`);

    if (status === 'completed' || status === 'in_progress') {
      openDetailModal(newItem.id);
    }
  }

  async function handleManualFormSubmit(ev) {
    ev.preventDefault();
    const title = ($('manualTitle')?.value || '').trim();
    if (!title) return;

    const editId = ($('manualEditId')?.value || '').trim();
    const genres = ($('manualGenres')?.value || '').split(',').map((g) => g.trim()).filter(Boolean);
    const yearVal = parseInt($('manualYear')?.value, 10);
    const now = new Date().toISOString();

    let item;
    if (editId) {
      item = state.items.find((it) => it.id === editId);
      if (!item) return;
      item.mediaType = state.addModal.type;
      item.title = title;
      item.originalTitle = ($('manualOriginalTitle')?.value || '').trim();
      item.creator = ($('manualCreator')?.value || '').trim();
      item.releaseYear = Number.isFinite(yearVal) ? yearVal : null;
      item.runtimeInfo = ($('manualRuntime')?.value || '').trim();
      item.status = $('manualStatus')?.value || item.status;
      item.coverUrl = safeUrl($('manualCoverUrl')?.value || '');
      item.genres = genres;
      item.synopsis = ($('manualSynopsis')?.value || '').trim();
      item.updatedAt = now;
    } else {
      const status = $('manualStatus')?.value || 'wishlist';
      item = {
        id: generateId('med'),
        mediaType: state.addModal.type,
        title,
        originalTitle: ($('manualOriginalTitle')?.value || '').trim(),
        creator: ($('manualCreator')?.value || '').trim(),
        releaseYear: Number.isFinite(yearVal) ? yearVal : null,
        coverUrl: safeUrl($('manualCoverUrl')?.value || ''),
        backdropUrl: '',
        synopsis: ($('manualSynopsis')?.value || '').trim(),
        genres,
        runtimeInfo: ($('manualRuntime')?.value || '').trim(),
        externalSource: 'manual',
        externalId: '',
        status,
        rating: null,
        isFavorite: false,
        review: '',
        tags: [],
        progress: {},
        watchProviders: {},
        rewatchCount: 0,
        finishedAt: status === 'completed' ? todayYmd() : null,
        createdAt: now,
        updatedAt: now
      };
      state.items.unshift(item);
    }

    saveLocalState();
    renderAll();
    closeModal('modalAdd');
    await syncPostAction({ action: 'upsert_item', item });
    showToast(editId ? 'Info updated.' : `"${item.title}" added!`);
    if (editId) openDetailModal(item.id);
  }

  // ── Detail / Review Modal ────────────────────────────────────
  function openDetailModal(itemId) {
    const item = state.items.find((it) => it.id === itemId);
    if (!item) return;

    state.detail.itemId = item.id;
    state.detail.draft = JSON.parse(JSON.stringify(item));
    renderDetailModal();
    openModal('modalDetail');
  }

  function renderDetailModal() {
    const d = state.detail.draft;
    if (!d) return;

    const meta = MEDIA_TYPES[d.mediaType] || MEDIA_TYPES.movie;
    const hero = $('detailHero');
    if (hero) {
      const bg = safeUrl(d.backdropUrl || d.coverUrl);
      hero.style.backgroundImage = bg ? `url("${bg.replace(/"/g, '%22')}")` : 'none';
    }

    $('detailPosterBox').innerHTML = renderPosterInner(d);
    $('detailTitle').textContent = d.title;
    $('detailOrig').textContent = d.originalTitle || '';
    $('detailOrig').classList.toggle('hidden', !d.originalTitle);

    const facts = [`${meta.icon} ${meta.label}`];
    if (d.releaseYear) facts.push(String(d.releaseYear));
    if (d.creator) facts.push(d.creator);
    if (d.runtimeInfo) facts.push(d.runtimeInfo);
    $('detailFacts').innerHTML = facts.map((f) => `<span>${escapeHtml(f)}</span>`).join('<span>·</span>');

    $('detailGenres').innerHTML = (d.genres || []).map((g) => `<span class="mm-genre-chip">${escapeHtml(g)}</span>`).join('');
    $('detailSynopsis').textContent = d.synopsis || '';
    $('detailSynopsis').classList.toggle('hidden', !d.synopsis);

    // Public multi-source ratings & global average
    renderDetailRatings();

    // Status pills
    document.querySelectorAll('#detailStatusGroup [data-detail-status]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.detailStatus === d.status);
    });

    // Progress controls
    renderDetailProgress();

    // Stars & Favorite
    renderDetailStars();
    $('btnDetailFavorite').classList.toggle('active', Boolean(d.isFavorite));

    // Finished date & rewatch count
    $('detailFinishedAt').value = d.finishedAt || '';
    $('detailRewatchCount').textContent = `${Number(d.rewatchCount) || 0}×`;

    // Review & tags
    $('detailReview').value = d.review || '';
    renderDetailTags();

    // Providers & quick links
    renderDetailProviders();
  }

  function renderDetailProgress() {
    const d = state.detail.draft;
    const sec = $('detailProgressSection');
    const box = $('detailProgressControls');
    const sumEl = $('detailProgressSummary');
    if (!d || !sec || !box) return;

    if (d.mediaType === 'movie') {
      sec.classList.add('hidden');
      return;
    }

    sec.classList.remove('hidden');
    d.progress = d.progress || {};
    const summary = getProgressSummary(d);
    if (sumEl) sumEl.textContent = summary ? summary.text : '';

    if (d.mediaType === 'tv' || d.mediaType === 'anime') {
      const season = Number(d.progress.season) || 1;
      const ep = Number(d.progress.episode) || 0;
      const tot = Number(d.progress.totalEpisodes) || '';
      box.innerHTML = `
        ${d.mediaType === 'tv' ? `
          <label style="font-size:0.74rem;color:var(--mm-muted);">Season</label>
          <input type="number" id="progSeason" class="mm-input" min="1" value="${season}">
        ` : ''}
        <label style="font-size:0.74rem;color:var(--mm-muted);">Episode</label>
        <button type="button" class="mm-btn mm-btn-sm" id="btnProgEpMinus">-1</button>
        <input type="number" id="progEpisode" class="mm-input" min="0" value="${ep}">
        <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" id="btnProgEpPlus">+1</button>
        <label style="font-size:0.74rem;color:var(--mm-muted);">/ Total</label>
        <input type="number" id="progTotalEp" class="mm-input" min="0" placeholder="?" value="${tot}">
      `;
      $('progSeason')?.addEventListener('input', (e) => { d.progress.season = Math.max(1, parseInt(e.target.value, 10) || 1); renderDetailProgressSummaryOnly(); });
      $('progEpisode')?.addEventListener('input', (e) => { d.progress.episode = Math.max(0, parseInt(e.target.value, 10) || 0); renderDetailProgressSummaryOnly(); });
      $('progTotalEp')?.addEventListener('input', (e) => { d.progress.totalEpisodes = Math.max(0, parseInt(e.target.value, 10) || 0); renderDetailProgressSummaryOnly(); });
      $('btnProgEpMinus')?.addEventListener('click', () => { d.progress.episode = Math.max(0, (Number(d.progress.episode) || 0) - 1); renderDetailProgress(); });
      $('btnProgEpPlus')?.addEventListener('click', () => { d.progress.episode = (Number(d.progress.episode) || 0) + 1; if (d.status === 'wishlist') { d.status = 'in_progress'; syncDetailStatusPills(); } renderDetailProgress(); });
    } else if (d.mediaType === 'book') {
      const page = Number(d.progress.page) || 0;
      const tot = Number(d.progress.totalPages) || '';
      box.innerHTML = `
        <label style="font-size:0.74rem;color:var(--mm-muted);">Page</label>
        <input type="number" id="progPage" class="mm-input" min="0" value="${page}">
        <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" id="btnProgPage10">+10</button>
        <button type="button" class="mm-btn mm-btn-sm" id="btnProgPage25">+25</button>
        <label style="font-size:0.74rem;color:var(--mm-muted);">/ Total pages</label>
        <input type="number" id="progTotalPages" class="mm-input" min="0" placeholder="?" value="${tot}">
      `;
      $('progPage')?.addEventListener('input', (e) => { d.progress.page = Math.max(0, parseInt(e.target.value, 10) || 0); renderDetailProgressSummaryOnly(); });
      $('progTotalPages')?.addEventListener('input', (e) => { d.progress.totalPages = Math.max(0, parseInt(e.target.value, 10) || 0); renderDetailProgressSummaryOnly(); });
      $('btnProgPage10')?.addEventListener('click', () => { d.progress.page = (Number(d.progress.page) || 0) + 10; if (d.status === 'wishlist') { d.status = 'in_progress'; syncDetailStatusPills(); } renderDetailProgress(); });
      $('btnProgPage25')?.addEventListener('click', () => { d.progress.page = (Number(d.progress.page) || 0) + 25; if (d.status === 'wishlist') { d.status = 'in_progress'; syncDetailStatusPills(); } renderDetailProgress(); });
    } else if (d.mediaType === 'game') {
      const hours = Number(d.progress.hours) || 0;
      const tot = Number(d.progress.totalHours) || '';
      box.innerHTML = `
        <label style="font-size:0.74rem;color:var(--mm-muted);">Hours played</label>
        <input type="number" id="progHours" class="mm-input" min="0" step="0.5" value="${hours}">
        <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" id="btnProgHour1">+1h</button>
        <label style="font-size:0.74rem;color:var(--mm-muted);">/ Est. length (h)</label>
        <input type="number" id="progTotalHours" class="mm-input" min="0" placeholder="?" value="${tot}">
      `;
      $('progHours')?.addEventListener('input', (e) => { d.progress.hours = Math.max(0, parseFloat(e.target.value) || 0); renderDetailProgressSummaryOnly(); });
      $('progTotalHours')?.addEventListener('input', (e) => { d.progress.totalHours = Math.max(0, parseFloat(e.target.value) || 0); renderDetailProgressSummaryOnly(); });
      $('btnProgHour1')?.addEventListener('click', () => { d.progress.hours = (Number(d.progress.hours) || 0) + 1; if (d.status === 'wishlist') { d.status = 'in_progress'; syncDetailStatusPills(); } renderDetailProgress(); });
    }
  }

  function syncDetailStatusPills() {
    if (!state.detail.draft) return;
    document.querySelectorAll('#detailStatusGroup [data-detail-status]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.detailStatus === state.detail.draft.status);
    });
  }

  function renderDetailProgressSummaryOnly() {
    const sumEl = $('detailProgressSummary');
    if (!sumEl || !state.detail.draft) return;
    const s = getProgressSummary(state.detail.draft);
    sumEl.textContent = s ? s.text : '';
  }

  function renderDetailStars() {
    const d = state.detail.draft;
    const picker = $('detailStarsPicker');
    const txt = $('detailRatingText');
    if (!picker || !d) return;

    const val = Number(d.rating) || 0;
    if (txt) txt.textContent = val > 0 ? `${val} / 5` : 'Unrated';

    let html = '';
    for (let i = 1; i <= 5; i++) {
      const fillState = val >= i ? 'full' : val >= i - 0.5 ? 'half' : 'empty';
      html += `
        <span class="mm-star-slot">
          ${renderHalfStarSvg(fillState, `${i}_${val}`)}
          <button type="button" class="mm-star-half-btn mm-star-half-left" data-star-val="${i - 0.5}" title="${i - 0.5} / 5"></button>
          <button type="button" class="mm-star-half-btn mm-star-half-right" data-star-val="${i}" title="${i} / 5"></button>
        </span>
      `;
    }
    picker.innerHTML = html;

    picker.querySelectorAll('[data-star-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = parseFloat(btn.dataset.starVal);
        d.rating = d.rating === picked ? null : picked;
        renderDetailStars();
      });
    });
  }

  function renderDetailTags() {
    const d = state.detail.draft;
    const wrap = $('detailTagsList');
    if (!wrap || !d) return;
    wrap.innerHTML = (d.tags || []).map((t, idx) => `
      <span class="mm-tag-chip">
        #${escapeHtml(t)}
        <button type="button" data-rm-tag="${idx}" aria-label="Remove ${escapeHtml(t)}">&times;</button>
      </span>
    `).join('');

    wrap.querySelectorAll('[data-rm-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        d.tags.splice(Number(btn.dataset.rmTag), 1);
        renderDetailTags();
      });
    });
  }

  function renderDetailRatings() {
    const d = state.detail.draft;
    const area = $('detailRatingsArea');
    if (!d || !area) return;

    const sources = Array.isArray(d.ratings?.sources) ? d.ratings.sources : [];
    const gInfo = getGlobalRatingInfo(d);

    if (!sources.length && !gInfo) {
      area.innerHTML = `
        <div class="mm-ratings-box">
          <div style="font-size:0.78rem;color:var(--mm-muted);">
            No public ratings stored yet. Click <strong>“↻ Refresh ratings”</strong> to pull available scores (TMDB, IMDb, Rotten Tomatoes, Metacritic, TVMaze, AniList, MyAnimeList, Google Books, Open Library, Steam, RAWG) and compute the global average.
          </div>
        </div>
      `;
      return;
    }

    const avgDisplay = gInfo ? gInfo.avg.toFixed(1) : '—';
    const avgTier = gInfo ? gInfo.tier : '';

    const chipsHtml = sources.map((s) => {
      const tier = scoreTierClass(s.score10);
      const votesTxt = formatVotes(s.votes);
      const inner = `
        <span class="mm-rating-chip-src">${escapeHtml(s.source)}</span>
        <span class="mm-rating-chip-val ${tier}">${escapeHtml(s.display || `${Number(s.score10).toFixed(1)}/10`)}</span>
        <span class="mm-rating-chip-votes">${votesTxt ? `${votesTxt} votes` : `≈ ${Number(s.score10).toFixed(1)}/10`}</span>
      `;
      const href = safeUrl(s.url || '');
      return href
        ? `<a class="mm-rating-chip" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
        : `<div class="mm-rating-chip">${inner}</div>`;
    }).join('');

    area.innerHTML = `
      <div class="mm-ratings-box">
        <div class="mm-global-avg-pill ${avgTier}">
          <span class="mm-rating-chip-src">Global Average</span>
          <span class="mm-global-avg-num ${avgTier}">${avgDisplay}<span style="font-size:0.78rem;color:var(--mm-muted);font-weight:600;">/10</span></span>
          <span class="mm-global-avg-sub">${sources.length} source${sources.length > 1 ? 's' : ''}</span>
        </div>
        <div class="mm-ratings-sources">${chipsHtml}</div>
      </div>
    `;
  }

  function renderDetailProviders() {
    const d = state.detail.draft;
    const area = $('detailProvidersArea');
    const linksEl = $('detailQuickLinks');
    if (!d || !area || !linksEl) return;

    const wp = d.watchProviders || {};
    const aliases = getActiveSubAliases();
    const groups = [
      { key: 'flatrate', label: 'Included with subscription (FR)' },
      { key: 'free', label: 'Free / Ad-supported (FR)' },
      { key: 'rent', label: 'Rent VOD (FR)' },
      { key: 'buy', label: 'Buy digital (FR)' }
    ];

    let html = '';
    const linkHref = safeUrl(wp.link) || `https://www.justwatch.com/fr/recherche?q=${encodeURIComponent(d.title || '')}`;

    for (const grp of groups) {
      const list = wp[grp.key] || [];
      if (!list.length) continue;
      html += `
        <div class="mm-provider-group">
          <div class="mm-provider-group-title">${grp.label}</div>
          <div class="mm-provider-list">
            ${list.map((p) => {
              const subMatch = (grp.key === 'flatrate' || grp.key === 'free') && isProviderSubscribed(p.name, aliases);
              return `
                <a class="mm-provider-badge ${subMatch ? 'is-subscribed' : ''}" href="${escapeHtml(linkHref)}" target="_blank" rel="noopener noreferrer" title="${subMatch ? 'Included in your subscriptions' : p.name}">
                  ${safeUrl(p.logo) ? `<img src="${escapeHtml(safeUrl(p.logo))}" alt="">` : ''}
                  <span>${escapeHtml(p.name)}${subMatch ? ' ✓' : ''}</span>
                </a>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (Array.isArray(wp.externalLinks) && wp.externalLinks.length) {
      html += `
        <div class="mm-provider-group">
          <div class="mm-provider-group-title">Official Platforms / Stores</div>
          <div class="mm-provider-list">
            ${wp.externalLinks.filter((l) => safeUrl(l.url)).map((l) => {
              const subMatch = isProviderSubscribed(l.name, aliases);
              return `<a class="mm-provider-badge ${subMatch ? 'is-subscribed' : ''}" href="${escapeHtml(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.name)}${subMatch ? ' ✓' : ''} &nearr;</a>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (!html) {
      if (d.mediaType === 'movie' || d.mediaType === 'tv' || d.mediaType === 'anime') {
        html = `<div style="font-size:0.76rem;color:var(--mm-muted);">No FR streaming offers loaded yet. Click “↻ Refresh” (requires TMDB key) or use the quick links below.</div>`;
      } else {
        html = `<div style="font-size:0.76rem;color:var(--mm-muted);">Quick links to reviews, bookstores, and stores:</div>`;
      }
    }

    area.innerHTML = html;

    const quickLinks = getContextualLinks(d);
    linksEl.innerHTML = quickLinks.map((l) =>
      `<a class="mm-ext-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${l.custom ? '★ ' : ''}${escapeHtml(l.label)} &nearr;</a>`
    ).join('');
  }

  async function saveDetailDraft() {
    const d = state.detail.draft;
    if (!d) return;

    d.review = ($('detailReview')?.value || '').trim();
    d.finishedAt = ($('detailFinishedAt')?.value || '').trim() || null;
    if (d.status === 'completed' && !d.finishedAt) {
      d.finishedAt = todayYmd();
    }
    d.updatedAt = new Date().toISOString();

    const idx = state.items.findIndex((it) => it.id === d.id);
    const prevStatus = idx >= 0 ? state.items[idx].status : null;
    if (idx >= 0) state.items[idx] = d;
    else state.items.unshift(d);

    let createdLog = null;
    if (d.status === 'completed' && prevStatus !== 'completed') {
      createdLog = {
        id: generateId('log'),
        mediaId: d.id,
        loggedDate: d.finishedAt || todayYmd(),
        action: 'completed',
        rating: d.rating,
        note: d.review.slice(0, 400),
        createdAt: d.updatedAt
      };
      state.logs.unshift(createdLog);
    }

    saveLocalState();
    renderAll();
    closeModal('modalDetail');
    await syncPostAction({ action: 'upsert_item', item: d, log: createdLog });
    showToast('Saved!');
  }

  async function logRewatchToday() {
    const d = state.detail.draft;
    if (!d) return;
    d.rewatchCount = (Number(d.rewatchCount) || 0) + 1;
    d.status = 'completed';
    d.finishedAt = todayYmd();
    d.updatedAt = new Date().toISOString();
    $('detailRewatchCount').textContent = `${d.rewatchCount}×`;
    $('detailFinishedAt').value = d.finishedAt;

    const newLog = {
      id: generateId('log'),
      mediaId: d.id,
      loggedDate: todayYmd(),
      action: 'rewatch',
      rating: d.rating,
      note: ($('detailReview')?.value || '').trim().slice(0, 400),
      createdAt: d.updatedAt
    };

    const idx = state.items.findIndex((it) => it.id === d.id);
    if (idx >= 0) state.items[idx] = JSON.parse(JSON.stringify(d));
    state.logs.unshift(newLog);
    saveLocalState();
    renderAll();
    await syncPostAction({ action: 'upsert_item', item: d, log: newLog });
    showToast('Rewatch / reread logged to diary!');
  }

  async function deleteCurrentDetailItem() {
    const d = state.detail.draft;
    if (!d) return;
    if (!window.confirm(`Permanently delete “${d.title}” from your library?`)) return;

    state.items = state.items.filter((it) => it.id !== d.id);
    state.logs = state.logs.filter((l) => l.mediaId !== d.id);
    saveLocalState();
    renderAll();
    closeModal('modalDetail');
    await syncPostAction({ action: 'delete_item', id: d.id });
    showToast('Item deleted.');
  }

  // ── Settings Modal (D1 + PIN, Subscriptions, API Keys, Shortcuts, Backup) ──
  function openSettingsModal() {
    $('inputUserId').value = state.userId || 'usr_perso';
    $('inputPin').value = '';
    $('pinStatusMsg').textContent = state.pinHash
      ? 'A PIN code is stored locally for this ID.'
      : 'No PIN saved on this device (leave blank if your D1 database is unlocked).';
    $('inputTmdbKey').value = state.settings.tmdbKeyOverride || '';
    $('inputRawgKey').value = state.settings.rawgKeyOverride || '';
    $('inputOmdbKey').value = state.settings.omdbKeyOverride || '';
    if ($('inputDeepSeekKey')) $('inputDeepSeekKey').value = state.settings.deepseekKeyOverride || '';
    if ($('inputSteamProfile')) $('inputSteamProfile').value = state.settings.steamProfileUrl || '';
    if ($('inputSteamKey')) $('inputSteamKey').value = state.settings.steamKeyOverride || '';
    if ($('steamImportStatus')) $('steamImportStatus').textContent = '';

    renderSubscriptionsEditor();
    renderCustomShortcutsEditor();
    updateApiConfigDisplay();
    setSyncStatus(state.syncStatus);
    openModal('modalSettings');
  }

  function renderSubscriptionsEditor() {
    const wrap = $('subscriptionsList');
    if (!wrap) return;
    const active = new Set(state.settings.subscriptions || []);
    wrap.innerHTML = FR_SUBSCRIPTIONS.map((sub) => `
      <button type="button" class="mm-pill ${active.has(sub.id) ? 'active-green' : ''}" data-sub-toggle="${sub.id}">
        ${active.has(sub.id) ? '✓ ' : ''}${escapeHtml(sub.label)}
      </button>
    `).join('');

    wrap.querySelectorAll('[data-sub-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.subToggle;
        const set = new Set(state.settings.subscriptions || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        state.settings.subscriptions = Array.from(set);
        renderSubscriptionsEditor();
      });
    });
  }

  function renderCustomShortcutsEditor() {
    const wrap = $('customShortcutsList');
    if (!wrap) return;
    const list = state.settings.customShortcuts || [];
    if (!list.length) {
      wrap.innerHTML = `<div style="font-size:0.75rem;color:var(--mm-muted);">No custom shortcuts yet.</div>`;
      return;
    }
    wrap.innerHTML = list.map((sc, idx) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.4rem 0.6rem;background:var(--mm-bg);border:1px solid var(--mm-border);border-radius:6px;font-size:0.76rem;">
        <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          <strong>${escapeHtml(sc.label)}</strong>
          <span style="color:var(--mm-muted);"> (${sc.type === 'all' ? 'All' : MEDIA_TYPES[sc.type]?.short || sc.type}) — ${escapeHtml(sc.url)}</span>
        </div>
        <button type="button" class="mm-btn mm-btn-sm mm-btn-ghost" data-del-shortcut="${idx}">&times;</button>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-del-shortcut]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.settings.customShortcuts.splice(Number(btn.dataset.delShortcut), 1);
        renderCustomShortcutsEditor();
      });
    });
  }

  async function saveSettingsAndSync() {
    state.settings.tmdbKeyOverride = ($('inputTmdbKey')?.value || '').trim();
    state.settings.rawgKeyOverride = ($('inputRawgKey')?.value || '').trim();
    state.settings.omdbKeyOverride = ($('inputOmdbKey')?.value || '').trim();
    if ($('inputDeepSeekKey')) state.settings.deepseekKeyOverride = $('inputDeepSeekKey').value.trim();
    if ($('inputSteamProfile')) state.settings.steamProfileUrl = $('inputSteamProfile').value.trim();
    if ($('inputSteamKey')) state.settings.steamKeyOverride = $('inputSteamKey').value.trim();
    saveLocalState();
    updateApiConfigDisplay();
    renderAll();

    // Sync settings (excluding raw private keys? We store subscriptions + customShortcuts in D1 so they roam across devices)
    const cloudSettings = {
      subscriptions: state.settings.subscriptions,
      customShortcuts: state.settings.customShortcuts
    };
    await syncPostAction({ action: 'save_settings', settings: cloudSettings });
    closeModal('modalSettings');
    showToast('Settings saved!');
  }

  async function connectAndSyncWithPin() {
    const newUid = ($('inputUserId')?.value || '').trim() || 'usr_perso';
    const rawPin = ($('inputPin')?.value || '').trim();
    state.userId = newUid;
    if (rawPin) {
      state.pinHash = await hashPin(rawPin);
    }
    saveLocalState();

    // Verify PIN first
    try {
      const res = await fetch('/api/pin', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'verify' })
      });
      if (res.status === 401) {
        setSyncStatus('locked');
        $('pinStatusMsg').textContent = 'Incorrect or required PIN code for this user ID.';
        $('pinStatusMsg').style.color = 'var(--mm-amber)';
        return;
      }
    } catch (_) {
      // Fallback to direct pull
    }

    const ok = await syncPullFromCloud(false);
    if (ok) {
      $('pinStatusMsg').textContent = `Connected and synced with D1 (${state.userId}).`;
      $('pinStatusMsg').style.color = 'var(--mm-accent)';
    }
  }

  async function setOrChangePin() {
    const rawPin = ($('inputPin')?.value || '').trim();
    if (rawPin.length < 4) {
      showToast('Choose a PIN of at least 4 characters.');
      return;
    }
    const newUid = ($('inputUserId')?.value || '').trim() || 'usr_perso';
    state.userId = newUid;
    const newPinHash = await hashPin(rawPin);

    try {
      const res = await fetch('/api/pin', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'set', newPinHash })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not update PIN (enter the current PIN first if already set).');
        return;
      }
      state.pinHash = newPinHash;
      saveLocalState();
      $('pinStatusMsg').textContent = 'PIN code saved to Cloudflare D1!';
      $('pinStatusMsg').style.color = 'var(--mm-accent)';
      showToast('PIN code updated!');
      await syncPullFromCloud(true);
    } catch (_) {
      showToast('Cloudflare D1 unreachable.');
    }
  }

  async function pushLocalToCloud() {
    if (!state.items.length) {
      showToast('Your local library is empty.');
      return;
    }
    const btn = $('btnPushLocalToCloud');
    const origText = btn ? btn.textContent : '';
    if (btn) btn.disabled = true;

    const res = await syncBulkImport(
      state.items,
      state.logs,
      {
        subscriptions: state.settings.subscriptions,
        customShortcuts: state.settings.customShortcuts
      },
      (msg) => {
        if (btn) btn.textContent = msg;
      }
    );

    if (btn) {
      btn.disabled = false;
      btn.textContent = origText;
    }

    if (res.ok) {
      showToast(`✓ ${res.savedItems} items pushed to Cloudflare D1!`);
    } else {
      showToast(`Push failed (${res.savedItems}/${state.items.length} sent): ${res.error}`);
    }
  }

  // ── Exports & Imports ────────────────────────────────────────
  function exportLibraryJson() {
    const payload = {
      app: 'MyMediaShelf',
      version: 1,
      exportedAt: new Date().toISOString(),
      items: state.items,
      logs: state.logs,
      settings: {
        subscriptions: state.settings.subscriptions,
        customShortcuts: state.settings.customShortcuts
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mymediashelf-${todayYmd()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON backup downloaded!');
  }

  // ── List-Only Export (category, title, author, rating, review) ─
  function buildListOnlyRows() {
    const useFiltered = Boolean($('chkListOnlyFiltered')?.checked);
    const source = useFiltered ? getFilteredItems() : state.items;
    return source.map((it) => ({
      category: MEDIA_TYPES[it.mediaType]?.label || it.mediaType || '',
      title: String(it.title || '').trim(),
      author: String(it.creator || '').trim(),
      rating: it.rating !== null && it.rating !== undefined && Number(it.rating) > 0 ? Number(it.rating) : '',
      review: String(it.review || '').trim()
    }));
  }

  function escapeCsvCell(val) {
    const s = String(val ?? '');
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportListOnlyCsv() {
    const rows = buildListOnlyRows();
    if (!rows.length) {
      showToast('No items to export.');
      return;
    }
    const headers = ['category', 'title', 'author', 'rating', 'review'];
    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(headers.map((h) => escapeCsvCell(r[h])).join(','));
    }
    // Prepend UTF-8 BOM for proper accent handling in Excel / Sheets
    downloadFile('\uFEFF' + lines.join('\r\n'), `mymediashelf-list-only-${todayYmd()}.csv`, 'text/csv;charset=utf-8');
    showToast(`List-only CSV downloaded (${rows.length} items)!`);
  }

  function exportListOnlyJson() {
    const rows = buildListOnlyRows();
    if (!rows.length) {
      showToast('No items to export.');
      return;
    }
    downloadFile(JSON.stringify(rows, null, 2), `mymediashelf-list-only-${todayYmd()}.json`, 'application/json');
    showToast(`List-only JSON downloaded (${rows.length} items)!`);
  }

  function copyListOnlyText() {
    const rows = buildListOnlyRows();
    if (!rows.length) {
      showToast('No items to copy.');
      return;
    }
    const lines = ['category | title | author | rating | review'];
    for (const r of rows) {
      const cleanRev = r.review.replace(/\r?\n+/g, ' ');
      lines.push(`${r.category} | ${r.title} | ${r.author} | ${r.rating} | ${cleanRev}`);
    }
    copyToClipboard(lines.join('\n'), `List-only copied (${rows.length} items)!`);
  }

  async function importLibraryJson(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedItems = Array.isArray(parsed.items) ? parsed.items : [];
      const importedLogs = Array.isArray(parsed.logs) ? parsed.logs : [];
      if (!importedItems.length) {
        showToast('No items found in this JSON file.');
        return;
      }

      const byId = new Map(state.items.map((it) => [it.id, it]));
      for (const it of importedItems) {
        if (!it || !it.title) continue;
        const id = it.id || generateId('med');
        byId.set(id, { ...it, id });
      }
      state.items = Array.from(byId.values());

      const logById = new Map(state.logs.map((l) => [l.id, l]));
      for (const l of importedLogs) {
        if (!l || !l.mediaId) continue;
        const id = l.id || generateId('log');
        logById.set(id, { ...l, id });
      }
      state.logs = Array.from(logById.values());

      if (parsed.settings) {
        state.settings = { ...state.settings, ...parsed.settings };
      }

      state.pendingSync = true;
      saveLocalState();
      renderAll();
      const syncRes = await syncBulkImport(state.items, state.logs, {
        subscriptions: state.settings.subscriptions,
        customShortcuts: state.settings.customShortcuts
      });
      if (syncRes.ok) {
        showToast(`${importedItems.length} items imported & synced to D1!`);
      } else {
        showToast(`Imported locally (${importedItems.length}) — D1 sync failed: ${syncRes.error}`);
      }
    } catch (_) {
      showToast('Invalid JSON file.');
    }
  }

  // ── Goodreads CSV Parser & Importer ──────────────────────────
  function parseCsvText(text) {
    const cleanText = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < cleanText.length; i++) {
      const ch = cleanText[i];
      if (inQuotes) {
        if (ch === '"') {
          if (cleanText[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && cleanText[i + 1] === '\n') i++;
        row.push(field);
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    row.push(field);
    if (row.some((cell) => cell !== '')) rows.push(row);
    if (rows.length < 2) return [];

    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((cells) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cells[idx] !== undefined ? cells[idx] : '';
      });
      return obj;
    });
  }

  function cleanGoodreadsIsbn(raw) {
    return String(raw || '').replace(/[="\s-]/g, '').trim();
  }

  function cleanGoodreadsDate(raw) {
    const m = String(raw || '').trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!m) return null;
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  function cleanGoodreadsReview(reviewRaw, privateNotesRaw) {
    const decode = (s) => String(s || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>\s*<p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
    const rev = decode(reviewRaw);
    const notes = decode(privateNotesRaw);
    if (rev && notes) return `${rev}\n\n[Notes]\n${notes}`;
    return rev || notes;
  }

  function mapGoodreadsRowToItem(row) {
    const title = String(row['Title'] || '').trim();
    if (!title) return null;

    const bookId = String(row['Book Id'] || '').trim();
    const author = String(row['Author'] || '').replace(/\s+/g, ' ').trim();
    const isbn13 = cleanGoodreadsIsbn(row['ISBN13']);
    const isbn10 = cleanGoodreadsIsbn(row['ISBN']);
    const isbn = isbn13 || isbn10;
    const coverUrl = isbn ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg?default=false` : '';

    const rawRating = parseFloat(String(row['My Rating'] || '0').replace(',', '.'));
    const rating = Number.isFinite(rawRating) && rawRating > 0
      ? Math.max(0.5, Math.min(5, Math.round(rawRating * 2) / 2))
      : null;

    const pages = parseInt(row['Number of Pages'], 10);
    const totalPages = Number.isFinite(pages) && pages > 0 ? pages : 0;

    const origYear = parseInt(row['Original Publication Year'], 10);
    const pubYear = parseInt(row['Year Published'], 10);
    const releaseYear = Number.isFinite(origYear) && origYear >= 1000 && origYear <= 2100
      ? origYear
      : (Number.isFinite(pubYear) && pubYear >= 1000 && pubYear <= 2100 ? pubYear : null);

    const exclusiveShelf = String(row['Exclusive Shelf'] || '').trim().toLowerCase();
    const rawShelves = String(row['Bookshelves'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const shelvesLower = rawShelves.map((s) => s.toLowerCase());

    let status = 'wishlist';
    if (shelvesLower.includes('abandoned') || shelvesLower.includes('dnf')) {
      status = 'dropped';
    } else if (exclusiveShelf === 'read') {
      status = 'completed';
    } else if (exclusiveShelf === 'currently-reading') {
      status = 'in_progress';
    } else {
      status = 'wishlist';
    }

    const systemShelves = new Set(['to-read', 'currently-reading', 'read', 'abandoned', 'dnf']);
    const tags = [];
    const seenTags = new Set();
    for (const s of rawShelves) {
      const k = s.toLowerCase();
      if (systemShelves.has(k) || seenTags.has(k)) continue;
      seenTags.add(k);
      tags.push(s);
    }

    const finishedAt = cleanGoodreadsDate(row['Date Read']);
    const dateAddedYmd = cleanGoodreadsDate(row['Date Added']);
    const createdAt = dateAddedYmd ? `${dateAddedYmd}T12:00:00.000Z` : new Date().toISOString();
    const review = cleanGoodreadsReview(row['My Review'], row['Private Notes']);
    const readCount = parseInt(row['Read Count'], 10) || 0;
    const rewatchCount = readCount > 1 ? readCount - 1 : 0;

    return {
      id: bookId ? `gr_${bookId}` : generateId('med'),
      mediaType: 'book',
      title,
      originalTitle: '',
      creator: author,
      releaseYear,
      coverUrl,
      backdropUrl: '',
      synopsis: '',
      genres: [],
      runtimeInfo: totalPages ? `${totalPages} pages` : '',
      externalSource: 'goodreads',
      externalId: bookId,
      status,
      rating,
      isFavorite: false,
      review,
      tags,
      progress: totalPages ? { page: status === 'completed' ? totalPages : 0, totalPages } : {},
      watchProviders: {},
      ratings: { sources: [], globalAverage10: null },
      rewatchCount,
      finishedAt,
      createdAt,
      updatedAt: new Date().toISOString()
    };
  }

  async function importGoodreadsCsv(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (!rows.length || rows[0]['Title'] === undefined) {
        showToast('Unrecognized Goodreads CSV format (missing Title column).');
        return;
      }

      let added = 0;
      let updated = 0;
      const touchedItems = [];
      const newLogs = [];
      const existingLogKeys = new Set(state.logs.map((l) => `${l.mediaId}::${l.loggedDate}`));

      for (const row of rows) {
        const mapped = mapGoodreadsRowToItem(row);
        if (!mapped) continue;

        const existing = state.items.find((it) =>
          it.id === mapped.id ||
          (mapped.externalId && it.externalSource === 'goodreads' && it.externalId === mapped.externalId) ||
          (it.mediaType === 'book' &&
            it.title.toLowerCase().trim() === mapped.title.toLowerCase().trim() &&
            it.creator.toLowerCase().trim() === mapped.creator.toLowerCase().trim())
        );

        let targetId = mapped.id;
        if (existing) {
          targetId = existing.id;
          existing.status = mapped.status;
          if (mapped.rating !== null) existing.rating = mapped.rating;
          if (mapped.review) existing.review = mapped.review;
          if (mapped.finishedAt) existing.finishedAt = mapped.finishedAt;
          if (mapped.rewatchCount > (existing.rewatchCount || 0)) existing.rewatchCount = mapped.rewatchCount;
          if (!existing.coverUrl && mapped.coverUrl) existing.coverUrl = mapped.coverUrl;
          if (!existing.runtimeInfo && mapped.runtimeInfo) existing.runtimeInfo = mapped.runtimeInfo;
          if (!existing.releaseYear && mapped.releaseYear) existing.releaseYear = mapped.releaseYear;
          const mergedTags = new Set([...(existing.tags || []), ...mapped.tags]);
          existing.tags = Array.from(mergedTags);
          existing.updatedAt = new Date().toISOString();
          touchedItems.push(existing);
          updated++;
        } else {
          state.items.push(mapped);
          touchedItems.push(mapped);
          added++;
        }

        if (mapped.status === 'completed' && mapped.finishedAt) {
          const lk = `${targetId}::${mapped.finishedAt}`;
          if (!existingLogKeys.has(lk)) {
            existingLogKeys.add(lk);
            newLogs.push({
              id: generateId('log'),
              mediaId: targetId,
              loggedDate: mapped.finishedAt,
              action: 'completed',
              rating: mapped.rating,
              note: mapped.review.slice(0, 400),
              createdAt: mapped.createdAt
            });
          }
        }
      }

      if (newLogs.length) {
        state.logs = [...newLogs, ...state.logs];
      }

      state.pendingSync = true;
      saveLocalState();
      renderAll();
      showToast(`Goodreads imported: ${added} added, ${updated} updated. Syncing D1…`);
      const syncRes = await syncBulkImport(touchedItems, newLogs);
      if (syncRes.ok) {
        showToast(`✓ Goodreads synced to D1 (${syncRes.savedItems} books saved)!`);
      } else {
        showToast(`Goodreads saved locally — D1 sync failed (${syncRes.savedItems}/${touchedItems.length}): ${syncRes.error}`);
      }
    } catch (_) {
      showToast('Error reading Goodreads CSV.');
    }
  }

  // ── IMDb CSV Importer (Ratings, Watchlist & Lists) ───────────
  function mapImdbRowToItem(row, isRatingsExport) {
    const title = String(row['Title'] || row['Original Title'] || '').trim();
    if (!title) return null;

    const imdbId = String(row['Const'] || '').trim();
    const titleType = String(row['Title Type'] || '').toLowerCase().trim();
    const isGame = titleType.includes('videogame') || titleType.includes('video game');
    const isTv = titleType.includes('tvseries') || titleType.includes('tvminiseries') || titleType.includes('tv series') || titleType.includes('tv mini series') || titleType.includes('episode');
    const mediaType = isGame ? 'game' : (isTv ? 'tv' : 'movie');

    const yearVal = parseInt(row['Year'], 10);
    const releaseYear = Number.isFinite(yearVal) && yearVal >= 1880 && yearVal <= 2100 ? yearVal : null;

    const mins = parseInt(row['Runtime (mins)'], 10);
    let runtimeInfo = '';
    if (Number.isFinite(mins) && mins > 0) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      runtimeInfo = h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
    }

    const genres = String(row['Genres'] || '')
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean)
      .slice(0, 6);

    const creator = String(row['Directors'] || '').trim();

    // IMDb personal rating is 1..10 -> convert cleanly to 0.5..5.0
    const userRating10 = parseFloat(String(row['Your Rating'] || '').replace(',', '.'));
    const rating = Number.isFinite(userRating10) && userRating10 > 0
      ? Math.max(0.5, Math.min(5, Math.round((userRating10 / 2) * 2) / 2))
      : null;

    const dateRated = cleanGoodreadsDate(row['Date Rated']);
    const dateCreated = cleanGoodreadsDate(row['Created']);
    const status = (rating !== null || isRatingsExport || dateRated) ? 'completed' : 'wishlist';

    // Public IMDb rating
    const pubScore = parseFloat(String(row['IMDb Rating'] || '').replace(',', '.'));
    const pubVotes = parseInt(String(row['Num Votes'] || '').replace(/[^\d]/g, ''), 10);
    const ratings = Number.isFinite(pubScore) && pubScore > 0
      ? {
          sources: [{
            source: 'IMDb',
            score10: Math.round(pubScore * 10) / 10,
            display: `${pubScore.toFixed(1)}/10`,
            votes: Number.isFinite(pubVotes) && pubVotes > 0 ? pubVotes : null,
            url: /^tt\d+$/i.test(imdbId) ? `https://www.imdb.com/title/${imdbId}/` : ''
          }],
          globalAverage10: Math.round(pubScore * 10) / 10,
          updatedAt: new Date().toISOString()
        }
      : { sources: [], globalAverage10: null };

    const review = String(row['Description'] || row['Comment'] || '').trim();
    const createdAt = (dateCreated || dateRated)
      ? `${dateCreated || dateRated}T12:00:00.000Z`
      : new Date().toISOString();

    return {
      id: /^tt\d+$/i.test(imdbId) ? `imdb_${imdbId}` : generateId('med'),
      mediaType,
      title,
      originalTitle: row['Original Title'] && row['Original Title'] !== title ? String(row['Original Title']).trim() : '',
      creator,
      releaseYear,
      coverUrl: '',
      backdropUrl: '',
      synopsis: '',
      genres,
      runtimeInfo,
      externalSource: /^tt\d+$/i.test(imdbId) ? 'imdb' : 'imdb_csv',
      externalId: imdbId,
      status,
      rating,
      isFavorite: rating === 5,
      review,
      tags: ['imdb'],
      progress: {},
      watchProviders: {},
      ratings,
      rewatchCount: 0,
      finishedAt: status === 'completed' ? (dateRated || null) : null,
      createdAt,
      updatedAt: new Date().toISOString()
    };
  }

  async function importImdbCsv(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (!rows.length || (rows[0]['Const'] === undefined && rows[0]['Title'] === undefined)) {
        showToast('Unrecognized IMDb CSV format (missing Const / Title columns).');
        return;
      }

      const isRatingsExport = rows.some((r) => String(r['Your Rating'] || '').trim() !== '') &&
        rows[0]['Date Rated'] !== undefined;

      let added = 0;
      let updated = 0;
      const newLogs = [];
      const existingLogKeys = new Set(state.logs.map((l) => `${l.mediaId}::${l.loggedDate}`));

      for (const row of rows) {
        const mapped = mapImdbRowToItem(row, isRatingsExport);
        if (!mapped) continue;

        const existing = state.items.find((it) =>
          it.id === mapped.id ||
          (mapped.externalId && it.externalId === mapped.externalId && it.mediaType === mapped.mediaType) ||
          (it.mediaType === mapped.mediaType &&
            it.title.toLowerCase().trim() === mapped.title.toLowerCase().trim() &&
            (!mapped.releaseYear || !it.releaseYear || Number(mapped.releaseYear) === Number(it.releaseYear)))
        );

        let targetId = mapped.id;
        if (existing) {
          targetId = existing.id;
          if (mapped.status === 'completed' && existing.status === 'wishlist') existing.status = 'completed';
          if (mapped.rating !== null) existing.rating = mapped.rating;
          if (mapped.finishedAt && !existing.finishedAt) existing.finishedAt = mapped.finishedAt;
          if (mapped.review && !existing.review) existing.review = mapped.review;
          if (mapped.ratings?.sources?.length) {
            existing.ratings = mergeRatingsPayload(existing.ratings, mapped.ratings);
          }
          if (!existing.runtimeInfo && mapped.runtimeInfo) existing.runtimeInfo = mapped.runtimeInfo;
          if (!existing.creator && mapped.creator) existing.creator = mapped.creator;
          if (!existing.genres?.length && mapped.genres?.length) existing.genres = mapped.genres;
          if (!existing.externalId && mapped.externalId) {
            existing.externalSource = mapped.externalSource;
            existing.externalId = mapped.externalId;
          }
          existing.updatedAt = new Date().toISOString();
          updated++;
        } else {
          state.items.push(mapped);
          added++;
        }

        if (mapped.status === 'completed' && mapped.finishedAt) {
          const lk = `${targetId}::${mapped.finishedAt}`;
          if (!existingLogKeys.has(lk)) {
            existingLogKeys.add(lk);
            newLogs.push({
              id: generateId('log'),
              mediaId: targetId,
              loggedDate: mapped.finishedAt,
              action: 'completed',
              rating: mapped.rating,
              note: mapped.review.slice(0, 400),
              createdAt: mapped.createdAt
            });
          }
        }
      }

      if (newLogs.length) {
        state.logs = [...newLogs, ...state.logs];
      }

      state.pendingSync = true;
      saveLocalState();
      renderAll();
      showToast(`IMDb imported: ${added} added, ${updated} updated. Syncing D1…`);
      const syncRes = await syncBulkImport(state.items, newLogs);
      if (syncRes.ok) {
        showToast(`✓ IMDb synced to D1 (${added + updated} titles)! Click “Fill missing covers & ratings” for posters.`);
      } else {
        showToast(`IMDb saved locally — D1 sync failed (${syncRes.savedItems}/${state.items.length}): ${syncRes.error}`);
      }
    } catch (_) {
      showToast('Error reading IMDb CSV.');
    }
  }

  // ── Steam Profile Importer ───────────────────────────────────
  async function importFromSteamProfile() {
    const profileUrl = ($('inputSteamProfile')?.value || '').trim();
    const steamKey = ($('inputSteamKey')?.value || '').trim();
    const includeOwned = $('chkSteamOwned')?.checked !== false;
    const includeWishlist = $('chkSteamWishlist')?.checked !== false;
    const statusEl = $('steamImportStatus');
    const btn = $('btnImportSteam');

    if (!profileUrl) {
      showToast('Paste your Steam profile URL or SteamID64 first.');
      return;
    }
    if (!includeOwned && !includeWishlist) {
      showToast('Check at least “Owned games” or “Public wishlist”.');
      return;
    }

    state.settings.steamProfileUrl = profileUrl;
    state.settings.steamKeyOverride = steamKey;
    saveLocalState();

    btn.disabled = true;
    btn.textContent = 'Importing…';
    if (statusEl) {
      statusEl.style.color = 'var(--mm-muted)';
      statusEl.textContent = 'Connecting to Steam and fetching your games…';
    }

    try {
      const params = new URLSearchParams({
        profile: profileUrl,
        owned: includeOwned ? '1' : '0',
        wishlist: includeWishlist ? '1' : '0'
      });
      const headers = {};
      if (steamKey) headers['X-Steam-Key'] = steamKey;

      const res = await fetch(`/api/steam-import?${params.toString()}`, { headers });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (statusEl) {
          statusEl.style.color = 'var(--mm-amber)';
          statusEl.textContent = data.error || 'Steam import failed.';
        }
        showToast(data.error || 'Steam import failed.');
        return;
      }

      let added = 0;
      let updated = 0;
      const now = new Date().toISOString();

      for (const g of (data.games || [])) {
        const appId = String(g.appId || '');
        if (!appId || !g.title) continue;
        const hours = Number(g.playtimeHours) || 0;
        const isWishlist = g.sourceList === 'wishlist';
        const status = isWishlist ? 'wishlist' : (hours > 0 ? 'in_progress' : 'wishlist');
        const id = `steam_${appId}`;

        const existing = state.items.find((it) =>
          it.id === id ||
          (it.mediaType === 'game' && it.externalSource === 'steam' && String(it.externalId) === appId) ||
          (it.mediaType === 'game' && it.title.toLowerCase().trim() === g.title.toLowerCase().trim())
        );

        if (existing) {
          if (!existing.coverUrl && g.coverUrl) existing.coverUrl = g.coverUrl;
          if (!existing.backdropUrl && g.backdropUrl) existing.backdropUrl = g.backdropUrl;
          if (!isWishlist && hours > (Number(existing.progress?.hours) || 0)) {
            existing.progress = { ...(existing.progress || {}), hours };
            if (existing.status === 'wishlist') existing.status = 'in_progress';
          }
          existing.updatedAt = now;
          updated++;
        } else {
          const ratings = g.metacritic > 0
            ? {
                sources: [{ source: 'Metacritic', score10: g.metacritic / 10, display: `${g.metacritic}/100` }],
                globalAverage10: Math.round((g.metacritic / 10) * 10) / 10,
                updatedAt: now
              }
            : { sources: [], globalAverage10: null };

          state.items.push({
            id,
            mediaType: 'game',
            title: g.title,
            originalTitle: '',
            creator: g.creator || 'Steam / PC',
            releaseYear: g.releaseYear || null,
            coverUrl: g.coverUrl || '',
            backdropUrl: g.backdropUrl || '',
            synopsis: '',
            genres: Array.isArray(g.genres) ? g.genres : [],
            runtimeInfo: hours > 0 ? `${hours}h played` : '',
            externalSource: 'steam',
            externalId: appId,
            status,
            rating: null,
            isFavorite: false,
            review: '',
            tags: isWishlist ? ['steam', 'wishlist'] : ['steam'],
            progress: hours > 0 ? { hours } : {},
            watchProviders: {
              country: 'FR',
              externalLinks: [{ name: 'Steam', url: `https://store.steampowered.com/app/${appId}/` }]
            },
            ratings,
            rewatchCount: 0,
            finishedAt: null,
            createdAt: now,
            updatedAt: now
          });
          added++;
        }
      }

      state.pendingSync = true;
      saveLocalState();
      renderAll();
      const syncRes = await syncBulkImport(state.items, []);

      const warnText = (data.warnings || []).length ? ` — ${data.warnings[0]}` : '';
      const syncNote = syncRes.ok ? ' (D1 synced ✓)' : ` (D1 sync failed: ${syncRes.error})`;
      if (statusEl) {
        statusEl.style.color = syncRes.ok ? 'var(--mm-accent)' : 'var(--mm-amber)';
        statusEl.textContent = `✓ Imported: ${added} added, ${updated} updated (${data.ownedCount || 0} owned, ${data.wishlistCount || 0} wishlist)${syncNote}${warnText}`;
      }
      showToast(syncRes.ok ? `Steam imported & synced: ${added} new games!` : `Steam imported locally — D1 failed: ${syncRes.error}`);
    } catch (_) {
      if (statusEl) {
        statusEl.style.color = 'var(--mm-amber)';
        statusEl.textContent = 'Network error calling /api/steam-import.';
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Import Steam';
    }
  }

  function buildMarkdownLibrary() {
    const lines = [`# MyMediaShelf (${state.items.length} items)\n`];
    for (const [typeKey, meta] of Object.entries(MEDIA_TYPES)) {
      const subset = state.items.filter((it) => it.mediaType === typeKey);
      if (!subset.length) continue;
      lines.push(`## ${meta.icon} ${meta.plural} (${subset.length})`);
      for (const it of subset) {
        const stars = it.rating ? ` — ${it.rating}/5` : '';
        const fav = it.isFavorite ? ' ♥' : '';
        const st = STATUS_META[it.status]?.short || it.status;
        lines.push(`- **${it.title}**${it.releaseYear ? ` (${it.releaseYear})` : ''} [${st}]${stars}${fav}`);
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  function buildMarkdownDiary() {
    const entries = buildDiaryEntries().filter((e) =>
      (state.diaryFilter.year === 'all' || String(e.date || '').startsWith(state.diaryFilter.year)) &&
      (state.diaryFilter.type === 'all' || e.item.mediaType === state.diaryFilter.type)
    );
    const lines = [`# MyMediaShelf Diary${state.diaryFilter.year !== 'all' ? ' ' + state.diaryFilter.year : ''}\n`];
    for (const e of entries) {
      const m = MEDIA_TYPES[e.item.mediaType]?.short || '';
      const stars = e.rating ? ` — ${e.rating}/5` : '';
      lines.push(`- **${e.date}** · [${m}] **${e.item.title}**${stars}${e.item.isFavorite ? ' ♥' : ''}${e.note ? ` — _${e.note}_` : ''}`);
    }
    return lines.join('\n');
  }

  // ── AI Recommendations (DeepSeek) ────────────────────────────
  function buildTasteProfileForAi(mode, targetType) {
    const fmt = (it) => {
      const m = MEDIA_TYPES[it.mediaType]?.short || it.mediaType;
      const rev = it.review ? ` — note: "${it.review.replace(/\s+/g, ' ').slice(0, 110)}"` : '';
      return `(${m}) ${it.title}${it.releaseYear ? ' (' + it.releaseYear + ')' : ''}${it.rating ? ' ' + it.rating + '/5' : ''}${rev}`;
    };

    const loved = state.items
      .filter((it) => it.isFavorite || Number(it.rating) >= 4.5)
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
      .slice(0, 35)
      .map(fmt);

    const liked = state.items
      .filter((it) => !it.isFavorite && Number(it.rating) >= 3.5 && Number(it.rating) < 4.5)
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, 25)
      .map(fmt);

    const disliked = state.items
      .filter((it) => Number(it.rating) > 0 && Number(it.rating) <= 2.5)
      .slice(0, 20)
      .map(fmt);

    const recent = state.items
      .filter((it) => it.status === 'completed' && it.finishedAt)
      .sort((a, b) => String(b.finishedAt || '').localeCompare(String(a.finishedAt || '')))
      .slice(0, 15)
      .map(fmt);

    const excludedTitles = state.items
      .filter((it) => targetType === 'all' || it.mediaType === targetType)
      .map((it) => it.title)
      .slice(0, 220);

    const wishlistCandidates = mode === 'backlog'
      ? state.items
          .filter((it) => (it.status === 'wishlist' || it.status === 'in_progress') && (targetType === 'all' || it.mediaType === targetType))
          .slice(0, 75)
          .map((it) => ({
            id: it.id,
            type: MEDIA_TYPES[it.mediaType]?.short || it.mediaType,
            title: it.title,
            year: it.releaseYear || null,
            rating: getGlobalRatingInfo(it)?.avg || null,
            subs: getMatchingUserProviders(it).map((p) => p.name).join(', '),
            tags: (it.tags || []).slice(0, 4).join(', ')
          }))
      : [];

    return { loved, liked, disliked, recent, excludedTitles, wishlistCandidates };
  }

  function renderAiView() {
    const container = $('aiResultsContainer');
    if (!container) return;

    const isDiscover = state.ai.mode === 'discover';
    $('btnAiModeDiscover')?.classList.toggle('mm-btn-primary', isDiscover);
    $('btnAiModeDiscover')?.classList.toggle('mm-btn-ghost', !isDiscover);
    $('btnAiModeBacklog')?.classList.toggle('mm-btn-primary', !isDiscover);
    $('btnAiModeBacklog')?.classList.toggle('mm-btn-ghost', isDiscover);

    if (state.ai.loading) {
      container.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">✨</div>
          <h3>DeepSeek is analyzing your taste…</h3>
          <p>Cross-referencing your ratings, favorites, reviews, and active subscriptions.</p>
        </div>
      `;
      return;
    }

    if (state.ai.error) {
      container.innerHTML = `<div class="mm-alert mm-alert-warn">${escapeHtml(state.ai.error)}</div>`;
      return;
    }

    if (!state.ai.recommendations.length) {
      const ratedCount = state.items.filter((it) => Number(it.rating) > 0 || it.isFavorite).length;
      const wishCount = state.items.filter((it) => it.status === 'wishlist' || it.status === 'in_progress').length;
      container.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">✨</div>
          <h3>Ready for tailored recommendations?</h3>
          <p>Your shelf has <strong>${ratedCount}</strong> rated/favorite titles and <strong>${wishCount}</strong> in Backlog / In Progress. Pick a type or mood above and hit “Recommend”.</p>
          <button type="button" class="mm-btn mm-btn-primary" id="btnAiEmptyGo">✨ Get my first AI picks</button>
        </div>
      `;
      $('btnAiEmptyGo')?.addEventListener('click', runAiRecommendations);
      return;
    }

    const itemsById = new Map(state.items.map((it) => [it.id, it]));
    const summaryHtml = state.ai.summary
      ? `<div class="mm-ai-summary"><strong>Taste profile read:</strong> ${escapeHtml(state.ai.summary)}</div>`
      : '';

    const cardsHtml = state.ai.recommendations.map((rec, idx) => {
      const matchedItem = rec.id ? itemsById.get(rec.id) : null;
      const mType = matchedItem?.mediaType || (MEDIA_TYPES[rec.mediaType] ? rec.mediaType : 'movie');
      const meta = MEDIA_TYPES[mType] || MEDIA_TYPES.movie;
      const year = matchedItem?.releaseYear || rec.year || '';
      const creator = matchedItem?.creator || rec.creator || '';
      const similar = Array.isArray(rec.similarTo) ? rec.similarTo.filter(Boolean) : [];
      const alreadyOwned = matchedItem || findExistingItem({ mediaType: mType, title: rec.title, releaseYear: year });
      const isQuickRatingOpen = state.ai.ratingIdx === idx;
      const doneVerb = mType === 'book' ? 'Already read' : mType === 'game' ? 'Already played' : 'Already seen';

      let quickRateHtml = '';
      if (isQuickRatingOpen) {
        const val = Number(state.ai.draftRating) || 0;
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
          const fillState = val >= i ? 'full' : val >= i - 0.5 ? 'half' : 'empty';
          starsHtml += `
            <span class="mm-star-slot">
              ${renderHalfStarSvg(fillState, `ai_${idx}_${i}_${val}`)}
              <button type="button" class="mm-star-half-btn mm-star-half-left" data-ai-star-idx="${idx}" data-ai-star-val="${i - 0.5}" title="${i - 0.5} / 5"></button>
              <button type="button" class="mm-star-half-btn mm-star-half-right" data-ai-star-idx="${idx}" data-ai-star-val="${i}" title="${i} / 5"></button>
            </span>
          `;
        }
        quickRateHtml = `
          <div class="mm-ai-quick-rate">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
              <span style="font-size:0.72rem;font-weight:700;color:var(--mm-muted);">${doneVerb} — Quick rate</span>
              <span style="font-size:0.78rem;font-weight:800;color:var(--mm-accent);">${val > 0 ? val + ' / 5' : 'Pick a rating'}</span>
            </div>
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:0.6rem;">
              <div class="mm-stars-picker">${starsHtml}</div>
              <button type="button" class="mm-heart-btn ${state.ai.draftFav ? 'active' : ''}" data-ai-fav-toggle="${idx}" style="padding:0.28rem 0.62rem;font-size:0.73rem;">♥</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;justify-content:flex-end;">
              <button type="button" class="mm-btn mm-btn-sm mm-btn-ghost" data-ai-rate-cancel="${idx}">Cancel</button>
              <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" data-ai-rate-save="${idx}">${val > 0 ? `Save ${val}/5` : `Mark ${doneVerb}`}</button>
            </div>
          </div>
        `;
      }

      return `
        <article class="mm-ai-card">
          <div class="${matchedItem ? 'mm-ai-card-with-poster' : ''}">
            ${matchedItem ? `<div class="mm-ai-poster-sm">${renderPosterInner(matchedItem)}</div>` : ''}
            <div style="flex:1;min-width:0;">
              <div class="mm-ai-card-head">
                <div>
                  <h3 class="mm-ai-card-title">${escapeHtml(matchedItem?.title || rec.title)}</h3>
                  <div class="mm-ai-card-meta">
                    ${meta.icon} ${meta.label}${year ? ' · ' + year : ''}${creator ? ' · ' + escapeHtml(creator) : ''}
                  </div>
                </div>
                ${matchedItem && getGlobalRatingInfo(matchedItem)
                  ? `<span class="mm-global-inline ${getGlobalRatingInfo(matchedItem).tier}">${getGlobalRatingInfo(matchedItem).avg.toFixed(1)}/10</span>`
                  : ''}
              </div>
              ${rec.pitch ? `<p class="mm-ai-pitch" style="margin-top:0.5rem;">${escapeHtml(rec.pitch)}</p>` : ''}
            </div>
          </div>
          ${rec.reason ? `<div class="mm-ai-reason"><strong>Why for you:</strong> ${escapeHtml(rec.reason)}</div>` : ''}
          ${similar.length ? `<div class="mm-ai-similar"><span>Similar to:</span>${similar.map((s) => `<span class="mm-genre-chip">${escapeHtml(s)}</span>`).join('')}</div>` : ''}
          ${quickRateHtml}
          <div class="mm-ai-card-actions">
            ${alreadyOwned
              ? `
                <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" data-ai-open="${escapeHtml(alreadyOwned.id)}">Open card</button>
                ${alreadyOwned.rating
                  ? `<span class="mm-stars-inline" style="font-size:0.8rem;">${renderStarsText(alreadyOwned.rating)} ${alreadyOwned.rating}/5${alreadyOwned.isFavorite ? ' <span class="mm-heart-mini">♥</span>' : ''}</span>`
                  : `<button type="button" class="mm-btn mm-btn-sm" data-ai-rate-open="${idx}">✓ ${doneVerb} / Rate</button>`
                }
              `
              : `
                <button type="button" class="mm-btn mm-btn-sm mm-btn-primary" data-ai-add="${idx}">+ Backlog</button>
                <button type="button" class="mm-btn mm-btn-sm" data-ai-rate-open="${idx}">✓ ${doneVerb} / Rate</button>
                <button type="button" class="mm-btn mm-btn-sm mm-btn-ghost" data-ai-search="${idx}">Preview</button>
              `
            }
          </div>
        </article>
      `;
    }).join('');

    container.innerHTML = summaryHtml + `<div class="mm-ai-card-grid">${cardsHtml}</div>`;

    container.querySelectorAll('[data-ai-open]').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.aiOpen));
    });

    container.querySelectorAll('[data-ai-search]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = state.ai.recommendations[Number(btn.dataset.aiSearch)];
        if (!rec) return;
        openAddModal();
        setAddType(MEDIA_TYPES[rec.mediaType] ? rec.mediaType : 'movie');
        $('inputAutoSearch').value = rec.title || '';
        runAutoSearch();
      });
    });

    container.querySelectorAll('[data-ai-add]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rec = state.ai.recommendations[Number(btn.dataset.aiAdd)];
        if (!rec) return;
        btn.disabled = true;
        btn.textContent = 'Fetching poster…';
        await quickAddAiRecommendation(rec, btn, { status: 'wishlist' });
      });
    });

    container.querySelectorAll('[data-ai-rate-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.aiRateOpen);
        state.ai.ratingIdx = state.ai.ratingIdx === idx ? null : idx;
        state.ai.draftRating = null;
        state.ai.draftFav = false;
        renderAiView();
      });
    });

    container.querySelectorAll('[data-ai-rate-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ai.ratingIdx = null;
        state.ai.draftRating = null;
        state.ai.draftFav = false;
        renderAiView();
      });
    });

    container.querySelectorAll('[data-ai-star-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = parseFloat(btn.dataset.aiStarVal);
        state.ai.draftRating = state.ai.draftRating === picked ? null : picked;
        renderAiView();
      });
    });

    container.querySelectorAll('[data-ai-fav-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ai.draftFav = !state.ai.draftFav;
        renderAiView();
      });
    });

    container.querySelectorAll('[data-ai-rate-save]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.aiRateSave);
        const rec = state.ai.recommendations[idx];
        if (!rec) return;
        const rating = Number(state.ai.draftRating) || null;
        const isFavorite = Boolean(state.ai.draftFav);
        btn.disabled = true;
        btn.textContent = 'Saving…';
        await quickSaveAiAsCompleted(rec, rating, isFavorite, btn);
      });
    });
  }

  async function quickSaveAiAsCompleted(rec, rating, isFavorite, btn) {
    const itemsById = new Map(state.items.map((it) => [it.id, it]));
    const mType = MEDIA_TYPES[rec.mediaType] ? rec.mediaType : 'movie';
    const existing = (rec.id && itemsById.get(rec.id)) || findExistingItem({ mediaType: mType, title: rec.title, releaseYear: rec.year });
    const now = new Date().toISOString();

    if (existing) {
      existing.status = 'completed';
      if (rating) existing.rating = rating;
      existing.isFavorite = existing.isFavorite || isFavorite;
      if (!existing.finishedAt) existing.finishedAt = todayYmd();
      existing.updatedAt = now;
      const newLog = {
        id: generateId('log'),
        mediaId: existing.id,
        loggedDate: existing.finishedAt,
        action: 'completed',
        rating: existing.rating,
        note: '',
        createdAt: now
      };
      state.logs.unshift(newLog);
      state.ai.ratingIdx = null;
      saveLocalState();
      renderAll();
      await syncPostAction({ action: 'upsert_item', item: existing, log: newLog });
      showToast(`“${existing.title}” marked completed${rating ? ` (${rating}/5)` : ''}!`);
      return;
    }

    await quickAddAiRecommendation(rec, btn, {
      status: 'completed',
      rating,
      isFavorite
    });
    state.ai.ratingIdx = null;
    renderAiView();
  }

  async function quickAddAiRecommendation(rec, btn, opts = {}) {
    const targetStatus = opts.status || 'wishlist';
    const targetRating = opts.rating ?? null;
    const targetFav = Boolean(opts.isFavorite);
    const type = MEDIA_TYPES[rec.mediaType] ? rec.mediaType : 'movie';
    const title = String(rec.title || '').trim();
    if (!title) return;

    try {
      const res = await fetch(`/api/media-search?type=${encodeURIComponent(type)}&q=${encodeURIComponent(title)}`, {
        headers: getSearchHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        const results = data?.results || [];
        if (results.length > 0) {
          const targetYear = Number(rec.year) || null;
          const exact = results.find((r) =>
            r.title.toLowerCase() === title.toLowerCase() &&
            (!targetYear || !r.releaseYear || Math.abs(r.releaseYear - targetYear) <= 1)
          ) || (targetYear ? results.find((r) => r.releaseYear && Math.abs(r.releaseYear - targetYear) <= 1) : null) || results[0];

          const now = new Date().toISOString();
          let newItem = {
            id: generateId('med'),
            mediaType: exact.mediaType,
            title: exact.title,
            originalTitle: exact.originalTitle || '',
            creator: exact.creator || '',
            releaseYear: exact.releaseYear || null,
            coverUrl: exact.coverUrl || exact.fallbackCoverUrl || '',
            backdropUrl: exact.backdropUrl || exact.fallbackCoverUrl || '',
            synopsis: exact.synopsis || '',
            genres: exact.genres || [],
            runtimeInfo: exact.runtimeInfo || '',
            externalSource: exact.externalSource || '',
            externalId: exact.externalId || '',
            status: targetStatus,
            rating: targetRating,
            isFavorite: targetFav,
            review: '',
            tags: targetStatus === 'completed' ? [] : ['reco-ia'],
            progress: exact.progressDefaults ? { ...exact.progressDefaults } : {},
            watchProviders: exact.watchProviders || {},
            ratings: exact.ratings || { sources: [], globalAverage10: null },
            rewatchCount: 0,
            finishedAt: targetStatus === 'completed' ? todayYmd() : null,
            createdAt: now,
            updatedAt: now
          };
          if (exact.needsDetails) {
            newItem = await enrichItemDetails(newItem, { malId: exact.malId || '' });
          }
          let createdLog = null;
          if (targetStatus === 'completed') {
            createdLog = {
              id: generateId('log'),
              mediaId: newItem.id,
              loggedDate: newItem.finishedAt,
              action: 'completed',
              rating: targetRating,
              note: '',
              createdAt: now
            };
            state.logs.unshift(createdLog);
          }
          state.items.unshift(newItem);
          state.ai.ratingIdx = null;
          saveLocalState();
          renderAll();
          await syncPostAction({ action: 'upsert_item', item: newItem, log: createdLog });
          showToast(targetStatus === 'completed'
            ? `“${newItem.title}” added as Completed${targetRating ? ` (${targetRating}/5)` : ''}!`
            : `“${newItem.title}” added to Backlog!`);
          if (btn) btn.textContent = '✓ Added!';
          return;
        }
      }
    } catch (_) {}

    // Fallback manual entry if search finds nothing
    const now = new Date().toISOString();
    const fallbackItem = {
      id: generateId('med'),
      mediaType: type,
      title,
      originalTitle: rec.originalTitle || '',
      creator: rec.creator || '',
      releaseYear: Number(rec.year) || null,
      coverUrl: '',
      backdropUrl: '',
      synopsis: rec.pitch || '',
      genres: [],
      runtimeInfo: '',
      externalSource: 'deepseek_reco',
      externalId: '',
      status: targetStatus,
      rating: targetRating,
      isFavorite: targetFav,
      review: '',
      tags: ['reco-ia'],
      progress: {},
      watchProviders: {},
      ratings: { sources: [], globalAverage10: null },
      rewatchCount: 0,
      finishedAt: targetStatus === 'completed' ? todayYmd() : null,
      createdAt: now,
      updatedAt: now
    };
    let createdLog = null;
    if (targetStatus === 'completed') {
      createdLog = {
        id: generateId('log'),
        mediaId: fallbackItem.id,
        loggedDate: fallbackItem.finishedAt,
        action: 'completed',
        rating: targetRating,
        note: '',
        createdAt: now
      };
      state.logs.unshift(createdLog);
    }
    state.items.unshift(fallbackItem);
    state.ai.ratingIdx = null;
    saveLocalState();
    renderAll();
    await syncPostAction({ action: 'upsert_item', item: fallbackItem, log: createdLog });
    showToast(`"${title}" added${targetRating ? ` (${targetRating}/5)` : ''}!`);
  }

  async function runAiRecommendations() {
    if (state.ai.loading) return;
    state.ai.mediaType = $('aiTypeSelect')?.value || 'all';
    state.ai.mood = ($('aiMoodInput')?.value || '').trim();
    state.ai.loading = true;
    state.ai.error = '';
    renderAiView();

    const activeSubLabels = FR_SUBSCRIPTIONS
      .filter((s) => (state.settings.subscriptions || []).includes(s.id))
      .map((s) => s.label);

    const headers = getAuthHeaders({ 'Content-Type': 'application/json' });
    if (state.settings.deepseekKeyOverride) {
      headers['X-DeepSeek-Key'] = state.settings.deepseekKeyOverride.trim();
    }

    try {
      const res = await fetch('/api/media-recommend', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: state.ai.mode,
          mediaType: state.ai.mediaType,
          mood: state.ai.mood,
          subscriptions: activeSubLabels,
          profile: buildTasteProfileForAi(state.ai.mode, state.ai.mediaType)
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        state.ai.error = data.error || 'Could not generate AI recommendations.';
        state.ai.recommendations = [];
      } else {
        state.ai.summary = data.summary || '';
        state.ai.recommendations = Array.isArray(data.recommendations) ? data.recommendations : [];
      }
    } catch (_) {
      state.ai.error = 'Network error calling /api/media-recommend.';
    } finally {
      state.ai.loading = false;
      renderAiView();
    }
  }

  // ── Rate Tab (Random Unrated Media — Completed + In Progress) ─
  function getUnratedCompletedPool(typeFilter = null, scopeFilter = null) {
    const t = typeFilter === null ? state.rate.type : typeFilter;
    const scope = scopeFilter === null ? state.rate.scope : scopeFilter;
    return state.items.filter((it) => {
      if (Number(it.rating) > 0) return false;
      if (scope === 'completed' && it.status !== 'completed') return false;
      if (scope === 'in_progress' && it.status !== 'in_progress') return false;
      if (scope === 'active_and_done' && it.status !== 'completed' && it.status !== 'in_progress') return false;
      if (t !== 'all' && it.mediaType !== t) return false;
      return true;
    });
  }

  function updateRateNavBadge() {
    const totalUnrated = getUnratedCompletedPool('all', state.rate.scope).length;
    const badge = $('navRateCount');
    if (badge) {
      badge.textContent = String(totalUnrated);
      badge.classList.toggle('hidden', totalUnrated === 0);
    }
  }

  function pickNextUnratedItem(excludeId = null) {
    const pool = getUnratedCompletedPool();
    if (!pool.length) {
      state.rate.currentId = null;
      return null;
    }

    const skippedSet = new Set(state.rate.skippedIds || []);
    let candidates = pool.filter((it) => !skippedSet.has(it.id) && it.id !== excludeId);

    // Once every item has been skipped in this cycle, reset skips and cycle cleanly
    if (!candidates.length) {
      state.rate.skippedIds = [];
      candidates = pool.filter((it) => it.id !== excludeId);
      if (!candidates.length) candidates = pool;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.rate.currentId = chosen.id;
    state.rate.draftStatus = chosen.status === 'in_progress' ? 'completed' : chosen.status;
    state.rate.draftRating = null;
    state.rate.draftFavorite = Boolean(chosen.isFavorite);
    state.rate.draftReview = chosen.review || '';
    return chosen;
  }

  function renderRateStarsOnly() {
    const picker = $('rateStarsPicker');
    const txt = $('rateRatingText');
    if (!picker) return;
    const val = Number(state.rate.draftRating) || 0;
    if (txt) txt.textContent = val > 0 ? `${val} / 5` : 'Pick a rating';

    let html = '';
    for (let i = 1; i <= 5; i++) {
      const fillState = val >= i ? 'full' : val >= i - 0.5 ? 'half' : 'empty';
      html += `
        <span class="mm-star-slot">
          ${renderHalfStarSvg(fillState, `rt_${i}_${val}`)}
          <button type="button" class="mm-star-half-btn mm-star-half-left" data-rate-star="${i - 0.5}" title="${i - 0.5} / 5"></button>
          <button type="button" class="mm-star-half-btn mm-star-half-right" data-rate-star="${i}" title="${i} / 5"></button>
        </span>
      `;
    }
    picker.innerHTML = html;

    picker.querySelectorAll('[data-rate-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = parseFloat(btn.dataset.rateStar);
        state.rate.draftRating = state.rate.draftRating === picked ? null : picked;
        renderRateStarsOnly();
      });
    });

    const saveBtn = $('btnRateSaveNext');
    if (saveBtn) {
      const targetLbl = state.rate.draftStatus === 'completed' ? 'Done' : (STATUS_META[state.rate.draftStatus]?.short || '');
      saveBtn.textContent = val > 0
        ? `Save ${val}/5 (${targetLbl}) →`
        : 'Save & Next →';
    }
  }

  function renderRateView() {
    updateRateNavBadge();

    if ($('rateScopeSelect')) $('rateScopeSelect').value = state.rate.scope;

    document.querySelectorAll('#rateTypePills [data-rate-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rateType === state.rate.type);
    });

    const pool = getUnratedCompletedPool();
    const remBadge = $('rateRemainingBadge');
    if (remBadge) {
      remBadge.textContent = `${pool.length} left`;
    }
    const sesBadge = $('rateSessionBadge');
    if (sesBadge) {
      sesBadge.textContent = `${state.rate.sessionRatedCount} rated this session`;
      sesBadge.classList.toggle('hidden', state.rate.sessionRatedCount === 0);
    }

    const stage = $('rateStage');
    if (!stage) return;

    if (!pool.length) {
      stage.innerHTML = `
        <div class="mm-empty">
          <div class="mm-empty-icon">🎉</div>
          <h3>All caught up in this filter!</h3>
          <p>No unrated titles match this scope and category. Switch the filter above (e.g. “All unrated”) or pick another type.</p>
          ${state.rate.type !== 'all' ? '<button type="button" class="mm-btn mm-btn-primary" id="btnRateResetType">Show all types</button>' : ''}
        </div>
      `;
      $('btnRateResetType')?.addEventListener('click', () => {
        state.rate.type = 'all';
        state.rate.currentId = null;
        renderRateView();
      });
      return;
    }

    let current = pool.find((it) => it.id === state.rate.currentId);
    if (!current) {
      current = pickNextUnratedItem();
    }
    if (!current) return;

    const meta = MEDIA_TYPES[current.mediaType] || MEDIA_TYPES.movie;
    const curStatusMeta = STATUS_META[current.status] || STATUS_META.wishlist;
    const prog = getProgressSummary(current);
    const gInfo = getGlobalRatingInfo(current);
    const hasPrev = state.rate.historyIds.length > 0;

    stage.innerHTML = `
      <div class="mm-rate-card">
        <div class="mm-rate-poster">${renderPosterInner(current)}</div>
        <div class="mm-rate-body">
          <div>
            <h2 class="mm-rate-title">${escapeHtml(current.title)}</h2>
            <div class="mm-rate-meta">
              <span class="mm-status-chip ${curStatusMeta.cls}">Current: ${curStatusMeta.short}</span>
              <span>${meta.icon} ${meta.label}</span>
              ${current.releaseYear ? `<span>· ${current.releaseYear}</span>` : ''}
              ${current.creator ? `<span>· ${escapeHtml(current.creator)}</span>` : ''}
              ${prog ? `<span style="color:var(--mm-amber);font-weight:700;">· ${escapeHtml(prog.text)}</span>` : (current.runtimeInfo ? `<span>· ${escapeHtml(current.runtimeInfo)}</span>` : '')}
              ${current.finishedAt ? `<span>· Finished ${escapeHtml(current.finishedAt)}</span>` : ''}
              ${gInfo ? `<span class="mm-global-inline ${gInfo.tier}" title="Global average (${gInfo.count} sources)">Public ${gInfo.avg.toFixed(1)}/10</span>` : ''}
            </div>
          </div>

          ${current.genres?.length ? `<div style="display:flex;flex-wrap:wrap;gap:0.3rem;">${current.genres.slice(0, 5).map((g) => `<span class="mm-genre-chip">${escapeHtml(g)}</span>`).join('')}</div>` : ''}
          ${current.synopsis ? `<p class="mm-rate-synopsis">${escapeHtml(current.synopsis)}</p>` : ''}

          <div>
            <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--mm-muted);margin-bottom:0.4rem;">Status to save</div>
            <div class="mm-pills-scroll" id="rateStatusGroup">
              <button type="button" class="mm-pill ${state.rate.draftStatus === 'completed' ? 'active-green' : ''}" data-rate-status="completed">✓ Completed</button>
              <button type="button" class="mm-pill ${state.rate.draftStatus === 'in_progress' ? 'active' : ''}" data-rate-status="in_progress">▶ In Progress</button>
              <button type="button" class="mm-pill ${state.rate.draftStatus === 'dropped' ? 'active' : ''}" data-rate-status="dropped">⏸ Paused / Dropped</button>
              <button type="button" class="mm-pill ${state.rate.draftStatus === 'wishlist' ? 'active' : ''}" data-rate-status="wishlist">🔖 Unplayed / Backlog</button>
            </div>
          </div>

          <div class="mm-rate-stars-wrap">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
              <span style="font-size:0.74rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--mm-muted);">Your rating</span>
              <span id="rateRatingText" style="font-size:0.86rem;font-weight:800;color:var(--mm-accent);"></span>
            </div>
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:0.75rem;">
              <div id="rateStarsPicker" class="mm-stars-picker" aria-label="Rate from 0.5 to 5 stars"></div>
              <button type="button" id="btnRateFavorite" class="mm-heart-btn ${state.rate.draftFavorite ? 'active' : ''}">♥ Favorite</button>
            </div>
          </div>

          <div class="mm-field">
            <label for="rateReviewInput">Quick review (optional)</label>
            <textarea id="rateReviewInput" class="mm-textarea" style="min-height:70px;" placeholder="A quick thought about what you liked or didn't…">${escapeHtml(state.rate.draftReview)}</textarea>
          </div>

          <div class="mm-rate-actions">
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
              ${hasPrev ? '<button type="button" id="btnRateBack" class="mm-btn mm-btn-sm mm-btn-ghost">&larr; Previous</button>' : ''}
              <button type="button" id="btnRateSkip" class="mm-btn mm-btn-sm">Skip &rarr;</button>
              <button type="button" id="btnRateOpenDetail" class="mm-btn mm-btn-sm mm-btn-ghost">Full card</button>
            </div>
            <button type="button" id="btnRateSaveNext" class="mm-btn mm-btn-primary">Save &amp; Next &rarr;</button>
          </div>
        </div>
      </div>
      <div class="mm-rate-shortcuts-hint">
        Shortcuts: <kbd>1</kbd>–<kbd>5</kbd> rate · <kbd>H</kbd> favorite · <kbd>S</kbd> or <kbd>&rarr;</kbd> skip · <kbd>Enter</kbd> save &amp; next
      </div>
    `;

    renderRateStarsOnly();

    stage.querySelectorAll('[data-rate-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rate.draftStatus = btn.dataset.rateStatus;
        stage.querySelectorAll('[data-rate-status]').forEach((b) => {
          b.classList.remove('active', 'active-green');
          if (b.dataset.rateStatus === state.rate.draftStatus) {
            b.classList.add(b.dataset.rateStatus === 'completed' ? 'active-green' : 'active');
          }
        });
        renderRateStarsOnly();
      });
    });

    $('btnRateFavorite')?.addEventListener('click', () => {
      state.rate.draftFavorite = !state.rate.draftFavorite;
      $('btnRateFavorite').classList.toggle('active', state.rate.draftFavorite);
    });

    $('rateReviewInput')?.addEventListener('input', (e) => {
      state.rate.draftReview = e.target.value;
    });

    $('btnRateSkip')?.addEventListener('click', skipCurrentRateItem);
    $('btnRateBack')?.addEventListener('click', goBackRateItem);
    $('btnRateOpenDetail')?.addEventListener('click', () => openDetailModal(current.id));
    $('btnRateSaveNext')?.addEventListener('click', saveCurrentRateItemAndNext);
  }

  function skipCurrentRateItem() {
    const curId = state.rate.currentId;
    if (curId) {
      state.rate.historyIds.push(curId);
      if (state.rate.historyIds.length > 30) state.rate.historyIds.shift();
      if (!state.rate.skippedIds.includes(curId)) {
        state.rate.skippedIds.push(curId);
      }
    }
    pickNextUnratedItem(curId);
    renderRateView();
  }

  function goBackRateItem() {
    const prevId = state.rate.historyIds.pop();
    if (!prevId) return;
    const item = state.items.find((it) => it.id === prevId);
    if (!item || Number(item.rating) > 0) {
      renderRateView();
      return;
    }
    state.rate.skippedIds = state.rate.skippedIds.filter((id) => id !== prevId);
    state.rate.currentId = prevId;
    state.rate.draftStatus = item.status === 'in_progress' ? 'completed' : item.status;
    state.rate.draftRating = null;
    state.rate.draftFavorite = Boolean(item.isFavorite);
    state.rate.draftReview = item.review || '';
    renderRateView();
  }

  async function saveCurrentRateItemAndNext() {
    const item = state.items.find((it) => it.id === state.rate.currentId);
    if (!item) return;

    const ratingVal = Number(state.rate.draftRating) || 0;
    const nextStatus = state.rate.draftStatus || item.status;
    const statusChanged = nextStatus !== item.status;

    if (ratingVal <= 0 && !statusChanged) {
      showToast('Pick a rating between 0.5 and 5 stars (or change status) first.');
      return;
    }

    const prevStatus = item.status;
    item.status = nextStatus;
    if (ratingVal > 0) item.rating = ratingVal;
    item.isFavorite = Boolean(state.rate.draftFavorite);
    item.review = ($('rateReviewInput')?.value ?? state.rate.draftReview ?? '').trim();
    if (nextStatus === 'completed' && !item.finishedAt) {
      item.finishedAt = todayYmd();
    }
    item.updatedAt = new Date().toISOString();

    let createdLog = null;
    if (nextStatus === 'completed' && prevStatus !== 'completed') {
      createdLog = {
        id: generateId('log'),
        mediaId: item.id,
        loggedDate: item.finishedAt || todayYmd(),
        action: 'completed',
        rating: item.rating,
        note: item.review.slice(0, 400),
        createdAt: item.updatedAt
      };
      state.logs.unshift(createdLog);
    }

    if (ratingVal > 0) state.rate.sessionRatedCount++;
    state.rate.skippedIds = state.rate.skippedIds.filter((id) => id !== item.id);
    const prevTitle = item.title;
    const prevMsg = ratingVal > 0
      ? `“${prevTitle}” rated ${ratingVal}/5 (${STATUS_META[nextStatus]?.short || nextStatus})!`
      : `“${prevTitle}” moved to “${STATUS_META[nextStatus]?.short || nextStatus}”.`;

    saveLocalState();
    pickNextUnratedItem(item.id);
    renderLibrary();
    renderRateView();

    showToast(prevMsg);
    await syncPostAction({ action: 'upsert_item', item, log: createdLog });
  }

  // ── Tab Switching ────────────────────────────────────────────
  function switchTab(tab) {
    state.activeTab = tab;
    $('viewLibrary').classList.toggle('hidden', tab !== 'library');
    $('viewRate')?.classList.toggle('hidden', tab !== 'rate');
    $('viewDiary').classList.toggle('hidden', tab !== 'diary');
    $('viewStats').classList.toggle('hidden', tab !== 'stats');
    $('viewPicker').classList.toggle('hidden', tab !== 'picker');
    $('viewAi')?.classList.toggle('hidden', tab !== 'ai');

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    if (tab === 'library') renderLibrary();
    if (tab === 'rate') renderRateView();
    if (tab === 'diary') renderDiary();
    if (tab === 'stats') renderStats();
    if (tab === 'picker') {
      renderTagSelectors();
      updatePickerPoolBadge();
      if (!$('pickerStage').innerHTML.trim()) {
        $('pickerStage').innerHTML = `<div class="mm-empty"><div class="mm-empty-icon">🎲</div><h3>Ready to decide?</h3><p>Pick your filters above, then launch a random roll or a 1v1 duel.</p></div>`;
      }
    }
    if (tab === 'ai') renderAiView();
  }

  function renderAll() {
    syncFilterButtonsUi();
    updateRateNavBadge();
    renderLibrary();
    if (state.activeTab === 'rate') renderRateView();
    if (state.activeTab === 'diary') renderDiary();
    if (state.activeTab === 'stats') renderStats();
    if (state.activeTab === 'picker') updatePickerPoolBadge();
  }

  // ── Event Wiring ─────────────────────────────────────────────
  function bindEvents() {
    // Safe global capture handler for broken poster images (no inline onerror escaping issues)
    document.addEventListener('error', (ev) => {
      const img = ev.target;
      if (!(img instanceof HTMLImageElement) || !img.dataset.mmPoster) return;
      const fallbackSrc = img.dataset.fallbackSrc || '';
      if (fallbackSrc && img.src !== fallbackSrc) {
        img.dataset.fallbackSrc = '';
        img.src = fallbackSrc;
        return;
      }
      const fallbackDiv = document.createElement('div');
      fallbackDiv.className = 'mm-poster-fallback';
      const iconSpan = document.createElement('span');
      iconSpan.className = 'mm-poster-fallback-icon';
      iconSpan.textContent = img.dataset.fallbackIcon || '🎬';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'mm-poster-fallback-title';
      titleSpan.textContent = img.dataset.fallbackTitle || '';
      fallbackDiv.appendChild(iconSpan);
      fallbackDiv.appendChild(titleSpan);
      img.replaceWith(fallbackDiv);
    }, true);

    // Navigation Tabs (Desktop + Mobile)
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Header & Mobile Add / Settings
    $('btnOpenAdd')?.addEventListener('click', () => openAddModal());
    $('btnMobAdd')?.addEventListener('click', () => openAddModal());
    $('btnOpenSettings')?.addEventListener('click', () => openSettingsModal());
    $('btnSyncPill')?.addEventListener('click', () => openSettingsModal());

    // Close modal buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.mm-modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (ev) => {
        if (ev.target === bg) closeModal(bg.id);
      });
    });

    // Global keyboard shortcuts (Escape to close modal, Arrow keys in Duel, quick rating in Noter)
    document.addEventListener('keydown', (ev) => {
      const hasOpenModal = Boolean(document.querySelector('.mm-modal-backdrop:not(.hidden)'));
      if (ev.key === 'Escape') {
        document.querySelectorAll('.mm-modal-backdrop:not(.hidden)').forEach((m) => closeModal(m.id));
        return;
      }
      if (hasOpenModal) return;

      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (state.activeTab === 'picker' && state.picker.duel && !isTyping) {
        if (ev.key === 'ArrowLeft') resolveDuelStep('A');
        if (ev.key === 'ArrowRight') resolveDuelStep('B');
      } else if (state.activeTab === 'rate' && !isTyping && state.rate.currentId) {
        if (/^[1-5]$/.test(ev.key)) {
          state.rate.draftRating = parseInt(ev.key, 10);
          renderRateStarsOnly();
        } else if (ev.key.toLowerCase() === 'h') {
          state.rate.draftFavorite = !state.rate.draftFavorite;
          $('btnRateFavorite')?.classList.toggle('active', state.rate.draftFavorite);
        } else if (ev.key.toLowerCase() === 's' || ev.key === 'ArrowRight') {
          skipCurrentRateItem();
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          saveCurrentRateItemAndNext();
        }
      }
    });

    // Library filters
    document.querySelectorAll('#typeFilterPills [data-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.type = btn.dataset.type;
        syncFilterButtonsUi();
        renderLibrary();
      });
    });

    document.querySelectorAll('#statusFilterPills [data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.status = btn.dataset.status;
        syncFilterButtonsUi();
        renderLibrary();
      });
    });

    $('librarySearch')?.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderLibrary();
    });

    $('btnFilterSubs')?.addEventListener('click', () => {
      state.filters.subsOnly = !state.filters.subsOnly;
      syncFilterButtonsUi();
      renderLibrary();
    });

    $('btnFilterFavs')?.addEventListener('click', () => {
      state.filters.favsOnly = !state.filters.favsOnly;
      syncFilterButtonsUi();
      renderLibrary();
    });

    $('tagFilterSelect')?.addEventListener('change', (e) => {
      state.filters.tag = e.target.value;
      renderLibrary();
    });

    $('sortSelect')?.addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      renderLibrary();
    });

    $('btnViewGrid')?.addEventListener('click', () => {
      state.viewMode = 'grid';
      saveLocalState();
      syncFilterButtonsUi();
      renderLibrary();
    });

    $('btnViewList')?.addEventListener('click', () => {
      state.viewMode = 'list';
      saveLocalState();
      syncFilterButtonsUi();
      renderLibrary();
    });

    // Diary controls
    $('diaryYearSelect')?.addEventListener('change', (e) => {
      state.diaryFilter.year = e.target.value;
      renderDiary();
    });
    $('diaryTypeSelect')?.addEventListener('change', (e) => {
      state.diaryFilter.type = e.target.value;
      renderDiary();
    });
    $('btnCopyDiaryMd')?.addEventListener('click', () => {
      copyToClipboard(buildMarkdownDiary(), 'Diary copied as Markdown!');
    });

    // Stats controls
    $('statsYearSelect')?.addEventListener('change', (e) => {
      state.statsYear = e.target.value;
      renderStats();
    });
    $('btnCopyStatsMd')?.addEventListener('click', () => {
      copyToClipboard(buildMarkdownLibrary(), 'Summary copied as Markdown!');
    });

    // Rate Tab controls
    $('rateScopeSelect')?.addEventListener('change', (e) => {
      state.rate.scope = e.target.value;
      state.rate.currentId = null;
      state.rate.skippedIds = [];
      renderRateView();
    });
    document.querySelectorAll('#rateTypePills [data-rate-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rate.type = btn.dataset.rateType;
        state.rate.currentId = null;
        state.rate.skippedIds = [];
        renderRateView();
      });
    });
    $('btnRateReshuffle')?.addEventListener('click', skipCurrentRateItem);

    // Picker controls
    $('pickerTypeSelect')?.addEventListener('change', (e) => { state.picker.type = e.target.value; updatePickerPoolBadge(); });
    $('pickerStatusSelect')?.addEventListener('change', (e) => { state.picker.status = e.target.value; updatePickerPoolBadge(); });
    $('pickerTagSelect')?.addEventListener('change', (e) => { state.picker.tag = e.target.value; updatePickerPoolBadge(); });
    $('btnPickerSubsOnly')?.addEventListener('click', () => { state.picker.subsOnly = !state.picker.subsOnly; updatePickerPoolBadge(); });
    $('btnPickRandom')?.addEventListener('click', runRandomPick);
    $('btnStartDuel')?.addEventListener('click', startDuelTournament);
    $('btnJumpToAi')?.addEventListener('click', () => switchTab('ai'));

    // AI Advisor controls
    $('btnAiModeDiscover')?.addEventListener('click', () => { state.ai.mode = 'discover'; state.ai.recommendations = []; state.ai.summary = ''; state.ai.error = ''; renderAiView(); });
    $('btnAiModeBacklog')?.addEventListener('click', () => { state.ai.mode = 'backlog'; state.ai.recommendations = []; state.ai.summary = ''; state.ai.error = ''; renderAiView(); });
    $('btnRunAiRecommend')?.addEventListener('click', runAiRecommendations);
    $('aiMoodInput')?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        runAiRecommendations();
      }
    });
    document.querySelectorAll('#aiMoodChips [data-ai-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if ($('aiMoodInput')) $('aiMoodInput').value = btn.dataset.aiMood;
        runAiRecommendations();
      });
    });

    // Add Modal controls
    $('btnAddModeSearch')?.addEventListener('click', () => setAddMode('search'));
    $('btnAddModeManual')?.addEventListener('click', () => setAddMode('manual'));
    document.querySelectorAll('#addTypeSelector [data-add-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setAddType(btn.dataset.addType);
        if (state.addModal.mode === 'search' && ($('inputAutoSearch')?.value || '').trim().length >= 2) {
          runAutoSearch();
        }
      });
    });
    $('formAutoSearch')?.addEventListener('submit', runAutoSearch);
    $('panelAddManual')?.addEventListener('submit', handleManualFormSubmit);
    $('manualCoverUrl')?.addEventListener('input', updateManualCoverPreview);

    // Detail Modal controls
    document.querySelectorAll('#detailStatusGroup [data-detail-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.detail.draft) return;
        state.detail.draft.status = btn.dataset.detailStatus;
        if (state.detail.draft.status === 'completed' && !state.detail.draft.finishedAt) {
          state.detail.draft.finishedAt = todayYmd();
          $('detailFinishedAt').value = state.detail.draft.finishedAt;
        }
        document.querySelectorAll('#detailStatusGroup [data-detail-status]').forEach((b) => {
          b.classList.toggle('active', b.dataset.detailStatus === state.detail.draft.status);
        });
      });
    });

    $('btnClearRating')?.addEventListener('click', () => {
      if (!state.detail.draft) return;
      state.detail.draft.rating = null;
      renderDetailStars();
    });

    $('btnDetailFavorite')?.addEventListener('click', () => {
      if (!state.detail.draft) return;
      state.detail.draft.isFavorite = !state.detail.draft.isFavorite;
      $('btnDetailFavorite').classList.toggle('active', state.detail.draft.isFavorite);
    });

    $('btnLogRewatch')?.addEventListener('click', logRewatchToday);

    const addDetailTag = () => {
      const inp = $('detailTagInput');
      const val = (inp?.value || '').trim().replace(/^#/, '');
      if (!val || !state.detail.draft) return;
      state.detail.draft.tags = state.detail.draft.tags || [];
      if (!state.detail.draft.tags.some((t) => t.toLowerCase() === val.toLowerCase())) {
        state.detail.draft.tags.push(val);
        renderDetailTags();
      }
      inp.value = '';
    };
    $('btnAddDetailTag')?.addEventListener('click', addDetailTag);
    $('detailTagInput')?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        addDetailTag();
      }
    });

    $('btnCopyReview')?.addEventListener('click', () => {
      const d = state.detail.draft;
      if (!d) return;
      const rev = ($('detailReview')?.value || '').trim();
      const text = [
        `${d.title}${d.releaseYear ? ' (' + d.releaseYear + ')' : ''}`,
        d.rating ? `Rating: ${d.rating}/5 ${renderStarsText(d.rating)}${d.isFavorite ? ' ♥' : ''}` : '',
        rev
      ].filter(Boolean).join('\n');
      copyToClipboard(text, 'Review copied!');
    });

    const refreshCurrentItemMetadata = async (triggerBtn, labelDone) => {
      const d = state.detail.draft;
      if (!d) return;
      const origText = triggerBtn.textContent;
      triggerBtn.disabled = true;
      triggerBtn.textContent = 'Refreshing…';
      await enrichItemDetails(d);
      triggerBtn.disabled = false;
      triggerBtn.textContent = origText;
      renderDetailRatings();
      renderDetailProviders();
      showToast(labelDone);
    };

    $('btnRefreshRatings')?.addEventListener('click', () => {
      refreshCurrentItemMetadata($('btnRefreshRatings'), 'Public ratings and global average updated!');
    });

    $('btnRefreshProviders')?.addEventListener('click', () => {
      refreshCurrentItemMetadata($('btnRefreshProviders'), 'FR streaming providers and ratings updated!');
    });

    let batchCancelFlag = false;
    const runBatchEnrich = async (onlyMissing, triggerBtn) => {
      if (triggerBtn.dataset.running === '1') {
        batchCancelFlag = true;
        return;
      }
      const targets = onlyMissing
        ? state.items.filter((it) => !it.coverUrl || it.coverUrl.includes('covers.openlibrary.org/b/isbn/') || !getGlobalRatingInfo(it))
        : [...state.items];

      if (!targets.length) {
        showToast('All items already have covers and ratings!');
        return;
      }

      batchCancelFlag = false;
      const origText = triggerBtn.textContent;
      triggerBtn.dataset.running = '1';
      let done = 0;
      const concurrency = 3;

      for (let i = 0; i < targets.length; i += concurrency) {
        if (batchCancelFlag) break;
        const chunk = targets.slice(i, i + concurrency);
        triggerBtn.textContent = `Stop (${done}/${targets.length})…`;
        await Promise.all(chunk.map(async (item) => {
          await enrichItemDetails(item);
          item.updatedAt = new Date().toISOString();
          done++;
        }));
        if (done % 18 < concurrency || done === targets.length) {
          saveLocalState();
          renderLibrary();
        }
      }

      state.pendingSync = true;
      saveLocalState();
      renderAll();
      const syncRes = await syncBulkImport(targets.slice(0, done), [], null, (msg) => {
        triggerBtn.textContent = msg;
      });
      triggerBtn.dataset.running = '0';
      triggerBtn.textContent = origText;
      if (syncRes.ok) {
        showToast(batchCancelFlag
          ? `Batch refresh paused & synced (${done}/${targets.length} processed).`
          : `✓ ${done} items enriched and synced to D1!`);
      } else {
        showToast(`Enriched locally (${done}) — D1 sync failed: ${syncRes.error}`);
      }
    };

    $('btnBatchRefreshMissing')?.addEventListener('click', () => runBatchEnrich(true, $('btnBatchRefreshMissing')));
    $('btnBatchRefreshRatings')?.addEventListener('click', () => runBatchEnrich(false, $('btnBatchRefreshRatings')));

    $('btnEditMetadata')?.addEventListener('click', () => {
      const d = state.detail.draft;
      if (!d) return;
      closeModal('modalDetail');
      openAddModal(d);
    });

    $('btnDeleteItem')?.addEventListener('click', deleteCurrentDetailItem);
    $('btnSaveDetail')?.addEventListener('click', saveDetailDraft);

    // Settings Modal controls
    $('btnConnectSync')?.addEventListener('click', connectAndSyncWithPin);
    $('btnSetNewPin')?.addEventListener('click', setOrChangePin);
    $('btnPushLocalToCloud')?.addEventListener('click', pushLocalToCloud);
    $('btnSaveSettings')?.addEventListener('click', saveSettingsAndSync);

    $('btnAddShortcut')?.addEventListener('click', () => {
      const label = ($('newShortcutLabel')?.value || '').trim();
      const url = ($('newShortcutUrl')?.value || '').trim();
      const type = $('newShortcutType')?.value || 'all';
      if (!label || !safeUrl(url.replace(/\{title\}/g, 'test'))) {
        showToast('Enter a label and a valid URL (https://…).');
        return;
      }
      state.settings.customShortcuts = state.settings.customShortcuts || [];
      state.settings.customShortcuts.push({ label, url, type });
      $('newShortcutLabel').value = '';
      $('newShortcutUrl').value = '';
      renderCustomShortcutsEditor();
    });

    $('btnImportSteam')?.addEventListener('click', importFromSteamProfile);
    $('btnExportJson')?.addEventListener('click', exportLibraryJson);
    $('inputImportGoodreads')?.addEventListener('change', (e) => {
      importGoodreadsCsv(e.target.files?.[0]);
      e.target.value = '';
    });
    $('inputImportImdb')?.addEventListener('change', (e) => {
      importImdbCsv(e.target.files?.[0]);
      e.target.value = '';
    });
    $('inputImportJson')?.addEventListener('change', (e) => {
      importLibraryJson(e.target.files?.[0]);
      e.target.value = '';
    });
    $('btnCopyLibraryMd')?.addEventListener('click', () => {
      copyToClipboard(buildMarkdownLibrary(), 'Library copied as Markdown!');
    });
    $('btnExportListOnlyCsv')?.addEventListener('click', exportListOnlyCsv);
    $('btnExportListOnlyJson')?.addEventListener('click', exportListOnlyJson);
    $('btnCopyListOnlyText')?.addEventListener('click', copyListOnlyText);

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPwaPrompt = e;
      $('btnInstallPwa')?.classList.remove('hidden');
    });
    $('btnInstallPwa')?.addEventListener('click', async () => {
      if (!state.deferredPwaPrompt) return;
      state.deferredPwaPrompt.prompt();
      await state.deferredPwaPrompt.userChoice;
      state.deferredPwaPrompt = null;
      $('btnInstallPwa')?.classList.add('hidden');
    });
  }

  // ── Init ─────────────────────────────────────────────────────
  function init() {
    loadLocalState();
    bindEvents();
    renderAll();
    checkServerApiConfig();
    syncPullFromCloud(true);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/ma-mediatheque/sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
