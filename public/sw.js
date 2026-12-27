const CACHE = "mbira-app-preview-v6.6.0";
const CACHE_PREFIX = "mbira-app-preview-v6.6";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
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
      } catch {
        // A failed precache must not leave the previous worker in control.
      }
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      // Only drop older caches that belong to this preview. Other published
      // versions keep their own workers and Cache Storage entries.
      await Promise.all(
        keys
          .filter((key) => key !== CACHE && key.startsWith(CACHE_PREFIX))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

function scopePath() {
  return new URL(self.registration.scope).pathname;
}

/** Version folders (/v5.0.1/, /v5.2.0/, …) and preview folders (/preview-v5.8/, …) keep their own workers and files. */
function isPreservedVersionPath(url) {
  const scope = scopePath();
  if (!url.pathname.startsWith(scope)) return false;
  const rel = url.pathname.slice(scope.length);
  return /^(?:v\d+(?:\.\d+)*|preview-[^/]+)(?:\/|$)/.test(rel);
}

function inScope(url) {
  const scope = scopePath();
  return url.pathname === scope || url.pathname.startsWith(scope);
}

function isAppShell(request, url) {
  if (request.mode === "navigate") return true;
  const scope = scopePath().replace(/\/$/, "");
  const path = url.pathname.replace(/\/$/, "");
  return path === scope || path.endsWith("/index.html");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!inScope(url) || isPreservedVersionPath(url)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const shell = isAppShell(request, url);
      try {
        const fresh = shell
          ? await fetch(request.url, { cache: "no-store", credentials: "same-origin", redirect: "follow" })
          : await fetch(request);
        if (fresh && fresh.ok) {
          cache.put(request, fresh.clone());
          return fresh;
        }
        if (fresh) return fresh;
      } catch {
        // Offline or a blocked navigation fetch — use the shell cache below.
      }
      const cached = await cache.match(request);
      if (cached) return cached;
      if (shell) {
        const fallback =
          (await cache.match(self.registration.scope)) ||
          (await cache.match(new URL("index.html", self.registration.scope).href));
        if (fallback) return fallback;
      }
      throw new Error("offline");
    })()
  );
});
