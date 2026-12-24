/* BLIZNA 650 (24.12.2026, Privacy Shield): delete_my_account konta nie kasuje, tylko je anonimizuje, więc kaskady kluczy obcych do athletes
   i auth.users nigdy się nie odpalają. Tabele społeczności (wpisy, komentarze, brawa, blokady, zgłoszenia, prośby o trenera, moderatorzy,
   dziennik zdjęć, zgłoszenia testera Czesława) liczyły na kaskadę i po „usunięciu” konta zostawały w bazie razem ze zdjęciami wpisów.
   Migracja 20261290 dopisuje jedenaście linii DELETE. Test pilnuje kształtu migracji i wycofania, zgodności trzech kopii listy linii
   (migracja, wycofanie, test po skutku), tego, że test po skutku zawsze kończy się rollback, oraz że bez tej migracji bramka prywatności
   widzi dokładnie te jedenaście tabel. Test po skutku bez produkcji: bash tools/usuwanie-spolecznosc-test.sh lokalnie. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bramka = require('../tools/bramka-prywatnosc.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const bezKomentarzy = (s) => s.replace(/--[^\n]*/g, '');
const MIG = 'supabase/migrations/20261290_usuwanie_konta_spolecznosc.sql';
const WYC = 'supabase/migrations/20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql';
const TEST_SQL = 'tools/usuwanie-spolecznosc-test.sql';
const TEST_SH = 'tools/usuwanie-spolecznosc-test.sh';
const ATRAPA = 'tools/usuwanie-spolecznosc-atrapa.sql';
const KOTWICA = 'UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;';
const TABELE = ['komentarze_zgloszenia', 'zgloszenia', 'wpisy_komentarze', 'wpisy', 'spolecznosc_brawa', 'blokady', 'prosby_trenera', 'moderatorzy',
  'wpisy_zdjecia_log', 'czeslaw_zgloszenia', 'czeslaw_testerzy'];
const linie = (sql) => [...sql.matchAll(/DELETE FROM public\.\w+ +WHERE [^;\n']+;/g)].map((m) => m[0]);
const ile = (s, wzor) => s.split(wzor).length - 1;

test('650: migracja wstawia jedenaście linii, każdą po właściwym kluczu', () => {
  const sql = czytaj(MIG), wstawiane = [...new Set(linie(sql))];
  assert.deepEqual(wstawiane.map((l) => /public\.(\w+)/.exec(l)[1]), TABELE, 'tabele i ich kolejność: zgłoszenia przed treścią, komentarze przed wpisami');
  for (const l of wstawiane) {
    const t = /public\.(\w+)/.exec(l)[1], poKoncie = t.startsWith('czeslaw_');
    assert.ok(poKoncie ? /= v_uid;$/.test(l) && !/v_athlete_id/.test(l) : /v_athlete_id/.test(l) && !/v_uid/.test(l),
      t + ': tabele Czesława mają konto (auth.users.id), pozostałe athletes.id; pomyłka klucza nie kasuje niczego albo kasuje cudze');
  }
  assert.match(wstawiane.find((l) => l.includes('spolecznosc_brawa')), /kto = v_athlete_id OR komu = v_athlete_id/, 'brawa dane i otrzymane');
  assert.match(wstawiane.find((l) => l.includes('blokady')), /blokujacy_id = v_athlete_id OR zablokowany_id = v_athlete_id/, 'blokady z obu stron');
});

test('650: migracja to jedna transakcja ze strażnikami, a komunikat stoi po commit', () => {
  const sql = czytaj(MIG), kod = bezKomentarzy(sql);
  assert.equal(ile(kod, '\nbegin;\n') + (kod.startsWith('begin;') ? 1 : 0), 1, 'jedno begin');
  assert.equal(ile(kod, '\ncommit;\n'), 1, 'jedno commit');
  assert.ok(kod.indexOf('commit;') < kod.indexOf("select 'ZASTOSOWANO 20261290"), 'komunikat po commit');
  assert.match(kod, /set local lock_timeout = '5s';/);
  assert.equal(ile(kod, "'" + KOTWICA + "'"), 1, 'kotwica client_errors zapisana raz');
  assert.match(kod, /if ile is distinct from 1 then\s+raise exception '20261290: delete_my_account ma inną treść niż znana/, 'kotwica nie dokładnie raz = odmowa');
  assert.match(kod, /if position\('DELETE FROM public\.wpisy ' in def\) = 0 then/, 'ponowne uruchomienie nic nie zmienia');
  for (const t of TABELE) assert.ok(kod.includes("'" + t + "'"), 'strażnik istnienia tabeli ' + t);
  assert.match(kod, /to_regclass\('public\.' \|\| t\) is null/, 'brak tabeli = odmowa');
  assert.match(kod, /proconfig is distinct from array\['search_path=pg_catalog, public'\]/, 'security definer i search_path sprawdzone po zmianie');
  assert.doesNotMatch(kod, /drop\s+function|grant\s|revoke\s|alter\s+function/i, 'uprawnień i właściciela migracja nie rusza');
  assert.doesNotMatch(sql, /db push/, 'bez db push');
});

test('650: wycofanie zdejmuje dokładnie wstawiony blok, a test po skutku zna te same linie', () => {
  const mig = linie(czytaj(MIG)), wstawiane = [...new Set(mig)];
  assert.equal(mig.length, wstawiane.length * 2, 'każda linia w migracji dwa razy: wstawienie i sprawdzenie po zmianie');
  assert.deepEqual(linie(czytaj(WYC)), wstawiane, 'wycofanie');
  assert.deepEqual(linie(czytaj(TEST_SQL)), wstawiane, 'test po skutku');
  const wyc = bezKomentarzy(czytaj(WYC));
  assert.match(wyc, /if ile is distinct from 1 then\s+raise exception 'wycofanie 20261290: w delete_my_account nie ma dokładnie jednego bloku społeczności/, 'drugie wycofanie odmawia');
  assert.match(wyc, /execute replace\(def, blok, ''\);/);
});

test('650: zrzut funkcji z bazy ma kotwicę dokładnie raz i anonimizuje wiersz athletes zamiast go usuwać', () => {
  const f = czytaj('supabase/schema/funkcje/delete_my_account.sql');
  assert.equal(ile(f, KOTWICA), 1, 'kotwica client_errors');
  assert.match(f, /UPDATE public\.athletes SET\s+full_name = 'Usunięty użytkownik'/, 'wiersz athletes zostaje');
  assert.doesNotMatch(f, /DELETE FROM public\.athletes\b|DELETE FROM auth\.users\b/, 'ani athletes, ani auth.users nie są kasowane: kaskady nie działają');
});

test('650: test po skutku zawsze się wycofuje, a tryb lokalny nie przyjmie bazy Supabase', () => {
  const sh = czytaj(TEST_SH), sql = czytaj(TEST_SQL), atrapa = czytaj(ATRAPA);
  assert.match(sh, /skladaj\(\) \{\n  echo 'begin;'/, 'każdy przebieg zaczyna transakcję');
  assert.match(sh, /\n  echo 'rollback;'\n\}/, 'i kończy rollback');
  for (const [n, s] of [['sh', sh], ['sql', sql], ['atrapa', atrapa]]) assert.doesNotMatch(bezKomentarzy(s).replace(/#.*$/gm, ''), /(^|\n)\s*commit\s*;/i, n + ': żadnego commit');
  assert.doesNotMatch(sh.replace(/^#.*$/gm, ''), /\|\s*grep -q/, 'bez „| grep -q” pod pipefail');
  assert.doesNotMatch(sh, /db push/);
  assert.match(sh, /\*supabase\.co\*\|\*supabase\.com\*\|\*pooler\*\) echo "BM_PG_LOKALNA wskazuje bazę Supabase/, 'tryb lokalnie odmawia adresu Supabase');
  assert.match(sql, /raise exception 'TESTY USUWANIE SPOLECZNOSC ZIELONE/, 'zielony wynik też jest wyjątkiem, więc nic się nie zapisuje');
  assert.match(sql, /'S9 zdjęcie wpisu A stoi w kolejce kasowania plików'/, 'plik zdjęcia idzie do kolejki przez wyzwalacz wpisu');
  assert.match(sql, /'S15 wpis B, jego komentarz i zdjęcie nietknięte'/, 'cudze dane zostają');
  assert.doesNotMatch(atrapa + sql, /@(?!atrapa\.invalid|deleted\.invalid)[\w-]+\.\w+/, 'bez prawdziwych adresów e-mail');
});

test('650: funkcja delete-account liczy na wyzwalacz wpisu, który działa dopiero po tej migracji', () => {
  const ef = czytaj('supabase/functions/delete-account/index.ts');
  assert.match(ef, /wpisy-zdjecia/, 'funkcja dopisuje do kolejki tylko pliki bez wpisu');
  assert.match(czytaj('supabase/migrations/20261254_wpisy_zdjecia_baza.sql'), /create trigger wpisy_zdjecie_do_kolejki after delete or update of zdjecie_sciezka on public\.wpisy/,
    'plik zdjęcia wpisu kasuje wyzwalacz przy usunięciu wiersza wpisu');
});

test('650: bez migracji 20261290 bramka prywatności widzi dokładnie te jedenaście tabel, z nią żadnej', () => {
  const prawda = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8'), wszystkie = bramka.listaMigracji();
  const bez = bramka.sprawdzUsuwanie(prawda, wszystkie.filter((n) => !n.startsWith('20261290'))).bledy.map((b) => /^(\w+) /.exec(b)[1]).sort();
  assert.deepEqual(bez, [...TABELE].sort());
  assert.deepEqual(bramka.sprawdzUsuwanie(prawda, wszystkie).bledy, []);
});
