// Blizna #461 (1.12.2026) — pytanie o zgodę na kształt tras zamiast włączania jej za kogokolwiek.
//
//   Po T2/T3 kształty tras są w bazie, ale zgodę (athletes.trasy_publiczne) miało jedno konto: przełącznik w profilu mało kto znajdzie.
//   Decyzja Filipa: zgody nie włączamy sami. Osoba z profilem publicznym i podłączonym zegarkiem widzi raz w Dziś kartę z pytaniem;
//   „Nie teraz” odkłada pytanie na 30 dni; odpowiedź leży w profilu (baza), nie w telefonie. Kartę rysuje Dziś (okno 1), tu jest baza:
//   migracja 20261243 (dwie kolumny, wyzwalacz, trasy_pytanie(), trasy_pytanie_odpowiedz()).
//   Zachowanie po skutku sprawdza tools/trasy-pytanie-test.sh na bazie (wycofana transakcja); ten test pilnuje kształtu plików.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const MIGR = czytaj('supabase', 'migrations', '20261243_trasy_pytanie.sql');
const WYC = czytaj('supabase', 'migrations', '20261243_WYCOFANIE_trasy_pytanie.sql');
const TEST_SQL = czytaj('tools', 'trasy-pytanie-test.sql');
const TEST_SH = czytaj('tools', 'trasy-pytanie-test.sh');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');

test('(1) migracja nikomu nie włącza zgody: żadnego hurtowego ustawienia trasy_publiczne ani odpowiedzi', () => {
  const k = kod(MIGR);
  const zmiany = k.match(/update public\.athletes set[^;]*;/g) || [];
  assert.equal(zmiany.length, 3, 'tylko trzy zmiany, wszystkie w funkcji odpowiedzi');
  for (const z of zmiany) assert.match(z, /where id = v_ja/, 'zmiana bez zawężenia do konta pytającego: ' + z);
  assert.ok(!/insert into public\.athletes/.test(k));
  assert.match(k, /add column if not exists trasy_odpowiedz text;/); assert.match(k, /add column if not exists trasy_odpowiedz_at timestamptz;/);
});

test('(2) pytamy tylko: profil publiczny, podłączony zegarek, brak zgody, brak odpowiedzi albo „nie teraz” starsze niż 30 dni', () => {
  const k = kod(MIGR), f = k.slice(k.indexOf('function public.trasy_pytanie()'), k.indexOf('function public.trasy_pytanie_odpowiedz'));
  assert.match(f, /if a\.is_public is not true then return jsonb_build_object\('pytac', false/);
  assert.match(f, /a\.intervals_token_dead_at is null\s+and exists \(select 1 from public\.intervals_credentials c where c\.athlete_id = a\.id/);
  assert.match(f, /if not v_zegarek then return jsonb_build_object\('pytac', false, 'powod', 'bez_zegarka'/);
  assert.match(f, /interval '30 days'/); assert.equal((f.match(/interval '[^']*'/g) || []).filter((x) => x !== "interval '30 days'").length, 0, 'jedna granica: 30 dni');
  assert.match(f, /where t\.user_id = auth\.uid\(\)/, 'zawsze konto pytającego');
  assert.match(f, /if auth\.uid\(\) is null then return null; end if;/);
});

test('(3) odpowiedź: funkcje tylko dla zalogowanych, na własnym koncie; przełącznik w profilu też zapisuje odpowiedź', () => {
  const k = kod(MIGR);
  assert.match(k, /revoke all on function public\.trasy_pytanie\(\) from public, anon;/);
  assert.match(k, /revoke all on function public\.trasy_pytanie_odpowiedz\(boolean\) from public, anon;/);
  assert.match(k, /revoke all on function public\.athletes_trasy_odpowiedz\(\) from public, anon, authenticated;/);
  assert.equal((k.match(/security definer\s+set search_path = public, pg_temp/g) || []).length, 2, 'obie funkcje z ustalonym search_path');
  assert.match(k, /create trigger athletes_trasy_odpowiedz before update of trasy_publiczne on public\.athletes\s+for each row when \(old\.trasy_publiczne is distinct from new\.trasy_publiczne\)/);
  assert.match(k, /case when new\.trasy_publiczne then 'tak' else 'profil' end/);
  assert.match(k, /check \(trasy_odpowiedz is null or trasy_odpowiedz ~ '\^\(tak\|nie_teraz\|profil\)\$'\)/);
  assert.match(k, /revoke all \(trasy_odpowiedz, trasy_odpowiedz_at\) on table public\.athletes from public, anon;/);
});

test('(4) wycofanie zdejmuje wszystko poza samą zgodą; runner ma tryb przed wdrożeniem i z wycofaniem', () => {
  const w = kod(WYC);
  for (const co of ['drop function if exists public.trasy_pytanie_odpowiedz(boolean);', 'drop function if exists public.trasy_pytanie();', 'drop trigger if exists athletes_trasy_odpowiedz on public.athletes;',
    'drop function if exists public.athletes_trasy_odpowiedz();', 'drop column if exists trasy_odpowiedz;', 'drop column if exists trasy_odpowiedz_at;']) assert.ok(w.includes(co), co);
  assert.ok(!/drop column if exists trasy_publiczne/.test(w), 'wycofanie nie odbiera zgody');
  for (const t of [MIGR, WYC]) { assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m); assert.match(t, /^select komunikat from /m); }
  assert.match(TEST_SH, /TP_Z_MIGRACJA:-0/); assert.match(TEST_SH, /TP_Z_WYCOFANIEM:-0/); assert.match(TEST_SH, /echo 'rollback;'/);
  for (const f of ['FAIL P1a', 'FAIL P3', 'FAIL P4a', 'FAIL P4b', 'FAIL P4c', 'FAIL P4d', 'FAIL P5d', 'FAIL P5e', 'FAIL P6b', 'FAIL P6e', 'FAIL P7b', 'FAIL P7c', 'FAIL P8']) assert.ok(TEST_SQL.includes(f), f);
});
