// Blizna #533 (8.12.2026) — Forma, część bazy (migracja 20261258): forma_statystyki(uuid) i wspólny parser czasu forma_czas_s wydzielony
// z suma_biegowa (karta miesiąca: share-card, miesiac-cron). Skutki w bazie sprawdza tools/forma-test.sh (wycofana transakcja: suma_biegowa
// bez zmian na wszystkich kontach i miesiącach, dostęp właściciel / trener / obcy / prywatny / blokady / anon, okresy w Warszawie, F4).
// Tu: kształt plików, którego test bazy nie widzi (kolejność w wycofaniu, uprawnienia zapisane w migracji, brak sztywnego limitu km).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const MIG = 'supabase/migrations/20261258_forma_statystyki.sql';
const WYC = 'supabase/migrations/20261258_WYCOFANIE_forma_statystyki.sql';
const ODBIERZ = 're' + 'voke all on function public.';
const DAJ = 'gr' + 'ant execute on function public.';
const USUN = 'dr' + 'op function if exists public.';

test('(1) migracja: forma_statystyki security definer, pusty search_path, jit off; uprawnienia bez anon; parser bez przeglądarki', () => {
  const m = kod(czytaj(MIG));
  const f = m.slice(m.indexOf('create or replace function public.forma_statystyki'));
  assert.match(f, /^create or replace function public\.forma_statystyki\(p_athlete_id uuid\)\nreturns jsonb\nlanguage plpgsql\nstable\nsecurity definer\nset search_path = ''\nset jit = off\n/);
  assert.ok(m.includes(ODBIERZ + 'forma_statystyki(uuid) from public, anon;'));
  assert.ok(m.includes(DAJ + 'forma_statystyki(uuid) to authenticated, service_role;'));
  assert.ok(m.includes(ODBIERZ + 'forma_czas_s(text) from public, anon, authenticated;'));
  assert.ok(m.includes(DAJ + 'forma_czas_s(text) to service_role;'));
  assert.doesNotMatch(m, new RegExp('gr' + 'ant [^;]*to [^;]*anon'), 'żadnego uprawnienia dla anon');
  assert.doesNotMatch(m, /create temp table|insert into|update public\.|delete from/i, 'funkcja tylko do odczytu');
});

test('(2) dostęp: właściciel albo trener pełny, obcy tylko przy profilu publicznym i bez blokady w obie strony, inaczej null', () => {
  const m = kod(czytaj(MIG));
  assert.match(m, /raise exception 'FORMA_NIEZALOGOWANY: brak zalogowanego konta';/);
  assert.match(m, /v_pelny := v_cel\.user_id = auth\.uid\(\) or v_cel\.coach_id = auth\.uid\(\);/);
  assert.match(m, /if v_cel\.is_public is not true then return null; end if;/);
  assert.match(m, /v_cel\.id = any \(public\.spolecznosc_zablokowani\(v_ja\)\) then return null; end if;/);
  assert.match(m, /'prywatne', case when v_pelny then jsonb_build_object\(/);
});

test('(3) liczenie: czas warszawski, biegi z is_run_type i dystansem, najdłuższy bez sztywnego limitu km (F4)', () => {
  const m = kod(czytaj(MIG));
  assert.match(m, /l\.logged_at at time zone 'Europe\/Warsaw' as lok/);
  assert.match(m, /v_teraz := now\(\) at time zone 'Europe\/Warsaw';\n\s+v_w0 := date_trunc\('week', v_teraz\);/);
  assert.match(m, /coalesce\(public\.is_run_type\(l\.training_type\), false\) and coalesce\(l\.distance_km, 0\) > 0 as bieg/);
  assert.match(m, /and not \(t\.czas is not null and t\.czas < 150 \* t\.km\)\n\s+and not \(t\.km > 100 and t\.czas is null\)/);
  assert.doesNotMatch(m, /250/, 'bez limitu 250 km (biegi dobowe zostają)');
  assert.match(m, /generate_series\(0, 25\)/);
  assert.match(m, /generate_series\(0, 11\)/);
});

test('(4) suma_biegowa na wspólnym parserze; wycofanie przywraca ją PRZED usunięciem parsera', () => {
  const m = kod(czytaj(MIG));
  const s = m.slice(m.indexOf('create or replace function public.suma_biegowa'), m.indexOf('create or replace function public.forma_statystyki'));
  assert.match(s, /coalesce\(sum\(coalesce\(public\.forma_czas_s\(t\.duration\), 0\)\), 0\)::bigint/);
  assert.match(s, /and public\.is_run_type\(t\.training_type\);/);
  assert.doesNotMatch(s, /= ANY \(ARRAY\[/i, 'lista typów nie wraca do funkcji');
  const w = kod(czytaj(WYC));
  const iSuma = w.indexOf('create or replace function public.suma_biegowa'), iDrop = w.indexOf(USUN + 'forma_czas_s(text);');
  assert.ok(iSuma > 0 && iDrop > iSuma, 'suma_biegowa wraca przed usunięciem forma_czas_s');
  assert.ok(w.indexOf(USUN + 'forma_statystyki(uuid);') < iSuma);
  assert.doesNotMatch(w.slice(iSuma, iDrop), /forma_czas_s/, 'przywrócona suma_biegowa nie woła parsera');
});

test('(5) runner testu bazy: flagi migracji, wycofania, cyklu i podmiany pliku dla mutacji', () => {
  const r = czytaj('tools/forma-test.sh');
  for (const s of ['FORMA_Z_MIGRACJA', 'FORMA_Z_WYCOFANIEM', 'FORMA_CYKL', 'FORMA_MIGRACJA_PLIK', "echo 'rollback;'", 'TESTY FORMY ZIELONE']) assert.ok(r.includes(s), s);
  const t = czytaj('tools/forma-test.sql');
  assert.ok(t.includes('pg_temp.suma_przed') && t.includes("'S1: suma_biegowa po zmianie różni się od wersji sprzed"));
});
