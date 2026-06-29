const CACHE_NAME = 'fittrack-cache-v1';
const OFFLINE_URL = 'offline.html';

const PRECACHE_ASSETS = [
  './fittrack-dashboard.html',
  './manifest.json',
  './offline.html',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(k => { if (k !== CACHE_NAME) return caches.delete(k); })
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // navigation requests -> return cached HTML or offline page
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        // update cache
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        return res;
      }).catch(() => caches.match('./fittrack-dashboard.html').then(r => r || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // for same-origin assets, try cache-first
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        return res;
      })).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // for cross-origin (CDNs), try network-first with cache fallback
  event.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
      return res;
    }).catch(() => caches.match(req))
  );
});
