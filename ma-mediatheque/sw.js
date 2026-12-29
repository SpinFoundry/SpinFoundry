const CACHE_PREFIX = 'ma-mediatheque-';
const CACHE_NAME = 'ma-mediatheque-v13';
const SHELL_FETCH_TIMEOUT_MS = 2500;
const SHELL_ASSETS = [
  '/ma-mediatheque/',
  '/ma-mediatheque/index.html',
  '/ma-mediatheque/app.css',
  '/ma-mediatheque/app.js',
  '/ma-mediatheque/manifest.json',
  '/ma-mediatheque/icon.svg',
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

  const isAppShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/ma-mediatheque/')
    || url.pathname.endsWith('/ma-mediatheque/index.html')
    || url.pathname.endsWith('/ma-mediatheque/app.js')
    || url.pathname.endsWith('/ma-mediatheque/app.css');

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
        if (event.request.mode === 'navigate') return caches.match('/ma-mediatheque/');
        return Response.error();
      }
    })());
    return;
  }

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
