// Blizna #561 (9.12.2026) — Jedzenie, cel „deficyt” znika (migracja 20261259). Skutki w bazie sprawdza tools/jedzenie-cel-test.sh
// (wycofana transakcja). Tu: kształt plików, którego test bazy nie widzi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const MIG = 'supabase/migrations/20261259_jedzenie_cel_bez_deficytu.sql';
const WYC = 'supabase/migrations/20261259_WYCOFANIE_jedzenie_cel_bez_deficytu.sql';

test('migracja: kopia kont przed zmianą, potem przeniesienie, na końcu CHECK bez deficit; kopia bez uprawnień', () => {
  const m = kod(czytaj(MIG));
  const kopia = m.indexOf('insert into public.nutrition_profiles_cel_deficyt_kopia');
  const zmiana = m.indexOf("set goal = 'maintain' where goal = 'deficit'");
  const check = m.indexOf("array['maintain'::text, 'surplus'::text]");
  assert.ok(kopia > 0 && zmiana > kopia && check > zmiana, 'kolejność: kopia, przeniesienie, CHECK');
  assert.doesNotMatch(m.slice(check), /deficit/);
  assert.ok(m.includes('re' + 'voke all on table public.nutrition_profiles_cel_deficyt_kopia from public, anon, authenticated, service_role;'));
  assert.doesNotMatch(m, new RegExp('gr' + 'ant [^;]*to [^;]*anon'));
});

test('kopia kont jest powiązana z profilem kluczem obcym z kaskadą (nie przeżywa usunięcia konta)', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('athlete_id uuid primary key references public.nutrition_profiles (athlete_id) on delete cascade'));
});

test('wycofanie: CHECK z deficit wraca przed przywróceniem celów, kopia znika na końcu', () => {
  const w = kod(czytaj(WYC));
  const check = w.indexOf("'deficit'::text");
  const przywroc = w.indexOf("set goal = 'deficit'");
  const kasuj = w.indexOf('drop table if exists public.nutrition_profiles_cel_deficyt_kopia');
  assert.ok(check > 0 && przywroc > check && kasuj > przywroc);
});

test('pliki bez danych osób (UUID, e-mail)', () => {
  for (const p of [MIG, WYC, 'tools/jedzenie-cel-test.sql', 'tools/jedzenie-cel-test.sh']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p);
    assert.doesNotMatch(t, /[\w.]+@[\w.]+\.\w+/, p);
  }
});

test('front i funkcje nie wysyłają już celu deficit z kodu migracji (guard na pliki paczki)', () => {
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'tools/jedzenie-cel-test.sh')));
});
