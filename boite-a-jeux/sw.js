const CACHE_PREFIX = 'boite-a-jeux-';
const CACHE_NAME = 'boite-a-jeux-v14';
const SHELL_FETCH_TIMEOUT_MS = 2500;
const SHELL_ASSETS = [
  '/boite-a-jeux/',
  '/boite-a-jeux/index.html',
  '/boite-a-jeux/app.css',
  '/boite-a-jeux/app.js',
  '/boite-a-jeux/js/audio.js',
  '/boite-a-jeux/js/echo-engine.js',
  '/boite-a-jeux/js/celebrations.js',
  '/boite-a-jeux/js/echo-game.js',
  '/boite-a-jeux/js/garage-audio.js',
  '/boite-a-jeux/js/garage-tools.js',
  '/boite-a-jeux/js/garage-vehicles.js',
  '/boite-a-jeux/js/garage-game.js',
  '/boite-a-jeux/js/pic-engine.js',
  '/boite-a-jeux/js/pic-audio.js',
  '/boite-a-jeux/js/pic-art.js',
  '/boite-a-jeux/js/pic-game.js',
  '/boite-a-jeux/js/cache-engine.js',
  '/boite-a-jeux/js/cache-audio.js',
  '/boite-a-jeux/js/cache-art.js',
  '/boite-a-jeux/js/cache-game.js',
  '/boite-a-jeux/audio/boom.mp3',
  '/boite-a-jeux/audio/tchak.mp3',
  '/boite-a-jeux/audio/ding.mp3',
  '/boite-a-jeux/audio/marimba-c4.mp3',
  '/boite-a-jeux/audio/glock-c6.mp3',
  '/boite-a-jeux/audio/woodblock.mp3',
  '/boite-a-jeux/manifest.json',
  '/boite-a-jeux/icon.svg',
  '/boite-a-jeux/icon-180.png',
  '/boite-a-jeux/icon-192.png',
  '/boite-a-jeux/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Network-first with fast timeout for app shell so online updates apply immediately while offline stays instant
  const isShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/boite-a-jeux/')
    || url.pathname.endsWith('.html')
    || url.pathname.endsWith('.js')
    || url.pathname.endsWith('.css');

  if (isShell) {
    event.respondWith((async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), SHELL_FETCH_TIMEOUT_MS) : null;
      try {
        const response = await fetch(event.request, controller ? { signal: controller.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {}));
          return response;
        }
        const fallback = await caches.match(event.request);
        return fallback || response;
      } catch (_) {
        if (timer) clearTimeout(timer);
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') return caches.match('/boite-a-jeux/');
        return Response.error();
      }
    })());
    return;
  }

  // Stale-while-revalidate for icons and manifest
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {}));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
