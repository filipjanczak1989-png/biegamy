// Blizna #502 (4.12.2026) — migracja 20261249: athletes.okladka_scena (wybrana scena okładki profilu) i widok public_athletes.
// Bazę po skutku sprawdza tools/okladka-scena-test.sh (transakcja wycofana, uruchamiana ręcznie na połączonej bazie); tu pilnujemy treści migracji, wycofania,
// zgodności nazw scen z katalogiem js/sceny-katalog.js z ograniczeniem formatu oraz tego, że odczyt stanu bazy nie trafił do repo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const MIG = czytaj('supabase/migrations/20261249_athletes_okladka_scena.sql'), WYC = czytaj('supabase/migrations/20261249_WYCOFANIE_athletes_okladka_scena.sql');
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const FORMAT = /^(zima|wiosna|lato|jesien)-[a-z0-9-]+$/;

test('(1) kolumna: text bez NOT NULL i bez domyślnej, ograniczenie formatu ^(zima|wiosna|lato|jesien)-[a-z0-9-]+$ i do 40 znaków; NULL dozwolony', () => {
  const k = kod(MIG);
  assert.match(k, /alter table public\.athletes add column if not exists okladka_scena text;/);
  assert.doesNotMatch(k, /okladka_scena text (not null|default)/i);
  assert.match(k, /add constraint athletes_okladka_scena_format\s+check \(okladka_scena is null or \(char_length\(okladka_scena\) <= 40 and okladka_scena ~ '\^\(zima\|wiosna\|lato\|jesien\)-\[a-z0-9-\]\+\$'\)\);/);
  assert.match(k, /if not exists \(select 1 from pg_constraint where conrelid = 'public\.athletes'::regclass and conname = 'athletes_okladka_scena_format'\)/, 'ponowne uruchomienie nie dubluje ograniczenia');
  assert.match(k, /istniejąca kolumna ma inny kształt/, 'stan częściowy = wyjątek');
});

test('(2) uprawnienia: zalogowany czyta kolumnę, anon nic; polityki zmiany bez zmian (jedna athletes_update_own); brak wyzwalacza UPDATE bez listy kolumn', () => {
  const k = kod(MIG);
  assert.match(k, /revoke all \(okladka_scena\) on table public\.athletes from public, anon;/); assert.match(k, /grant select \(okladka_scena\) on table public\.athletes to authenticated;/);
  assert.doesNotMatch(k, /(?:create|alter|drop)\s+policy/i, 'migracja nie ruszą polityk');
  assert.match(k, /pg_policies where schemaname = 'public' and tablename = 'athletes' and cmd = 'UPDATE'\) is distinct from 1/);
  assert.match(k, /g\.tgattr::text = ''/, 'asercja wyzwalaczy UPDATE bez listy kolumn');
});

test('(3) widok public_athletes: dokładnie 17 starych kolumn w starej kolejności, okladka_scena na końcu (18.), security_invoker=off, filtr is_public; anon bez nowej kolumny; kształt sprawdzany przed zmianą', () => {
  const k = kod(MIG), stare = 'id,full_name,avatar_url,goal,race_goals,pb_marathon,pb_half,pb_10k,pb_5k,target_date,pb_marathon_year,pb_half_year,pb_10k_year,pb_5k_year,created_at,city,hr_public';
  assert.ok(k.includes("'" + stare + "'"), 'kontrola obecnego kształtu widoku');
  const v = k.slice(k.indexOf('create or replace view public.public_athletes'), k.indexOf('-- ── asercje'));
  assert.match(v, /with \(security_invoker = off\) as/); assert.match(v, /from public\.athletes\s+where is_public = true;/);
  assert.equal(v.replace(/\s+/g, ' ').match(/select (.*) from public\.athletes/)[1].split(',').map((s) => s.trim()).join(','), stare + ',okladka_scena');
  assert.doesNotMatch(k, /(?:grant|revoke)[^;]*public_athletes/i, 'uprawnienia widoku zostają bez zmian po CREATE OR REPLACE (9 kolumn po imieniu dla niezalogowanych)');
  assert.match(k, /anon widzi scenę w widoku/); assert.match(k, /widok nie ma 18 kolumn/);
});

test('(4) wycofanie: widok zostaje z 18 kolumnami, okladka_scena w nim martwa (null::text), BEZ ruszania uprawnień (żadnego grantu ani revoke, żadnego DROP VIEW), potem drop ograniczenia i kolumny; asercje końcowe; komendy w nagłówkach', () => {
  const w = kod(WYC);
  assert.doesNotMatch(w, /\b(grant|revoke)\b/i, 'wycofanie nie zmienia uprawnień');
  assert.doesNotMatch(w, /drop view|create view|cascade/i, 'wycofanie nie przebudowuje widoku strukturalnie');
  assert.match(w, /create or replace view public\.public_athletes\s+with \(security_invoker = off\) as/);
  const v = w.slice(w.indexOf('create or replace view public.public_athletes'), w.indexOf('alter table public.athletes drop constraint'));
  assert.equal(v.replace(/\s+/g, ' ').match(/select (.*) from public\.athletes/)[1].split(',').map((s) => s.trim()).join(','), 'id,full_name,avatar_url,goal,race_goals,pb_marathon,pb_half,pb_10k,pb_5k,target_date,pb_marathon_year,pb_half_year,pb_10k_year,pb_5k_year,created_at,city,hr_public,null::text as okladka_scena');
  assert.ok(w.indexOf('null::text as okladka_scena') < w.indexOf('drop column if exists okladka_scena'), 'najpierw widok traci zależność, potem kolumna');
  assert.match(w, /alter table public\.athletes drop constraint if exists athletes_okladka_scena_format;/);
  assert.match(w, /table_name = 'public_athletes'\) <> 18 then raise exception 'wycofanie okladka_scena: widok nie ma 18 kolumn'/); assert.match(w, /anon stracił kolumnę/); assert.match(w, /anon ma SELECT na całym widoku/); assert.match(w, /anon widzi nową kolumnę widoku/);
  assert.match(WYC, /ŚWIADOMY KOMPROMIS/); assert.match(WYC, /czyszczenie widoku do 17 kolumn|Wyczyszczenie widoku do 17 kolumn/i);
  assert.ok(MIG.includes('; echo "kod: $?"') && WYC.includes('; echo "kod: $?"') && MIG.includes('20261249_WYCOFANIE_athletes_okladka_scena.sql'), 'komendy uruchomienia i wycofania w nagłówkach');
});

test('(5) każda nazwa sceny z katalogu js/sceny-katalog.js mieści się w ograniczeniu formatu i ma plik w assets/ui/sceny (CHECK nie odrzuci żadnej sceny, którą front zapisze)', () => {
  const t = czytaj('js/sceny-katalog.js'), blok = t.slice(t.indexOf('var SCENY = {'), t.indexOf('};', t.indexOf('var SCENY = {')));
  const nazwy = [...blok.matchAll(/'((?:zima|wiosna|lato|jesien)-[a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.ok(nazwy.length >= 60, 'nazw w katalogu: ' + nazwy.length);
  for (const n of nazwy) { assert.match(n, FORMAT, n); assert.ok(n.length <= 40, n + ' dłuższa niż 40'); assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ui/sceny', n + '.webp')), 'brak pliku sceny ' + n); }
  assert.equal(new Set(nazwy).size, nazwy.length, 'duplikat w katalogu');
});

test('(6) test bazy i runner: 27 asercji, wariant z migracją i z wycofaniem (czerwony na FAIL 0); odczyt stanu bazy NIE jest w repo', () => {
  const s = czytaj('tools/okladka-scena-test.sql'), r = czytaj('tools/okladka-scena-test.sh');
  assert.match(s, /TESTY OKLADKI PROFILU ZIELONE: 27 asercji/); for (let i = 1; i <= 27; i++) assert.ok(s.includes('FAIL S' + i + ':'), 'asercja S' + i);
  assert.match(r, /OS_Z_MIGRACJA/); assert.match(r, /OS_Z_WYCOFANIEM/); assert.match(r, /echo 'rollback;'/);
  assert.ok(!fs.existsSync(path.join(KORZEN, 'tools/odczyt-stanu-bazy.sql')) && !fs.existsSync(path.join(KORZEN, 'odczyt-stanu-bazy.sql')), 'odczyt stanu bazy zostaje poza repo (Downloads)');
  assert.doesNotMatch(MIG + WYC + s, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'bez UUID i e-maili w repo');
});
