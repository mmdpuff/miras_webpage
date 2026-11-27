const CACHE_NAME = 'mirat-protein-story-maker-v2';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './favicon.png',
  './app/main.js',
  './app/config.js',
  './app/utils.js',
  './app/renderer.js',
  './assets/templates/meat-blank.jpg',
  './assets/templates/chicken-blank.jpg',
  './assets/templates/discount-blank.jpg',
  './assets/icons/cow.svg',
  './assets/icons/chicken.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/fonts/vazir/Vazirmatn-Regular.ttf',
  './assets/fonts/vazir/Vazirmatn-Medium.ttf',
  './assets/fonts/vazir/Vazirmatn-Bold.ttf',
  './assets/fonts/vazir/Vazirmatn-Black.ttf',
  './assets/fonts/sans/IRANSansWeb_FaNum.ttf',
  './assets/fonts/sans/IRANSansWeb_FaNum_Medium.ttf',
  './assets/fonts/sans/IRANSansWeb_FaNum_Bold.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('mirat-protein-story-maker-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
