const CACHE_NAME = 'chengyuan-farm-pwa-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/icons.js',
  './js/data.js',
  './js/avatar.js',
  './js/market.js',
  './js/newspaper.js',
  './js/events.js',
  './js/scene.js',
  './js/game.js',
  './js/ui.js',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/bg-spring.jpg',
  './assets/bg-summer.jpg',
  './assets/bg-autumn.jpg',
  './assets/bg-winter.jpg',
  './assets/char-f-straw.jpg',
  './assets/char-f-tea.jpg',
  './assets/char-f-brewer.jpg',
  './assets/char-m-straw.jpg',
  './assets/char-m-tea.jpg',
  './assets/char-m-brewer.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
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
  if (event.request.method !== 'GET') return;
  const req = event.request;

  // For navigations (launching from iPhone Home Screen), try network first then offline cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Stale-while-revalidate for static assets: instant offline launch + silent online update
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
