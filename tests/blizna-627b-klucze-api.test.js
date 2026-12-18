/* BLIZNA 627b (3) (decyzja Filipa 17.12.2026, pkt 5): stare klucze API intervals.icu działają do końca 30.12.2026. Od 31.12.2026 00:00 czasu
   warszawskiego (KONIEC_KLUCZY_API w supabase/functions/_shared/intervals-zapytanie.mjs) funkcje nie składają nagłówka Basic, a migracja
   20261284 kasuje zapisane klucze i odmawia przed tą chwilą. Ta sama granica w kodzie, w migracji, w jej teście i w treści powiadomienia.
   Zegar w teście stały (bez bomby dat). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MOD = 'supabase/functions/_shared/intervals-zapytanie.mjs';
const MIG = 'supabase/migrations/20261284_intervals_klucze_api_kasacja.sql';
const WYC = 'supabase/migrations/20261284_WYCOFANIE_intervals_klucze_api_kasacja.sql';
const TSH = 'tools/klucze-api-test.sh';
const GRANICA = Date.parse('2026-12-30T23:00:00Z');   /* 31.12.2026 00:00 w Warszawie (czas zimowy, UTC+1) */
const sqlChwila = (s) => Date.parse(s.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00'));

let M = null;
test.before(async () => { M = await import(pathToFileURL(path.join(KORZEN, MOD)).href); });

test('(1) granica w kodzie: 31.12.2026 00:00 czasu warszawskiego; Basic do ostatniej milisekundy 30.12, potem null; OAuth zawsze', () => {
  assert.equal(M.KONIEC_KLUCZY_API, GRANICA);
  const klucz = { access_token: null, api_key: 'k' }, oba = { access_token: 'tok', api_key: 'k' };
  const BASIC = 'Basic ' + Buffer.from('API_KEY:k').toString('base64');
  assert.equal(M.naglowekIntervals(klucz, GRANICA - 1), BASIC);
  assert.equal(M.naglowekIntervals(klucz, GRANICA), null);
  assert.equal(M.naglowekIntervals(klucz, GRANICA + 86400000 * 400), null);
  for (const t of [GRANICA - 86400000, GRANICA - 1, GRANICA, GRANICA + 1]) assert.equal(M.naglowekIntervals(oba, t), 'Bearer tok');
  assert.match(czytaj(MOD), /function naglowekIntervals\(cred, teraz = Date\.now\(\)\) \{/, 'bez drugiego argumentu liczy się prawdziwa chwila');
});

test('(2) migracja 20261284: strażnik daty = ta sama chwila; test podaje chwilę przed i po granicy tym samym ustawieniem co migracja', () => {
  const m = czytaj(MIG), t = czytaj(TSH);
  const straz = m.match(/if teraz < timestamptz '([^']+)' then/);
  assert.ok(straz, 'strażnik daty w migracji'); assert.equal(sqlChwila(straz[1]), GRANICA);
  assert.match(m, /teraz timestamptz := coalesce\(nullif\(current_setting\('biegamy\.teraz_627b', true\), ''\)::timestamptz, now\(\)\);/);
  assert.match(t, /chwila\(\) \{ echo "select set_config\('biegamy\.teraz_627b', '\$1', true\);"; \}/, 'ustawienie tylko w transakcji testu (trzeci argument true)');
  const przed = t.match(/przed_data\) [^\n]*chwila '([^']+)'/), po = t.match(/po_dacie\) [^\n]*chwila '([^']+)'/);
  assert.ok(przed && po);
  assert.equal(sqlChwila(przed[1]), GRANICA - 1000); assert.equal(sqlChwila(po[1]), GRANICA + 1000);
  const odmowa = m.match(/raise exception '(20261284: klucze API działają do końca 30\.12\.2026; migracja od 31\.12\.2026 00:00 czasu warszawskiego)/);
  assert.ok(odmowa, 'komunikat odmowy');
  assert.ok(t.includes("przed_data) echo '" + odmowa[1] + "'"), 'test czeka na ten sam komunikat odmowy');
});

test('(3) powiadomienie i komentarze mówią o tej samej dacie', () => {
  assert.match(M.TRESC_KLUCZ_API || czytaj(MOD).match(/const TRESC_KLUCZ_API = "([^"]+)"/)[1], /przestanie działać 31\.12\.2026/);
  const kom = czytaj(MOD);
  assert.match(kom, /Stary klucz API \(Basic\) działa do końca 30\.12\.2026/);
  assert.match(kom, /const KONIEC_KLUCZY_API = Date\.parse\("2026-12-31T00:00:00\+01:00"\);/);
  assert.match(czytaj(MIG), /^-- Ręcznie, 31\.12\.2026 albo później: supabase db query --linked --workdir ~\/\.cache\/sb-audit -f "C:\/Users\/ja\/biegamy-627b\/supabase\/migrations\/20261284_intervals_klucze_api_kasacja\.sql"$/m);
});

test('(4) kasacja: konto tylko z kluczem rozłączone jak rozlacz() (te same pola), konto z OAuth traci tylko klucz; treningi, wellness i kopia szczegółów zostają', () => {
  const m = czytaj(MIG);
  assert.match(m, /select coalesce\(array_agg\(c\.athlete_id\), '\{\}'::uuid\[\]\) into tylko from public\.intervals_credentials c where c\.api_key is not null and c\.access_token is null;/);
  const set = m.match(/update public\.athletes a set ([^;]*?)\s+where a\.id = any \(tylko\);/);
  assert.ok(set, 'zerowanie pól konta');
  const pola = {};
  for (const kaw of set[1].split(',').map((s) => s.trim())) { const p = /^([a-z_]+) = (null|false)$/.exec(kaw); assert.ok(p, kaw); pola[p[1]] = p[2] === 'null' ? null : false; }
  assert.deepEqual(pola, { ...M.POLA_ROZLACZENIA }, 'te same pola i wartości co rozlacz()');
  assert.match(m, /delete from public\.intervals_status s where s\.athlete_id = any \(tylko\);/);
  assert.match(m, /delete from public\.intervals_credentials c where c\.athlete_id = any \(tylko\);/);
  assert.match(m, /update public\.intervals_credentials c set api_key = null where c\.api_key is not null;/);
  assert.doesNotMatch(m.replace(/--[^\n]*/g, ''), /training_logs|public\.wellness|intervals_activities/, 'dane osoby zostają');
  const w = czytaj(WYC).replace(/--[^\n]*/g, '');
  assert.doesNotMatch(w, /\b(insert|update|delete|alter|drop|create)\b/i, 'wycofanie niczego nie zmienia');
  assert.match(w, /^select 'WYCOFANIE 20261284: /m);
});
