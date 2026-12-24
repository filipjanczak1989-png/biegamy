// Blizna #534 (8.12.2026) — raport kandydatów na duble w treningach (tools/treningi-duble-raport.{sh,sql,cjs}): tylko odczyt, bez id
// w wyjściu, nic nie usuwa. Klasy par sprawdza na bazie tools/treningi-duble-raport-test.sh (wycofana transakcja). Tu: zapytanie
// tylko do odczytu i powtarzalne (remis czasu rozstrzyga id), tekst raportu z odmianą i bez żadnego id.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { wyjmij, formatuj, KLASY, odmiana } = require('../tools/treningi-duble-raport.cjs');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');

test('(1) zapytanie: transakcja read only zakończona rollback, bez zapisu, powtarzalna kolejność par', () => {
  const z = kod(czytaj('tools/treningi-duble-raport.sql'));
  assert.match(z, /^\s*begin;\nset transaction read only;\n/);
  assert.match(z, /\nrollback;\n?$/);
  assert.doesNotMatch(z, /\b(insert|update|delete|truncate|alter|drop)\b/i);
  assert.match(z, /window g as \(partition by t\.athlete_id, t\.dzien, t\.km1 order by t\.logged_at, t\.id\)/);
  assert.match(z, /\(l\.logged_at at time zone 'Europe\/Warsaw'\)::date as dzien/);
  assert.doesNotMatch(z.slice(z.indexOf('select jsonb_build_object(')), /athlete_id\s*,|\bid\b\s*,|'id'/, 'w wyniku nie ma id');
  for (const [k] of KLASY) assert.ok(z.includes("'" + k + "'"), 'klasa w zapytaniu: ' + k);
});

test('(2) tekst raportu: same liczby, odmiana, werdykty, bez id', () => {
  const r = { wpisy: 6380, km_biegu: 40358.7, grupy: 235, konta: 25, pary: 266, klasy: {
    zrodla_rozne_czas_zgodny: { pary: 86, konta: 6, km_biegu: 947.4, ostatnie_90_dni: 13 },
    zrodla_rozne_bez_czasu: { pary: 1, konta: 1, km_biegu: 12, ostatnie_90_dni: 0 },
    zrodlo_jedno_start_10min: { pary: 3, konta: 2, km_biegu: 15, ostatnie_90_dni: 1 },
    zrodlo_jedno_po_kolei: { pary: 106, konta: 14, km_biegu: 125.8, ostatnie_90_dni: 44 } } };
  const t = formatuj(r);
  assert.match(t, /zegarek \+ ręczny\/OCR, czas zgodny: 86 par, 6 kont, 947,4 km biegu, z ostatnich 90 dni 13 {2}→ najpewniej ten sam trening/);
  assert.match(t, /w jednym brak czasu: 1 para, 1 konto, 12 km biegu/);
  assert.match(t, /starty w ciągu 10 min: 3 pary, 2 konta, 15 km biegu/);
  assert.match(t, /czasy różne: 0 par, 0 kont, 0 km biegu/);
  assert.match(t, /Razem: najpewniej ten sam trening 90 par \(974,4 km biegu, 2,4 % km biegu\), niepewne 0 par \(0 km\), najpewniej dwa treningi 106 par\./);
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-/);
  assert.equal(odmiana(22, 'para', 'pary', 'par'), '22 pary');
  assert.equal(odmiana(12, 'para', 'pary', 'par'), '12 par');
});

test('(3) wejście z CLI: napis przed JSON-em, brak raportu = null', () => {
  const r = wyjmij('Using workdir x\n{"rows":[{"raport":{"wpisy":1,"klasy":{}}}]}');
  assert.equal(r.wpisy, 1);
  assert.equal(wyjmij('Using workdir x\nERROR: coś'), null);
  assert.equal(wyjmij('{"rows":[{"inne":1}]}'), null);
});

test('(4) runnery: raport przez node.exe, test w wycofanej transakcji z podmianą pliku dla mutacji', () => {
  const s = czytaj('tools/treningi-duble-raport.sh');
  assert.match(s, /node\.exe tools\/treningi-duble-raport\.cjs/);
  const t = czytaj('tools/treningi-duble-raport-test.sh');
  assert.ok(t.includes('DUBLE_RAPORT_PLIK') && t.includes("echo 'rollback;'") && t.includes('TESTY RAPORTU DUBLI ZIELONE'));
});
