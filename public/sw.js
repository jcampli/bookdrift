const CACHE = "bookdrift-shell-v7";
const COVERS = "bookdrift-covers-v1";
const SHELL = ["/", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/audio/rain.m4a", "/audio/fire.m4a", "/audio/cafe.m4a", "/audio/thunder.m4a"];

function isCoverRequest(url) {
  if (url.pathname.startsWith("/api/cover")) return true;
  return url.hostname === "covers.openlibrary.org"
    || url.hostname === "books.google.com"
    || url.hostname === "books.googleusercontent.com"
    || url.hostname === "archive.org"
    || url.hostname.endsWith(".archive.org");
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
    event.respondWith(
      caches.open(COVERS).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && (response.ok || response.type === "opaque")) {
          cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      }).catch(() => fetch(request)),
    );
    return;
  }
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/realistic/")) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
        return response;
      })),
    );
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
