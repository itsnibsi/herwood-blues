// Herwood Blues Service Worker
// Provides offline support and enables PWA install.
//
// NOTE (migration complete):
// The app now uses modular TS + GameEngine. The root index.html is a thin shell.
// This SW caches the shell and assets. Update CORE_ASSETS if adding more static files.

const CACHE_NAME = 'herwood-blues-v3'; // bumped for migration awareness
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Install: pre-cache the app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch((err) => {
        // Don't fail install if some optional asset is missing
        console.warn('[SW] Precaching warning:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: cache-first for same-origin requests (the game is fully client-side)
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin traffic
  if (url.origin !== self.location.origin) {
    return; // Let browser handle cross-origin (fonts, etc.)
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request)
        .then((response) => {
          // Cache successful same-origin responses for future offline use
          if (response && response.status === 200 && response.type === 'basic') {
            const respClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, respClone));
          }
          return response;
        })
        .catch(() => {
          // Offline fallback: if we have the shell, serve index.html for navigations
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
