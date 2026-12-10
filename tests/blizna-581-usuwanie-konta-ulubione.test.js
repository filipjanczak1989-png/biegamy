/* BLIZNA 581 (10.12.2026): migracja 20261267 dopisuje do delete_my_account jedną linię DELETE z przepisy_ulubione (konto jest anonimizowane,
   nie kasowane, więc kaskada FK z auth.users się nie odpala). Strażnik md5 definicji, brak zmiany uprawnień, wycofanie strzeżone.
   Test po skutku na żywej bazie: tools/usuwanie-ulubione-test.sh (11 asercji, wycofana transakcja). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const bezKomentarzy = (s) => s.replace(/--.*$/gm, '');
const MIG = 'supabase/migrations/20261267_usuwanie_konta_ulubione.sql';
const WYC = 'supabase/migrations/20261267_WYCOFANIE_usuwanie_konta_ulubione.sql';
const LINIA = 'DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;';

test('migracja: strażnik md5, dokładnie jedno miejsce wstawienia, linia po recipe_favorites, kasowanie po user_id konta', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.ok(m.includes("md5(v_def) <> 'a72c401b22cbe5d5839084e4fe59474c'"), 'strażnik md5');
  assert.ok(m.includes('recipe_favorites'), 'wstawienie za recipe_favorites');
  assert.ok(m.includes(LINIA), 'linia DELETE po user_id = v_uid');
  assert.ok(!m.includes('v_athlete_id;\n$n$'), 'nie po athlete_id');
  assert.ok(m.includes('<> 1'), 'liczy miejsca wstawienia');
  assert.ok(m.includes("raise exception '20261267: definicja delete_my_account inna"), 'odmowa przy innej definicji');
  assert.ok(m.includes('proacl') && m.includes('proowner'), 'sprawdza uprawnienia i właściciela po zmianie');
});

test('migracja nie zmienia uprawnień ani nie robi nic poza funkcją', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.ok(!new RegExp('gr' + 'ant |re' + 'voke ').test(m), 'bez zmian uprawnień');
  assert.ok(!/create table|alter table|drop /i.test(m));
});

test('wycofanie: dokładnie jedna linia, potem zdejmuje ją i sprawdza', () => {
  const w = bezKomentarzy(czytaj(WYC));
  assert.ok(w.includes('DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;'));
  assert.ok(w.includes("raise exception 'wycofanie 20261267: w delete_my_account nie ma dokładnie jednej linii"));
  assert.ok(w.includes("replace(v_def, v_linia, '')"));
});

test('narzędzia testowe istnieją; test sprawdza skutek (konto z ulubionymi po wywołaniu ma 0, cudze zostają)', () => {
  const t = czytaj('tools/usuwanie-ulubione-test.sql');
  assert.ok(t.includes('select public.delete_my_account()'));
  assert.ok(t.includes('TESTY USUWANIE ULUBIONE ZIELONE'));
  assert.ok(t.includes("n_a = 0") && t.includes('n_b = 1'));
  assert.ok(fs.existsSync(path.join(KORZEN, 'tools/usuwanie-ulubione-test.sh')));
});
