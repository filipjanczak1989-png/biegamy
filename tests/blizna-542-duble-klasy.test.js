// Blizna #542 (8.12.2026) — raport dubli (tools/treningi-duble-raport.sql): klasa „jeden po drugim” sprawdzana PRZED „start w 10 min”.
// Rozpoznanie 8.12: krótkie odcinki interwałów, które zegarek zapisuje jako osobne aktywności (np. 0,4 km w 1:30 co 8 min), trafiały
// do „ten sam trening” (10 par). To prawdziwe treningi. Klasy na danych sprawdza tools/treningi-duble-raport-test.sh (R7: trzy odcinki
// co 8 min = dwie pary „jeden po drugim”); tu kolejność gałęzi i zapis tej decyzji w teście bazy.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

test('(1) w zapytaniu gałąź „po kolei” stoi przed „start w 10 min”, a „start w 10 min” zaraz po niej', () => {
  const z = czytaj('tools/treningi-duble-raport.sql');
  const poKolei = z.indexOf("then 'zrodlo_jedno_po_kolei'"), start = z.indexOf("then 'zrodlo_jedno_start_10min'");
  assert.ok(poKolei > 0 && start > poKolei, 'po kolei przed startem w 10 min');
  assert.match(z, /when czas is not null and nast_start >= logged_at \+ czas \* interval '1 second' then 'zrodlo_jedno_po_kolei'\n\s+when nast_start - logged_at < interval '10 minutes' then 'zrodlo_jedno_start_10min'\n\s+else 'zrodlo_jedno_niepewne'/);
});

test('(2) test bazy ma odcinki interwałów z zegarka co 8 min i liczy je jako „jeden po drugim”', () => {
  const t = czytaj('tools/treningi-duble-raport-test.sql');
  for (const g of ['07:00', '07:08', '07:16']) assert.ok(t.includes("perform pg_temp.tr(a, 'Spokojny', 0.4, ") && t.includes("'2019-03-14 " + g + "', 'intervals');"), g);
  assert.match(t, /'zrodlo_jedno_po_kolei', 'pary'\) = 5 and pg_temp\.d\(r1, r0, 'zrodlo_jedno_po_kolei', 'km_biegu'\) = 14\.8/);
  assert.match(t, /'zrodlo_jedno_start_10min', 'pary'\) = 1 and pg_temp\.d\(r1, r0, 'zrodlo_jedno_start_10min', 'km_biegu'\) = 5/, 'nakładający się start w 3 min nadal „ten sam trening”');
});
