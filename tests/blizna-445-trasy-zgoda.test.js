// Blizna #445 (1.12.2026) — zgoda na pokazywanie kształtu tras innym (MAPKI, etap „zgoda”).
//
//   Kształt trasy potrafi zdradzić okolicę domu nawet po ucięciu startu i mety, więc nikt nie pokazuje go innym bez własnej decyzji:
//   kolumna athletes.trasy_publiczne jest DOMYŚLNIE FAŁSZ dla wszystkich kont, a włącza ją tylko właściciel przełącznikiem w profilu.
//   Przełącznik czyta kolumnę OSOBNYM zapytaniem: profil wchodzi na produkcję przed migracją (i przeżywa jej wycofanie), a dopisanie
//   kolumny do głównego odczytu wywróciłoby wtedy cały profil. Test po skutku na bazie: tools/trasy-zgoda-test.sh.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PROFIL = czytaj('profil.html'), MIG = czytaj('supabase/migrations/20261238_trasy_zgoda.sql'), WYC = czytaj('supabase/migrations/20261238_WYCOFANIE_trasy_zgoda.sql');
const goly = (x) => JSON.parse(JSON.stringify(x));

function strona(odpowiedz) {
  const od = PROFIL.indexOf('var _isPublic = false;'), po = PROFIL.indexOf('let _myId = null;');
  assert.ok(od > 0 && po > od, 'blok prywatności w profil.html');
  const el = {}, zapytania = [], tosty = [];
  const elem = (id) => (el[id] = el[id] || { id, style: {}, innerHTML: '' });
  ['privacy-btn', 'hr-privacy-row', 'hr-privacy-btn', 'trasy-privacy-row', 'trasy-privacy-btn'].forEach(elem);
  const sb = { from(t) { const q = { t, filtry: [] };
    const lancuch = { select(k) { q.select = k; return lancuch; }, update(o) { q.update = o; return lancuch; }, eq(k, v) { q.filtry.push([k, v]); return lancuch; },
      maybeSingle() { zapytania.push(q); return Promise.resolve().then(() => odpowiedz(q)); }, then(f, g) { zapytania.push(q); return Promise.resolve().then(() => odpowiedz(q)).then(f, g); } };
    return lancuch; } };
  const ctx = vm.createContext({ document: { getElementById: (id) => el[id] || null }, sb, showToast: (t) => tosty.push(t), console, ikHtml: (n) => '<ik ' + n + '>' });
  vm.runInContext(PROFIL.slice(od, po) + '\nvar _myId = "konto-1"; this.api = { updatePrivacyBtn, wczytajZgodeTras, toggleTrasyPubliczne, stan: () => _trasyPubliczne, bezKonta: () => { _myId = null; } };', ctx);
  return { api: ctx.api, el, zapytania, tosty };
}

test('(1) migracja: kolumna domyślnie fałsz i bez pustych, odczyt tylko dla zalogowanych, anon i widok publiczny bez niej', () => {
  assert.ok(MIG.includes('alter table public.athletes add column if not exists trasy_publiczne boolean not null default false;'));
  assert.doesNotMatch(MIG, /update\s+public\.athletes\s+set\s+trasy_publiczne/i, 'migracja nikomu nie włącza zgody');
  assert.match(MIG, /revoke all \(trasy_publiczne\) on table public\.athletes from public, anon;/);
  assert.match(MIG, /select \(trasy_publiczne\) on table public\.athletes to authenticated;/);
  assert.doesNotMatch(MIG, /\bto [^;]*\banon\b/i, 'żadnego uprawnienia dla anon');
  assert.match(MIG, /kolumna trafiła do widoku public_athletes/);
  assert.match(MIG, /^begin;$/m); assert.match(MIG, /^commit;$/m);
  assert.match(WYC, /alter table public\.athletes drop column if exists trasy_publiczne;/); assert.doesNotMatch(WYC, /cascade;/i, 'wycofanie nie kasuje po cichu tego, co zależy od kolumny');
});

test('(2) przełącznik: opis jak w decyzji, domyślnie schowany, zgoda czytana osobnym zapytaniem (nie w głównym odczycie profilu)', () => {
  assert.match(PROFIL, /<div id="trasy-privacy-row" style="display:none;">\s*<button id="trasy-privacy-btn" onclick="toggleTrasyPubliczne\(\)"/);
  assert.ok(PROFIL.includes('Pokazuj moje trasy na mapie innym. Start i meta są ukryte.'), 'od blizna-464 (Filip 1.12 23:52): trasy „na mapie”');
  assert.equal(PROFIL.split("select('trasy_publiczne')").length - 1, 1, 'jedno osobne zapytanie o zgodę');
  for (const m of PROFIL.matchAll(/\.select\('([^']*)'\)/g)) if (m[1] !== 'trasy_publiczne') assert.ok(!m[1].includes('trasy_publiczne'), 'kolumna zgody w szerszym odczycie: przed migracją wywróci profil');
  assert.match(PROFIL, /updateHrPrivacyBtn\(!!ath\.hr_public\);\n\s*wczytajZgodeTras\(\);/, 'odczyt zgody tylko na własnym profilu');
});

test('(3) baza bez kolumny albo błąd odczytu: przełącznika nie ma, profil działa, klik nic nie zapisuje', async () => {
  for (const odp of [() => ({ data: null, error: { code: '42703', message: 'column athletes.trasy_publiczne does not exist' } }), () => ({ data: null, error: null }), () => ({ data: { trasy_publiczne: null }, error: null }), () => ({ data: { trasy_publiczne: true }, error: { message: "częściowy błąd" } }), () => { throw new Error('sieć'); }]) {
    const s = strona(odp);
    s.api.updatePrivacyBtn(true); await s.api.wczytajZgodeTras();
    assert.equal(s.api.stan(), null); assert.equal(s.el['trasy-privacy-row'].style.display, 'none');
    assert.equal(s.el['hr-privacy-row'].style.display, 'block', 'reszta ustawień prywatności bez zmian');
    const przed = s.zapytania.length; await s.api.toggleTrasyPubliczne();
    assert.equal(s.zapytania.length, przed, 'bez zapisu, gdy stan nieznany'); assert.deepEqual(s.tosty, []);
  }
});

test('(4) zgoda wyłączona: przełącznik widać tylko przy profilu publicznym; włączenie zapisuje prawdę tylko na własnym koncie', async () => {
  const s = strona((q) => (q.update ? { error: null } : { data: { trasy_publiczne: false }, error: null }));
  s.api.updatePrivacyBtn(true); assert.equal(s.el['trasy-privacy-row'].style.display, 'none', 'przed odczytem zgody: schowany');
  await s.api.wczytajZgodeTras();
  assert.equal(s.api.stan(), false); assert.equal(s.el['trasy-privacy-row'].style.display, 'block');
  assert.match(s.el['trasy-privacy-btn'].innerHTML, /Trasy na mapie ukryte/);   // od blizna-466 napis „na mapie”
  assert.deepEqual(goly(s.zapytania[0]), { t: 'athletes', filtry: [['id', 'konto-1']], select: 'trasy_publiczne' });
  s.api.updatePrivacyBtn(false); assert.equal(s.el['trasy-privacy-row'].style.display, 'none', 'profil prywatny: zgoda nie ma znaczenia, przełącznik schowany');
  s.api.updatePrivacyBtn(true); assert.equal(s.el['trasy-privacy-row'].style.display, 'block');
  await s.api.toggleTrasyPubliczne();
  assert.deepEqual(goly(s.zapytania[1]), { t: 'athletes', filtry: [['id', 'konto-1']], update: { trasy_publiczne: true } });
  assert.equal(s.api.stan(), true); assert.match(s.el['trasy-privacy-btn'].innerHTML, /Trasy na mapie widoczne/);   // od blizna-466
  assert.deepEqual(goly(s.tosty), ['Kształt Twoich tras jest teraz widoczny dla innych']);
  await s.api.toggleTrasyPubliczne();
  assert.deepEqual(goly(s.zapytania[2].update), { trasy_publiczne: false }); assert.equal(s.api.stan(), false);
  assert.equal(s.tosty[1], 'Kształt Twoich tras jest teraz ukryty');
});

test('(5) profil prywatny przy odczycie: zgoda wczytana, ale przełącznik schowany do upublicznienia', async () => {
  const s = strona(() => ({ data: { trasy_publiczne: true }, error: null }));
  s.api.updatePrivacyBtn(false); await s.api.wczytajZgodeTras();
  assert.equal(s.api.stan(), true); assert.equal(s.el['trasy-privacy-row'].style.display, 'none');
  s.api.updatePrivacyBtn(true); assert.equal(s.el['trasy-privacy-row'].style.display, 'block'); assert.match(s.el['trasy-privacy-btn'].innerHTML, /widoczne/);   // od blizna-466 „Trasy na mapie widoczne”
});

test('(6) błąd zapisu: stan i napis zostają, użytkownik widzi komunikat; bez konta nic nie idzie do bazy', async () => {
  const s = strona((q) => (q.update ? { error: { message: 'odmowa' } } : { data: { trasy_publiczne: false }, error: null }));
  s.api.updatePrivacyBtn(true); await s.api.wczytajZgodeTras(); await s.api.toggleTrasyPubliczne();
  assert.equal(s.api.stan(), false); assert.match(s.el['trasy-privacy-btn'].innerHTML, /ukryte/); /* od blizna-466 */ assert.deepEqual(goly(s.tosty), ['Błąd: odmowa']);
  const przed = s.zapytania.length; s.api.bezKonta(); await s.api.toggleTrasyPubliczne(); await s.api.wczytajZgodeTras();
  assert.equal(s.zapytania.length, przed);
});
