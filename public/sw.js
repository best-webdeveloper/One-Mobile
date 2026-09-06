/* ONE Mobile — Service Worker
 *
 * Required for PWA installability. Android/Chrome only fires the
 * `beforeinstallprompt` event when a service worker with a `fetch`
 * handler is registered and active.
 *
 * This is a minimal network-first SW: it tries the network, falls back
 * to cache for navigations when offline. Simple, safe, and doesn't
 * interfere with the app's normal operation.
 */

const CACHE_NAME = "one-mobile-v1";

// Install — skip waiting so the SW activates immediately
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add("/"))
  );
});

// Activate — clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch — network-first for everything, cache fallback for navigations
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests
  if (request.method !== "GET") return;

  // For navigations (page loads), try network, fall back to cached shell
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/"))
    );
    return;
  }

  // For everything else (static assets, images, etc.):
  // network-first, cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache successful responses for same-origin requests
        if (response.ok && response.type === "basic" && request.url.startsWith(self.location.origin)) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
