// Blizna #455 (1.12.2026) — odznaka sezonowa od starej wersji strony.
//
//   Odznaki przyznaje przeglądarka. Po bliźnie-432 strona daje cztery odznaki sezonowe dopiero za trening w okresie odznaki, ale 1.12 o 15:21,
//   już po tej poprawce, jedno konto dostało „Świątecznego biegacza” i „Zimowego wojownika” bez żadnego treningu w okresie: telefon miał starą
//   wersję strony w pamięci podręcznej. Reguły pilnowanej tylko w przeglądarce nie da się wymusić na starej przeglądarce, więc migracja 20261241
//   powtarza ją w bazie (wyzwalacz przed wstawieniem, ciche pominięcie). Zachowanie sprawdza tools/odznaki-sezonowe-test.sh (wycofana
//   transakcja); ten test pilnuje, żeby reguła w bazie i reguła na stronie nie rozjechały się przy następnej zmianie.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261241_odznaki_straznik_sezonowych.sql'), WYC = czytaj('supabase/migrations/20261241_WYCOFANIE_odznaki_straznik_sezonowych.sql');
const STRONA = czytaj('zawodnik.html'), TEST_SQL = czytaj('tools/odznaki-sezonowe-test.sql'), RUNNER = czytaj('tools/odznaki-sezonowe-test.sh');
const FUNKCJA = MIG.slice(MIG.indexOf('create or replace function public.achievements_sezonowe()'), MIG.indexOf('end $$ $f$;'));

test('(1) te same cztery odznaki i te same okresy w bazie co na stronie (doba warszawska, dowolny rok)', () => {
  // strona (blizna-432)
  assert.ok(STRONA.includes("const _mmdd = logs.map(l => String(window._dzienWaw(l.logged_at)).slice(5));"), 'strona: dzień warszawski wpisu');
  assert.ok(STRONA.includes("if (_mmdd.some(x => x >= '12-24' && x <= '12-26')) awardBadge('swiateczny');"));
  assert.ok(STRONA.includes("if (_wMies(['12', '01', '02'])) awardBadge('zimowy_wojownik');"));
  assert.ok(STRONA.includes("if (_wMies(['06', '07', '08'])) awardBadge('letnia_forma');"));
  assert.ok(STRONA.includes("if (_mmdd.indexOf('01-01') >= 0) awardBadge('nowy_rok');"));
  const sezonoweNaStronie = [...czytaj('js/odznaki-katalog.js').matchAll(/\{id:'([a-z_]+)',[^}]*cat:'Sezonowe'\}/g)].map((m) => m[1]);   /* blizna-484: jedna lista */
  // baza
  const wBazie = /new\.badge_id !~ '\^\(([a-z_|]+)\)\$' then return new;/.exec(FUNKCJA);
  assert.ok(wBazie, 'lista odznak w strażniku');
  for (const kod of wBazie[1].split('|')) assert.ok(sezonoweNaStronie.includes(kod), 'strażnik pilnuje odznaki, której strona nie ma w kategorii Sezonowe: ' + kod);
  assert.deepEqual(wBazie[1].split('|').sort(), ['letnia_forma', 'nowy_rok', 'swiateczny', 'zimowy_wojownik']);
  assert.ok(FUNKCJA.includes("to_char(l.logged_at at time zone 'Europe/Warsaw', 'MM-DD')"), 'baza: dzień warszawski wpisu');
  assert.ok(FUNKCJA.includes("new.badge_id = 'swiateczny' and exists (select 1 from unnest(v_mmdd) d where d between '12-24' and '12-26')"));
  assert.ok(FUNKCJA.includes("new.badge_id = 'nowy_rok' and '01-01' = any (v_mmdd)"));
  assert.ok(FUNKCJA.includes("new.badge_id = 'letnia_forma' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(06|07|08)$')"));
  assert.ok(FUNKCJA.includes("new.badge_id = 'zimowy_wojownik' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(12|01|02)$')"));
});

test('(2) strażnik pomija po cichu, tylko zapisy z przeglądarki, i nie jest ostrzejszy niż strona', () => {
  assert.match(FUNKCJA, /if current_user not in \('authenticated', 'anon'\) then return new; end if;/, 'skrypty serwisowe (przywrócenie z kopii) przechodzą');
  assert.match(FUNKCJA, /returns trigger\nlanguage plpgsql set search_path = public, pg_temp as \$\$/, 'z uprawnieniami wstawiającego: inaczej current_user to zawsze właściciel funkcji i strażnik nic nie łapie');
  assert.doesNotMatch(FUNKCJA, /raise exception/, 'błąd jednej odznaki wywróciłby całą paczkę razem z uczciwymi');
  assert.match(FUNKCJA, /\n {2}return null;[^\n]*\nend \$\$? ?$|\n {2}return null;/, 'ostatnia droga: pominięcie');
  assert.ok(FUNKCJA.includes("l.training_type not like '\\_\\_badge\\_\\_%'"), 'wpisy techniczne odznak nie są treningami');
  assert.doesNotMatch(FUNKCJA, /is_run_type|distance_km|status/, 'liczy się każdy wpis treningu, jak na stronie (strażnik ostrzejszy niż strona odbierałby uczciwe odznaki)');
  assert.match(MIG, /create trigger achievements_sezonowe before insert on public\.achievements for each row execute function public\.achievements_sezonowe\(\)/);
  // strona zapisuje paczką i pokazuje dymek tylko za to, co faktycznie weszło: dlatego ciche pominięcie nie daje fałszywego dymka ani powiadomienia
  assert.ok(STRONA.includes("{ onConflict: 'athlete_id,badge_id', ignoreDuplicates: true })") && STRONA.includes(".select('badge_id');"));
});

test('(3) migracja nie rusza istniejących odznak ani pozostałych wyzwalaczy; WYCOFANIE zdejmuje tylko strażnika', () => {
  assert.doesNotMatch(MIG, /delete from public\.achievements|update public\.achievements/i, 'nie odbieramy odznak już przyznanych');
  assert.match(MIG, /tgname in \('achievements_chronione', 'achievements_okno'\)\) is distinct from 2 then/);
  assert.match(WYC, /drop trigger if exists achievements_sezonowe on public\.achievements;\n\s*drop function if exists public\.achievements_sezonowe\(\);/);
  assert.doesNotMatch(WYC, /achievements_chronione on|achievements_okno on|cascade/i);
  for (const p of [MIG, WYC]) { assert.match(p, /^begin;$/m); assert.match(p, /^commit;$/m); }
});

test('(4) test na bazie: wycofana transakcja, część stała niezależna od żywych danych, przypadki z 1.12 pomijane z notą zamiast fałszywej czerwieni', () => {
  assert.match(RUNNER, /echo 'begin;'/); assert.match(RUNNER, /echo 'rollback;'; \} > "\$TMP"/); assert.doesNotMatch(TEST_SQL, /^\s*commit;/m);
  assert.match(TEST_SQL, /not exists \(select 1 from public\.training_logs l where l\.athlete_id = a\.id\) order by a\.created_at limit 1;/, 'część stała: konto bez wpisów treningu, treningi dokłada test');
  assert.match(TEST_SQL, /if p is null then insert into _os_noty values \('P pominięty/); assert.match(TEST_SQL, /elsif n > 0 then insert into _os_noty values \('O pominięty/);
  const warunki = TEST_SQL.split('\n').filter((l) => /then raise exception 'FAIL [SPO]/.test(l));
  assert.ok(warunki.length >= 14, 'asercji: ' + warunki.length);
  for (const l of warunki) assert.ok(!/<>/.test(l.split('then raise')[0]), 'porównanie „<>” gubi NULL: ' + l.trim().slice(0, 90));
  for (const p of [MIG, WYC, TEST_SQL]) { assert.doesNotMatch(p, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i); assert.doesNotMatch(p, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); }
});
