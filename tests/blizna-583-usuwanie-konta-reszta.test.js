/* BLIZNA 583 (10.12.2026): migracja 20261268 dopisuje do delete_my_account trzy linie DELETE (akcja_filmy_obejrzane, akcja_ukryte, dzis_nowe_konta po user_id konta);
   konto jest anonimizowane, nie kasowane, więc kaskada FK z auth.users się nie odpala. Strażnik md5 definicji po 20261267, uprawnienia bez zmian, wycofanie strzeżone.
   Test po skutku na żywej bazie: tools/usuwanie-reszta-test.sh (12 asercji, wycofana transakcja). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const bezKomentarzy = (s) => s.replace(/--.*$/gm, '');
const MIG = 'supabase/migrations/20261268_usuwanie_konta_reszta.sql';
const WYC = 'supabase/migrations/20261268_WYCOFANIE_usuwanie_konta_reszta.sql';
const TRZY = ['DELETE FROM public.akcja_filmy_obejrzane WHERE user_id = v_uid;', 'DELETE FROM public.akcja_ukryte          WHERE user_id = v_uid;', 'DELETE FROM public.dzis_nowe_konta       WHERE user_id = v_uid;'];

test('migracja: strażnik md5 po 20261267, trzy linie po user_id konta za przepisy_ulubione, dokładnie jedno miejsce', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.ok(m.includes("md5(v_def) <> '8c87a6e02621f87d72e2a1571422b662'"), 'strażnik md5');
  for (const l of TRZY) assert.ok(m.includes(l), l);
  assert.ok(m.includes('przepisy_ulubione'), 'wstawienie za przepisy_ulubione');
  assert.ok(m.includes('<> 1'), 'liczy miejsca wstawienia');
  assert.ok(m.includes("raise exception '20261268: definicja delete_my_account inna"), 'odmowa przy innej definicji');
  assert.ok(m.includes('proacl') && m.includes('proowner'), 'sprawdza uprawnienia i właściciela po zmianie');
});

test('migracja nie zmienia uprawnień, tabel ani danych', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.ok(!new RegExp('gr' + 'ant |re' + 'voke ').test(m));
  assert.ok(!/create table|alter table|drop |delete from public\.(?!x)/i.test(m.replace(/E'[^']*'/g, '')), 'DELETE tylko wewnątrz definicji funkcji (tekst wstawiany)');
});

test('wycofanie: dokładnie jeden blok trzech linii, zdejmuje go i sprawdza', () => {
  const w = bezKomentarzy(czytaj(WYC));
  for (const l of TRZY) assert.ok(w.includes(l), l);
  assert.ok(w.includes("raise exception 'wycofanie 20261268: w delete_my_account nie ma dokładnie jednego bloku"));
  assert.ok(w.includes("replace(v_def, v_linie, '')"));
});

test('test bazy sprawdza skutek dla trzech tabel i nietknięte cudze wiersze', () => {
  const t = czytaj('tools/usuwanie-reszta-test.sql');
  assert.ok(t.includes('select public.delete_my_account()'));
  assert.ok(t.includes('TESTY USUWANIE RESZTA ZIELONE'));
  for (const tab of ['akcja_filmy_obejrzane', 'akcja_ukryte', 'dzis_nowe_konta']) assert.ok(t.includes('from public.' + tab + ' where user_id = a) = 0'), tab);
  assert.ok(t.includes('R11'));
  assert.ok(fs.existsSync(path.join(KORZEN, 'tools/usuwanie-reszta-test.sh')));
});
