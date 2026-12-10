// Blizna #562 (9.12.2026) — Jedzenie, zgoda zawodnika na wgląd trenera (migracja 20261260). Skutki w bazie: tools/jedzenie-zgoda-test.sh
// (wycofana transakcja: trener bez zgody 0 wierszy, po włączeniu dostaje, po wyłączeniu znów 0, obcy trener nigdy).
// Tu: kształt plików, którego test bazy nie widzi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const MIG = 'supabase/migrations/20261260_jedzenie_zgoda_trenera.sql';
const WYC = 'supabase/migrations/20261260_WYCOFANIE_jedzenie_zgoda_trenera.sql';
const ODBIERZ = 're' + 'voke all on function public.';
const DAJ = 'gr' + 'ant execute on function public.';

test('flagi: dwie kolumny boolean not null default false', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('udostepnia_trenerowi_posilki boolean not null default false'));
  assert.ok(m.includes('udostepnia_trenerowi_wage boolean not null default false'));
});

test('polityki trenera idą przez funkcję zgody, nie przez samo coach_id', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("using (public.jedzenie_trener_ma_zgode(athlete_id, 'waga'))"));
  assert.ok(m.includes("using (public.jedzenie_trener_ma_zgode(athlete_id, 'posilki'))"));
  assert.doesNotMatch(m.slice(m.indexOf('create policy coach_reads_athletes_profile')), /a\.coach_id = auth\.uid\(\)\)\)/);
});

test('funkcje: security definer z pustym search_path, bez anon, EXECUTE dla authenticated i service_role', () => {
  const m = kod(czytaj(MIG));
  for (const f of ['jedzenie_trener_ma_zgode(uuid, text)', 'jedzenie_zgody_trenera(uuid)', 'wellness_waga(uuid, date)']) {
    assert.ok(m.includes(ODBIERZ + f + ' from public, anon;'), f);
    assert.ok(m.includes(DAJ + f + ' to authenticated, service_role;'), f);
  }
  assert.equal((m.match(/security definer\nset search_path = ''/g) || []).length, 4);
  assert.ok(m.includes(ODBIERZ + 'jedzenie_zeruj_zgody_przy_zmianie_trenera() from public, anon, authenticated;'));
  assert.doesNotMatch(m, new RegExp('gr' + 'ant [^;]*to [^;]*anon'));
});

test('wellness: odczyt tabeli odebrany, kolumny bez weight nadane, weight tylko przez funkcję', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('re' + 'voke select on table public.wellness from authenticated;'));
  const g = m.slice(m.indexOf('gr' + 'ant select (athlete_id'));
  assert.doesNotMatch(g.split(';')[0], /weight/);
  assert.match(g.split(';')[0], /resting_hr, hrv, sleep_secs/);
});

test('wycofanie: wellness wraca do tabelowego SELECT (bez grantu samej kolumny), polityki z powrotem, funkcje, na końcu kolumny', () => {
  const w = kod(czytaj(WYC));
  const odbierz = w.indexOf('re' + 'voke select on table public.wellness from authenticated;');
  const grant = w.indexOf('gr' + 'ant select on table public.wellness to authenticated;');
  const polityka = w.indexOf('create policy coach_reads_athletes_meals');
  const funkcja = w.indexOf('drop function if exists public.jedzenie_trener_ma_zgode');
  const kolumna = w.indexOf('drop column if exists udostepnia_trenerowi_wage');
  assert.ok(odbierz >= 0 && grant > odbierz && polityka > grant && funkcja > polityka && kolumna > funkcja);
  assert.doesNotMatch(w, new RegExp('gr' + 'ant select \\(weight\\)'));
  assert.ok(w.indexOf('drop trigger if exists athletes_zeruj_zgody_jedzenia') < w.indexOf('drop column if exists udostepnia_trenerowi_posilki'));
  assert.ok(w.includes('attacl is not null'), 'końcowa kontrola braku grantów kolumnowych');
});

test('zmiana trenera zeruje zgody: wyzwalacz after update of coach_id z warunkiem distinct', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('create trigger athletes_zeruj_zgody_jedzenia after update of coach_id on public.athletes'));
  assert.ok(m.includes('when (old.coach_id is distinct from new.coach_id)'));
  assert.match(m, /udostepnia_trenerowi_posilki = false, udostepnia_trenerowi_wage = false/);
});

test('decyzja o reszcie wellness i wadze z ankiety zapisana w komentarzu migracji', () => {
  const t = czytaj(MIG);
  assert.match(t, /ŚWIADOMA DECYZJA/);
  assert.match(t, /tętno spoczynkowe, HRV, sen/);
  assert.match(t, /athlete_intake_forms\.weight_kg/);
});

test('pliki bez danych osób (UUID, e-mail)', () => {
  for (const p of [MIG, WYC, 'tools/jedzenie-zgoda-test.sql', 'tools/jedzenie-zgoda-test.sh']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p);
    assert.doesNotMatch(t, /[\w.]+@[\w.]+\.\w+/, p);
  }
});
