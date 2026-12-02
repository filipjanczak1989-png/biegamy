// Blizna #454 (1.12.2026) — kadry nagłówka Dziś jako zdjęcia (rozdział 10 karty stylu docs/styl-b-ilustracje.md).
//
// 1.12 przy pierwszej partii nowych zdjęć (6 scen × 2, Nano Banana Pro) model raz narysował w kadrze napis „BOTTOM-LEFT Hello greeting!”
// i dwa okrągłe przyciski ze strzałkami: opis kompozycji z promptu (gdzie aplikacja kładzie datę, powitanie i przyciski) wziął za treść obrazu.
// Decyzja Filipa 1.12: zdanie zakazujące rysowania interfejsu (przycisków, napisów powitania, pasków) w karcie stylu, z testem; wchodzi razem
// z podpięciem wybranych kadrów.
// Wybór Filipa z planszy: osiedle 2, wał 1, molo 2, kładka 2, sosny 2, pola 2. Przed podpięciem każdy kadr obejrzany w 100% na pełnej
// rozdzielczości; podpięte tylko kładka 2 (zmrok) i sosny 2 (dzień, śnieg). Osiedle 2 (twarz z profilu), wał 1, molo 2 i pola 2 (drobne logo albo
// napis na kurtce) zgłoszone i NIE podpięte. Nowe kadry dostają nowe nazwy: stary adres = stary plik z pamięci podręcznej telefonu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { czytaj, strona } = require('./_dzis-nowy-strona.js');

const KARTA = czytaj('docs/styl-b-ilustracje.md');
const R10 = KARTA.slice(KARTA.indexOf('## 10. Kadr nagłówka = zdjęcie'));
const PROMPT = [...R10.matchAll(/^> (.*)$/gm)].map((m) => m[1]).join(' ');
const KAT = path.join(__dirname, '..', 'assets', 'ui', 'dzis', 'kadry');
const LISTA = JSON.parse(fs.readFileSync(path.join(KAT, 'kadry.json'), 'utf8'));
const NOWE = [['zima-most', 'zima', null, 'zmrok', '#131518'], ['zima-sosny', 'zima', 'snieg', 'dzien', '#33383e']];
const STARE_ADRESY = ['zima-sciezka', 'zima-stadion', 'zima-bulwar', 'zima-park', 'zima-dwoje', 'zima-deszcz', 'zima-latarnie', 'zima-bieznia', 'zima-las', 'zima-zmierzch', 'zima-noc', 'zima-plucha', 'zima-snieg'];
function wymiaryWebp(b) {
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const x = b.readUInt32LE(21); return [1 + (x & 0x3fff), 1 + ((x >>> 14) & 0x3fff)];
}

test('(1) rozdział 10: prompt zdjęcia kończy się zakazem rysowania interfejsu (przyciski, strzałki, napisy powitania i daty, paski, nakładki)', () => {
  assert.ok(R10.length > 1500, 'rozdział 10 jest w karcie');
  assert.match(PROMPT, /COMPOSITION \(header of a mobile app: a date and a large greeting are printed over the BOTTOM-LEFT corner and two round buttons over the BOTTOM-RIGHT corner\)/, 'opis kompozycji zostaje (mówi, czego nie zasłaniać)');
  assert.match(PROMPT, /Draw only the photograph: no user interface of any kind, no buttons, no arrows, no greeting or date text, no bars, panels or overlays \(the app adds them later\)\.$/, 'zakaz jako ostatnie zdanie promptu');
  assert.ok(PROMPT.indexOf('Draw only the photograph') > PROMPT.indexOf('COMPOSITION'), 'zakaz po opisie kompozycji, żeby model go nie przeskoczył');
  for (const s of ['No text, no letters, no numbers', 'Never a child', 'no frame, no border']) assert.ok(PROMPT.includes(s), 'dawne zakazy zostają: ' + s);
});

test('(2) zasady rozdziału 10: kadr z elementem interfejsu odpada; opis wpadki z 1.12 i kontrola rogów przed planszą', () => {
  const z = /\*\*Zasady:\*\*\n([\s\S]*?)(?:\n\n|\n?$)/.exec(R10)[1];   // lista zasad kończy rozdział (i plik)
  assert.match(z, /^- \*\*Bez interfejsu w obrazie:\*\*/m, 'pierwsza zasada');
  assert.match(z, /„BOTTOM-LEFT Hello greeting!”/); assert.match(z, /odpada bez dyskusji/); assert.match(z, /kontrola rogów przed planszą/);
});

test('(3) nowe kadry na końcu listy (moduł = kadry.json), nazwy nigdy wcześniej nieużyte, pora i pogoda, kolor tła ciemny (każdy kanał ≤ 96)', () => {
  const modul = Array.from(strona().B.KADRY).map((k) => Array.from(k)), lista = LISTA.kadry.map((k) => [k.id, k.pora_roku, k.pogoda, k.pora_dnia, k.tlo]);
  assert.deepEqual(modul, lista, 'lista w module = kadry.json');
  assert.deepEqual(lista.slice(7, 9), NOWE, 'zaraz po siedmiu dawnych zdjęciach (od blizna-458 za nimi druga partia)');
  for (const [id, , , , tlo] of NOWE) {
    assert.ok(!STARE_ADRESY.includes(id), id + ': stary adres (pamięć podręczna telefonu pokazałaby stary plik)'); assert.match(id, /^[a-z]+-[a-z]+$/);
    assert.ok([1, 3, 5].every((i) => parseInt(tlo.slice(i, i + 2), 16) <= 96), id + ': tło ' + tlo);
  }
  assert.ok(lista.filter((k) => k[3] === 'zmrok').length >= 3, 'więcej kadrów zmroku (zimą zmrok 16:00–7:00)');
});

test('(4) pliki 960×411 i 1280×549 w limitach 50 / 80 kB; kontrast z pomiaru: data ≥ 4,5:1, powitanie i przyciski ≥ 3:1', () => {
  for (const [id] of NOWE) {
    for (const [s, h, kb] of [[960, 411, 50], [1280, 549, 80]]) {
      const b = fs.readFileSync(path.join(KAT, id + '-' + s + '.webp'));
      assert.deepEqual(wymiaryWebp(b), [s, h], id + '-' + s); assert.ok(b.length <= kb * 1000, id + '-' + s + ': ' + b.length + ' B');
    }
    const k = LISTA.kadry.find((x) => x.id === id).kontrast;
    assert.ok(k.data >= 4.5 && k.powitanie >= 3 && k.przyciski >= 3, id + ' ' + JSON.stringify(k));
    assert.ok(k.data >= 9, id + ': co najmniej tyle co obecne zdjęcia (9,37–11,69)');
  }
  assert.match(LISTA.opis, /blizna-454[\s\S]*rozdziału 10/);
});
