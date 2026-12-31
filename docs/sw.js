// Keep cached files under the scope of this project, including on a shared Pages origin.
const root = new URL(self.registration.scope);
const prefix = 'pocket-knights@' + root.pathname + ':';
const version = prefix + '7';
const files = [
  'index.html', 'style.css', 'app.js', 'art.js', 'strategy.js', 'puzzles.js', 'think.js', 'effects.js', 'endings.js', 'garden.mp3',
  'victory.js', 'victory.css', 'fireworks.html', 'fanfare.mp3', 'vendor/chess.js', 'vendor/fredoka.woff2', 'vendor/nunito.woff2',
  'records.js', 'history.js', 'history.css', 'coach.js', 'coach.css', 'dusk.webp', 'pip.webp', 'icon.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'
].map(path => new URL(path, root).href);
const main = files[0];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith(prefix) && k !== version);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === root.href ? main : url.href;
  if (!files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const cached = await cache.match(key);
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok && !res.redirected) {
      try { await cache.put(key, res.clone()); } catch {}
    }
    return res;
  })());
});
self.addEventListener('message', event => {
  if (event.data !== 'verify-game' || !event.ports[0]) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(version);
      const stored = new Set((await cache.keys()).map(r => r.url));
      event.ports[0].postMessage(files.every(url => stored.has(url)));
    } catch {
      event.ports[0].postMessage(false);
    }
  })());
});
