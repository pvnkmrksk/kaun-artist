// Offline cache so the game still works at a party with bad signal.
// Bump VERSION whenever you change the site so phones pick up the update.
const VERSION = "ka-v5";
const FILES = ["./", "index.html", "style.css", "app.js", "words.js", "icon.svg", "manifest.webmanifest", "fonts/Samarkan.woff", "vendor/qrcode.js", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Network first, fall back to cache: updates show up right away when online.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes("fonts.g") || e.request.url.includes("cdnjs"))) {
      const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy));
    }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
