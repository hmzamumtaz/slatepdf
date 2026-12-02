// Minimal service worker: no caching, just installable. Registering it is
// what lets the browser offer SlatePDF as an installable app (the manifest
// alone is not enough); every fetch passes straight through to the network,
// so tool behaviour and offline behaviour are unchanged.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Intentionally empty: the network handles every request.
});
