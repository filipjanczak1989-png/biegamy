/* BLIZNA 594a (11.12.2026): Dziś na klockach wzornika. Moduły Dziś (js/dzis-nowy.mjs, js/dzis-dane.mjs, js/karta-km.mjs), kopie ich reguł w kalendarzu
   i w E0 zawodnik.html oraz styl Społeczności w js/spolecznosc-nowa.mjs: kolory z tokenów --st-*, DM Sans zamiast DM Mono i Intera,
   szewrony i strzałki z zestawu ikon (maski w css/styl-biegamy.css) zamiast znaków tekstowych. Funkcje bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const czytaj = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const MODUL = czytaj('js/dzis-nowy.mjs'), DANE = czytaj('js/dzis-dane.mjs'), KM = czytaj('js/karta-km.mjs'), SPOL = czytaj('js/spolecznosc-nowa.mjs');
const ZAW = czytaj('zawodnik.html'), KAL = czytaj('kalendarz.html'), ST = czytaj('css/styl-biegamy.css'), SW = czytaj('sw.js');

const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const HEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
/* WYJĄTKI (świadome): tło ramki grafiki koparki (grafika projektowana na jasnym), paleta awatarów po imieniu (dane), średnie kolory kadrów zdjęć (dane do tła przed wczytaniem zdjęcia) */
const WYJATKI_MODUL = new Set(['#c9c8dd', '#b0452f', '#3d5a99', '#2f6b3a', '#8a4fbf', '#9a6a00', '#1e7f8a', '#1e9aa8']);

test('594: moduły Dziś bez DM Mono i Intera', () => {
  for (const [n, s] of [['dzis-nowy', MODUL], ['dzis-dane', DANE], ['karta-km', bezKomentarzy(KM)], ['spolecznosc-nowa', SPOL]]) {
    assert.equal((s.match(/DM Mono/g) || []).length, 0, n + ': DM Mono');
    assert.equal((s.match(/\bInter\b/g) || []).length, 0, n + ': Inter');
  }
});

test('594: dzis-nowy.mjs bez kolorów hex poza wyjątkami (ramka koparki, awatary, średnie kolory kadrów)', () => {
  const kod = bezKomentarzy(MODUL).split('\n').filter((l) => !/^\s*(var )?KADRY = |^\s*\["[a-z0-9-]+", "[a-z]+", (null|"[a-z]+"), "[a-z]+", "#[0-9a-f]{6}"\]/.test(l.trim()) && !/AWATARY/.test(l)).join('\n');
  const obce = (kod.match(HEX) || []).filter((h) => !WYJATKI_MODUL.has(h.toLowerCase()));
  assert.deepEqual(obce, []);
});

test('594: dzis-dane.mjs i karta-km.mjs bez kolorów hex', () => {
  assert.deepEqual(bezKomentarzy(DANE).match(HEX) || [], []);
  assert.deepEqual(bezKomentarzy(KM).match(HEX) || [], []);
});

test('594: widoczne teksty bez szewronów, strzałek i trójkątów w ciągach znaków', () => {
  const kod = bezKomentarzy(MODUL);
  assert.doesNotMatch(kod, /[›←▲▼✕✓]/);
  assert.match(kod, /\.dn-link:not\(\[data-dn=ul-zwin\]\)::after/);
  for (const t of ['--ik-prawo', '--ik-lewo', '--ik-dol']) assert.ok(kod.includes('var(' + t + ')'), t);
  assert.match(kod, /\.dn-trener::before\{content:'';[^}]*var\(--ik-lewo\)/);
  assert.match(kod, /\.dn-ty-por\.w-gore>span\[aria-hidden\]::before\{transform:rotate\(180deg\)\}/);
});

test('594: ikony szewronów i strzałki są zmiennymi w :root styl-biegamy.css, a klasy .ik-* biorą je stamtąd', () => {
  for (const n of ['prawo', 'lewo', 'dol']) {
    assert.match(ST, new RegExp('^  --ik-' + n + ': url\\("data:image/svg\\+xml[^"]*stroke-width=\'1\\.75\'', 'm'));
    assert.match(ST, new RegExp('^\\.ik-' + n + ' \\{ --ik: var\\(--ik-' + n + '\\); \\}$', 'm'));
  }
});

test('594: tokeny wzornika dla Dziś: tekst, tekst2, karta, linia, akcent, status', () => {
  const css = bezKomentarzy(MODUL);
  for (const t of ['--st-tekst', '--st-tekst2', '--st-karta', '--st-karta2', '--st-linia2', '--st-akcent', '--st-akcent2', '--st-uwaga', '--st-ok', '--st-blad']) assert.ok(css.includes('var(' + t + ')'), t);
  assert.doesNotMatch(css, /var\(--st-tekst3\)/, 'tekst3 ma zbyt mały kontrast na kartach (rgba .32), etykiety używają tekst2');
});

test('594: strony z kolorami z tokenów wczytują css/styl-biegamy.css i mają go w precache (offline)', () => {
  for (const [n, s] of [['zawodnik.html', ZAW], ['kalendarz.html', KAL]]) assert.match(s, /<link rel="stylesheet" href="css\/styl-biegamy\.css">/, n);
  const a = SW.indexOf('const PRECACHE_URLS'), b = SW.indexOf('const PRECACHE_KRYTYCZNE');
  assert.ok(SW.slice(a, b).includes("'/css/styl-biegamy.css'"), 'PRECACHE_URLS');
  assert.ok(SW.slice(b, SW.indexOf('];', b)).includes("'/css/styl-biegamy.css'"), 'PRECACHE_KRYTYCZNE');
});

test('594: kopie reguł w kalendarzu i w E0 zawodnik.html bez hexów reguł Dziś', () => {
  const kal = KAL.split('\n').filter((l) => /kal-b #mobile-view/.test(l)).join('\n');
  assert.deepEqual((kal.match(HEX) || []).filter((h) => h.toLowerCase() !== '#34d17f'), []);
  const rama = ZAW.split('\n').filter((l) => /#dzis-nowy \.dn-rama/.test(l)).join('\n');
  assert.deepEqual(rama.match(HEX) || [], []);
  assert.doesNotMatch(kal + rama, /DM Mono|monospace/);
});

test('594: MODUL_V i SPOL_V w zawodnik.html = skróty zmienionych modułów', () => {
  const crypto = require('node:crypto');
  const sk = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
  assert.ok(ZAW.includes("MODUL_V = '" + sk(MODUL) + "'"));
  assert.ok(ZAW.includes("const SPOL_V = '" + sk(SPOL) + "';"));
});

test('594: panel trenera i Dziś nie dostały natywnych okien w modułach Dziś (alert, confirm, prompt: 0)', () => {
  for (const s of [MODUL, DANE, KM]) assert.doesNotMatch(bezKomentarzy(s), /\b(alert|confirm|prompt)\(/);
});
