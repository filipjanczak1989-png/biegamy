// Blizna #468 (2.12.2026) — Dziś: podgląd mapy i „Jak to działa” na karcie pytania o trasy; linia kształtu i „Pokaż mapę” w „Ostatnim treningu”.
//
// Decyzja Filipa 2.12 (mapa A działa na telefonie, polityka 1.4 z kotwicą privacy.html#trasy, blizna-467):
//   * karta pytania: link „Jak to działa” do privacy.html#trasy; zamiast linii 44 px podgląd mapki jako STATYCZNY obrazek (styl A, trasa zmyślona,
//     start i meta ucięte, „© OpenStreetMap”), żeby było widać, co zobaczą inni; bez pobierania kafli na żywo;
//   * „Ostatni trening”: linia kształtu i „Pokaż mapę” po dotknięciu, tak samo jak w szczególe — te same funkcje (window._icuTrasaSvg,
//     window._icuMapaPokaz), nie kopia. _icuMapaPokaz dostała nieobowiązkowe opcje (linia, zywa, idPola, wysokosc, poZdjeciu); szczegół bez zmian.
//   Kształt: jedno małe zapytanie o trasy najnowszego wpisu z zegarka, leniwie (kafel 300 px od ekranu), raz na wpis; pierwszy ekran bez zmian.
//   Po zapisanym „Tak” na karcie: w tle trasy-mapa-dociagnij (blizna-469 okna 2) przez sb.functions.invoke, po cichu (przypadek 8).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, czytaj, MODUL, TERAZ } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const WSPOLNY = czytaj('s' + 'b.js');
const wytnij = (od, doT) => { const a = WSPOLNY.indexOf(od), b = WSPOLNY.indexOf(doT, a); assert.ok(a >= 0 && b > a, od); return WSPOLNY.slice(a, b); };
const KOD_LINII = wytnij('window._icuDekodujKsztalt = function (napis) {', '\nwindow._icuTrasa = async function');   // dekoder + _icuTrasaSvg, co do znaku
const UID1 = '11111111-2222-4333-8444-555555555555';
const wpisZegarka = (o) => ({ id: UID1, logged_at: new Date(TERAZ - 3 * 3600e3).toISOString(), training_type: 'Spokojny', distance_km: 8.2, duration: '44:00', pace: '5:22', heart_rate: 140,
  elevation_gain: 20, feel: null, external_source: 'intervals', external_id: 'i987654', comment: 'Morning Run', card_bg_url: null, ...o });
/** Strona z linią trasy ze wspólnego pliku, z atrapą zapytania o trasy (pyt = odpowiedź albo funkcja) i podglądem wywołań _icuMapaPokaz. */
function zTrasa(o = {}) {
  const s = strona(Object.assign({ wpisy: [wpisZegarka(o.wpis)] }, o.strona || {})), trasy = [], mapy = [];
  new Function('window', KOD_LINII)(s.w);
  s.pyt = 'pyt' in o ? o.pyt : { data: { ksztalt: o.ksztalt || POPRAWNY }, error: null };
  const stare = s.w.sb.from;
  s.w.sb.from = (t) => {
    if (t !== 'trasy') return stare(t);
    const z = { t, kroki: [] }; trasy.push(z);
    const l = new Proxy({}, { get(_, k) { if (k === 'then') return (a, b) => (s.pyt instanceof Error ? Promise.reject(s.pyt) : Promise.resolve(s.pyt)).then(a, b); return (...arg) => { z.kroki.push(k + JSON.stringify(arg)); return l; }; } });
    return l;
  };
  if (o.mapa !== false) s.w._icuMapaPokaz = (...a) => { mapy.push(a); };
  s.trasy = trasy; s.mapy = mapy; return s;
}
const POPRAWNY = (() => { const zn = (v) => { let u = v < 0 ? ~(v << 1) : v << 1, t = ''; while (u >= 0x20) { t += String.fromCharCode((0x20 | (u & 0x1f)) + 63); u >>= 5; } return t + String.fromCharCode(u + 63); };
  let t = '', px = 0, py = 0; for (const [x, y] of [[0, 500], [300, 200], [600, 450], [1000, 300]]) { t += zn(x - px) + zn(y - py); px = x; py = y; } return t; })();
const miejsce = (s) => s.kafel('ostatni').querySelector('.dn-ost-miejsce');

test('(1) karta pytania: „Jak to działa ›” do privacy.html#trasy (kotwica jest w polityce), podgląd mapy zamiast linii 44 px, opisowy alt, leniwie', () => {
  const h = strona().B.trasyHtml();
  assert.match(h, /^<div class="dn-gora"><div><h2 class="dn-etykieta" id="dn-pyt-e">Twoje trasy<\/h2><\/div><a class="dn-link" href="privacy\.html#trasy">Jak to działa ›<\/a><\/div>/);
  assert.match(czytaj('privacy.html'), /<li id="trasy">/, 'kotwica w polityce 1.4 (blizna-467)');
  assert.match(h, /<img class="dn-pyt-mapa" src="assets\/ui\/dzis\/mapa\/przyklad-390\.webp" srcset="assets\/ui\/dzis\/mapa\/przyklad-390\.webp 1x, assets\/ui\/dzis\/mapa\/przyklad-780\.webp 2x" width="390" height="180" alt="Przykład: trasa na mapie, start i meta ukryte" loading="lazy" decoding="async">/);
  assert.doesNotMatch(h, /dn-trasa|<svg|data-dn="trasy-jak"/, 'bez dawnej linii 44 px; link to zwykły odnośnik (klik modułu go nie przechwytuje)');
  assert.ok(h.indexOf('dn-pyt-mapa') < h.indexOf('dn-pyt-t') && h.indexOf('dn-pyt-t') < h.indexOf('trasy-tak'), 'podgląd, pytanie, przyciski');
});

test('(2) plik podglądu: 390×180 i 780×360 WebP, każdy ≤ 40 kB; Dziś nie ładuje biblioteki mapy ani kafli', () => {
  const wym = (b) => { const t = b.toString('ascii', 12, 16); if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; const x = b.readUInt32LE(21); return [1 + (x & 0x3fff), 1 + ((x >>> 14) & 0x3fff)]; };
  for (const [s, w, h] of [[390, 390, 180], [780, 780, 360]]) {
    const b = fs.readFileSync(path.join(KORZEN, 'assets/ui/dzis/mapa/przyklad-' + s + '.webp'));
    assert.equal(b.toString('ascii', 8, 12), 'WEBP'); assert.deepEqual(wym(b), [w, h]); assert.ok(b.length <= 40000, s + ': ' + b.length + ' B');
  }
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(kod, /maplibre|openfreemap|tiles\.|_icuMapaBiblioteka|mapa-noc\.json/i, 'Dziś nie ładuje mapy sam: tylko _icuMapaPokaz po dotknięciu');
});

test('(3) „Ostatni trening”: wpis z zegarka → jedno zapytanie o kształt (trasy po log_id, maybeSingle); linia z _icuTrasaSvg i „Pokaż mapę” w kaflu; przerysowanie bez nowego zapytania', async () => {
  const s = zTrasa(); s.B.start(); await s.doKonca();
  assert.deepEqual(s.trasy.map((z) => z.kroki.join('')), ['select["ksztalt"]eq["log_id","' + UID1 + '"]maybeSingle[]']);
  assert.match(s.zapytania.find((z) => z.nazwa === 'training_logs').opis, /select\("[^"]*external_source,external_id,comment/, 'external_id z tego samego zapytania o wpisy');
  const m = miejsce(s).innerHTML;
  assert.equal(m, '<div class="dn-ost-trasa"><div class="dn-ost-linia">' + s.w._icuTrasaSvg(POPRAWNY) + '</div><button type="button" class="dn-drugi" data-dn="ost-mapa">Pokaż mapę</button><p class="dn-ost-inf" role="status" hidden></p></div>');
  assert.match(m, /<polyline points=/); assert.doesNotMatch(m, /<circle|marker/, 'linia jak w szczególe: bez znaczników');
  s.B.wczytaj(true); await s.doKonca();
  assert.equal(s.trasy.length, 1, 'ten sam wpis: kształt z pamięci strony');
  assert.match(s.kafel('ostatni').innerHTML, /<div class="dn-ost-miejsce"><div class="dn-ost-trasa">/, 'przerysowany kafel od razu z linią');
});

test('(4) bez linii i bez pustej ramki: wpis ręczny, bez external_id, id nie-UUID, kształt null, zły napis, błąd, brak tabeli, brak sieci', async () => {
  for (const wpis of [{ external_source: null }, { external_id: null }, { external_id: '' }, { id: 'l1' }]) {
    const s = zTrasa({ wpis }); s.B.start(); await s.doKonca();
    assert.equal(s.trasy.length, 0, JSON.stringify(wpis)); assert.doesNotMatch(s.kafel('ostatni').innerHTML, /dn-ost-(linia|trasa)|Pokaż mapę/, JSON.stringify(wpis)); assert.match(s.kafel('ostatni').innerHTML, /<p class="dn-ost-brak">Bez śladu trasy<\/p>/, 'wpis bez zegarka: napis zamiast pustego miejsca (572)');
  }
  const wzor = zTrasa({ pyt: { data: null, error: null } }); wzor.B.start(); await wzor.doKonca();
  for (const pyt of [{ data: null, error: null }, { data: { ksztalt: null }, error: null }, { data: { ksztalt: '?' }, error: null }, { data: { ksztalt: 'x'.repeat(4001) }, error: null },
    { data: null, error: { code: '42P01', message: 'relation "trasy" does not exist' } }, { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 }, new Error('sieć')]) {
    const s = zTrasa({ pyt }); s.B.start(); await s.doKonca();
    const blad = !!(pyt instanceof Error || (pyt && pyt.error));
    assert.equal(s.trasy.length, 1); assert.equal(miejsce(s).innerHTML, blad ? '' : '<p class="dn-ost-brak">Bez śladu trasy</p>', JSON.stringify(pyt).slice(0, 60));
    assert.doesNotMatch(s.kafel('ostatni').innerHTML, /dn-ost-linia|Pokaż mapę/, 'bez linii i przycisku'); /* 572: odpowiedź bez kształtu = napis; błąd = bez napisu (nie wiemy) */
    assert.equal(s.zgloszenia.length, wzor.zgloszenia.length, 'po cichu');
  }
  const bezSieci = zTrasa({ strona: { online: false } }); bezSieci.B.start(); await bezSieci.doKonca(); assert.equal(bezSieci.trasy.length, 0);
});

test('(5) leniwie: z IntersectionObserver zapytanie dopiero, gdy kafel jest 300 px od ekranu; pierwszy ekran bez zmian', async () => {
  const s = zTrasa(), obs = [];
  s.w.IntersectionObserver = function (f, o) { const ob = { f, o, cele: [] }; obs.push(ob); this.observe = (el) => ob.cele.push(el); this.unobserve = () => {}; this.disconnect = () => { ob.odlaczony = true; }; };
  s.B.start(); await s.doKonca();
  assert.equal(s.trasy.length, 0, 'przed zbliżeniem kafla nic');
  const moj = obs.filter((x) => x.o && x.o.rootMargin === '300px 0px'); assert.equal(moj.length, 1);
  moj[0].f([{ target: moj[0].cele[0], isIntersecting: true }]); await s.doKonca();
  assert.equal(s.trasy.length, 1); assert.equal(moj[0].odlaczony, true); assert.match(miejsce(s).innerHTML, /dn-ost-linia/);
  moj[0].f([{ target: moj[0].cele[0], isIntersecting: true }]); await s.doKonca(); assert.equal(s.trasy.length, 1, 'drugie zbliżenie: bez zapytania');
});

test('(6) „Pokaż mapę”: ta sama funkcja co szczegół (window._icuMapaPokaz) z wpisem konta i opcjami kafla; przerysowanie zdejmuje tylko mapę z Dziś', async () => {
  const s = zTrasa(); s.B.start(); await s.doKonca();
  s.dotknij('ost-mapa');
  assert.equal(s.mapy.length, 1);
  const [log, , , , o] = s.mapy[0];
  assert.deepEqual(JSON.parse(JSON.stringify(log)), { id: UID1, athlete_id: 'a-1', external_id: 'i987654' });
  assert.equal(o.idPola, 'dn-ost-mapa'); assert.equal(o.wysokosc, 220); assert.equal(typeof o.zywa, 'function'); assert.equal(o.poZdjeciu.bmDzis, true); assert.ok(o.linia);
  const zdjete = []; s.w._icuMapaSprzataj = () => zdjete.push(1);
  s.w._icuMapa = { _bmPoZdjeciu: Object.assign(() => {}, { bmDzis: true }) }; s.B.wczytaj(true); await s.doKonca(); assert.equal(zdjete.length, 1, 'mapa z Dziś zdjęta przed przerysowaniem');
  s.w._icuMapa = { _bmPoZdjeciu: () => {} }; s.B.wczytaj(true); await s.doKonca(); assert.equal(zdjete.length, 1, 'mapy szczegółu Dziś nie rusza');
  const bez = zTrasa({ mapa: false }); bez.B.start(); await bez.doKonca();
  assert.doesNotMatch(miejsce(bez).innerHTML, /ost-mapa/, 'bez funkcji mapy (stary plik wspólny) sama linia, bez martwego przycisku');
});

test('(7) plik wspólny: _icuMapaPokaz z opcjami (szczegół bez opcji jak dotąd), _icuMapaSprzataj woła poZdjeciu zdejmowanej mapy', () => {
  const pokaz = wytnij('window._icuMapaPokaz = async function (log, sek, btn, inf, opcje) {', '\nwindow._icuRenderChart');
  assert.match(pokaz, /o = opcje \|\| \{\}, linia = o\.linia \|\| document\.getElementById\('ds-icu-trasa-linia'\)/);
  assert.match(pokaz, /typeof o\.zywa === 'function' \? !o\.zywa\(\) : document\.getElementById\('ds-icu-trasa'\) !== sek/);
  assert.match(pokaz, /pole\.id = o\.idPola \|\| 'ds-icu-mapa'/); assert.match(pokaz, /'height:' \+ \(o\.wysokosc > 0 \? o\.wysokosc : 260\) \+ 'px;/);
  assert.match(pokaz, /window\._icuMapa = mapa; if \(typeof o\.poZdjeciu === 'function'\) mapa\._bmPoZdjeciu = o\.poZdjeciu;/);
  const okno = {}; new Function('window', wytnij('window._icuMapaSprzataj = function () {', '\nwindow._icuMapaBiblioteka'))(okno);
  const wolane = []; const mapa = { remove() { wolane.push('remove'); }, _bmPoZdjeciu: () => wolane.push('poZdjeciu') };
  okno._icuMapa = mapa; okno._icuMapaSprzataj(); assert.deepEqual(wolane, ['remove', 'poZdjeciu']); assert.equal(okno._icuMapa, null);
  okno._icuMapa = { remove() { throw new Error('x'); }, _bmPoZdjeciu: () => { throw new Error('y'); } }; okno._icuMapaSprzataj(); assert.equal(okno._icuMapa, null, 'błędy nie wychodzą');
  okno._icuMapaSprzataj(); assert.equal(okno._icuMapa, null, 'bez mapy nic');
});

/* ── po „Tak”: trasy-mapa-dociagnij (blizna-469 okna 2, opis przeglady\mapa-c): w tle, bez czekania i bez komunikatu ── */
const { PROFIL } = require('./_dzis-nowy-strona.js');
function zKarta(odp, funkcje = true) {
  const s = strona({ profil: Object.assign({}, PROFIL, { is_public: true }) }), stare = s.w.sb.rpc, wolania = [];
  s.odp = odp; s.wolania = wolania;
  s.w.sb.rpc = (n, arg) => {
    if (n === 'trasy_pytanie') return { then: (a, b) => Promise.resolve({ data: { pytac: true }, error: null }).then(a, b) };
    if (n === 'trasy_pytanie_odpowiedz') return { then: (a, b) => (s.odp instanceof Error ? Promise.reject(s.odp) : Promise.resolve(s.odp)).then(a, b) };
    return stare(n, arg);
  };
  if (funkcje) s.w.sb.functions = { invoke: (...a) => { wolania.push(JSON.parse(JSON.stringify(a))); return s.wynikFunkcji instanceof Error ? Promise.reject(s.wynikFunkcji) : Promise.resolve(s.wynikFunkcji || { data: { ok: true }, error: null }); } };
  return s;
}
const OK = { data: { ok: true, trasy_publiczne: true, pytac: false }, error: null };

test('(8) po zapisanym „Tak”: jedno wywołanie trasy-mapa-dociagnij z pustą treścią; „Nie teraz”, nieudany zapis i brak klienta funkcji: bez wywołania; błąd funkcji po cichu', async () => {
  const tak = zKarta(OK); tak.B.start(); await tak.doKonca(); tak.dotknij('trasy-tak'); await tak.doKonca();
  assert.deepEqual(tak.wolania, [['trasy-mapa-dociagnij', { body: {} }]]); assert.equal(tak.kafel('trasy').hidden, true);
  const nie = zKarta(OK); nie.B.start(); await nie.doKonca(); nie.dotknij('trasy-nie'); await nie.doKonca();
  assert.deepEqual(nie.wolania, [], '„Nie teraz” nie dociąga');
  for (const zle of [{ data: { blad: 'konto' }, error: null }, { data: null, error: { message: 'TypeError: Failed to fetch' } }, new Error('sieć')]) {
    const z = zKarta(zle); z.B.start(); await z.doKonca(); z.dotknij('trasy-tak'); await z.doKonca();
    assert.deepEqual(z.wolania, [], 'zgoda niezapisana: bez dociągania'); assert.equal(z.kafel('trasy').hidden, false);
  }
  for (const wynik of [new Error('sieć'), { data: null, error: { message: 'FunctionsHttpError' } }]) {
    const b = zKarta(OK); b.wynikFunkcji = wynik; const zg = b.zgloszenia.length; b.B.start(); await b.doKonca(); b.dotknij('trasy-tak'); await b.doKonca();
    assert.equal(b.wolania.length, 1); assert.equal(b.kafel('trasy').hidden, true, 'karta schowana mimo błędu funkcji'); assert.equal(b.zgloszenia.length, zg, 'po cichu');
  }
  const bez = zKarta(OK, false); bez.B.start(); await bez.doKonca(); bez.dotknij('trasy-tak'); await bez.doKonca();
  assert.equal(bez.kafel('trasy').hidden, true, 'klient bez funkcji: karta działa jak dotąd');
  const rzuca = zKarta(OK); rzuca.w.sb.functions = { invoke: () => { throw new Error('x'); } }; rzuca.B.start(); await rzuca.doKonca(); rzuca.dotknij('trasy-tak'); await rzuca.doKonca();
  assert.equal(rzuca.kafel('trasy').hidden, true, 'wyjątek z klienta funkcji nie psuje karty');
});
