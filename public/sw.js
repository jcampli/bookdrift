const CACHE = "bookdrift-shell-v8";
const COVERS = "bookdrift-covers-v1";
const SHELL = ["/", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/closeup-worker.js", "/audio/rain.m4a", "/audio/fire.m4a", "/audio/cafe.m4a", "/audio/thunder.m4a"];

function isCoverRequest(url) {
  if (url.pathname.startsWith("/api/cover")) return true;
  return url.hostname === "covers.openlibrary.org"
    || url.hostname === "books.google.com"
    || url.hostname === "books.googleusercontent.com"
    || url.hostname === "archive.org"
    || url.hostname.endsWith(".archive.org");
}

function isStaticAsset(url) {
  return url.origin === self.location.origin && (
    url.pathname.startsWith("/_next/static/")
    || url.pathname.startsWith("/realistic/")
    || url.pathname.startsWith("/icons/")
    || url.pathname === "/closeup-worker.js"
    || url.pathname === "/manifest.json"
  );
}

function cacheFirst(request, cacheName) {
  return caches.open(cacheName).then(async (cache) => {
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  }).catch(() => fetch(request));
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== COVERS).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (isCoverRequest(url)) {
    event.respondWith(cacheFirst(request, COVERS));
    return;
  }
  if (url.pathname.startsWith("/api/")) return;
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, CACHE));
    return;
  }
  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match("/"))),
  );
});
