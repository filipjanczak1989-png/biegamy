// Blizna #436 (1.12.2026) — „Mieszany ogień” nie liczył typu „Bieg spokojny”.
//
//   Audyt odznak i wyzwań 1.12: odznaka i karta wyzwania „Mieszany ogień” (Easy + Tempo + Interwały) porównywały typ z napisem 'Spokojny'.
//   Wpis ręczny zapisuje typ „Bieg spokojny” (307 wpisów), a część importów „spokojny” małą literą (60) — te treningi nie wchodziły.
//   Teraz rodzaj biegu daje JEDNA wspólna reguła `rodzajBiegu` (przeglądarka: window.rodzajBiegu, funkcje Edge: _shared/reguly-treningow.mjs)
//   i używają jej zarówno reguły odznak (zawodnik.html), jak i karty wyzwań (obie kopie WYZWANIA). Żadna reguła nie porównuje już napisu typu.
'use strict';
process.env.TZ = 'Europe/Warsaw';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html'), KLIENT = czytaj('s' + 'b.js'), REG = czytaj('supabase/functions/_shared/reguly-treningow.mjs'), WYZ = czytaj('supabase/functions/_shared/wyzwania.mjs');
const OD = 'async function _checkBadgeRules(logs, ctx) {\n', i0 = ZAW.indexOf(OD), CIALO = ZAW.slice(i0 + OD.length, ZAW.indexOf('\n}\n\n', i0));
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' });
const RD = Date, SRODA = '2026-12-02T18:00:00+01:00';
const cialoFunkcji = (tekst, poczatek) => { const i = tekst.indexOf(poczatek); assert.ok(i >= 0, poczatek); return tekst.slice(i + poczatek.length, tekst.indexOf('\n  };\n', i) >= 0 && poczatek.startsWith('  window') ? tekst.indexOf('\n  };\n', i) : tekst.indexOf('\n}\n', i)).replace(/\s+/g, ' ').trim(); };

test('(1) jedna reguła w dwóch kopiach: treść identyczna, wynik ten sam dla każdego typu', async () => {
  const wPrzegladarce = cialoFunkcji(KLIENT, '  window.rodzajBiegu = function(t) {'), wEdge = cialoFunkcji(REG, 'export function rodzajBiegu(t) {');
  assert.equal(wPrzegladarce.replace(/window\.RUN_TYPES/g, 'RUN_TYPES'), wEdge, 'kopie różnią się tylko odwołaniem do RUN_TYPES');
  const { rodzajBiegu, RUN_TYPES, isRunType } = await mjs('supabase/functions/_shared/reguly-treningow.mjs');
  const zKlienta = new Function('window', 'return function (t) {' + KLIENT.slice(KLIENT.indexOf('  window.rodzajBiegu = function(t) {') + '  window.rodzajBiegu = function(t) {'.length, KLIENT.indexOf('\n  };\n', KLIENT.indexOf('  window.rodzajBiegu = function(t) {'))) + '\n};')({ RUN_TYPES });
  const oczekiwane = { 'Spokojny': 'spokojny', 'Bieg spokojny': 'spokojny', 'spokojny': 'spokojny', ' BIEG SPOKOJNY ': 'spokojny', 'Tempo': 'tempo', 'tempo': 'tempo', 'Interwały': 'interwaly', 'interwały': 'interwaly',
    'Wybieganie': 'inny', 'Regeneracja': 'inny', 'Start': 'inny', 'Długi': 'inny', 'Progresja': 'inny', 'Wyścig': 'inny', 'Rower': null, 'Spacer': null, 'Siłownia': null, 'Zastępczy': null, '': null };
  for (const [typ, rodzaj] of Object.entries(oczekiwane)) { assert.equal(rodzajBiegu(typ), rodzaj, 'Edge: ' + typ); assert.equal(zKlienta(typ), rodzaj, 'przeglądarka: ' + typ); }
  assert.equal(rodzajBiegu(null), null); assert.equal(rodzajBiegu(undefined), null);
  for (const typ of RUN_TYPES) assert.notEqual(rodzajBiegu(typ), null, 'każdy typ biegowy ma rodzaj: ' + typ);
  for (const typ of Object.keys(oczekiwane)) assert.equal(rodzajBiegu(typ) !== null, isRunType(typ), 'rodzaj jest wtedy i tylko wtedy, gdy typ jest biegowy: ' + typ);
});

test('(2) karta wyzwania: „Bieg spokojny” i „spokojny” liczą się do „Mieszanego ognia”; „Dwa akcenty” z tej samej reguły', async () => {
  const { WYZWANIA: W } = await mjs('supabase/functions/_shared/wyzwania.mjs');
  const T = new RD(SRODA), l = (dzien, typ) => ({ logged_at: new RD('2026-' + dzien + 'T17:00:00+01:00').toISOString(), distance_km: 8, training_type: typ });
  const mix = (typy) => W.postep(typy.map((t, i) => l(['11-30', '12-01', '12-02'][i % 3], t)), T).mieszany_ogien;
  assert.equal(mix(['Bieg spokojny', 'Tempo', 'Interwały']), 3, 'przed poprawką: 2');
  assert.equal(mix(['spokojny', 'Tempo', 'Interwały']), 3); assert.equal(mix(['Spokojny', 'Tempo', 'Interwały']), 3);
  assert.equal(mix(['Wybieganie', 'Tempo', 'Interwały']), 2, 'wybieganie to nie bieg spokojny');
  assert.equal(mix(['Rower', 'Spacer', 'Siłownia']), 0); assert.equal(mix(['Bieg spokojny', 'Spokojny', 'spokojny']), 1, 'trzy zapisy tego samego rodzaju = jeden rodzaj');
  const akcenty = (typy) => W.postep(typy.map((t, i) => l(['11-30', '12-01', '12-02'][i % 3], t)), T).szybki_tydzien;
  assert.equal(akcenty(['Tempo', 'Interwały', 'Spokojny']), 2); assert.equal(akcenty(['tempo', 'interwały']), 2); assert.equal(akcenty(['Bieg spokojny', 'Wybieganie']), 0);
  assert.doesNotMatch(WYZ, /types\.has\('Spokojny'\)|training_type===|training_type ===/, 'kopia Edge nie porównuje napisu typu');
  assert.ok(WYZ.includes('import { isRunType, rodzajBiegu'), 'wyzwania biorą regułę ze wspólnego modułu');
  const blokKlienta = KLIENT.slice(KLIENT.indexOf("var wJakosc = wl.filter("), KLIENT.indexOf("var progMap = {};", KLIENT.indexOf("var wJakosc = wl.filter(")));
  assert.doesNotMatch(blokKlienta, /'Spokojny'|'Tempo'|'Interwały'/, 'kopia w przeglądarce nie porównuje napisu typu');
  assert.ok(KLIENT.includes("    var rodz = function(l){ return window.rodzajBiegu(l.training_type); };") && KLIENT.includes("        var types = new Set(wl.map(rodz));\n        return [types.has('spokojny'),types.has('tempo'),types.has('interwaly')].filter(Boolean).length;"));
});

/** Prawdziwe reguły odznak wycięte z zawodnik.html, zegar stały (środa 2.12.2026), wspólna reguła z modułu albo jej brak. */
async function odznaki(wpisy, zRegula = true) {
  const { rodzajBiegu, isRunType } = await mjs('supabase/functions/_shared/reguly-treningow.mjs');
  const T = RD.parse(SRODA), wynik = new Set();
  const D = class extends RD { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const q = { select: () => q, eq: () => q, or: () => q, lt: () => q, maybeSingle: () => q, then: (ok) => ok({ count: 0, data: null, error: null }) };
  const logs = wpisy.map(([dzien, typ]) => ({ logged_at: new RD('2026-' + dzien + 'T17:00:00+01:00').toISOString().replace('.000Z', '+00:00'), distance_km: 8, training_type: typ, pace: '5:30', feel: 'mid' }));
  const win = { isRunType, _dzienWaw: (t) => fmt.format(new RD(t)) }; if (zRegula) win.rodzajBiegu = rodzajBiegu;
  await new Function('logs', 'ctx', 'window', 'awardBadge', 'sb', '_athleteId', 'WYZWANIA', 'Date', 'return (async function () {' + CIALO + '\n})();')(logs, { follows: 0, signups: 0 }, win, (id) => wynik.add(id), { from: () => q }, 'x', [], D);
  return wynik;
}

test('(3) odznaka: tydzień z „Bieg spokojny” + Tempo + Interwały daje „Mieszany ogień” (było: tylko z typem „Spokojny”)', async () => {
  assert.ok((await odznaki([['11-30', 'Bieg spokojny'], ['12-01', 'Tempo'], ['12-02', 'Interwały']])).has('mieszany_ogien'), 'przypadek z audytu');
  assert.ok((await odznaki([['11-30', 'spokojny'], ['12-01', 'Tempo'], ['12-02', 'Interwały']])).has('mieszany_ogien'));
  assert.ok((await odznaki([['11-30', 'Spokojny'], ['12-01', 'Tempo'], ['12-02', 'Interwały']])).has('mieszany_ogien'));
  assert.ok(!(await odznaki([['11-30', 'Wybieganie'], ['12-01', 'Tempo'], ['12-02', 'Interwały']])).has('mieszany_ogien'), 'bez biegu spokojnego nie ma');
  assert.ok(!(await odznaki([['11-30', 'Bieg spokojny'], ['12-01', 'Tempo'], ['12-02', 'Tempo']])).has('mieszany_ogien'), 'bez interwałów nie ma');
  assert.ok(!(await odznaki([['11-27', 'Bieg spokojny'], ['12-01', 'Tempo'], ['12-02', 'Interwały']])).has('mieszany_ogien'), 'bieg spokojny z poprzedniego tygodnia się nie liczy');
  const akcenty = await odznaki([['11-30', 'Tempo'], ['12-01', 'Interwały'], ['12-02', 'Interwały']]);
  for (const id of ['szybki_tydzien', 'interwalowy_tydz', 'tempo_killer']) assert.ok(akcenty.has(id), id);
  const dwadziescia = Array.from({ length: 20 }, (_, i) => ['11-' + String(i + 1).padStart(2, '0'), i % 2 ? 'spokojny' : 'Bieg spokojny']);
  assert.ok((await odznaki(dwadziescia)).has('easy_rider'), '„spokojny” małą literą liczy się do Easy Ridera');
  assert.ok(!(await odznaki(dwadziescia.map(([d]) => [d, 'Wybieganie']))).has('easy_rider'), '20 wybiegań to nie 20 biegów spokojnych');
});

test('(4) stara kopia pliku klienta (bez rodzajBiegu): reguły nie wywracają się, odznaki zależne od rodzaju czekają', async () => {
  const stare = await odznaki([['11-30', 'Spokojny'], ['12-01', 'Tempo'], ['12-02', 'Interwały']], false);
  for (const id of ['pierwszy_krok', 'pierwsze_10km', '3_z_rzedu', 'tydzien_mocy']) assert.ok(stare.has(id), 'pozostałe reguły idą dalej: ' + id);
  for (const id of ['mieszany_ogien', 'tempo_killer', 'szybki_tydzien']) assert.ok(!stare.has(id), 'bez wspólnej reguły nie zgadujemy: ' + id);
});

test('(5) żadna reguła odznak nie porównuje już napisu typu', () => {
  assert.doesNotMatch(CIALO, /training_type\s*[!=]==?\s*'/, 'porównanie typu z napisem w regułach odznak');
  assert.equal(CIALO.split('_rodz(l)').length - 1, 7, 'siedem reguł przez wspólną regułę: tempo, interwały (cała historia i tydzień), spokojny (tydzień i Easy Rider), tempo w miesiącu');
  assert.ok(CIALO.includes("const _rodz = (l) => (typeof window.rodzajBiegu === 'function' ? window.rodzajBiegu(l.training_type) : null);"));
});
