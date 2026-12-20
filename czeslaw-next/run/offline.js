// Tylko jawnie wskazane pliki symulatora. Bez przechwytywania żądań konta i API.
const nazwa = 'bm-next-run-v1';
const pliki = ['index.html', 'run.css', 'widok.mjs', 'symulator.mjs', 'bieg.mjs', '../../css/styl-biegamy.css']
  .map((plik) => new URL(plik, self.location.href).href);
self.addEventListener('install', (zdarzenie) => {
  zdarzenie.waitUntil(caches.open(nazwa).then((cache) => cache.addAll(pliki)));
});
self.addEventListener('activate', (zdarzenie) => zdarzenie.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (zdarzenie) => {
  if (zdarzenie.request.method !== 'GET') return;
  const url = new URL(zdarzenie.request.url);
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (!pliki.includes(url.href)) return;
  zdarzenie.respondWith(caches.open(nazwa).then(async (cache) =>
    (await cache.match(url.href)) || fetch(zdarzenie.request),
  ));
});
