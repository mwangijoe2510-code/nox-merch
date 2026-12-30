// NOX Studio: works offline once visited. Build files are kept for good, product photos are shown from the saved copy while a fresh one is fetched,
// and pages are always fetched fresh first (falling back to the saved app shell when there is no connection).
const V = 'studio-v1'
const PHOTOS = /^\/(merch|brand|icons)\//
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET') return
  const u = new URL(r.url)
  if (u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/sw.js') return
  if (u.pathname.startsWith('/assets/')) {
    e.respondWith((async () => {
      try {
        const c = await caches.open(V)
        const hit = await c.match(r)
        if (hit) return hit
        const res = await fetch(r)
        if (res.ok && res.type === 'basic') c.put(r, res.clone()).catch(() => {})
        return res
      } catch (err) {
        return fetch(r)
      }
    })())
  } else if (PHOTOS.test(u.pathname) || /\.(woff2?|webp|png|jpg|jpeg|svg|ico)$/.test(u.pathname)) {
    e.respondWith((async () => {
      try {
        const c = await caches.open(V)
        const hit = await c.match(r)
        const net = fetch(r).then((res) => { if (res.ok && res.type === 'basic') c.put(r, res.clone()).catch(() => {}); return res })
        if (hit) { net.catch(() => {}); return hit }
        return await net
      } catch (err) {
        return fetch(r)
      }
    })())
  } else if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('/', cp)) } return res }).catch(() => caches.match('/')))
  }
})
