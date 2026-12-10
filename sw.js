// Gör att appen fungerar utan internet. Höj VERSION när filer ändras.
const VERSION = 'v17';
const FILES = ['./', 'index.html', 'css/style.css', 'js/svg.js', 'js/tasks.js', 'js/store.js', 'js/house.js', 'js/house3d.js', 'js/speak.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'img/bambu.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Nätet först (så uppdateringar kommer fram), cachen om man är offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    // no-cache: fråga alltid servern om filen ändrats, så att nya versioner syns direkt
    fetch(e.request, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
