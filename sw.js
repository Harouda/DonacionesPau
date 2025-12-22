const CACHE_NAME = 'donaciones-pau-v1';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/styles.css',
  '/script.js',
  '/manifest.json',
  '/images/logo.png',
  '/images/mezquita.jpg',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((k) => { if (k !== CACHE_NAME) return caches.delete(k); })
    ))
  );
  self.clients.claim();
});

// Fetch strategy:
// - navigation requests: try network, fall back to cached offline.html
// - other GET requests: cache-first then network
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then((res) => {
        // update cache
        caches.open(CACHE_NAME).then((c) => c.put(e.request, res.clone()));
        return res;
      }).catch(() => caches.match('/offline.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((resp) => {
      caches.open(CACHE_NAME).then((c) => c.put(e.request, resp.clone()));
      return resp;
    }).catch(() => {
      // final fallback to cached root
      return caches.match('/index.html');
    }))
  );
});
