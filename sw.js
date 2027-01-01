// 電波がなくても開けるように、画面のファイルだけを端末に置く(お金のデータはここには入らない)
const NAME = 'kakeibo-790b9cefb200', FILES = ['./', 'app.js', 'boot.js', 'new.js', 'old.js', 'config.js', 'style.css', 'old.css', 'icon.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('kakeibo-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/ping.txt')) return;
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
