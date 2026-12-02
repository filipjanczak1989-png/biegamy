// Blizna #471 (2.12.2026) — Kalendarz: bieżący miesiąc w widoku miesięcznym, „Dziś” nieucięte przy 360 px.
//
// Zwiad 2.12 (prawdziwa strona na atrapie bazy, zrzuty kalendarz\zrzuty): 2 grudnia widok miesięczny otwierał LISTOPAD (miesiąc liczony
// z poniedziałku tygodnia, a tydzień zaczął się 30 listopada); przy 360 px przycisk „Dziś” był ucięty do „DZ” (etykieta tygodnia z min-width
// 220 px nie mieściła się z nim w pasku). Decyzja Filipa 2.12: tylko poprawki, bez przebudowy; test także na 1., 31. dniu miesiąca i na przełomie roku.
// Trzecia rzecz ze zwiadu („ostatni wiersz siatki pod dolnym menu”) odpadła: zwiad patrzył na pierwszy ekran bez przewijania; pomiar 2.12 na 360×640
// i listopadzie (6 wierszy) pokazał, że po przewinięciu ostatni wiersz stoi 68 px nad menu, więc zapas pod siatką (80 px) zostaje bez zmian.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KAL = fs.readFileSync(path.join(__dirname, '..', 'kalendarz.html'), 'utf8').replace(/\r\n/g, '\n');
const KOD = (() => { const a = KAL.indexOf('function _miesiacTygodnia(ws, dzis, start) {'), b = KAL.indexOf('\n}\n', a); assert.ok(a >= 0 && b > a, 'funkcja jest'); return KAL.slice(a, b + 2); })();
const miesiac = new Function('_initialDate', KOD + '\nreturn _miesiacTygodnia;')(new Date(2026, 11, 2));
const D = (r, m, d) => new Date(r, m - 1, d);
const M = (ws, dzis, start) => { const x = miesiac(ws, dzis, start); return x.year + '-' + String(x.month + 1).padStart(2, '0'); };

test('(1) bieżący miesiąc: dziś w pokazywanym tygodniu wygrywa z poniedziałkiem (2 grudnia → grudzień, nie listopad)', () => {
  assert.equal(M('2026-11-30', D(2026, 12, 2), D(2026, 12, 2)), '2026-12', 'zgłoszenie 2.12');
  assert.equal(M('2026-11-30', D(2026, 11, 30), D(2026, 11, 30)), '2026-11', 'poniedziałek 30 listopada: jeszcze listopad');
  assert.equal(M('2026-11-30', D(2026, 12, 6), D(2026, 12, 6)), '2026-12', 'niedziela tego tygodnia');
  assert.equal(M('2026-11-30', D(2026, 12, 2), D(2026, 11, 30)), '2026-12', 'aplikacja otwarta w poniedziałek 30.11 i zostawiona do środy: dziś wygrywa z _initialDate');
});

test('(1b) godzina nie wypycha dnia z tygodnia: niedziela wieczorem dalej należy do pokazywanego tygodnia', () => {
  assert.equal(M('2026-12-28', new Date(2027, 0, 3, 21, 45), null), '2027-01', 'niedziela 3 stycznia 21:45 (czwartek tygodnia to 31 grudnia)');
});

test('(2) 1. i 31. dzień miesiąca: tydzień na przełomie miesięcy pokazuje miesiąc DZISIAJ, nie poniedziałku ani czwartku', () => {
  assert.equal(M('2026-10-26', D(2026, 11, 1), D(2026, 11, 1)), '2026-11', 'niedziela 1 listopada (tydzień od 26 października)');
  assert.equal(M('2026-10-26', D(2026, 10, 31), D(2026, 10, 31)), '2026-10', 'sobota 31 października (czwartek tygodnia to 29 października)');
  assert.equal(M('2027-03-29', D(2027, 3, 31), D(2027, 3, 31)), '2027-03', 'środa 31 marca, gdy czwartek tygodnia to już 1 kwietnia');
  assert.equal(M('2027-03-29', D(2027, 4, 1), D(2027, 4, 1)), '2027-04', 'czwartek 1 kwietnia');
});

test('(3) przełom roku: 31 grudnia → grudzień tego roku, 1 stycznia → styczeń następnego (tydzień od 28 grudnia)', () => {
  assert.equal(M('2026-12-28', D(2026, 12, 31), D(2026, 12, 31)), '2026-12');
  assert.equal(M('2026-12-28', D(2027, 1, 1), D(2027, 1, 1)), '2027-01');
  assert.equal(M('2026-12-28', D(2027, 1, 3), D(2027, 1, 3)), '2027-01', 'niedziela 3 stycznia');
});

test('(4) inny tydzień niż bieżący: dzień z adresu (?date=), gdy w nim leży; inaczej czwartek tygodnia (jak etykieta widoku tygodniowego)', () => {
  assert.equal(M('2027-03-29', D(2026, 12, 2), D(2027, 3, 31)), '2027-03', '?date=2027-03-31: marzec, nie kwiecień');
  assert.equal(M('2027-03-29', D(2026, 12, 2), D(2026, 12, 2)), '2027-04', 'przewinięty tydzień bez dnia z adresu: czwartek 1 kwietnia');
  assert.equal(M('2026-10-26', D(2026, 12, 2), new Date('x')), '2026-10', 'zła data z adresu: czwartek 29 października');
  assert.equal(M('2026-10-26', D(2026, 12, 2), null), '2026-10', 'brak dnia z adresu');
});

test('(4b) bez argumentów: zegar telefonu (stały w teście) i _initialDate strony', () => {
  class Zegar extends Date { constructor(...a) { if (a.length) super(...a); else super(2027, 0, 1, 9, 30); } }
  const zStartem = (start) => new Function('_initialDate', 'Date', KOD + '\nreturn _miesiacTygodnia;')(start, Zegar);
  assert.deepEqual(zStartem(new Zegar(2027, 0, 1))('2026-12-28'), { year: 2027, month: 0 }, 'zegar 1 stycznia 2027 → styczeń');
  assert.deepEqual(zStartem(new Zegar(2027, 0, 1))('2027-03-29'), { year: 2027, month: 3 }, 'inny tydzień, start spoza → czwartek');
  assert.deepEqual(zStartem(new Zegar(2027, 2, 31))('2027-03-29'), { year: 2027, month: 2 }, '_initialDate z adresu w pokazywanym tygodniu');
});

test('(5) wszystkie miejsca, które ustawiają miesiąc widoku, biorą tę samą zasadę; nigdzie miesiąc z samego poniedziałku', () => {
  const kod = KAL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.equal((kod.match(/_miesiacTygodnia\(currentWeekStart\)/g) || []).length, 4, 'renderTiles, _tileMonthNav, changeWeek, renderMobile');
  assert.doesNotMatch(kod, /new Date\(currentWeekStart \+ 'T00:00:00'\);\s*(year = ref|_tileMonth = \{ year: ref)/, 'stara zasada (poniedziałek) zniknęła');
  assert.doesNotMatch(kod, /_tileMonth = \{ year: midDay/, 'tygodniowy też przez wspólną zasadę');
  assert.match(kod, /function goToday\(\) \{\n\s*currentWeekStart = getWeekStart\(new Date\(\)\);\n\s*_tileMonth = null;/, '„Dziś” wraca do bieżącego miesiąca przez tę samą zasadę');
});

test('(6) pasek: na wąskim ekranie „Dziś” nie kurczy się i nie łamie; kurczy się etykieta tygodnia (najwyżej wielokropek)', () => {
  const m = /@media \(max-width:420px\)\{(\.cal-toolbar\{[^}]*\}[^\n]*)\}\n/.exec(KAL); assert.ok(m, 'reguła na wąski ekran');
  assert.match(m[1], /\.today-btn\{flex:none;white-space:nowrap\}/); assert.match(m[1], /\.week-label\{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/);
  assert.match(m[1], /\.week-nav\{min-width:0;flex:0 1 auto\}/); assert.match(m[1], /\.cal-toolbar\{padding:10px 12px;gap:8px\}/);
  assert.match(KAL, /\.week-label\{[^}]*min-width:220px;\}/, 'na szerokim ekranie etykieta jak dotąd');
});
