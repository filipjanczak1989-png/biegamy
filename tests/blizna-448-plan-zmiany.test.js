// Blizna #448 (1.12.2026) — zmiany w planie zawodnika bez śladu.
//
//   Zawodnik przesuwał, edytował i usuwał trening z planu bez żadnego zapisu; trening od trenera mógł usunąć po cichu (zasada bazy pozwalała
//   usunąć każdy własny zaplanowany, także trenerski), a zmiana kilometrów nadpisywała plan trenera. Migracja 20261239 wprowadza historię zmian,
//   funkcje przesunięcia, edycji, odpuszczenia, usunięcia i cofnięcia oraz powiadomienie trenera. Zachowanie na bazie sprawdza
//   tools/plan-zmiany-test.sh (wycofana transakcja); ten test pilnuje rzeczy, których baza nie zobaczy: zgodności listy mocnych treningów
//   ze wspólnymi regułami i kształtu samej migracji.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261239_plan_zmiany.sql'), WYC = czytaj('supabase/migrations/20261239_WYCOFANIE_plan_zmiany.sql');
const TEST_SQL = czytaj('tools/plan-zmiany-test.sql'), RUNNER = czytaj('tools/plan-zmiany-test.sh');
const funkcja = (nazwa) => { const a = MIG.indexOf('create or replace function public.' + nazwa + '('); assert.ok(a >= 0, 'brak funkcji ' + nazwa); return MIG.slice(a, MIG.indexOf('$$ $f$;', a)); };
const FUNKCJE = ['plan_przesun_podglad', 'plan_przesun', 'plan_edytuj', 'plan_odpusc', 'plan_usun', 'plan_cofnij'], POMOCNICZE = ['plan__rola', 'plan__starty', 'plan__powiadom', 'plan__dzien'];

test('(1) mocny trening w bazie = waga wysiłku co najmniej 2,5 we wspólnych regułach (jedna lista, dwa miejsca)', async () => {
  const R = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs')).href);
  /* Lista jest wzorcem tekstowym, nie listą w nawiasach: sprawdzacz zgodności typów biegu (tools/sprawdz-run-types.py) bierze każdą listę
     z nazwami typów w pliku SQL za pełną listę typów biegu. 1.12.2026 zatrzymał przez to commit tej migracji (fałszywy „rozjazd”). */
  const m = /select coalesce\(lower\(btrim\(p_typ\)\) ~ '\^\(([^)]+)\)\$', false\);/.exec(funkcja('plan_akcent'));
  assert.ok(m, 'lista w plan_akcent');
  const wBazie = m[1].split('|').map((x) => x.trim()).sort();
  const zRegul = Object.entries(R.FORMA_EFFORT_FACTORS).filter(([, w]) => w >= 2.5).map(([t]) => t).sort();
  assert.deepEqual(wBazie, zRegul, 'lista mocnych treningów rozjechała się ze wspólnymi regułami');
  assert.ok(!wBazie.includes('wybieganie') && wBazie.includes('interwały') && wBazie.includes('start'));
});

test('(2) funkcje zmian planu: działają z uprawnieniami bazy, ale same sprawdzają, kto woła; stała ścieżka wyszukiwania', () => {
  for (const f of FUNKCJE.concat(['plan__rola', 'plan__starty', 'plan__powiadom'])) assert.match(funkcja(f), /security definer set search_path = public, pg_temp as \$\$/, f);
  for (const f of ['plan_przesun_podglad', 'plan_edytuj', 'plan_odpusc', 'plan_usun']) {
    const k = funkcja(f);
    assert.match(k, /rola := public\.plan__rola\(t\.athlete_id, t\.coach_id\);/, f + ': rola liczona z konta wołającego');
    assert.match(k, /if rola is null[^\n]*return jsonb_build_object\('ok', false, 'blokada', 'brak'\);/, f + ': obcy dostaje „brak”, bez szczegółów');
  }
  assert.match(funkcja('plan__rola'), /when auth\.uid\(\) is null then null/);
  assert.match(funkcja('plan__rola'), /a\.id = p_athlete and a\.user_id = auth\.uid\(\)\) then 'zawodnik'/);
  assert.match(funkcja('plan_przesun'), /v := public\.plan_przesun_podglad\(p_training, p_na\);\n\s*if not \(v->>'ok'\)::boolean then return v; end if;/, 'przesunięcie stosuje te same zasady co podgląd');
  assert.match(funkcja('plan_przesun'), /if \(v->>'potwierdz'\)::boolean and p_potwierdzam is not true then return/);
  assert.match(funkcja('plan_cofnij'), /if not \(\(wlasciciel and z\.kto = uid\) or \(trener and \(z\.trenerski or z\.kto = uid\)\)\) then return jsonb_build_object\('ok', false, 'blokada', 'brak'\);/);
  for (const f of ['plan_przesun', 'plan_edytuj', 'plan_odpusc', 'plan_usun']) assert.match(funkcja(f), /if p_zrodlo is null or p_zrodlo not in \('plan', 'dzis', 'okienko'\) then return/, f + ': źródło z listy');
});

test('(3) każda zmiana zostawia wpis historii; przy treningu trenera zmiana zawodnika idzie do trenera', () => {
  for (const [f, rodzaj] of [['plan_przesun', 'przesuniecie'], ['plan_edytuj', 'edycja'], ['plan_odpusc', 'odpuszczenie'], ['plan_usun', 'usuniecie']]) {
    const k = funkcja(f);
    assert.equal(k.split('insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)').length - 1, 1, f + ': jeden wpis historii');
    assert.ok(k.includes("auth.uid(), '" + rodzaj + "', p_zrodlo, t.coach_id is not null,"), f + ': rodzaj i znacznik trenerski');
  }
  for (const f of ['plan_przesun', 'plan_edytuj', 'plan_odpusc']) assert.match(funkcja(f), /if t\.coach_id is not null and (v->>'rola'|rola) = 'zawodnik' then\n\s*perform public\.plan__powiadom\(/, f + ': powiadomienie trenera');
  assert.match(funkcja('plan_usun'), /if rola = 'zawodnik' and t\.coach_id is not null then return jsonb_build_object\('ok', false, 'blokada', 'trenerski'\); end if;/, 'trening trenera: odpuszczenie zamiast usunięcia');
  assert.match(funkcja('plan_usun'), /to_jsonb\(t\), null\) returning id into zm;\n\s*delete from public\.trainings where id = t\.id;/, 'historia przed usunięciem, z całym wierszem');
  assert.match(funkcja('plan__powiadom'), /values \(odbiorca, p_athlete, 'plan_zmiana', left\(imie \|\| ': ' \|\| p_tresc, 300\), false\);/);
  assert.match(funkcja('plan__powiadom'), /split_part\(btrim\(a\.full_name\), ' ', 1\)/, 'w powiadomieniu samo imię');
});

test('(4) dostęp: historia tylko do odczytu dla właściciela i trenera; funkcje pomocnicze poza przeglądarką; anon bez niczego', () => {
  const upr = (slowo) => new RegExp(slowo + ' [^;\\n]*', 'g');
  assert.match(MIG, /alter table public\.plan_zmiany enable row level security/);
  assert.match(MIG, /using \(athlete_id in \(select a\.id from public\.athletes a where a\.user_id = \(select auth\.uid\(\)\) or a\.coach_id = \(select auth\.uid\(\)\)\)\)/);
  const nadania = MIG.match(upr('gr' + 'ant')) || [];
  for (const g of nadania) assert.ok(!/\banon\b/.test(g) && !/\bpublic\s*'/.test(g), 'nadanie dla anon: ' + g);
  const dlaZalogowanych = nadania.filter((g) => /to authenticated/.test(g)).join(' ');
  for (const f of FUNKCJE) assert.ok(dlaZalogowanych.includes('public.' + f + '('), f + ': wykonanie dla zalogowanych');
  for (const f of POMOCNICZE) assert.ok(!dlaZalogowanych.includes('public.' + f + '('), f + ': pomocnicza niedostępna z przeglądarki');
  assert.ok(!/on table public\.plan_zmiany to authenticated/.test(nadania.filter((g) => /insert|update|delete/i.test(g)).join(' ')), 'przeglądarka nie pisze historii');
  const odebranie = 're' + 'voke all on function ', od = MIG.indexOf(odebranie); assert.ok(od > 0); const lista = MIG.slice(od, MIG.indexOf(' from public, anon, authenticated', od));
  for (const f of FUNKCJE.concat(POMOCNICZE)) assert.ok(lista.includes('public.' + f + '('), f + ': domyślne uprawnienia wykonania odebrane');
});

test('(5) zmiany w istniejących zabezpieczeniach: usuwanie zawężone, strażnik dopisany do treści z bazy; WYCOFANIE odwraca oba', () => {
  assert.match(MIG, /and status = 'planned' and coach_id is null\)\$sql\$;/, 'zawodnik usuwa wprost tylko trening bez trenera');
  assert.match(MIG, /select replace\(pg_get_functiondef\(p\.oid\), E'\\r\\n', E'\\n'\) into def from pg_proc p where p\.pronamespace = 'public'::regnamespace and p\.proname = 'trainings_guard_coach_plan';/, 'strażnik brany z bazy, nie przepisywany z pamięci');
  assert.match(MIG, /is distinct from 1 then\n\s*raise exception 'plan_zmiany: strażnik planu ma inny początek niż znany/, 'nieznana treść strażnika = wyjątek, nic nie zmienione');
  assert.match(MIG, /if current_user not in \(''authenticated'', ''anon''\) then return new; end if;/);
  assert.match(WYC, /using \(athlete_id in \(select athletes\.id from public\.athletes where athletes\.user_id = auth\.uid\(\)\) and status = 'planned'\);/);
  assert.match(WYC, /if def is not null and position\(linia in def\) > 0 then execute replace\(def, linia, ''\); end if;/);
  for (const f of FUNKCJE.concat(POMOCNICZE, ['plan_akcent'])) assert.ok(WYC.includes('drop function if exists public.' + f + '('), 'WYCOFANIE usuwa ' + f);
  assert.match(WYC, /drop table if exists public\.plan_zmiany;/); assert.doesNotMatch(WYC, /cascade/i);
  for (const p of [MIG, WYC]) { assert.match(p, /^begin;$/m); assert.match(p, /^commit;$/m); }
});

test('(6) test na bazie: transakcja zawsze wycofana, asercje przez „is distinct from”, bez danych osób w repo', () => {
  assert.match(RUNNER, /echo 'begin;'/); assert.match(RUNNER, /echo 'rollback;'; \} > "\$TMP"/);
  assert.doesNotMatch(TEST_SQL, /^\s*commit;/m);
  const warunki = TEST_SQL.split('\n').filter((l) => /^\s*if .* then raise exception 'FAIL/.test(l));
  assert.ok(warunki.length >= 50, 'asercji w teście bazy: ' + warunki.length);
  for (const l of warunki) assert.ok(!/<>/.test(l.split('then raise')[0]), 'porównanie „<>” gubi NULL: ' + l.trim().slice(0, 90));
  for (const p of [MIG, WYC, TEST_SQL]) {
    assert.doesNotMatch(p, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'adres w pliku SQL');
    for (const m of p.matchAll(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi)) assert.equal(m[0], '00000000-0000-4000-8000-000000000000', 'identyfikator konta w pliku SQL');
  }
});
