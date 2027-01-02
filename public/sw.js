const CACHE = "bookdrift-shell-v14";
const COVERS = "bookdrift-covers-v1";
const DATA = "bookdrift-data-v2";
const SHELL = ["/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/closeup-worker.js", "/audio/rain.m4a", "/audio/fire.m4a", "/audio/cafe.m4a", "/audio/thunder.m4a"];

function isCoverRequest(url) {
  if (url.pathname.startsWith("/api/cover")) return true;
  return url.hostname === "covers.openlibrary.org"
    || url.hostname === "books.google.com"
    || url.hostname === "books.googleusercontent.com"
    || url.hostname === "archive.org"
    || url.hostname.endsWith(".archive.org");
}

function isShelfData(url) {
  return url.origin === self.location.origin && (
    url.pathname === "/api/rooms"
    || url.pathname === "/api/library"
  );
}

function isAuthState(url) {
  return url.origin === self.location.origin && url.pathname === "/api/auth/me";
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

let dataGeneration = 0;

function staleWhileRevalidate(request, cacheName) {
  const generation = dataGeneration;
  return caches.open(cacheName).then(async (cache) => {
    const cached = await cache.match(request);
    const network = fetch(request).then((response) => {
      if (response && response.ok && generation === dataGeneration) {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    }).catch(() => cached);
    if (cached) {
      network.catch(() => undefined);
      return cached;
    }
    return network;
  }).catch(() => fetch(request));
}

function networkFirst(request, cacheName) {
  const generation = dataGeneration;
  return caches.open(cacheName).then(async (cache) => {
    try {
      const response = await fetch(request);
      if (response && response.ok && generation === dataGeneration) {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      throw error;
    }
  }).catch(() => fetch(request));
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== COVERS && key !== DATA).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "clear-shelf-data") {
    dataGeneration += 1;
    event.waitUntil(Promise.all([
      caches.delete(DATA),
      caches.delete("bookdrift-data-v1"),
      caches.open(CACHE).then((cache) => cache.delete("/")),
    ]));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (isCoverRequest(url)) {
    event.respondWith(cacheFirst(request, COVERS));
    return;
  }
  if (isAuthState(url)) {
    event.respondWith(networkFirst(request, DATA));
    return;
  }
  if (isShelfData(url)) {
    event.respondWith(staleWhileRevalidate(request, DATA));
    return;
  }
  if (url.pathname.startsWith("/api/")) return;
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, CACHE));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(staleWhileRevalidate(request, CACHE));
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
