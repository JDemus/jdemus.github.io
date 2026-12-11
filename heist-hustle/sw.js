/* Heist Hustle service worker: caches the whole app for offline play.
   Bump CACHE_VERSION whenever any file changes (build.sh does this from APP_VERSION). */
const CACHE_VERSION = "2.1.0";
const CACHE = "heist-hustle-" + CACHE_VERSION;
const FILES = [
  "./", "index.html", "game.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-512-maskable.png", "icons/apple-touch-icon.png", "icons/favicon-32.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("heist-hustle-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first (fast + offline), refreshing the cached copy in the background when online.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await cache.match("index.html") : undefined);
      const net = fetch(req).then((res) => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => undefined);
      if (hit) { event.waitUntil(net); return hit; }
      const res = await net;
      return res || new Response("Offline", { status: 503, statusText: "Offline" });
    })
  );
});
