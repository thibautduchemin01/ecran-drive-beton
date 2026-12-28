// Réseau d'abord, copie locale si internet est coupé.
const CACHE = 'ecran-db';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const suivi = u.origin === location.origin || u.hostname === 'raw.githubusercontent.com' || ['www.drive-beton.fr', 'cdn.jsdelivr.net'].includes(u.hostname);
  if (e.request.method !== 'GET' || !suivi) return;
  const cle = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') await c.put(cle, r.clone());
      return r;
    } catch (x) { const g = await c.match(cle); if (g) return g; throw x; }
  })());
});
