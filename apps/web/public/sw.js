// BrainDrop AI — Sovereign Offline App Shell Service Worker (v3)
const CACHE_VERSION = "braindrop-shell-v3";
const APP_SHELL_URLS = [
  "/",
  "/notes",
  "/capture",
  "/graph",
  "/flashcards",
  "/dashboard",
  "/demo",
  "/privacy",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.allSettled(APP_SHELL_URLS.map((url) => cache.add(url)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_VERSION)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // 1. Immutable static chunks & media: Cache-First, populate on miss
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/braindrop-extension.zip"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return networkRes;
        });
      })
    );
    return;
  }

  // 2. HTML Document Navigations & RSC payloads: Network-First with Offline Cache Fallback
  event.respondWith(
    fetch(request)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const copy = networkRes.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return networkRes;
      })
      .catch(async () => {
        const directMatch = await caches.match(request);
        if (directMatch) return directMatch;

        if (request.mode === "navigate") {
          const fallbackNotes = await caches.match("/notes");
          if (fallbackNotes) return fallbackNotes;
          const fallbackRoot = await caches.match("/");
          if (fallbackRoot) return fallbackRoot;
        }

        return new Response("Offline — BrainDrop Vault asset unavailable.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
  );
});
