/* ==========================================================================
   أوراق الجلسة - sw.js (Service Worker)
   تخزين محلي للعمل بدون إنترنت وتحديث النسخة بأمان
   ========================================================================== */

const CACHE_NAME = "royal-cards-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./games.js",
  "./manifest.json",
  "./icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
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

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        if (isSameOrigin) {
          fetch(event.request)
            .then((networkRes) => {
              if (networkRes && networkRes.ok) {
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkRes.clone()));
              }
            })
            .catch(() => {});
        }
        return cached;
      }

      return fetch(event.request)
        .then((networkRes) => {
          if (isSameOrigin && networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkRes;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
