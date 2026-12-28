const CACHE = "mbira-app-v5.0.1-shell-contact";
const CACHE_PREFIX = "mbira-app-v5.0.1-";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const scope = self.registration.scope;
      await cache.addAll([
        scope,
        new URL("index.html", scope).href,
        new URL("manifest.webmanifest", scope).href,
        new URL("favicon.ico", scope).href,
        new URL("icons/favicon-16.png", scope).href,
        new URL("icons/favicon-32.png", scope).href,
        new URL("icons/icon-192.png", scope).href,
        new URL("icons/icon-512.png", scope).href,
        new URL("icons/icon-192-maskable.png", scope).href,
        new URL("icons/icon-512-maskable.png", scope).href,
        new URL("icons/apple-touch-icon.png", scope).href,
      ]);
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const isShell = request.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/");
        const fresh = isShell
          ? await fetch(request.url, { cache: "no-store", credentials: "same-origin", redirect: "follow" })
          : await fetch(request);
        if (fresh && fresh.ok) {
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          const fallback = await cache.match(self.registration.scope);
          if (fallback) return fallback;
        }
        throw new Error("offline");
      }
    })()
  );
});
