// Blizna #638 (23.12.2026) — po wdrożeniu pojedyncze stuknięcie potrafiło przepaść.
//
// Wyszło w próbie przejścia na One: raz na kilkanaście przebiegów telefon stawał na przejściu między stronami. Chrome wpuszcza
// nową wersję Service Workera dopiero, gdy stara nic nie robi. Jeżeli ekran akurat z niej korzystał, nowa zostaje w kolejce
// i pierwsza prośba (skipWaiting z instalacji) przepada. Najbliższe przejście na inną stronę utyka wtedy aż do ponownego
// stuknięcia. Pomiar na prawdziwym sw.js w Chrome 158, ruch celowo ustawiony na chwilę wymiany: 19 z 48 prób utknęło.
// Druga prośba po trzech sekundach ciszy: 0 z 48. Narzędzie pomiaru: one/hosting/przejscie/proba-wymiany.py na gałęzi One.
//
// Test ładuje PRAWDZIWY sw.js do piaskownicy (vm) i sam odmierza czas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function zaladujSW(siec) {
  const handlery = {}, prosby = [], zegary = [], cache = { put: async () => {}, match: async () => undefined };
  const self = { addEventListener: (t, f) => { handlery[t] = f; }, skipWaiting: async () => { prosby.push('wpuść'); }, clients: { claim: async () => {} }, registration: {} };
  vm.runInContext(SW, vm.createContext({ self, fetch: siec, Response, Headers, URL, Promise, clearTimeout() {},
    caches: { open: async () => cache, keys: async () => [], delete: async () => true, match: async () => undefined },
    Request: class { constructor(u) { this.url = u; } }, console: { log() {}, warn() {}, error() {} },
    setTimeout: (f, ms) => zegary.push([f, ms]) }));
  return { prosby, zegary, install() { let p; handlery.install({ waitUntil: (x) => { p = x; } }); return p; } };
}
const dobra = async (r) => {
  const strona = r.url.endsWith('.html') || r.url === '/';
  return new Response(strona ? '<html></html>' : 'x', { status: 200, headers: { 'content-type': strona ? 'text/html' : 'text/plain' } });
};

test('po instalacji nowa wersja prosi o wpuszczenie od razu i drugi raz po kilku sekundach ciszy', async () => {
  const sw = zaladujSW(dobra);
  await sw.install();
  assert.deepEqual(sw.prosby, ['wpuść']);
  const pozniej = sw.zegary.filter(([, ms]) => ms >= 2000 && ms <= 10000);
  assert.equal(pozniej.length, 1, 'druga prośba ma swój zegar, dość późny, żeby ekran skończył się wczytywać');
  pozniej[0][0]();
  assert.deepEqual(sw.prosby, ['wpuść', 'wpuść']);
});

test('nieudana instalacja nie prosi ani razu: zostaje poprzednia wersja (blizna-46)', async () => {
  const sw = zaladujSW(async () => { throw new TypeError('sieć zerwana'); });
  await assert.rejects(sw.install());
  assert.deepEqual([sw.prosby, sw.zegary], [[], []]);
});
