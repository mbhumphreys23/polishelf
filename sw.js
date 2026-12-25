// Varnish Vault: keeps the app itself on the phone, so it opens at once and works offline.
// Photos are fetched while you look at them and never saved.
importScripts('version.js');
const VERSION = self.APPV; // set in version.js, the only place to raise it
const APP = 'polishelf-' + VERSION; // the app's own files, one full set per version
const FONTS = 'polishelf-fonts'; // kept across versions
const DATA = 'polishelf-data'; // last good copy of the shop lists, used offline
const SHELL = [
  'index.html',
  'version.js',
  'css/app.css',
  'css/tryon.css',
  'js/core.js',
  'js/nav.js',
  'js/collection.js',
  'js/home.js',
  'js/explore.js',
  'js/diary.js',
  'js/stats.js',
  'js/plates.js',
  'js/themes.js',
  'js/nailphotos.js',
  'js/realnail.js',
  'js/nails.js',
  'js/studio.js',
  'js/detail.js',
  'js/places.js',
  'js/shop.js',
  'js/scan.js',
  'js/form.js',
  'js/colorcheck.js',
  'js/guide.js',
  'js/import.js',
  'js/achieve.js',
  'js/start.js',
  'js/tryon.js',
  'manifest.webmanifest',
  'manifest-import.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
];

// cache: "reload" skips the browser's own cache, so a new version never picks up an old file
self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(APP)
      .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      const keep = [APP, FONTS, DATA];
      for (const k of await caches.keys()) if (k.startsWith('polishelf-') && !keep.includes(k)) await caches.delete(k);
      await self.clients.claim();
      // open pages compare this with their own version and reload when it suits (js/start.js)
      for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ version: VERSION });
    })(),
  );
});

// photos seen in the last few minutes, in memory only: going back to a screen doesn't download them again
const seen = new Map();
let seenBytes = 0;
const SEEN_MAX = 24e6;
async function photo(req) {
  const hit = seen.get(req.url);
  if (hit) {
    seen.delete(req.url);
    seen.set(req.url, hit); // most recent last
    return new Response(hit);
  }
  const res = await fetch(req, { cache: 'no-store' });
  if (res.status !== 200) return res;
  const blob = await res.blob();
  if (!seen.has(req.url)) {
    seen.set(req.url, blob);
    seenBytes += blob.size;
    for (const [u, b] of seen) {
      if (seenBytes <= SEEN_MAX) break;
      seen.delete(u);
      seenBytes -= b.size;
    }
  }
  return new Response(blob);
}

async function font(req) {
  const c = await caches.open(FONTS);
  const hit = await c.match(req);
  const file = new URL(req.url).hostname === 'fonts.gstatic.com'; // font files never change; the style sheets that list them can
  if (hit && file) return hit;
  const fresh = fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') c.put(req, res.clone());
    return res;
  });
  if (!hit) return fresh;
  fresh.catch(() => {});
  return hit;
}

// shop lists: the newest from the site, the saved copy when offline or when the connection hangs
async function list(req) {
  const c = await caches.open(DATA);
  const fresh = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) c.put(req, res.clone());
    return res;
  });
  const saved = () => c.match(req, { ignoreSearch: true });
  const slow = new Promise(ok => setTimeout(ok, 6000)).then(saved);
  try {
    return (await Promise.race([fresh, slow])) || (await fresh);
  } catch {
    return (await saved()) || Response.error();
  }
}

const isPhoto = u => /\.(webp|jpe?g|png)$/i.test(u.pathname) && !u.pathname.includes('/icons/');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return e.respondWith(font(req));
  if (url.origin !== self.location.origin) return;
  if (isPhoto(url)) return e.respondWith(photo(req));
  if (url.pathname.endsWith('.json')) return e.respondWith(list(req));
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(
    caches
      .open(APP)
      .then(c => c.match(key, { ignoreSearch: true }))
      .then(hit => hit || fetch(req)),
  );
});
