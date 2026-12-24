// Service worker del quiosco.
// Siempre se intenta la red primero (así la tablet recibe las versiones nuevas)
// y solo se tira de caché cuando no hay conexión. Las llamadas a /api nunca se cachean.
const CACHE_NAME = 'donaciones-v5';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/styles.css',
  '/i18n.js',
  '/script.js',
  '/kiosk.config.json',
  '/manifest.json',
  '/images/logo.svg',
  '/images/noche-h.webp',
  '/images/noche-v.webp',
  '/images/alba-h.webp',
  '/images/alba-v.webp',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) return;
  if (url.pathname.startsWith('/admin')) return;

  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        if (resp.ok || resp.type === 'opaque') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return resp;
      })
      .catch(async () => {
        const cached = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
        if (cached) return cached;
        if (e.request.mode === 'navigate') {
          return (await caches.match('/index.html')) || (await caches.match('/offline.html'));
        }
        return Response.error();
      })
  );
});
