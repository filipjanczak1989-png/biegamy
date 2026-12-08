/* BLIZNA 522 (8.12.2026) — niezawodność linku z powiadomienia o komentarzu (zawodnik.html?tab=social&wpis=<uuid>).
   (1) sw.js notificationclick: otwarta karta to inna strona niż zawodnik.html (bez nasłuchu PUSH_NOTIFICATION_CLICK) = focus + navigate na sprawdzony adres,
       navigate odrzucone = nowe okno; karta zawodnik.html ma pierwszeństwo i dostaje postMessage jak dotąd; inne typy i zły adres bez zmian.
   (2) bez sesji: zawodnik.html zapisuje id wpisu w sessionStorage przed przejściem na index.html, celZawodnika po logowaniu zdejmuje je jeden raz (uuid, 30 min).
   Atrapy bez przeglądarki, bez git poza porównaniem z origin/main, bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const SW = czytaj('sw.js'), ZAW = czytaj('zawodnik.html'), IX = czytaj('index.html'), SAM = czytaj('tests/blizna-522-wpis-link-niezawodnosc.test.js');
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);   /* uuid składany w locie */
const W1 = U('a'), W2 = U('b');
const DOM = 'https://biegamy.run';
const TERAZ = new Date(2026, 11, 8, 12, 0, 0).getTime();
const plukanie = async () => { for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok)); };

/* ── (1) service worker w atrapie ── */
function sw(okna) {
  const sluch = {}, log = [];
  const klient = (url, o = {}) => ({ url, focus: async () => { log.push(['focus', url]); }, postMessage: (m) => log.push(['post', url, m]),
    navigate: async (cel) => { log.push(['navigate', url, cel]); if (o.nav === 'odrzuc') throw new TypeError('not controlled'); return o.nav === 'null' ? null : klient(cel); } });
  const lista = okna.map((o) => (typeof o === 'string' ? klient(o) : klient(o.url, o)));
  const self = { addEventListener: (t, f) => { sluch[t] = f; }, location: { origin: DOM }, registration: {}, skipWaiting() {} };
  const clients = { matchAll: async () => lista, openWindow: async (u) => { log.push(['open', u]); return null; } };
  const ctx = { self, clients, caches: {}, URL, URLSearchParams, console: { warn() {}, log() {} }, fetch() {}, setTimeout, Promise, Date, Uint8Array, atob };
  vm.runInNewContext(SW, ctx);
  const klik = async (data) => { let p; sluch.notificationclick({ notification: { close() {}, data }, waitUntil: (x) => { p = x; } }); await p; await plukanie(); return log; };
  return { klik, ctx, log };
}
const pushWpis = (id = W1, url) => ({ type: 'wpis_komentarz', url: url || '/zawodnik.html?tab=social&wpis=' + id });
const CEL = DOM + '/zawodnik.html?tab=social&wpis=' + W1;

test('(1a) otwarta inna strona (profil): focus i navigate na adres wpisu; bez postMessage, bez nowego okna', async () => {
  const log = await sw([DOM + '/profil.html']).klik(pushWpis());
  assert.deepEqual(log, [['focus', DOM + '/profil.html'], ['navigate', DOM + '/profil.html', CEL]]);
});

test('(1b) navigate odrzucone (karta niekontrolowana) albo bez wyniku = nowe okno z adresem wpisu', async () => {
  for (const nav of ['odrzuc', 'null']) {
    const log = await sw([{ url: DOM + '/kalendarz.html', nav }]).klik(pushWpis());
    assert.deepEqual(log.map((x) => x[0]), ['focus', 'navigate', 'open'], nav); assert.deepEqual(log[2], ['open', CEL]);
  }
  const bezNav = sw([DOM + '/odznaki.html']); bezNav.ctx.clients.matchAll = async () => [{ url: DOM + '/odznaki.html', focus: async () => bezNav.log.push(['focus']), postMessage: (m) => bezNav.log.push(['post', m]) }];
  const log = await bezNav.klik(pushWpis()); assert.deepEqual(log, [['focus'], ['open', CEL]], 'karta bez navigate');
});

test('(1c) karta zawodnik.html ma pierwszeństwo przed inną kartą: focus + postMessage jak dotąd (strona sama przechodzi na adres)', async () => {
  const log = await sw([DOM + '/profil.html', DOM + '/zawodnik.html?tab=forma']).klik(pushWpis());
  assert.equal(log.length, 2); assert.deepEqual(log[0], ['focus', DOM + '/zawodnik.html?tab=forma']);
  assert.equal(log[1][0], 'post'); assert.equal(log[1][1], DOM + '/zawodnik.html?tab=forma');
  assert.equal(log[1][2].type, 'PUSH_NOTIFICATION_CLICK'); assert.equal(log[1][2].targetUrl, '/zawodnik.html?tab=social&wpis=' + W1); assert.equal(log[1][2].notifType, 'wpis_komentarz');
});

test('(1d) brak otwartej karty = nowe okno z adresem z pusha (bez zmian)', async () => {
  assert.deepEqual(await sw([]).klik(pushWpis()), [['open', '/zawodnik.html?tab=social&wpis=' + W1]]);
});

test('(1e) zły adres w pushu wpis_komentarz albo inny typ powiadomienia = stara droga (focus + postMessage), żadnego navigate', async () => {
  const zle = ['https://zla.example/zawodnik.html?tab=social&wpis=' + W1, '/profil.html?tab=social&wpis=' + W1, '/zawodnik.html?wpis=' + W1, '/zawodnik.html?tab=social&wpis=' + W1 + 'x',
    '/zawodnik.html?tab=social&wpis=nie-uuid', 'javascript:alert(1)', '//zla.example/zawodnik.html?tab=social&wpis=' + W1];
  for (const url of zle) {
    const log = await sw([DOM + '/profil.html']).klik(pushWpis(W1, url));
    assert.deepEqual(log.map((x) => x[0]), ['focus', 'post'], url);
  }
  for (const type of ['comment', 'brawa', 'ai_report', undefined]) {
    const log = await sw([DOM + '/profil.html']).klik({ type, url: '/zawodnik.html?tab=social&wpis=' + W1 });
    assert.deepEqual(log.map((x) => x[0]), ['focus', 'post'], String(type));
  }
});

test('(1f) adresWpisuZPowiadomienia: tylko nasza domena, /zawodnik.html, tab=social, uuid; wynik zawsze z naszą domeną i małymi literami', () => {
  const { ctx } = sw([]); const f = ctx.adresWpisuZPowiadomienia;
  assert.equal(f('wpis_komentarz', '/zawodnik.html?tab=social&wpis=' + W1.toUpperCase()), CEL);
  assert.equal(f('wpis_komentarz', DOM + '/zawodnik.html?wpis=' + W2 + '&tab=social'), DOM + '/zawodnik.html?tab=social&wpis=' + W2);
  assert.equal(f('wpis_komentarz', '/zawodnik.html?tab=social&wpis=' + W1 + '&x=<b>'), CEL, 'nadmiarowe parametry odpadają');
  for (const [t, a] of [['comment', '/zawodnik.html?tab=social&wpis=' + W1], ['wpis_komentarz', null], ['wpis_komentarz', 42], ['wpis_komentarz', 'http://biegamy.run/zawodnik.html?tab=social&wpis=' + W1], ['wpis_komentarz', '/zawodnik.html/../profil.html?tab=social&wpis=' + W1]]) assert.equal(f(t, a), null, String(a));
});

test('(1g) zakres sw.js: zmiana tylko w sekcji kliknięcia w push; push, precache i fetch bez zmian; listener w zawodnik.html bez zmian', () => {
  const g = spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN });
  if (g.status === 0) {
    const bez = (t) => require('./_zakres-karta-km.js').swBezKartyKm(String(t).replace(/\r\n/g, '\n')).replace(/const CACHE_VERSION = '[^']*';/, '').replace(/\/\/ Klik w powiadomienie[\s\S]*?\/\/ ─── MESSAGE CHANNEL/, '');
    assert.equal(bez(SW), bez(spawnSync('git', ['show', 'origin/main:sw.js'], { cwd: KORZEN, encoding: 'utf8' }).stdout));
  }
  assert.match(ZAW, /if \(msg\.targetUrl && msg\.targetUrl !== location\.pathname \+ location\.search\) \{\n\s*try \{ location\.assign\(msg\.targetUrl\); \}/, 'zawodnik.html przechodzi na adres z postMessage (bez zmian)');
});

/* ── (2) logowanie ── */
function magazyn(rzuca) {
  const m = new Map();
  return { m, getItem: (k) => { if (rzuca) throw new Error('blocked'); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { if (rzuca) throw new Error('blocked'); m.set(k, String(v)); }, removeItem: (k) => { if (rzuca) throw new Error('blocked'); m.delete(k); } };
}
const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
const LINIA = ZAW.split('\n').find((l) => l.includes('var wpisId = new URLSearchParams(location.search).get('));
function zapisz(search, s2, ss) { vm.runInNewContext('(function(){ ' + LINIA + ' })()', { s2, location: { search }, sessionStorage: ss, URLSearchParams, JSON, Date: DataT }); return ss; }
const funkcja = (src, nazwa) => { const a = src.indexOf('function ' + nazwa + '('); let i = src.indexOf('{', a), g = 0; for (; i < src.length; i++) { if (src[i] === '{') g++; else if (src[i] === '}' && --g === 0) break; } return src.slice(a, i + 1); };
const CEL_F = funkcja(IX, 'celZawodnika');
function cel(onboarding, ss, hash = '', data = DataT) { const ctx = { location: { hash }, JSON, Date: data }; if (ss) ctx.sessionStorage = ss; vm.runInNewContext(CEL_F + '\nthis.w = celZawodnika(' + onboarding + ');', ctx); return ctx.w; }

test('(2a) zawodnik.html bez sesji: id wpisu z adresu zapisane w sessionStorage (małe litery, ważne 30 min) przed przejściem na index.html', () => {
  assert.ok(LINIA, 'linia zapisu jest'); const i = ZAW.indexOf(LINIA);
  assert.ok(ZAW.slice(i, i + LINIA.length + 80).includes("\n    if (!s2) { window.location.href = 'index.html'; return; }"), 'zaraz przed przejściem na logowanie');
  const ss = zapisz('?tab=social&wpis=' + W1.toUpperCase(), null, magazyn());
  assert.deepEqual(JSON.parse(ss.m.get('bm_po_logowaniu_wpis')), { wpis: W1, do: TERAZ + 30 * 60000 });
  for (const zly of ['?tab=social', '?tab=social&wpis=nie-uuid', '?wpis=' + W1 + 'x', "?wpis=" + W1 + "'"]) assert.equal(zapisz(zly, null, magazyn()).m.size, 0, zly);
  assert.equal(zapisz('?tab=social&wpis=' + W1, { user: {} }, magazyn()).m.size, 0, 'z sesją nic nie zapisuje');
  assert.doesNotThrow(() => zapisz('?tab=social&wpis=' + W1, null, magazyn(true)), 'zablokowany sessionStorage nie psuje przejścia');
});

test('(2b) index.html celZawodnika: zapisany wpis = zawodnik.html?tab=social&wpis=<uuid>, jeden raz; wygasły, zły, rejestracja = Dziś; klucz zawsze zdjęty', () => {
  const ss = magazyn(); ss.setItem('bm_po_logowaniu_wpis', JSON.stringify({ wpis: W1, do: TERAZ + 1000 }));
  assert.equal(cel(false, ss), 'zawodnik.html?tab=social&wpis=' + W1); assert.equal(ss.m.size, 0, 'zdjęty po użyciu');
  assert.equal(cel(false, ss), 'zawodnik.html', 'drugi raz już nie');
  const sp = magazyn(); sp.setItem('bm_po_logowaniu_wpis', JSON.stringify({ wpis: W1, do: TERAZ + 1000 })); assert.equal(cel(false, sp, '#sponsor'), 'zawodnik.html?tab=social&wpis=' + W1 + '#sponsor');
  for (const z of [{ wpis: W1, do: TERAZ }, { wpis: W1, do: TERAZ - 1 }, { wpis: W1 }, { wpis: 'nie-uuid', do: TERAZ + 1000 }, { wpis: W1 + "'", do: TERAZ + 1000 }, { wpis: 5, do: TERAZ + 1000 }, 'nie-json{', null]) {
    const m = magazyn(); m.m.set('bm_po_logowaniu_wpis', typeof z === 'string' ? z : JSON.stringify(z));
    assert.equal(cel(false, m), 'zawodnik.html', JSON.stringify(z)); assert.equal(m.m.size, 0, 'zły też zdjęty');
  }
  const on = magazyn(); on.setItem('bm_po_logowaniu_wpis', JSON.stringify({ wpis: W1, do: TERAZ + 1000 })); assert.equal(cel(true, on), 'zawodnik.html?onboarding=1'); assert.equal(on.m.size, 0);
  assert.equal(cel(false, magazyn(true)), 'zawodnik.html', 'zablokowany sessionStorage'); assert.equal(cel(false, null), 'zawodnik.html', 'bez sessionStorage (atrapa testu 342)');
  assert.equal(cel(false, magazyn(), '#sponsor'), 'zawodnik.html#sponsor', 'sponsor jak dotąd');
});

test('(2c) od początku do końca: link z powiadomienia bez sesji → logowanie → ten sam wpis; po 31 minutach → Dziś', () => {
  const ss = zapisz('?tab=social&wpis=' + W2, null, magazyn());
  assert.equal(cel(false, ss), 'zawodnik.html?tab=social&wpis=' + W2);
  const stary = zapisz('?tab=social&wpis=' + W2, null, magazyn());
  const Pozniej = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ + 31 * 60000); } static now() { return TERAZ + 31 * 60000; } };
  assert.equal(cel(false, stary, '', Pozniej), 'zawodnik.html');
});

test('(2d) zakres: w zawodnik.html względem main dochodzi tylko linia zapisu; redirectUser i rejestracja bez zmian (replace, blizna-342)', () => {
  const g = spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN });
  if (g.status === 0) {
    const rozn = spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'zawodnik.html'], { cwd: KORZEN, encoding: 'utf8' }).stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'/.test(l) && !/^[+-]\s+notifClick = wpisId \?/.test(l));   /* blizna-523: linia dzwonka to osobny zakres */
    assert.ok(rozn.length === 0 || (rozn.length === 1 && rozn[0] === '+' + LINIA), 'poza linią zapisu (przed wejściem 522 na main) nic: ' + rozn.join(' | '));
    assert.ok(ZAW.split('\n').includes(LINIA), 'linia zapisu jest w pliku (także po wejściu 522 na main)');
  }
  assert.match(IX, /window\.location\.replace\(celZawodnika\(false\)\);/); assert.match(IX, /window\.location\.replace\(selectedRole === 'coach' \? 'trener\.html' : celZawodnika\(true\)\);/);
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false, 'bez literałów uuid');
  assert.equal(/@[a-z0-9-]+\.[a-z]{2,}/i.test(SAM), false);
});
