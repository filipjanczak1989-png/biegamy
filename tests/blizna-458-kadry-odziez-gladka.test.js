// Blizna #458 (2.12.2026) — kadry nagłówka jako zdjęcia, druga partia: gładka odzież bez znaków w prompcie rozdziału 10.
//
// 1.12 z sześciu kadrów wybranych z planszy trzy miały mimo zakazu „no brand marks on clothes or shoes” drobne logo albo litery na kurtce
// (pod kołnierzem, na rękawie, na dole), a czwarty czytelną twarz z profilu; podpięte zostały tylko dwa (blizna-454).
// Decyzja Filipa 2.12: do promptu rozdziału 10 (i do karty) zdanie, że odzież jest całkowicie gładka, bez żadnych znaków, logo, napisów,
// emblematów, pasków z tekstem, a buty bez logo; każdy kadr przegląd w 100% PRZED planszą, na planszę tylko czyste.
// Filip 1.12 23:52: wszystkie czyste warianty drugiej partii podpięte jako osobne kadry (przypadki 3 i 4).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { czytaj } = require('./_dzis-nowy-strona.js');

const KARTA = czytaj('docs/styl-b-ilustracje.md');
const R10 = KARTA.slice(KARTA.indexOf('## 10. Kadr nagłówka = zdjęcie'));
const PROMPT = [...R10.matchAll(/^> (.*)$/gm)].map((m) => m[1]).join(' ');
const ZDANIE = 'The clothes are completely plain: no marks, logos, lettering, emblems, badges or strips with text anywhere on the beanie, jacket, gloves or tights (not even a tiny one on the collar, chest, sleeve or hem), and plain shoes with no logo.';

test('(1) prompt rozdziału 10: zdanie o całkowicie gładkiej odzieży i butach bez logo, zaraz po opisie biegacza, przed kompozycją', () => {
  assert.ok(PROMPT.includes(ZDANIE), 'zdanie co do słowa');
  assert.ok(PROMPT.includes('face not recognizable (turned away, small or in shadow). ' + ZDANIE), 'tuż po opisie biegacza i twarzy');
  assert.ok(PROMPT.indexOf(ZDANIE) < PROMPT.indexOf('COMPOSITION'), 'przed opisem kompozycji');
  for (const s of ['no brand marks on clothes or shoes', 'No text, no letters, no numbers', 'Never a child']) assert.ok(PROMPT.includes(s), 'dawne zakazy zostają: ' + s);
  assert.match(PROMPT, /\(the app adds them later\)\.$/, 'zakaz interfejsu dalej ostatni (blizna-454)');
  assert.ok(!/\s{2}/.test(PROMPT), 'blok promptu zawinięty bez podwójnych spacji');
});

test('(2) zasady: odzież gładka i buty bez logo, wpadka z 1.12; przegląd w 100% przed planszą, na planszę tylko czyste', () => {
  const z = /\*\*Zasady:\*\*\n([\s\S]*?)(?:\n\n|\n?$)/.exec(R10)[1];
  const marki = /^- \*\*Bez napisów i marek:\*\*([\s\S]*?)(?=\n- \*\*|$)/.exec(z.slice(z.indexOf('- **Bez napisów i marek:**')))[1].replace(/\n\s+/g, ' ');
  assert.match(marki, /Odzież całkowicie gładka: żadnych znaków, logo, napisów, emblematów ani pasków z tekstem; buty bez logo/);
  assert.match(marki, /1\.12\.2026 trzy z sześciu/); assert.match(marki, /odpada, choćby miał kilka pikseli/);
  const war = /^- \*\*Warianty:\*\*([\s\S]*?)(?=\n- \*\*|$)/.exec(z.slice(z.indexOf('- **Warianty:**')))[1].replace(/\n\s+/g, ' ');
  assert.match(war, /Każdy kadr PRZED planszą obejrzany w 100% na pełnej rozdzielczości/); assert.match(war, /na planszę idą tylko czyste/);
  assert.match(war, /podglądzie nagłówka 390 px/, 'podgląd nagłówka na planszy zostaje');
});

/* ── PODPIĘCIE DRUGIEJ PARTII (decyzja Filipa 1.12 23:52: WSZYSTKIE czyste warianty z plansza-zdjecia-2.png jako osobne kadry, więcej scen = mniej
   powtórek). osiedle 4 → zima-osiedle, wał 3 → zima-wal, molo 4 → zima-molo, pola 5 → zima-pola, pola 6 → zima-szosa (nowe nazwy, żadnego starego adresu). */
const fs = require('node:fs');
const path = require('node:path');
const { strona } = require('./_dzis-nowy-strona.js');
const KAT = path.join(__dirname, '..', 'assets', 'ui', 'dzis', 'kadry');
const LISTA = JSON.parse(fs.readFileSync(path.join(KAT, 'kadry.json'), 'utf8'));
const DRUGA = [['zima-osiedle', 'zima', null, 'zmrok', '#161818'], ['zima-wal', 'zima', 'snieg', 'zmrok', '#141618'], ['zima-molo', 'zima', 'deszcz', 'zmrok', '#19222c'],
  ['zima-pola', 'zima', null, 'dzien', '#242528'], ['zima-szosa', 'zima', null, 'dzien', '#282b2f']];
const ZAJETE = ['zima-sciezka', 'zima-stadion', 'zima-bulwar', 'zima-park', 'zima-dwoje', 'zima-deszcz', 'zima-latarnie', 'zima-most', 'zima-sosny',
  'zima-bieznia', 'zima-las', 'zima-zmierzch', 'zima-noc', 'zima-plucha', 'zima-snieg'];   // zdjęcia sprzed 458 i kadry B z P2 (pamięć podręczna telefonu)
function wymiaryWebp(b) {
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const x = b.readUInt32LE(21); return [1 + (x & 0x3fff), 1 + ((x >>> 14) & 0x3fff)];
}

test('(3) druga partia: pięć osobnych kadrów zaraz po kładce i sosnach (moduł = kadry.json), nowe nazwy, pora i pogoda, ciemne tło; pule doboru', () => {
  const modul = Array.from(strona().B.KADRY).map((k) => Array.from(k)), lista = LISTA.kadry.map((k) => [k.id, k.pora_roku, k.pogoda, k.pora_dnia, k.tlo]);
  assert.deepEqual(modul, lista, 'lista w module = kadry.json');
  assert.deepEqual(lista.slice(9), DRUGA, 'za siedmioma dawnymi zdjęciami i kładką z sosnami (blizna-454)');
  for (const [id, , , , tlo] of DRUGA) {
    assert.ok(!ZAJETE.includes(id), id + ': stary adres'); assert.match(id, /^[a-z]+-[a-z]+$/);
    assert.ok([1, 3, 5].every((i) => parseInt(tlo.slice(i, i + 2), 16) <= 96), id + ': tło ' + tlo);
  }
  const pula = (pora, pog) => lista.filter((k) => k[3] === pora && k[2] === pog).map((k) => k[0]).sort();
  assert.deepEqual(pula('dzien', null), ['zima-bulwar', 'zima-pola', 'zima-sciezka', 'zima-stadion', 'zima-szosa'], 'dzień bez pogody: pięć zamiast trzech');
  assert.deepEqual(pula('zmrok', null), ['zima-latarnie', 'zima-most', 'zima-osiedle'], 'zmrok (zimą 16:00–7:00) bez pogody: trzy');
  assert.deepEqual(pula('zmrok', 'deszcz'), ['zima-molo'], 'pierwszy kadr deszczu po zmroku');
  assert.deepEqual(pula('zmrok', 'snieg'), ['zima-dwoje', 'zima-wal']);
});

test('(4) pliki drugiej partii: 960×411 i 1280×549 w limitach 50 / 80 kB; kontrast z pomiaru co najmniej jak obecne zdjęcia; opis listy', () => {
  for (const [id] of DRUGA) {
    for (const [s, h, kb] of [[960, 411, 50], [1280, 549, 80]]) {
      const b = fs.readFileSync(path.join(KAT, id + '-' + s + '.webp'));
      assert.deepEqual(wymiaryWebp(b), [s, h], id + '-' + s); assert.ok(b.length <= kb * 1000, id + '-' + s + ': ' + b.length + ' B');
    }
    const k = LISTA.kadry.find((x) => x.id === id);
    assert.deepEqual(Object.keys(k), ['id', 'pora_roku', 'pogoda', 'pora_dnia', 'tlo', 'opis', 'kontrast']);
    assert.ok(k.kontrast.data >= 9.37 && k.kontrast.powitanie >= 3 && k.kontrast.przyciski >= 3, id + ' ' + JSON.stringify(k.kontrast));
    assert.ok(k.opis.length > 10 && !/[<>"]/.test(k.opis), id);
  }
  assert.match(LISTA.opis, /blizna-458[^.]*druga partia: osiedle, wał, molo, pola i szosa/);
});
