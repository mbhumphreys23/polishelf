// Varnish Vault: keeps only the app itself on the phone. Photos are fetched while you look at them and never saved.
const VERSION = "61";
const CACHE = "polishelf-" + VERSION;
const SHELL = ["./", "index.html", "js/tryon.js", "css/tryon.css", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("polishelf-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isPhoto = (u) => /\.(webp|jpe?g|png)$/i.test(u.pathname) && !u.pathname.includes("/icons/");

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts: keep a copy so the app looks right offline
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      const fresh = fetch(req).then((res) => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || fresh;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Photos: straight from the site, not kept by the app or the browser cache
  if (isPhoto(url)) { e.respondWith(fetch(req, { cache: "no-store" })); return; }

  // The page, its code and shop lists: newest from the site, the saved copy when offline
  if (req.mode === "navigate" || /\.(json|js|css)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then((res) => {
      if (res.ok && req.mode === "navigate") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("index.html", copy)); }
      return res;
    }).catch(() => caches.match(req.mode === "navigate" ? "index.html" : req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
