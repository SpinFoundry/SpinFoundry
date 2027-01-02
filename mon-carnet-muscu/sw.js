const CACHE_PREFIX = 'mon-carnet-muscu-';
const CACHE_NAME = 'mon-carnet-muscu-v43';
const SHELL_FETCH_TIMEOUT_MS = 2500;
const SHELL_ASSETS = [
  '/mon-carnet-muscu/',
  '/mon-carnet-muscu/index.html',
  '/mon-carnet-muscu/app.css',
  '/mon-carnet-muscu/app.js',
  '/mon-carnet-muscu/js/plans.js',
  '/mon-carnet-muscu/js/engine.js',
  '/mon-carnet-muscu/js/audio.js',
  '/mon-carnet-muscu/js/sync.js',
  '/mon-carnet-muscu/js/backup.js',
  '/mon-carnet-muscu/js/live-bridge.js',
  '/mon-carnet-muscu/js/charts.js',
  '/mon-carnet-muscu/js/ble-hr.js',
  '/mon-carnet-muscu/js/views/plan-view.js',
  '/mon-carnet-muscu/js/views/history-view.js',
  '/mon-carnet-muscu/js/views/stats-view.js',
  '/mon-carnet-muscu/manifest.json',
  '/mon-carnet-muscu/icon.svg',
  '/mon-carnet-muscu/icon-180.png',
  '/mon-carnet-muscu/icon-192.png',
  '/mon-carnet-muscu/icon-512.png',
  '/assets/styles.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/')) {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-First for HTML & app shell (app.js / js/*.js / app.css) so PWA updates apply on first online open
  const isAppShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/mon-carnet-muscu/')
    || url.pathname.endsWith('/mon-carnet-muscu/index.html')
    || url.pathname.endsWith('/mon-carnet-muscu/app.js')
    || (url.pathname.startsWith('/mon-carnet-muscu/js/') && url.pathname.endsWith('.js'))
    || url.pathname.endsWith('/mon-carnet-muscu/app.css');

  if (isAppShell) {
    event.respondWith((async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), SHELL_FETCH_TIMEOUT_MS) : null;
      try {
        const response = await fetch(event.request, controller ? { signal: controller.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {})
          );
          return response;
        }
        const fallback = await caches.match(event.request);
        return fallback || response;
      } catch (_) {
        if (timer) clearTimeout(timer);
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') return caches.match('/mon-carnet-muscu/');
        return Response.error();
      }
    })());
    return;
  }

  // Stale-While-Revalidate for static icons, manifest, and shared styles
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {})
            );
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
