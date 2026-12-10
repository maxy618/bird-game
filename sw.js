const CACHE = 'bird-game-shell-v3';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const scope = self.registration.scope;
    await cache.addAll([scope, new URL('manifest.webmanifest', scope).href, new URL('icons/icon-192.png', scope).href, new URL('icons/icon-512.png', scope).href]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('bird-game-shell-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const scope = self.registration.scope;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin || !request.url.startsWith(scope)) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached && request.destination !== 'document') return cached;
    try {
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
      return response;
    } catch (error) {
      return cached || (request.mode === 'navigate' ? await caches.match(scope) : Response.error());
    }
  })());
});