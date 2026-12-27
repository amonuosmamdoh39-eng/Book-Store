 
const CACHE_NAME = "sotoor-store-v1";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./store.js",
  "./supabase-config.js",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    })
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

  // لا نخزن طلبات Supabase
  if (url.hostname.includes("supabase.co")) return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
