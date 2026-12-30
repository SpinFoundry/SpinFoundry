const CACHE_PREFIX = 'atelier-alvarez-';
const CACHE_NAME = 'atelier-alvarez-v4';
const SHELL_FETCH_TIMEOUT_MS = 2500;
const SHELL_ASSETS = [
  '/atelier-alvarez/',
  '/atelier-alvarez/index.html',
  '/atelier-alvarez/app.css',
  '/atelier-alvarez/app.js',
  '/atelier-alvarez/js/curriculum.js',
  '/atelier-alvarez/js/alvarez-engine.js',
  '/atelier-alvarez/js/speech.js',
  '/atelier-alvarez/js/celebrations.js',
  '/atelier-alvarez/js/module-oeil.js',
  '/atelier-alvarez/js/module-rugueuses.js',
  '/atelier-alvarez/js/module-mots.js',
  '/atelier-alvarez/js/voice-studio.js',
  '/atelier-alvarez/audio/marimba-c4.mp3',
  '/atelier-alvarez/audio/glock-c6.mp3',
  '/atelier-alvarez/audio/woodblock.mp3',
  '/atelier-alvarez/manifest.json',
  '/atelier-alvarez/icon.svg',
  '/atelier-alvarez/icon-180.png',
  '/atelier-alvarez/icon-192.png',
  '/atelier-alvarez/icon-512.png'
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

  const isShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/atelier-alvarez/')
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
        if (event.request.mode === 'navigate') return caches.match('/atelier-alvarez/');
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
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {}));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
