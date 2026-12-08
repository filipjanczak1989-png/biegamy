// Blizna #517 (8.12.2026) — czysty refaktor bez zmiany zachowania: stałe ikony SVG nowego Dziś zebrane na początku modułu js/dzis-nowy.mjs.
//
// Polecenie Filipa 8.12: wyciągnąć stałe ikony SVG, z identycznym wynikiem renderowania. Wybrana opcja mniej ryzykowna: obiekt na początku modułu,
// nie osobny plik. Moduł jest ładowany bez import/export (blok DZIS-E0 w zawodnik.html, MODUL_V, test 336), osobny plik wymagałby drugiego skryptu,
// jego wersji w adresie i kolejności ładowania. Tabela Lucide IKONY_SVG z funkcją ikonaSvg przeniesiona bez zmiany znaku (pilnują jej 412, 413, 429, 435),
// a dwie ikony wpisane dotąd wprost w HTML (lupa w pigułce „Zapytaj”, gwiazdka w przycisku „Nowy moment!”) trafiły do IKONY_STALE obok niej.
// Wzorce poniżej to napisy z kodu sprzed refaktoru (origin/main 6f1b89f1), skopiowane znak w znak: test porównuje z nimi to, co moduł rysuje.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { strona, MODUL, czytaj } = require('./_dzis-nowy-strona.js');

const PRZED_LUPA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const PRZED_ZAPYTAJ = '<div class="dn-rzad"><button type="button" class="dn-zapytaj" data-dn="okienko" aria-haspopup="dialog">' + PRZED_LUPA + '<span>Zapytaj</span></button>';
const PRZED_MOMENT = '<button type="button" class="dn-moment" data-dn="moment"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3l2.2 5.6L20 9.3l-4.4 3.9L17 19l-5-3-5 3 1.4-5.8L4 9.3l5.8-.7z"/></svg><span>Nowy moment!<small>Dotknij, żeby zobaczyć</small></span><i aria-hidden="true">›</i></button>';
const PRZED_DZWONEK = '<button type="button" class="dn-okr" data-dn="dzwonek" aria-label="Powiadomienia"><svg class="dn-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg><span class="dn-licznik" data-dn="licznik" hidden></span></button>';

async function wejdz(przed) { const s = strona(); s.w.BM_AKCJA = { dopelniacz: (x) => x }; if (przed) przed(s); s.B.start(); await s.doKonca(); return s; }
const bezKomentarzy = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('(1) render nagłówka: pigułka „Zapytaj” z lupą i dzwonek znak w znak jak przed refaktorem', async () => {
  const s = await wejdz(); const h = s.korzen.innerHTML;
  assert.ok(h.includes(PRZED_ZAPYTAJ), 'pigułka Zapytaj z tą samą lupą');
  assert.ok(h.includes(PRZED_DZWONEK), 'dzwonek z tabeli Lucide bez zmian');
  assert.equal(h.split(PRZED_LUPA).length - 1, 1, 'lupa raz');
});

test('(2) render paska zdarzeń: „Nowy moment!” znak w znak jak przed refaktorem; zegarek dalej ma pierwszeństwo', async () => {
  const mom = await wejdz((s) => { s.el['moment-baner'].style.display = 'block'; });
  assert.equal(mom.cz('zdarzenie').innerHTML, PRZED_MOMENT); assert.equal(mom.cz('zdarzenie').hidden, false);
  const zeg = await wejdz((s) => { s.el['moment-baner'].style.display = 'block'; s.el['watch-pasek-slot'].innerHTML = '<div class="wc-pasek">x</div>'; });
  assert.equal(zeg.cz('zdarzenie').innerHTML, '<div class="wc-pasek">x</div>');
});

test('(3) stałe w jednym miejscu na początku modułu: IKONY_SVG + ikonaSvg i IKONY_STALE zaraz po "use strict", przed resztą kodu', () => {
  const start = MODUL.indexOf('(function (w, d) {\n  "use strict";\n'); assert.ok(start > 0);
  const iSvg = MODUL.indexOf('  var IKONY_SVG = {'), iFun = MODUL.indexOf('  function ikonaSvg(nazwa) {'), iSt = MODUL.indexOf('  var IKONY_STALE = {'), iEtap = MODUL.indexOf('  var ETAP = "E1"');
  assert.ok(start < iSvg && iSvg < iFun && iFun < iSt && iSt < iEtap, 'kolejność: IKONY_SVG, ikonaSvg, IKONY_STALE, potem reszta modułu');
  const blok = /  var IKONY_STALE = \{\n([\s\S]*?)\n  \};/.exec(MODUL); assert.ok(blok);
  const st = Object.fromEntries([...blok[1].matchAll(/^    ([a-z]+): '([^']*)',?$/gm)].map((m) => [m[1], m[2]]));
  assert.deepEqual(Object.keys(st), ['zapytaj', 'moment']); assert.equal(st.zapytaj, PRZED_LUPA); assert.ok(PRZED_MOMENT.includes('data-dn="moment">' + st.moment + '<span>'), 'gwiazdka = ta sama co w przycisku przed refaktorem');
  assert.equal(crypto.createHash('sha256').update(/  var IKONY_SVG = \{\n([\s\S]*?)\n  \};/.exec(MODUL)[1]).digest('hex').slice(0, 16), '947f7acc65c97953', 'tabela Lucide bez zmiany znaku (ten sam skrót co w 412)');
});

test('(4) poza stałymi żadnych wpisanych ikon: każde użycie przez nazwę, bez powtórek ścieżek, bez import/export', () => {
  const kod = bezKomentarzy(MODUL), poza = kod.replace(/  var IKONY_SVG = \{\n[\s\S]*?\n  \};/, '').replace(/  var IKONY_STALE = \{\n[\s\S]*?\n  \};/, '').replace(/  function ikonaSvg\(nazwa\) \{\n[\s\S]*?\n  \}/, '');
  assert.equal(/<svg (width|class)=/.test(poza), false, 'stały znacznik <svg poza stałymi');
  for (const s of ['m20 20-3.5-3.5', 'M12 3l2.2 5.6', 'M10.268 21', 'm6 9 6 6 6-6', 'M7.21 15']) assert.equal(poza.includes(s), false, 'ścieżka poza stałymi: ' + s);
  assert.equal((kod.match(/IKONY_STALE\.zapytaj/g) || []).length, 1); assert.equal((kod.match(/IKONY_STALE\.moment/g) || []).length, 1);
  assert.match(kod, /var MOMENT_HTML = '<button type="button" class="dn-moment" data-dn="moment">' \+ IKONY_STALE\.moment \+ '<span>Nowy moment!/);
  assert.equal(/^\s*(import|export)\s/m.test(kod), false, 'moduł bez import/export (ładowany zwykłym skryptem)');
  assert.equal(typeof strona().B.IKONY_STALE, 'undefined', 'stałe wewnętrzne, nie w BM_DZIS');
});

test('(5) zakres: MODUL_V = skrót modułu, w zawodnik.html tylko ta stała', () => {
  const ZAW = czytaj('zawodnik.html'), V = crypto.createHash('sha256').update(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/dzis-nowy.mjs'))).digest('hex').slice(0, 10);
  assert.ok(ZAW.includes("MODUL_V = '" + V + "'"), 'MODUL_V przeliczony');
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(czytaj('tests/blizna-517-dzis-ikony-stale.test.js')), false, 'bez uuid w teście');
});
