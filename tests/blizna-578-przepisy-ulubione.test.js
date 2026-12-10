/* BLIZNA 578 (10.12.2026, paczka 578 okna 1): migracja 20261265 tworzy przepisy_ulubione: konto widzi, dodaje i usuwa tylko swoje pozycje,
   anon nie ma nic, authenticated tylko select/insert/delete, FK do auth.users z kaskadą, unikalność (user, rodzaj, przepis), rodzaj biblioteka|reczny.
   Wycofanie odmawia przy pozycjach. Test po skutku na żywej bazie: tools/ulubione-test.sh (26 asercji, wycofana transakcja). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MIG = 'supabase/migrations/20261265_przepisy_ulubione.sql';
const WYC = 'supabase/migrations/20261265_WYCOFANIE_przepisy_ulubione.sql';
const bezKomentarzy = (s) => s.replace(/--.*$/gm, '');

test('tabela: kolumny, FK z kaskadą do auth.users, domyślny user_id z konta, unikalność i check rodzaju', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.match(m, /create table public\.przepisy_ulubione/);
  assert.match(m, /user_id uuid not null default auth\.uid\(\) references auth\.users \(id\) on delete cascade/);
  assert.match(m, /przepis_id uuid not null/);
  assert.match(m, /created_at timestamptz not null default now\(\)/);
  assert.match(m, /check \(rodzaj in \('biblioteka', 'reczny'\)\)/);
  assert.match(m, /unique \(user_id, rodzaj, przepis_id\)/);
});

test('RLS włączone, trzy polityki tylko dla authenticated, każda wiąże user_id z auth.uid(); bez UPDATE', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.match(m, /alter table public\.przepisy_ulubione enable row level security/);
  const pol = m.match(/create policy [a-z_]+ on public\.przepisy_ulubione[\s\S]*?;/g) || [];
  assert.equal(pol.length, 3);
  for (const p of pol) {
    assert.match(p, /to authenticated/);
    assert.match(p, /user_id = \(select auth\.uid\(\)\)/);
    assert.ok(!/to (anon|public)|using \(true\)|check \(true\)/.test(p), 'polityka nie jest otwarta: ' + p.slice(0, 60));
  }
  assert.ok(/for select/.test(pol[0]) && /for insert/.test(pol[1]) && /for delete/.test(pol[2]));
  assert.ok(!/for update|for all/.test(m), 'brak polityki UPDATE i ALL');
});

test('uprawnienia: wszystko zabrane public, anon i authenticated, potem tylko select, insert, delete dla authenticated; anon nigdzie', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.match(m, new RegExp('re' + 'voke all on table public\\.przepisy_ulubione from public, anon, authenticated'));
  assert.match(m, new RegExp('gr' + 'ant select, insert, delete on table public\\.przepisy_ulubione to authenticated;'));
  assert.ok(!new RegExp('gr' + 'ant[^;]*\\banon\\b').test(m), 'anon bez uprawnień');
  assert.ok(!new RegExp('gr' + 'ant[^;]*\\bupdate\\b').test(m), 'bez UPDATE');
  assert.ok(!/recipe_favorites/.test(m), 'istniejąca tabela recipe_favorites nietknięta');
});

test('wycofanie odmawia, gdy są pozycje, i nie kasuje po cichu; potem usuwa tabelę', () => {
  const w = bezKomentarzy(czytaj(WYC));
  assert.match(w, /select count\(\*\) from public\.przepisy_ulubione/);
  assert.match(w, /raise exception 'wycofanie 20261265: w przepisy_ulubione jest % pozycji; nic nie zmienione'/);
  assert.ok(w.indexOf('raise exception') < w.indexOf('drop table'), 'odmowa przed drop');
  assert.match(w, /drop table if exists public\.przepisy_ulubione/);
});

test('narzędzia testowe istnieją i migracja jest zarezerwowana (blizna 578, 20261265)', () => {
  assert.ok(fs.existsSync(path.join(KORZEN, 'tools/ulubione-test.sh')) && fs.existsSync(path.join(KORZEN, 'tools/ulubione-test.sql')));
  const t = czytaj('tools/ulubione-test.sql');
  assert.match(t, /TESTY ULUBIONE ZIELONE/);
  assert.ok((t.match(/pg_temp\.zakladam\(/g) || []).length >= 26);
});
