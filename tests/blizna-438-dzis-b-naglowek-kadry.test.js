// Blizna #438 (1.12.2026) — D-B paczka 2: nagłówek Dziś w stylu B („ma wyglądać jak w wielkich kampaniach”, Filip i szef).
//
// Siedem zdjęć w nagłówku zastępuje sześć ilustracji B (Nano Banana Pro, 21:9), wybranych przez Filipa i szefa z planszy 12 wariantów
// (1.12 15:14): w dzień bieżnia stadionu i leśna ścieżka (rotują), po zmroku zmierzch i noc (rotują), w dzień deszcz i śnieg przy takiej
// pogodzie. Świt odpadł: mechanizm zna tylko „dzien” i „zmrok”, więc świt pokazywałby się w południe. Mechanizm wyboru (blizna-384) bez zmian.
// Każdy kadr przyszedł z pomiarem czytelności (symulacja nagłówka 390 i 360 px jak w CSS, najgorszy piksel tła): pole „kontrast”
// w kadry.json. Pliki lżejsze od zdjęć. Zdjęcia zostają w repo, ale poza listą i poza katalogiem kadrów (blizna-383 (4) nie pozwala
// trzymać tam plików spoza listy): assets/ui/dzis/kadry-zdjecia/. Karta stylu dla wszystkich przyszłych grafik: docs/styl-b-ilustracje.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, czytaj, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const KAT = path.join(KORZEN, 'assets', 'ui', 'dzis', 'kadry'), ZDJ = path.join(KORZEN, 'assets', 'ui', 'dzis', 'kadry-zdjecia');
const LISTA = JSON.parse(fs.readFileSync(path.join(KAT, 'kadry.json'), 'utf8'));
const B_KADRY = [['zima-bieznia', null, 'dzien'], ['zima-las', null, 'dzien'], ['zima-zmierzch', null, 'zmrok'], ['zima-noc', null, 'zmrok'], ['zima-plucha', 'deszcz', 'dzien'], ['zima-snieg', 'snieg', 'dzien']];
const ZDJECIA = ['zima-bulwar', 'zima-deszcz', 'zima-dwoje', 'zima-latarnie', 'zima-park', 'zima-sciezka', 'zima-stadion'];
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const L = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const kontrast = (a, b) => { const x = Math.max(a, b), y = Math.min(a, b); return (x + 0.05) / (y + 0.05); };

test('(1) sześć kadrów B w tej kolejności i z tymi cechami; zdjęć i świtu na liście nie ma', () => {
  assert.deepEqual(LISTA.kadry.map((k) => [k.id, k.pogoda, k.pora_dnia]), B_KADRY);
  assert.ok(LISTA.kadry.every((k) => k.pora_roku === 'zima' && /\(styl B\)$/.test(k.opis)));
  assert.deepEqual(Array.from(strona().B.KADRY).map((k) => [k[0], k[2], k[3]]), B_KADRY, 'lista w module = kadry.json (pełną zgodność pilnuje blizna-384)');
  for (const z of ZDJECIA) { assert.ok(!MODUL.includes('"' + z + '"'), 'zdjęcie ' + z + ' w module'); assert.ok(!LISTA.kadry.some((k) => k.id === z)); }
  assert.doesNotMatch(JSON.stringify(LISTA.kadry), /swit|świt/, 'świt odpadł (decyzja 1.12 15:14)');
});

test('(2) lżej niż zdjęcia: każdy plik w celu 36 kB (960) i 56 kB (1280), a komplet lżejszy od kompletu zdjęć', () => {
  let nowe = 0, stare = 0;
  for (const [id] of B_KADRY) for (const [w, cel] of [[960, 36000], [1280, 56000]]) {
    const b = fs.statSync(path.join(KAT, id + '-' + w + '.webp')).size; nowe += b;
    assert.ok(b <= cel, id + '-' + w + ': ' + b + ' B (cel ' + cel + ')');
  }
  for (const z of ZDJECIA) for (const w of [960, 1280]) stare += fs.statSync(path.join(ZDJ, z + '-' + w + '.webp')).size;
  assert.ok(nowe / B_KADRY.length < stare / ZDJECIA.length, 'średnio na kadr: B ' + Math.round(nowe / B_KADRY.length / 1024) + ' kB, zdjęcia ' + Math.round(stare / ZDJECIA.length / 1024) + ' kB');
});

test('(3) każdy kadr ma zmierzony kontrast: data ≥ 4,5:1, powitanie i przyciski ≥ 3:1 (karta stylu, rozdział 8)', () => {
  for (const k of LISTA.kadry) {
    assert.ok(k.kontrast && typeof k.kontrast === 'object', k.id + ': brak pomiaru (nowy kadr bez symulacji nagłówka?)');
    assert.ok(k.kontrast.data >= 4.5, k.id + ': data ' + k.kontrast.data);
    assert.ok(k.kontrast.powitanie >= 3 && k.kontrast.przyciski >= 3, k.id + ': ' + JSON.stringify(k.kontrast));
  }
  assert.ok(Math.min(...LISTA.kadry.map((k) => k.kontrast.data)) >= 9, 'kadry B trzymają poziom zdjęć (data ≥ 9:1, zdjęcia miały ≥ 9,47:1)');
});

test('(4) zanim wczyta się obraz: na kolorze tła ramki (pod gradientem nagłówka) data ma ≥ 4,5:1', () => {
  const g = /\.dn-kadr-g\{[^}]*linear-gradient\(180deg,rgba\(6,6,8,\.06\) 0%,rgba\(6,6,8,\.2\) 42%,rgba\(6,6,8,\.76\) 64%,rgba\(6,6,8,\.9\) 100%\)/;
  assert.match(MODUL, g, 'gradient nagłówka bez zmian (pomiary kadrów go zakładają)');
  const tekst = L(hex('#f5f3ef')), a = 0.2 + (0.76 - 0.2) * (64.5 - 42) / 22;   // wiersz daty: ok. 64–73% wysokości ramki, bierzemy jego najjaśniejszy początek
  for (const k of LISTA.kadry) {
    const tlo = hex(k.tlo).map((c, i) => c * (1 - Math.min(a, 0.76)) + [6, 6, 8][i] * Math.min(a, 0.76));
    assert.ok(kontrast(tekst, L(tlo)) >= 4.5, k.id + ': tło ramki ' + k.tlo + ' → ' + kontrast(tekst, L(tlo)).toFixed(2));
  }
});

test('(5) zdjęcia zostają w repo, ale poza listą: nikt ich nie pobiera (moduł, strona, Service Worker)', () => {
  assert.deepEqual(fs.readdirSync(ZDJ).sort(), ZDJECIA.flatMap((z) => [z + '-1280.webp', z + '-960.webp']).sort());
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '') + czytaj('zawodnik.html') + czytaj('sw.js');   // komentarz modułu może o nich mówić
  assert.ok(!kod.includes('kadry-zdjecia'), 'katalog zdjęć nie jest nigdzie wskazany');
});

test('(6) mechanizm bez zmian działa na nowej liście: dzień rotuje bieżnię i las, zmrok zmierzch i noc; pogoda tylko w dzień', () => {
  const b = strona().B, id = (o) => b.wybierzKadr(o).id, t = (d, h) => new Date(2026, 11, d, h);
  const dzien = new Set(), zmrok = new Set();
  for (let d = 1; d <= 8; d++) { dzien.add(id({ teraz: t(d, 12) })); zmrok.add(id({ teraz: t(d, 20) })); }
  assert.deepEqual([...dzien].sort(), ['zima-bieznia', 'zima-las']); assert.deepEqual([...zmrok].sort(), ['zima-noc', 'zima-zmierzch']);
  assert.equal(id({ teraz: t(10, 12), pogoda: 'deszcz' }), 'zima-plucha'); assert.equal(id({ teraz: t(10, 12), pogoda: 'snieg' }), 'zima-snieg');
  for (const p of ['deszcz', 'snieg']) assert.ok(['zima-noc', 'zima-zmierzch'].includes(id({ teraz: t(10, 19), pogoda: p })), 'po zmroku przy pogodzie ' + p);
  assert.match(MODUL, /var KADR_PAMIEC = 8, ZMROK = \{ zima: \[16, 7\], wiosna: \[19, 6\], lato: \[21, 5\], jesien: \[18, 6\] \};/, 'granice zmroku bez zmian');
});

test('(7) karta stylu B: model, wzorzec, prompt, paleta, zakazy, proporcje i wagi, kontrola ramek, dwa świadome wyjątki; bez sekretów', () => {
  const k = czytaj('docs/styl-b-ilustracje.md');
  for (const s of ['gemini-nano-banana-2.1', 'gemini-3-pro-image', 'GEMINI_API_KEY', 'rejestru kosztów']) assert.ok(k.includes(s), 'karta: ' + s);
  const PALETA = ['#0f0f13', '#e8561e', '#ff9060', '#f5f3ef', '#1e7f8a'];
  assert.deepEqual([...k.matchAll(/^\| [a-ząćęłńóśźż ]+ \| `(#[0-9a-f]{6})` \|/gm)].map((m) => m[1]), PALETA, 'tabela palety: dokładnie pięć kolorów stylu B');
  const prompty = [...k.matchAll(/^> .*$/gm)].map((m) => m[0]).join(' ');
  assert.deepEqual([...new Set(prompty.match(/#[0-9a-f]{6}/g))].sort(), PALETA.slice().sort(), 'prompt stylu używa tej samej palety co tabela');
  for (const s of ['No text, no letters, no numbers', 'no frame', 'never a child', 'COLOR OF THE ROUND PATCH']) assert.ok(k.includes(s), 'prompt: ' + s);
  for (const s of ['**kadr nagłówka**', '**rodzaj treningu**', '**ilustracja stanu**', '**skrót**', '**pejzaż pasa**', '21:9', '960×411 i 1280×549', '96 i 144', '50 kB / 80 kB'])
    assert.ok(k.includes(s), 'tabela rodzajów: ' + s);
  assert.match(k, /Ramka narysowana przez model:[\s\S]*20 px[\s\S]*zapasem 10 px/); assert.match(k, /Czarny pas:/); assert.match(k, /Kontrast[\s\S]*4,5:1[\s\S]*3:1/);
  assert.match(k, /\*\*Ulica\*\*[\s\S]*Nie przerabiamy jej\s+na styl B/); assert.match(k, /\*\*Odznaki\*\*[\s\S]*Nie przerabiamy na styl B/);
  assert.doesNotMatch(k, /AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|@[a-z0-9-]+\.[a-z]{2,}/i, 'żadnego klucza ani adresu e-mail');
  const sciezki = [...k.matchAll(/`((?:js|assets|docs|tests|LICENSES)\/[^`<>…*]+?)\/?`/g)].map((m) => m[1]).filter((p) => !/[<>]/.test(p));
  assert.ok(sciezki.length >= 10, 'karta wskazuje pliki i katalogi: ' + sciezki.length);
  for (const p of ['js/ulica-scena.mjs', 'assets/ulica', 'assets/odznaki', 'LICENSES/lucide.txt']) assert.ok(sciezki.includes(p), 'karta wskazuje ' + p);
  for (const p of sciezki) assert.ok(fs.existsSync(path.join(KORZEN, p)), 'karta wskazuje nieistniejącą ścieżkę: ' + p);
});
