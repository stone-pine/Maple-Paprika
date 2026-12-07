// Cache-first so the app works offline after the first load.
// When you change ANY shipped file: list new files in FILES and bump CACHE,
// otherwise installed phones keep the old version.
const CACHE = 'maple-paprika-v6';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './icons/logo.svg', './icons/icon-180.png', './icons/icon-512.png',
  './icons/icon-192.png', './icons/icon-512-maskable.png',
  './js/app.js', './js/i18n.js', './js/ui/dom.js', './js/ui/art.js', './js/ui/parts.js', './js/ui/sheet.js', './js/ui/viewport.js',
  './js/ui/screens/home.js', './js/ui/screens/setup.js', './js/ui/screens/quiz.js',
  './js/ui/screens/handoff.js', './js/ui/screens/reveal.js', './js/ui/screens/results.js',
  './js/ui/screens/stats.js',
  './js/ui/types/shared.js', './js/ui/types/mc.js', './js/ui/types/tf.js', './js/ui/types/estimate.js',
  './js/ui/types/order.js', './js/ui/types/match.js', './js/ui/types/type.js',
  './js/core/describe.js', './js/core/game.js', './js/core/progress.js', './js/core/rng.js',
  './js/core/scoring.js', './js/core/select.js', './js/core/text.js', './js/core/topics.js',
  './js/core/validate.js',
  './js/data/index.js', './js/data/localize.js',
  './js/data/questions/canada.js', './js/data/questions/germany.js',
  './js/data/questions/croatia.js', './js/data/questions/hungary.js',
  './js/data/questions/world.js', './js/data/questions/science.js',
  './js/data/questions/history.js', './js/data/questions/food.js',
  './js/data/questions/de/canada.js', './js/data/questions/de/germany.js',
  './js/data/questions/de/croatia.js', './js/data/questions/de/hungary.js',
  './js/data/questions/de/world.js', './js/data/questions/de/science.js',
  './js/data/questions/de/history.js', './js/data/questions/de/food.js',
];

// Must match the stylesheet link in index.html.
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&display=swap';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    // 'reload' bypasses the HTTP cache so an update never stores stale copies.
    await c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })));
    // Font offline too: fetch the CSS and cache the woff2 files it links to.
    try {
      const css = await fetch(FONT_CSS).then((r) => {
        if (!r.ok) throw new Error(`font css ${r.status}`);
        return r.text();
      });
      await c.put(FONT_CSS, new Response(css, { headers: { 'Content-Type': 'text/css' } }));
      await c.addAll(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g) || []);
    } catch { /* without the font cache the system fallback font is used */ }
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first; anything not precached is cached on first successful load.
// Page loads ignore the query string so ./?seed=1 still opens offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const opts = e.request.mode === 'navigate' ? { ignoreSearch: true } : undefined;
  e.respondWith(caches.match(e.request, opts).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  })));
});
