/* blizna-536 (plan CTL/ATL, krok 1; Filip 8.12.2026): POMIAR, gdzie kopie pętli formy dają dziś co innego niż wzorzec. Bez zmiany zachowania aplikacji.
   Wzorzec to formaSeria z supabase/functions/_shared/reguly-treningow.mjs. Uprząż (tests/_forma-kopie.js) liczy 9 sztucznych historii
   każdą kopią przy dwóch zegarach (południe i 00:30 w Warszawie) i w dwóch strefach urządzenia (Warszawa, UTC).
   ⚠️ Ten test PRZYPINA STAN ZASTANY, także błędny. Nie mówi, że tak ma być: mówi, że tak jest, i pada, gdy cokolwiek się zmieni.
      Kolejne kroki planu (wspólna funkcja, przepięcie kopii) mają tę tabelę skracać. Zmiana tabeli = świadoma decyzja w tej samej paczce:
      nową tabelę daje `node tests/_forma-kopie.js > tests/blizna-536-forma-kopie-pomiar.json`.
   Co pomiar pokazał 8.12.2026:
     1. W południe w Warszawie zakładka Forma, odprawa na Dziś, projekcja i alerty trenera zgadzają się z wzorcem do dziesiątych.
     2. computeFormaStats (kafle w compare.html) w polskiej strefie liczy formę NA WCZORAJ: dzień pętli bierze z toISOString() lokalnej północy,
        czyli datę UTC o dzień wcześniejszą. Dzisiejszy trening nie wchodzi. W strefie UTC zostaje różnica 1 punktu z zaokrąglenia.
     3. Między północą a 1:00 (latem 2:00) w Warszawie odprawa na Dziś, projekcja i alerty trenera liczą jeszcze wczorajszy dzień (data UTC),
        a zakładka Forma i wzorzec już dzisiejszy.
     4. computeFormaSeries (wykres w compare.html) nie ma zasiewu i różni się zawsze; to krok 5 planu, odłożony. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pomiar, policzKopie, roznica, wycinek, HISTORIE, ZEGARY, STREFY, KOPIE } = require('./_forma-kopie.js');

const TABELA = JSON.parse(fs.readFileSync(path.join(__dirname, 'blizna-536-forma-kopie-pomiar.json'), 'utf8'));
const NIEPUSTE = Object.keys(HISTORIE).filter((h) => h !== 'pusta');
const klucz = (h, z, s) => `${h} | ${z} | ${s}`;
const rozni = (kopia, z, s) => NIEPUSTE.filter((h) => (TABELA[klucz(h, z, s)] || {})[kopia]);
const TZ_NA_STARCIE = process.env.TZ;
let _zmierzone = null;
const zmierz = () => (_zmierzone = _zmierzone || pomiar());

test('(1) stan zastany: pomiar wszystkich kopii równy zapisanej tabeli, co do liczby', async () => {
  assert.deepEqual(await zmierz(), TABELA, 'kopie pętli formy liczą inaczej niż w zapisanym pomiarze (albo zmieniła się historia w uprzęży)');
  assert.equal(Object.keys(HISTORIE).length, 9); assert.deepEqual(Object.keys(ZEGARY), ['południe', 'po północy']); assert.deepEqual(STREFY, ['Europe/Warsaw', 'UTC']);
  assert.deepEqual(KOPIE, ['sb-stats', 'sb-zakladka', 'trener-projekcja', 'trener-alerty', 'sb-seria'], 'blizna-548: kopia zawodnik-odprawa zdjęta razem z blokiem gotowości');
  for (const [k, r] of Object.entries(TABELA)) { assert.equal(k.split(' | ').length, 3, k); for (const kopia of Object.keys(r)) assert.ok(KOPIE.includes(kopia), kopia); }
});

test('(2) w południe w Warszawie trzy kopie z zasiewem zgadzają się z wzorcem na każdej historii', () => {
  for (const kopia of ['sb-zakladka', 'trener-projekcja', 'trener-alerty']) {
    assert.deepEqual(rozni(kopia, 'południe', 'Europe/Warsaw'), [], kopia);
    assert.deepEqual(rozni(kopia, 'południe', 'UTC'), [], kopia + ' (urządzenie w UTC)');
  }
});

test('(3) computeFormaStats: w polskiej strefie forma na wczoraj (każda niepusta historia inna), w UTC najwyżej 1 punkt z zaokrąglenia', () => {
  assert.deepEqual(rozni('sb-stats', 'południe', 'Europe/Warsaw'), NIEPUSTE);
  const dzis = TABELA[klucz('trening dziś', 'południe', 'Europe/Warsaw')]['sb-stats'];
  assert.equal(dzis, '34/31/2 zamiast 38/59/-21', 'dzisiejszy trening nie wchodzi do formy: zmęczenie 31 zamiast 59');
  const utc = rozni('sb-stats', 'południe', 'UTC');
  assert.deepEqual(utc, ['regularna 12 tygodni']);
  const [mam, ma] = TABELA[klucz(utc[0], 'południe', 'UTC')]['sb-stats'].split(' zamiast ').map((x) => x.split('/').map(Number));
  assert.ok(mam.every((v, i) => Math.abs(v - ma[i]) <= 1), 'w UTC różnica tylko z zaokrąglenia: ' + mam + ' / ' + ma);
});

test('(4) pół godziny po północy w Warszawie: od blizny 544 projekcja i alerty liczą już dziś, jak zakładka i wzorzec', () => {
  /* blizna-544: trzy kopie liczyły „dziś” z daty UTC, więc między północą a 1:00 (2:00 latem) pomijały dzisiejszy dzień.
     Teraz wołają window.formaSeria (dzień warszawski); ich wpisy tabeli różnic zdjęte świadomie w tej paczce. */
  for (const kopia of ['trener-projekcja', 'trener-alerty']) {
    for (const s of STREFY) assert.deepEqual(rozni(kopia, 'po północy', s), [], kopia + ' ' + s);
    assert.equal(Object.values(TABELA).filter((r) => kopia in r).length, 0, kopia + ' nie ma żadnego wpisu w tabeli różnic');
  }
  /* blizna-543: renderFormaForAthlete liczy przez window.formaSeria (dzień warszawski), więc zgadza się z wzorcem także na urządzeniu w innej strefie.
     Do 543 urządzenie w UTC dawało tu wynik o dzień wcześniejszy (8 wpisów tabeli, zdjętych świadomie w tej paczce). */
  assert.deepEqual(rozni('sb-zakladka', 'po północy', 'Europe/Warsaw'), []);
  assert.deepEqual(rozni('sb-zakladka', 'po północy', 'UTC'), [], 'zakładka nie zależy już od strefy urządzenia');
  assert.equal(Object.values(TABELA).filter((r) => 'sb-zakladka' in r).length, 0, 'zakładka nie ma żadnego wpisu w tabeli różnic');
});

test('(5) computeFormaSeries (bez zasiewu) różni się na każdej niepustej historii, przy każdym zegarze i strefie', () => {
  for (const z of Object.keys(ZEGARY)) for (const s of STREFY) assert.deepEqual(rozni('sb-seria', z, s), NIEPUSTE, z + ' ' + s);
});

test('(6) pusta historia: wszystkie kopie dają zera; nowe konto nie ma rozjazdu', async () => {
  for (const k of Object.keys(TABELA)) assert.ok(!k.startsWith('pusta |'), k);
  const stara = process.env.TZ; process.env.TZ = 'Europe/Warsaw';
  try {
    const w = await policzKopie([], ZEGARY['południe']);
    for (const kopia of KOPIE) { assert.equal(w[kopia].ctl, 0, kopia); assert.equal(w[kopia].atl, 0, kopia); assert.equal(w[kopia].tsb, 0, kopia); }
    assert.equal(w.wzorzec.ctl, 0);
  } finally { if (stara === undefined) delete process.env.TZ; else process.env.TZ = stara; }
});

test('(7) uprząż mierzy prawdziwy kod: zgubiony albo zdublowany znacznik to błąd, nie cichy pomiar czegoś innego', async () => {
  assert.equal(wycinek('a PO b OD środek DO c', 'PO', 'OD', 'DO', 'x'), 'OD środek DO');
  assert.throws(() => wycinek('a b OD środek DO c', 'PO', 'OD', 'DO', 'x'), /występuje 0 razy/);
  assert.throws(() => wycinek('PO OD DO PO OD DO', 'PO', 'OD', 'DO', 'x'), /występuje 2 razy/);
  assert.throws(() => wycinek('OD DO PO', 'PO', 'OD', 'DO', 'x'), /nie ma początku albo końca/);
  assert.throws(() => wycinek('PO OD', 'PO', 'OD', 'DO', 'x'), /nie ma początku albo końca/);
  assert.equal(roznica({ ctl: 1.2, atl: 3, tsb: -2, dokl: 'dzies' }, { ctl: 1.2, atl: 3, tsb: -2, cale: { ctl: 9, atl: 9, tsb: 9 } }), null);
  assert.equal(roznica({ ctl: 1, atl: 3, tsb: -2, dokl: 'cale' }, { ctl: 1.2, atl: 3, tsb: -2, cale: { ctl: 1, atl: 3, tsb: -2 } }), null, 'kopia oddająca liczby całkowite porównywana z całkowitymi wzorca');
  assert.equal(roznica({ ctl: 1.3, atl: 3, tsb: -2, dokl: 'dzies' }, { ctl: 1.2, atl: 3, tsb: -2, cale: {} }), '1.3/3/-2 zamiast 1.2/3/-2');
  assert.equal(roznica({ ctl: 1.2, atl: 3.1, tsb: -2, dokl: 'dzies' }, { ctl: 1.2, atl: 3, tsb: -2, cale: {} }), '1.2/3.1/-2 zamiast 1.2/3/-2');
  assert.equal(roznica({ ctl: 1.2, atl: 3, tsb: -1, dokl: 'dzies' }, { ctl: 1.2, atl: 3, tsb: -2, cale: {} }), '1.2/3/-1 zamiast 1.2/3/-2');
  await zmierz();
  assert.equal(process.env.TZ, TZ_NA_STARCIE, 'pomiar oddaje strefę czasu procesu taką, jaką zastał');
});

test('(8) zakres: paczka to same pliki testów; w nich brak UUID i adresów', () => {
  for (const p of ['_forma-kopie.js', 'blizna-536-forma-kopie-pomiar.test.js', 'blizna-536-forma-kopie-pomiar.json']) {
    const t = fs.readFileSync(path.join(__dirname, p), 'utf8');
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, p);
  }
});
