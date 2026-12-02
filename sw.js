/* Meet Me Island 3D - オフラインキャッシュ用 Service Worker */
const CACHE_NAME = 'mmi-3d-offline-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './css/style.css',
  './js/lib/three.min.js',
  './js/config.js',
  './js/storage.js',
  './js/sfx.js',
  './js/voice.js',
  './js/safety.js',
  './js/portraits.js',
  './js/gemini.js',
  './js/study.js',
  './js/residents.js',
  './js/activities.js',
  './js/typecard.js',
  './js/zukan.js',
  './js/world3d.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Gemini API など外部通信はキャッシュしない
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
