// Offline cache: the whole app is stored on the phone after the first visit.
// Pass-and-play then works with no signal at all. Party mode still needs
// internet so phones can find each other.
// Bump VERSION whenever you change the site so phones pick up the update.
const VERSION = "ka-v7";
const FILES = ["./", "index.html", "style.css", "app.js", "words.js", "faces.js", "draw.js", "net.js",
  "vendor/qrcode.js", "vendor/peerjs.min.js", "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
  "manifest.webmanifest", "fonts/Samarkan.woff"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const ours = url.origin === location.origin;
  const fonts = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!ours && !fonts) return; // PeerJS signalling etc. go straight to the network
  // Network first so updates show up at once; fall back to the cache offline.
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || (req.mode === "navigate" ? caches.match("index.html") : undefined))));
});
