const CACHE_PREFIX = 'mon-planning-repas-';
const CACHE_NAME = 'mon-planning-repas-v5';
const SHELL_FETCH_TIMEOUT_MS = 2500;
const SHELL_ASSETS = [
  '/mon-planning-repas/',
  '/mon-planning-repas/index.html',
  '/mon-planning-repas/app.css',
  '/mon-planning-repas/app.js',
  '/mon-planning-repas/manifest.json',
  '/mon-planning-repas/icon.svg',
  '/mon-planning-repas/icon-180.png',
  '/mon-planning-repas/icon-192.png',
  '/mon-planning-repas/icon-512.png',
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

  // Network-First for HTML & app shell so PWA updates apply on first online open
  const isAppShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/mon-planning-repas/')
    || url.pathname.endsWith('/mon-planning-repas/index.html')
    || url.pathname.endsWith('/mon-planning-repas/app.js')
    || url.pathname.endsWith('/mon-planning-repas/app.css');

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
        if (event.request.mode === 'navigate') return caches.match('/mon-planning-repas/');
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
