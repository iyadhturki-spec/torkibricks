// Keeps the game working without internet. After the first visit every file is stored on the
// device. File names of scripts change whenever their content changes, so stored copies are
// always the right ones; the start page itself is fetched fresh when there is a connection.
const CACHE = 'torkibricks-v1';

// A stored start page must not carry a redirect mark, or the browser refuses to open it offline.
const clean = async (response) => (response.redirected ? new Response(await response.blob(), { status: 200, headers: response.headers }) : response);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const list = await (await fetch('precache.json', { cache: 'no-store' })).json();
        await Promise.all(list.filter((url) => url !== 'index.html').map((url) => cache.add(url).catch(() => undefined)));
        await cache.put('index.html', await clean(await fetch('./', { cache: 'no-store' })));
      } catch {
        // No list: files are stored as they are used.
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (request.mode === 'navigate') {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) await cache.put('index.html', await clean(fresh.clone()));
          return fresh;
        } catch {
          return (await cache.match('index.html')) || Response.error();
        }
      }
      const stored = await cache.match(request);
      if (stored) return stored;
      const fresh = await fetch(request);
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    })(),
  );
});
