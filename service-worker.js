const CACHE_NAME = "faceapp-shell-v16";
const BASE = new URL(".", self.registration.scope).pathname;
const APP_SHELL = ["", "index.html", "styles.css", "app.js", "push-notifications.js", "mobile/assets/faceapp-icon.png"].map((path) => BASE + path);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text?.() || "You have a new FaceApp notification." }; }
  const title = String(payload.title || "FaceApp");
  const options = {
    body: String(payload.body || "You have a new notification."),
    icon: BASE + "mobile/assets/faceapp-icon.png",
    badge: BASE + "mobile/assets/faceapp-icon.png",
    tag: String(payload.tag || "faceapp-notification"),
    renotify: true,
    data: { url: String(payload.url || (BASE + "?section=Notifications")) }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || (BASE + "?section=Notifications"), self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      if ("focus" in client) {
        client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  }));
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
