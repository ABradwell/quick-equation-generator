// Service worker: lets the installed app open and work offline.
//
// Every same-origin GET goes to the network first, so a new deploy shows up on the next
// load, and the response is copied into the cache. When the network fails, the cached copy
// is served instead. The page posts the URLs it has already loaded (see src/lib/install.ts),
// so the whole app is cached after the first visit, not only what the worker saw itself.

const CACHE = 'equation-converter-v4';
const SHELL = [
  '/',
  '/style.css',
  '/app.js',
  '/tracking/',
  '/tracking.js',
  '/recon/',
  '/recon.js',
  '/manifest.webmanifest',
  '/icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Only same-origin files are cached; anything else goes straight to the network. */
const cacheable = (url) => url.origin === self.location.origin;

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'cache-urls' || !Array.isArray(data.urls)) return;
  const urls = data.urls.map((u) => new URL(u, self.location.href)).filter(cacheable);
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(
          urls.map((url) =>
            cache.match(url).then((hit) => hit ?? cache.add(url).catch(() => undefined)),
          ),
        ),
      ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!cacheable(url)) return;

  // Sub-resources bypass the HTTP cache (`no-cache` revalidates with the server, a cheap 304
  // when nothing changed), so a deploy never leaves new HTML running old scripts. Page
  // navigations must keep the original request, which can't take options.
  const network =
    request.mode === 'navigate' ? fetch(request) : fetch(request, { cache: 'no-cache' });
  event.respondWith(
    network
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(request, { ignoreSearch: true });
        if (hit) return hit;
        // An offline navigation to any page falls back to the app itself.
        if (request.mode === 'navigate') {
          const shell = await cache.match('/');
          if (shell) return shell;
        }
        return Response.error();
      }),
  );
});
