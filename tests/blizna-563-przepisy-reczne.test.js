// Blizna #563 (9.12.2026) — Jedzenie, przepisy ręczne (migracja 20261261). Skutki w bazie: tools/przepisy-reczne-test.sh (wycofana transakcja).
// Tu: kształt plików, którego test bazy nie widzi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const MIG = 'supabase/migrations/20261261_przepisy_reczne.sql';
const WYC = 'supabase/migrations/20261261_WYCOFANIE_przepisy_reczne.sql';

test('tabela: RLS włączone, anon bez uprawnień, cztery polityki tylko dla authenticated', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('alter table public.przepisy_reczne enable row level security;'));
  assert.ok(m.includes('re' + 'voke all on table public.przepisy_reczne from public, anon;'));
  assert.doesNotMatch(m, new RegExp('gr' + 'ant [^;]*to [^;]*anon'));
  assert.equal((m.match(/create policy przepisy_\w+ on public\.przepisy_reczne for (select|insert|update|delete) to authenticated/g) || []).length, 4);
});

test('pisanie tylko przez moderatora, czytanie opublikowanych dla zalogowanych', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('using (opublikowany or public.przepisy_czy_moderator());'));
  assert.ok(m.includes('with check (public.przepisy_czy_moderator());'));
  assert.doesNotMatch(m, /using \(true\)|with check \(true\)/);
});

test('bez pól kalorii i makro w pierwszej wersji', () => {
  const m = kod(czytaj(MIG));
  const tabela = m.slice(m.indexOf('create table public.przepisy_reczne'), m.indexOf('create index'));
  assert.doesNotMatch(tabela, /kcal|bialko|makro|_g\b/i);
});

test('limity i wzorzec ścieżki zdjęcia zgodny z kubełkiem z 20261262', () => {
  const m = kod(czytaj(MIG));
  const wzorzec = "'^[a-z0-9][a-z0-9_-]{0,80}\\.jpg$'";
  assert.ok(m.includes('zdjecie_sciezka ~ ' + wzorzec));
  assert.ok(m.includes('przepisy_lista_ok(skladniki, 60, 400)'));
  assert.ok(m.includes('przepisy_lista_ok(kroki, 40, 1000)'));
  assert.ok(m.includes('language sql\nimmutable\nset search_path = \'\''));
  const pk = 'supabase/migrations/20261262_przepisy_zdjecia_kubelek.sql';
  if (fs.existsSync(path.join(__dirname, '..', pk))) assert.ok(kod(czytaj(pk)).includes(wzorzec.slice(1, -1)), 'ten sam wzorzec w kubełku');
});

test('wycofanie odmawia, gdy w tabeli są przepisy, i nie kasuje po cichu', () => {
  const w = kod(czytaj(WYC));
  assert.ok(w.indexOf('exists (select 1 from public.przepisy_reczne)') >= 0);
  assert.ok(w.indexOf('raise exception') < w.indexOf('drop table if exists public.przepisy_reczne;'));
  assert.doesNotMatch(w, /delete from|truncate/i);
});

test('wycofanie kasuje tabelę przed funkcjami pomocniczymi', () => {
  const w = kod(czytaj(WYC));
  assert.ok(w.indexOf('drop table if exists public.przepisy_reczne;') < w.indexOf('drop function if exists public.przepisy_czy_moderator'));
});

test('pliki bez danych osób (UUID, e-mail)', () => {
  for (const p of [MIG, WYC, 'tools/przepisy-reczne-test.sql', 'tools/przepisy-reczne-test.sh']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p);
    assert.doesNotMatch(t, /[\w.]+@[\w.]+\.\w+/, p);
  }
});
