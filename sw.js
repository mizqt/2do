const CACHE_NAME = 'my-atelier-v38';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg',
  './js/store.js',
  './js/lock.js',
  './js/taste.js',
  './js/views-core.js',
  './js/views-modules.js',
  './js/views-discover.js',
  './js/views-search.js',
  './js/views-food.js',
  './js/views-ttrpg.js',
  './js/views-worldcraft.js',
  './js/reader.js',
  './js/palette.js',
  './js/weather.js',
  './js/zine-export.js',
  './js/soundboard.js',
  './js/bubble.js',
  './js/app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Never cache local /api/ calls (live web search & RSS bridge)
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin === self.location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  }
});
