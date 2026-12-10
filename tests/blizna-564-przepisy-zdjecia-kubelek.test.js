// Blizna #564 (9.12.2026) — Jedzenie, kubełek zdjęć przepisów (migracja 20261262). Skutki w bazie: tools/przepisy-zdjecia-test.sh (wycofana transakcja).
// Tu: kształt plików, którego test bazy nie widzi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const MIG = 'supabase/migrations/20261262_przepisy_zdjecia_kubelek.sql';
const WYC = 'supabase/migrations/20261262_WYCOFANIE_przepisy_zdjecia_kubelek.sql';

test('kubełek prywatny, 1 MB, tylko jpeg', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("values ('przepisy-zdjecia', 'przepisy-zdjecia', false, 1048576, array['image/jpeg'])"));
});

test('cztery polityki, wszystkie tylko dla authenticated, zapis przez moderatora', () => {
  const m = kod(czytaj(MIG));
  const pol = m.match(/create policy przepisy_zdjecia_\w+ on storage\.objects for (select|insert|update|delete) to \w+/g) || [];
  assert.equal(pol.length, 4);
  for (const p of pol) assert.ok(p.endsWith('to authenticated'), p);
  assert.doesNotMatch(m, /\bto (public|anon)\b/);
  assert.equal((m.match(/and public\.przepisy_czy_moderator\(\)/g) || []).length, 4);
  assert.doesNotMatch(m, /using \(true\)|with check \(true\)/);
});

test('migracja wymaga 20261261 i nie nadpisuje obcego kubełka', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("to_regprocedure('public.przepisy_czy_moderator()') is null"));
  assert.ok(m.includes('on conflict (id) do nothing'));
});

test('wycofanie odmawia, gdy w kubełku są pliki, i usuwa polityki przed kubełkiem', () => {
  const w = kod(czytaj(WYC));
  assert.ok(w.indexOf("from storage.objects o where o.bucket_id = 'przepisy-zdjecia'") < w.indexOf('drop policy'));
  assert.ok(w.indexOf('drop policy') < w.indexOf("delete from storage.buckets where id = 'przepisy-zdjecia'"));
  assert.doesNotMatch(w, /delete from storage\.objects/);
});

test('pliki bez danych osób (UUID, e-mail)', () => {
  for (const p of [MIG, WYC, 'tools/przepisy-zdjecia-test.sql', 'tools/przepisy-zdjecia-test.sh']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p);
    assert.doesNotMatch(t, /[\w.]+@[\w.]+\.\w+/, p);
  }
});
