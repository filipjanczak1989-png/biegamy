// Blizna #453 (1.12.2026) — kształt trasy w kaflu „Społeczność” w Dziś (MAPKI, T4c).
//
//   Kształt trasy potrafi zdradzić okolicę domu, więc do innych ludzi wychodzi wyłącznie wersja publiczna (sam bieg, z uciętym początkiem
//   i końcem) i wyłącznie wtedy, gdy autor ma profil publiczny ORAZ sam włączył zgodę (athletes.trasy_publiczne, blizna-445).
//   Migracja 20261240 dokłada do spolecznosc_dzis() pole „ksztalt” przy każdym z dwóch biegów kafla; w każdym innym przypadku null.
//   Zachowanie na bazie sprawdza tools/spolecznosc-dzis-ksztalt-test.sh (wycofana transakcja); ten test pilnuje kształtu samej migracji.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261240_spolecznosc_dzis_ksztalt.sql'), WYC = czytaj('supabase/migrations/20261240_WYCOFANIE_spolecznosc_dzis_ksztalt.sql');
const POPRZEDNIA = czytaj('supabase/migrations/20261237_spolecznosc_dzis_awatar_odznaki.sql'), TEST_SQL = czytaj('tools/spolecznosc-dzis-ksztalt-test.sql'), RUNNER = czytaj('tools/spolecznosc-dzis-ksztalt-test.sh');
const cialo = (p) => { const a = p.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()'), b = p.indexOf('$function$', p.indexOf('AS $function$', a) + 13); assert.ok(a >= 0 && b > a, 'tekst funkcji'); return p.slice(a, b + 10); };

test('(1) kształt wychodzi tylko w wersji publicznej, tylko dla tego biegu i tylko przy zgodzie oraz profilu publicznym', () => {
  const f = cialo(MIG);
  assert.equal(f.split("'ksztalt'").length - 1, 1, 'jedno pole ksztalt');
  assert.match(f, /'ksztalt', \(select t\.ksztalt_pub from public\.trasy t join public\.athletes az on az\.id = t\.athlete_id\n\s*where t\.log_id = s\.log_id and t\.athlete_id = s\.athlete_id and az\.is_public is true and az\.trasy_publiczne is true\),/);
  assert.equal(f.split('ksztalt_pub').length - 1, 1); assert.doesNotMatch(f, /t\.ksztalt\b(?!_pub)/, 'pełny kształt nie wychodzi tą funkcją');
  assert.match(f, /select l\.id as log_id, l\.athlete_id, l\.training_type, l\.distance_km, l\.logged_at/);
  assert.match(f, /select distinct on \(x\.athlete_id\) x\.log_id, x\.athlete_id,/, 'kształt idzie za biegiem wybranym do kafla');
  assert.match(f, /where a\.is_public is true\n\s*and a\.user_id is distinct from auth\.uid\(\)/, 'lista osób dalej tylko z profili publicznych');
  assert.match(f, /STABLE SECURITY DEFINER\n SET search_path TO ''/);
});

test('(2) poza polem ksztalt funkcja jest tą samą funkcją co przed migracją; WYCOFANIE przywraca tekst co do znaku', () => {
  const stara = cialo(WYC), nowa = cialo(MIG);
  assert.equal(stara, cialo(POPRZEDNIA), 'WYCOFANIE = tekst z poprzedniej migracji (20261237)');
  const bez = nowa
    .replace("select l.id as log_id, l.athlete_id,", 'select l.athlete_id,')
    .replace('select b.log_id, b.athlete_id,', 'select b.athlete_id,').replace('distinct on (x.athlete_id) x.log_id, x.athlete_id,', 'distinct on (x.athlete_id) x.athlete_id,')
    .replace(/\n\s*'ksztalt', \(select t\.ksztalt_pub[^\n]*\n[^\n]*trasy_publiczne is true\),/, '');
  assert.equal(bez, stara, 'migracja zmienia tylko trzy miejsca: identyfikator biegu w dwóch podzapytaniach i nowe pole');
});

test('(3) strażnik wersji i asercje: nieznana wersja funkcji = wyjątek; anon dalej bez dostępu; jedna transakcja', () => {
  const skroty = (p) => [...p.matchAll(/'([0-9a-f]{32})'/g)].map((m) => m[1]);
  const [m, w] = [skroty(MIG), skroty(WYC)];
  assert.equal(new Set(m).size, 2); assert.deepEqual([...new Set(m)].sort(), [...new Set(w)].sort(), 'migracja i wycofanie znają te same dwie wersje');
  assert.match(MIG, /not in \('[0-9a-f]{32}', '[0-9a-f]{32}'\) then\n\s*raise exception '20261240: spolecznosc_dzis\(\) w nieznanej wersji/);
  assert.match(MIG, /brak kolumny zgody athletes\.trasy_publiczne \(najpierw 20261238\)/);
  for (const p of [MIG, WYC]) {
    assert.match(p, /^begin;$/m); assert.match(p, /^commit;$/m);
    assert.match(p, /if has_function_privilege\('anon', 'public\.spolecznosc_dzis\(\)', 'EXECUTE'\) then raise exception/);
    assert.match(p, /is distinct from '[0-9a-f]{32}' then\n\s*raise exception 'spolecznosc_dzis\(\): po zmianie inny tekst niż oczekiwany/);
  }
});

test('(4) test na bazie: transakcja zawsze wycofana, porównania przez „is distinct from”, bez danych osób', () => {
  assert.match(RUNNER, /echo 'begin;'/); assert.match(RUNNER, /echo 'rollback;'; \} > "\$TMP"/); assert.doesNotMatch(TEST_SQL, /^\s*commit;/m);
  const warunki = TEST_SQL.split('\n').filter((l) => /then raise exception 'FAIL K/.test(l));
  assert.ok(warunki.length >= 12, 'asercji: ' + warunki.length);
  for (const l of warunki) assert.ok(!/<>/.test(l.split('then raise')[0]), 'porównanie „<>” gubi NULL: ' + l.trim().slice(0, 90));
  for (const p of [MIG, WYC, TEST_SQL]) { assert.doesNotMatch(p, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i); assert.doesNotMatch(p, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); }
});

test('(5) stary test kafla nie zależy od żywych odznak i przechodzi na obu wersjach funkcji (FAIL 8a z 1.12.2026)', () => {
  const stary = czytaj('tools/spolecznosc-dzis-test.sql'), runner = czytaj('tools/spolecznosc-dzis-test.sh');
  const usun = "delete from public.achievements where athlete_id = any (ids) and earned_at > now() - interval '8 days';";
  assert.equal(stary.split(usun).length - 1, 1, 'prawdziwe odznaki kont testowych odsunięte na czas testu');
  assert.ok(stary.indexOf(usun) < stary.indexOf("insert into public.achievements (athlete_id, badge_id, earned_at) values"), 'przed wstawieniem odznak testowych');
  assert.doesNotMatch(stary, /^\s*commit;/m, 'usunięcie tylko w wycofywanej transakcji');
  const skroty = [...MIG.matchAll(/'([0-9a-f]{32})'/g)].map((m) => m[1]).filter((x, i, a) => a.indexOf(x) === i).sort();
  const wTescie = /if md5\(pg_get_functiondef\(p\)\) not in \('([0-9a-f]{32})', '([0-9a-f]{32})', '([0-9a-f]{32})'\) then/.exec(stary);
  assert.ok(wTescie, 'stary test zna trzy wersje'); assert.deepEqual([wTescie[1], wTescie[2]].sort(), skroty, 'dwie pierwsze to te same wersje co migracja 20261240');
  /* blizna-482: trzecia to wersja po 20261248 (kafel woła spolecznosc_imie) */
  assert.ok(czytaj('supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql').includes("'" + wTescie[3] + "'"), 'trzecia wersja pochodzi z migracji 20261248');
  assert.match(stary, /jsonb_object_keys\(r1->'biegi'->0\) k where k <> 'ksztalt'\)/, 'nowe pole nie psuje sprawdzenia dawnych pól biegu');
  assert.match(runner, /SD_Z_KSZTALT:-0\}" = "1" \]; then wytnij supabase\/migrations\/20261240_spolecznosc_dzis_ksztalt\.sql; fi/);
});
