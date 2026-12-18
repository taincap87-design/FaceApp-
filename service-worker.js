const CACHE_NAME = "faceapp-shell-v53";
const BASE = new URL(".", self.registration.scope).pathname;
const APP_SHELL = ["", "index.html", "styles.css", "app.js", "story-music.js", "verification.js", "verification.css", "emoji-data-18.json?v=unicode18-20261218-v1", "mobile/assets/faceapp-icon.png"].map((path) => BASE + path);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(BASE + "index.html", response.clone()));
      return response;
    }).catch(() => caches.match(BASE + "index.html")));
    return;
  }

  if (["script", "style", "image"].includes(request.destination)) {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(() => caches.match(request)));
  }
});
