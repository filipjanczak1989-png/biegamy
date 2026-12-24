/* BLIZNA 651 (24.12.2026, Privacy Shield): tools/bramka-prywatnosc.js pilnuje trzech list, które rozjeżdżały się po cichu:
   tabel wskazujących na osobę wobec usuwania konta, zewnętrznych adresów w funkcjach Edge wobec polityki prywatności oraz tego,
   kto czyta tabele z danymi o zdrowiu. Test uruchamia bramkę na prawdziwych plikach i jej samokontrolę (bramka zielona, bo padła
   w połowie, jest gorsza niż brak bramki), sprawdza rozpoznawanie czytelników z migawki i to, że każda otwarta sprawa ma opis w raporcie. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bramka = require('../tools/bramka-prywatnosc.js');

const KORZEN = path.join(__dirname, '..');
const prawda = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const RAPORT = 'docs/prywatnosc/raport-privacy-shield-2026-12-24.md';

test('651: prawdziwe pliki przechodzą, a samokontrola łapie każde celowe naruszenie', () => {
  assert.deepEqual(bramka.sprawdz(prawda).bledy, []);
  const { ile, slepe } = bramka.samokontrola();
  assert.ok(ile >= 7, 'co najmniej siedem prób');
  assert.deepEqual(slepe, []);
});

test('651: czytelnicy z migawki: właściciel, trener, trener za zgodą, każdy trener, każdy zalogowany', () => {
  const pol = (warunek, polecenie = 'SELECT', role = 'authenticated') => `\n  [1] p\n      polecenie : ${polecenie}   rodzaj: PERMISSIVE\n      role      : ${role}\n      warunek   : ${warunek}\n`;
  const k = (...p) => bramka.czytelnicyZMigawki('POLITYKI' + p.join(''));
  assert.deepEqual(k(pol('(athlete_id IN ( SELECT athletes.id FROM athletes WHERE (athletes.user_id = auth.uid())))')), ['wlasciciel']);
  assert.deepEqual(k(pol('(auth.uid() = athlete_id)')), ['wlasciciel']);
  assert.deepEqual(k(pol('(athlete_id IN ( SELECT athletes.id FROM athletes WHERE (athletes.coach_id = auth.uid())))')), ['trener']);
  assert.deepEqual(k(pol('(EXISTS ( SELECT 1 FROM athletes a WHERE ((a.user_id = nutrition_meals.athlete_id) AND (a.coach_id = auth.uid()))))')), ['trener']);
  assert.deepEqual(k(pol("jedzenie_trener_ma_zgode(athlete_id, 'waga'::text)")), ['trener-za-zgoda']);
  assert.deepEqual(k(pol('(coach_id = auth.uid())')), ['trener-swoje']);
  assert.deepEqual(k(pol("(auth_is_coach() AND ((status = 'submitted'::text) OR (accepted_by_coach_id = auth.uid())))")), ['kazdy-trener']);
  assert.deepEqual(k(pol("(auth.role() = 'authenticated'::text)")), ['zalogowani']);
  assert.deepEqual(k(pol('(auth.uid() IS NOT NULL)')), ['zalogowani']);
  assert.deepEqual(k(pol('(athlete_id IN ( SELECT athletes.id FROM athletes WHERE (athletes.coach_id = auth.uid())))', 'UPDATE')), [], 'zapis to nie odczyt');
  assert.deepEqual(k(pol('(athlete_id IN ( SELECT athletes.id FROM athletes WHERE (athletes.user_id = auth.uid())))', 'ALL')), ['wlasciciel'], 'ALL obejmuje odczyt');
});

test('651: nikt poza właścicielem i jego trenerem nie czyta treningów, tętna spoczynkowego, snu ani zgłoszeń bólu', () => {
  for (const t of ['training_logs', 'wellness', 'injuries']) {
    const kto = bramka.czytelnicyZMigawki(prawda('supabase/schema/rls/' + t + '.txt'));
    assert.deepEqual(kto, ['trener', 'wlasciciel'], t);
    assert.match(prawda('supabase/schema/rls/' + t + '.txt'), /anon\s+: — brak/, t + ': rola anon bez uprawnień');
  }
  for (const t of ['intervals_activities', 'strava_activities', 'okienko_pamiec']) assert.deepEqual(bramka.czytelnicyZMigawki(prawda('supabase/schema/rls/' + t + '.txt')), ['wlasciciel'], t);
});

test('651: każda otwarta sprawa z bramki ma opis w raporcie, a dostawca z danymi osób stoi w polityce', () => {
  const raport = prawda(RAPORT), { otwarte } = bramka.sprawdz(prawda);
  const kody = new Set(otwarte.map((o) => (/: ([A-Z]\d+)\b/.exec(o) || [])[1]).filter(Boolean));
  assert.ok(kody.size >= 6, 'kody otwartych spraw: ' + [...kody].join(', '));
  for (const kod of kody) assert.match(raport, new RegExp('\\b' + kod + '\\b'), 'raport opisuje ' + kod);
  const polityka = prawda('privacy.html');
  for (const [host, wpis] of Object.entries(bramka.HOSTY)) if (wpis.polityka) assert.ok(polityka.includes(wpis.polityka), host + ' → „' + wpis.polityka + '” w privacy.html');
});

test('651: wyjątek od usuwania konta zawsze ma powód', () => {
  for (const [t, w] of Object.entries(bramka.WYJATKI)) assert.ok(typeof w.powod === 'string' && w.powod.length > 15, t);
});
