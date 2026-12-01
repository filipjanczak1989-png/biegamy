// Blizna #443 (1.12.2026) — D-B „P2-cofka”: w nagłówku Dziś wracają zdjęcia.
//
// Paczka 2 (blizna-438) zamieniła siedem zdjęć nagłówka na sześć ilustracji B. Filip, 1.12 15:45, po obejrzeniu na telefonie: stare kadry
// podobają mu się bardziej. Zdjęcia wracają do assets/ui/dzis/kadry/ pod STARYMI nazwami (git mv z kadry-zdjecia/, historia plików zostaje),
// lista KADRY w module i kadry.json jak przed paczką 2: ta sama kolejność, pola i kolory tła. Dochodzi tylko pole „kontrast” z tej samej
// symulacji nagłówka co dla grafik B (390 i 360 px, najgorszy piksel), żeby każdy kadr nagłówka miał pomiar (karta stylu, rozdział 8).
// Kadry B nie są kasowane: zapas w assets/ui/kadry-b/ (pilnuje blizna-438). Stare nazwy wracają bez ryzyka pamięci podręcznej:
// pod tymi adresami zawsze leżały te same zdjęcia.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, czytaj, MODUL } = require('./_dzis-nowy-strona.js');

const KAT = path.join(__dirname, '..', 'assets', 'ui', 'dzis', 'kadry');
const LISTA = JSON.parse(fs.readFileSync(path.join(KAT, 'kadry.json'), 'utf8'));
/* lista sprzed paczki 2 (main f1b56348) co do znaku: [id, pora roku, pogoda, pora dnia, kolor tła] */
const ZDJECIA = [['zima-sciezka', 'zima', null, 'dzien', '#4c443c'], ['zima-stadion', 'zima', null, 'dzien', '#423a3a'], ['zima-bulwar', 'zima', null, 'dzien', '#343a3f'],
  ['zima-park', 'zima', 'snieg', 'dzien', '#37404a'], ['zima-dwoje', 'zima', 'snieg', 'zmrok', '#323a43'], ['zima-deszcz', 'zima', 'deszcz', 'dzien', '#373c42'],
  ['zima-latarnie', 'zima', null, 'zmrok', '#2d2a25']];
const OPISY = ['ścieżka wśród traw', 'stadion z bieżnią', 'bulwar nad rzeką o świcie', 'ośnieżony park z ławką', 'dwoje biegaczy na śniegu o zmierzchu', 'mokra ulica na osiedlu we mgle', 'ulica z latarniami po zmroku'];

test('(1) w nagłówku znów siedem zdjęć: lista w module i kadry.json jak przed paczką 2 (kolejność, pora, pogoda, kolor tła, opis)', () => {
  /* od blizna-454 za tymi siedmioma dochodzą nowe zdjęcia z rozdziału 10 (ich listę i pliki pilnuje blizna-454): pierwsze siedem zostaje co do znaku */
  assert.deepEqual(Array.from(strona().B.KADRY).slice(0, 7).map((k) => Array.from(k)), ZDJECIA);
  assert.deepEqual(LISTA.kadry.slice(0, 7).map((k) => [k.id, k.pora_roku, k.pogoda, k.pora_dnia, k.tlo]), ZDJECIA);
  assert.deepEqual(LISTA.kadry.slice(0, 7).map((k) => k.opis), OPISY, 'opisy bez dopisku „styl B”');
  assert.deepEqual(LISTA.kadry.map((k) => Object.keys(k)), LISTA.kadry.map(() => ['id', 'pora_roku', 'pogoda', 'pora_dnia', 'tlo', 'opis', 'kontrast']), 'pola jak przed paczką 2 i tylko „kontrast” na końcu');
  assert.match(LISTA.opis, /15:45[\s\S]*assets\/ui\/kadry-b\//, 'opis listy mówi o powrocie i o zapasie');
});

test('(2) pliki zdjęć pod starymi nazwami, w dwóch rozmiarach; nic spoza listy w katalogu (pełną kontrolę wag robi blizna-383)', () => {
  const wszystkie = LISTA.kadry.map((k) => [k.id]);   // od blizna-454: siedem zdjęć sprzed P2 plus nowe z rozdziału 10
  for (const k of ZDJECIA) assert.ok(fs.existsSync(path.join(KAT, k[0] + '-960.webp')) && fs.existsSync(path.join(KAT, k[0] + '-1280.webp')), k[0]);
  assert.deepEqual(fs.readdirSync(KAT).sort(), ['kadry.json'].concat(wszystkie.flatMap((k) => [k[0] + '-1280.webp', k[0] + '-960.webp'])).sort());
});

test('(3) pomiar czytelności przy każdym zdjęciu: data ≥ 4,5:1, powitanie i przyciski ≥ 3:1', () => {
  for (const k of LISTA.kadry) {
    assert.ok(k.kontrast && k.kontrast.data >= 4.5 && k.kontrast.powitanie >= 3 && k.kontrast.przyciski >= 3, k.id + ': ' + JSON.stringify(k.kontrast));
  }
  assert.ok(Math.min(...LISTA.kadry.map((k) => k.kontrast.data)) >= 9, 'zdjęcia: data co najmniej 9:1 (dawny pomiar innej metody: 9,47:1)');
});

test('(4) mechanizm i gradient bez zmian; komentarz modułu mówi o decyzji i o zapasie', () => {
  assert.match(MODUL, /var KADR_PAMIEC = 8, ZMROK = \{ zima: \[16, 7\], wiosna: \[19, 6\], lato: \[21, 5\], jesien: \[18, 6\] \};/);
  assert.match(MODUL, /zmierzony kontrast daty na siedmiu kadrach co najmniej 9,47:1\./, 'komentarz gradientu jak przed paczką 2');
  assert.match(MODUL, /o 15:45 Filip wrócił do zdjęć \(blizna-443\)/);
  assert.doesNotMatch(MODUL, /zima-bieznia|zima-plucha/, 'nazwy kadrów B nie są wpisane w module');
  assert.ok(!czytaj('sw.js').includes('assets/ui/dzis/kadry'), 'kadry dalej poza listą wstępnego pobierania Service Workera');
});
