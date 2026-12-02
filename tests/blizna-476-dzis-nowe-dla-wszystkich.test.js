// Blizna #476 (2.12.2026) — nowe Dziś dla WSZYSTKICH (decyzja Filipa 2.12 15:16, bez wyjątków).
//
// Stan przed (produkcja 2.12 15:18, odczyt w transakcji read only): nowe_wlaczone = true, nowe_dla_wszystkich = false, lista dzis_nowe_konta: 1 konto
// → „nowy” dostawało 1 konto z 228 (219 wierszy zawodników: 40 z trenerem, 179 bez; 9 kont bez wiersza zawodnika).
// (1) Baza: migracja 20261245 ustawia nowe_wlaczone i nowe_dla_wszystkich na 'true' — bez zmiany funkcji dzis_wersja() z 20261225; wycofanie
//     przywraca nowe_dla_wszystkich = 'false'. Test po skutku (tools/dzis-dla-wszystkich-test.sh, transakcja zawsze wycofana): zawodnik z trenerem,
//     bez trenera i konto próby akcji dostają „nowy”, po wycofaniu zawodnik spoza listy wraca na „stary”.
// (2) „Widok zawodnika” w panelu trenera (zawodnik.html?from=trener) to WŁASNE konto trenera (lekcja #31), więc moduł przestaje ustępować staremu
//     ekranowi: trener dostaje nowe Dziś ze swoimi danymi i chipem „← Trener”. Migawki w widoku trenera dalej nie ma (js/dzis-offline.js).
// (3) „Poprzedni wygląd Dziś” znika z menu konta; ?dzis=stary zostaje tylko jako ukryte wyjście awaryjne w bloku DZIS-E0 (nigdzie nie linkowane).
// (4) Konto bez wiersza zawodnika zostaje na starym ekranie z „pierwszymi krokami” (nie ma czego pokazać): front nie pyta o wersję, moduł bez profilu
//     staje (stop()). Po założeniu wiersza zawodnika to samo konto dostaje nowe Dziś.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261245_dzis_nowe_dla_wszystkich.sql');
const WYC = czytaj('supabase/migrations/20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql');
const SH = czytaj('tools/dzis-dla-wszystkich-test.sh'), SQL1 = czytaj('tools/dzis-dla-wszystkich-test.sql'), SQL2 = czytaj('tools/dzis-dla-wszystkich-test-po-wycofaniu.sql');
const HTML = czytaj('zawodnik.html');
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const bezKomentarzy = (s) => s.replace(/--[^\n]*/g, '');

test('(1) migracja 20261245: oba ustawienia na true w jednej transakcji, strażnik przełącznika, asercje; funkcja dzis_wersja bez zmian; bez kont', () => {
  const k = bezKomentarzy(MIG);
  assert.match(k, /^\s*begin;/); assert.match(k, /\ncommit;\s*\n\s*select '20261245: [^']+' as wynik;\s*$/);
  assert.match(k, /update public\.dzis_ustawienia set wartosc = 'true', zmieniono = now\(\) where klucz in \('nowe_wlaczone', 'nowe_dla_wszystkich'\);/);
  assert.match(k, /to_regprocedure\('public\.dzis_wersja\(\)'\) is null then\s+raise exception/, 'bez przełącznika 20261225 nie rusza');
  assert.match(k, /and wartosc = 'true'\) <> 2 then\s+raise exception/, 'asercja: oba true');
  assert.match(k, /has_function_privilege\('anon', 'public\.dzis_wersja\(\)', 'EXECUTE'\) then raise exception/, 'asercja: anon dalej bez EXECUTE');
  assert.doesNotMatch(k, /create (or replace )?function|alter function|grant |revoke |dzis_nowe_konta/i, 'tylko dane: funkcja, uprawnienia i lista kont bez zmian');
  assert.doesNotMatch(MIG, UUID); assert.doesNotMatch(MIG, EMAIL);
});

test('(2) wycofanie: tylko nowe_dla_wszystkich = false (nowe_wlaczone i lista zostają, jak przed 20261245), asercja przez is distinct from', () => {
  const k = bezKomentarzy(WYC);
  assert.match(k, /update public\.dzis_ustawienia set wartosc = 'false', zmieniono = now\(\) where klucz = 'nowe_dla_wszystkich';/);
  assert.doesNotMatch(k, /nowe_wlaczone/, 'nowe_wlaczone nietknięte');
  assert.match(k, /is distinct from 'false' then\s+raise exception/);
  assert.doesNotMatch(WYC, UUID); assert.doesNotMatch(WYC, EMAIL);
});

test('(3) test po skutku: transakcja zawsze wycofana, migracja (z flagą) → sprawdzenia → prawdziwy plik wycofania → sprawdzenia; trzy rodzaje kont bez UUID', () => {
  assert.match(SH, /echo 'begin;'/); assert.match(SH, /echo 'rollback;'/);
  assert.ok(SH.indexOf('20261245_dzis_nowe_dla_wszystkich.sql') < SH.indexOf('tools/dzis-dla-wszystkich-test.sql'));
  assert.ok(SH.indexOf('tools/dzis-dla-wszystkich-test.sql') < SH.indexOf('20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql'));
  assert.ok(SH.indexOf('20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql') < SH.indexOf('tools/dzis-dla-wszystkich-test-po-wycofaniu.sql'));
  assert.match(SH, /DZIS_WSZYSCY_Z_MIGRACJA:-0/); assert.match(SH, /grep -q 'TESTY DZIŚ DLA WSZYSTKICH ZIELONE'/);
  assert.match(SQL1, /a\.coach_id is not null and not exists \(select 1 from public\.dzis_nowe_konta/, 'zawodnik z trenerem spoza listy');
  assert.match(SQL1, /a\.coach_id is null and not exists \(select 1 from public\.dzis_nowe_konta/, 'zawodnik bez trenera spoza listy');
  assert.match(SQL1, /ak\.slug = 'proba' and ak\.testowa/, 'konto próby akcji');
  for (const f of ['FAIL 3a', 'FAIL 3b', 'FAIL 3c']) assert.match(SQL1, new RegExp("<> 'nowy' then raise exception '" + f));
  assert.match(SQL2, /<> 'stary' then raise exception 'FAIL W2a/); assert.match(SQL2, /raise exception 'TESTY DZIŚ DLA WSZYSTKICH ZIELONE: % sprawdzeń', n;/);
  for (const s of [SH, SQL1, SQL2]) { assert.doesNotMatch(s, UUID); assert.doesNotMatch(s, EMAIL); }
});

test('(4) bez linku do starego ekranu: menu konta bez „Poprzedni wygląd Dziś”, żadna strona nie linkuje ?dzis=stary; wyjście awaryjne w bloku E0 zostaje', () => {
  const s = strona(); s.B.start();
  assert.doesNotMatch(s.korzen.innerHTML, /Poprzedni wygląd Dziś|dzis=stary/);
  assert.doesNotMatch(MODUL.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''), /dzis=stary/, 'w kodzie modułu nie ma adresu starego ekranu');
  const strony = fs.readdirSync(KORZEN).filter((f) => f.endsWith('.html')).concat(fs.readdirSync(path.join(KORZEN, 'js')).filter((f) => /\.m?js$/.test(f)).map((f) => 'js/' + f));
  for (const f of strony) assert.doesNotMatch(czytaj(f), /href=["'][^"']*dzis=stary/, f + ': link do starego ekranu');
  assert.match(HTML, /function wymuszonyStary\(\) \{ try \{ return new URLSearchParams\(w\.location\.search\)\.get\('dzis'\) === 'stary'; \}/, '?dzis=stary dalej wymusza stary ekran');
});

test('(5) „Widok zawodnika” trenera (?from=trener, własne konto): nowe Dziś z chipem „← Trener”; #sponsor i historia dalej ustępują', async () => {
  const t = strona({ search: '?from=trener' });   // chip „← Trener” w podglądzie trenera sprawdza blizna-362 (własna atrapa ze starym chipem)
  assert.equal(t.B.ustepuje(), ''); t.B.start(); await t.doKonca();
  assert.equal(t.korzen.hidden, false); assert.notEqual(t.korzen.innerHTML, ''); assert.ok(t.zapytania.length > 0, 'dane własnego konta');
  assert.equal(t.migawka(), null, 'migawki w widoku trenera dalej nie ma (js/dzis-offline.js)');
  assert.ok(MODUL.includes('if (h === "#sponsor") return "sponsor";') && MODUL.includes('if (h === "#log-list") return "historia";'), '#sponsor i historia dalej ustępują (zachowanie sprawdza blizna-356)');
  assert.doesNotMatch(MODUL, /get\("from"\) === "trener"/, 'moduł nie sprawdza już ?from=trener');
});

test('(6) konto bez wiersza zawodnika: zostaje na starym ekranie z „pierwszymi krokami” (front nie pyta o wersję, moduł bez profilu staje)', async () => {
  assert.ok(MODUL.includes('if (!a) { wstrzymane = true; stop(); return null; }'), 'moduł bez wiersza zawodnika staje');
  const s = strona({ profil: null }); s.B.start(); await s.doKonca();
  assert.equal(s.korzen.hidden, true, 'bez wiersza zawodnika nowe Dziś się chowa (stary ekran z pierwszymi krokami zostaje)');
  const wejscie = HTML.slice(HTML.indexOf('// Brak rekordu w athletes'), HTML.indexOf('// Nowy użytkownik bez profilu — pokaż onboarding') + 120);
  assert.match(wejscie, /showOnboarding\(\);/); assert.doesNotMatch(wejscie.slice(wejscie.indexOf('// Nowy użytkownik bez profilu')), /_dzisDecyzja/, 'w ścieżce pierwszych kroków front nie pyta o wersję');
});
