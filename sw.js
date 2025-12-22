const CACHE_NAME = 'donaciones-pau-v1';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/script.js',
  '/images/logo.png',
  '/images/mezquita.jpg'
];

self.addEventListener('install', (e)=>{
  e.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e)=>{
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e)=>{
  e.respondWith(
    caches.match(e.request).then(r=> r || fetch(e.request).then(resp=>{
      try{ if(e.request.method === 'GET') caches.open(CACHE_NAME).then(c=>c.put(e.request, resp.clone())); }catch(err){}
      return resp;
    }).catch(()=>caches.match('/index.html')))
  );
});
