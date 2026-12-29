const CACHE_PREFIX = 'boite-a-jeux-';
const CACHE_NAME = 'boite-a-jeux-v1';
const SHELL_ASSETS = [
  '/boite-a-jeux/',
  '/boite-a-jeux/index.html',
  '/boite-a-jeux/app.css',
  '/boite-a-jeux/app.js',
  '/boite-a-jeux/js/audio.js',
  '/boite-a-jeux/js/echo-engine.js',
  '/boite-a-jeux/js/celebrations.js',
  '/boite-a-jeux/js/echo-game.js',
  '/boite-a-jeux/manifest.json',
  '/boite-a-jeux/icon.svg'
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

  // Network-first for app shell so updates apply cleanly when online, full offline fallback otherwise
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {}));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/boite-a-jeux/')))
  );
});
