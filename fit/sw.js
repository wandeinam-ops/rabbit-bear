/* 신호가 없어도 앱이 열리도록 앱 파일과 본 적 있는 사진을 폰에 담아 둔다 */
const V = 'fit-app-16', PH = 'fit-photos-1';
const FILES = ['./', 'index.html', 'style.css', 'web.css', 'fonts/fitseed-400.woff2', 'fonts/fitseed-700.woff2', 'data.js', 'logic.js', 'art.js', 'vendor/supabase.js', 'store.js', 'web.js', 'excel.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fit-') && ![V, PH].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const store = async (name, key, res) => { if (res.ok) { const c = await caches.open(name); await c.put(key, res.clone()); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (!u.pathname.startsWith(new URL('./', location).pathname)) return;
    const key = r.mode === 'navigate' ? './' : u.pathname;
    e.respondWith((async () => {
      const old = await caches.match(key, { cacheName: V });
      const net = fetch(r.mode === 'navigate' ? u.pathname : r.url, { cache: 'no-cache' }).then(x => store(V, key, x));
      if (!old) return net;
      return Promise.race([net.then(x => (x.ok ? x : old)).catch(() => old), new Promise(s => setTimeout(() => s(old), 2500))]);
    })());
  } else if (u.pathname.includes('/storage/v1/object/sign/rb-photos/')) {
    const key = u.origin + u.pathname;
    e.respondWith(caches.match(key, { cacheName: PH }).then(o => o || fetch(r).then(x => store(PH, key, x))));
  }
});
