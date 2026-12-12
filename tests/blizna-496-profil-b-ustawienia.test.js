/* BLIZNA 496 (Filip 4.12, Profil B paczka 2): ⚙ Ustawienia jako osobny ekran-warstwa w profil.html.
   „Powiadomienia push” NA GÓRZE ze stanem (logika wspólna w sb.js: bmPushStan / bmPushPrzelacz; zawodnik.html bez zmian); grupy: Dane osobowe (data, płeć, miasto), Trener,
   Prywatność (opis skutków, tętno, trasy), Połączenia (zegarek), Wygląd / Hasło / Radio, O aplikacji (Open-Meteo), Konto (wyloguj, usuń konto);
   ID deep-linków bez zmian; data urodzenia edytowana polem <input type="date"> zamiast prompt(). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const P = czytaj('profil.html'), SB = czytaj('sb.js'), ZAW = czytaj('zawodnik.html');
const fn = (n) => { let a = P.indexOf('\nasync function ' + n + '(') + 1; if (a <= 0) a = P.indexOf('\nfunction ' + n + '(') + 1; assert.ok(a > 0, n); return P.slice(a, P.indexOf('\n}', a) + 2); };
const OV = P.slice(P.indexOf('<div class="add-overlay" id="settings-overlay"'), P.indexOf('<!-- USUŃ KONTO -->'));
const tyle = () => new Promise((r) => setImmediate(r));
const poz = (x) => { const i = OV.indexOf(x); assert.ok(i >= 0, 'w arkuszu: ' + x); return i; };

test('(1) arkusz: push na górze, potem Dane osobowe, Trener, Prywatność, Połączenia, Wygląd/Hasło/Radio, O aplikacji, Konto; bloki przeniesione ze strony do arkusza', () => {
  const kolej = ['id="set-push"', 'id="grupa-dane"', 'id="personal-data-section"', 'id="gender-card"', 'id="settings-city"', 'id="grupa-trener"', 'id="coach-section"', 'id="grupa-prywatnosc"', 'id="privacy-opis"', 'id="privacy-row"',
    'id="hr-privacy-row"', 'id="trasy-privacy-row"', 'id="icu-section"', 'id="grupa-wyglad"', 'id="wyglad-section"', 'id="haslo-section"', 'id="radio-section"', 'id="o-aplikacji"', 'onclick="logout()"', 'id="danger-zone"'].map(poz);
  for (let i = 1; i < kolej.length; i++) assert.ok(kolej[i] > kolej[i - 1], 'kolejność, pozycja ' + i);
  assert.deepEqual([...OV.matchAll(/<div class="st-label">([^<]+)<\/div>/g)].map((m) => m[1]).filter((x) => ['Dane osobowe', 'Trener', 'Prywatność', 'Połączenia', 'Wygląd, hasło, radio', 'O aplikacji'].includes(x)),
    ['Dane osobowe', 'Trener', 'Prywatność', 'Połączenia', 'Wygląd, hasło, radio', 'O aplikacji']);
  for (const id of ['personal-data-section', 'coach-section', 'radio-section']) assert.ok(P.indexOf('id="' + id + '"') > P.indexOf('id="settings-overlay"'), id + ' już nie na stronie głównej');
  assert.match(OV, /^<div class="add-overlay" id="settings-overlay" onclick="handleSettingsClick\(event\)" role="dialog" aria-modal="true" aria-labelledby="ust-tytul">/);
  assert.ok(OV.includes('<button type="button" class="pb-ust-wstecz" onclick="closeSettings()" aria-label="Wstecz"><span class="ik ik-lewo" aria-hidden="true"></span></button>'));
});

test('(2) ID deep-linków i obsługa ?open=… bez zmian: icu-section, danger-zone, haslo-section, settings-city, coach-section; każde ID dokładnie raz', () => {
  for (const id of ['icu-section', 'danger-zone', 'haslo-section', 'settings-city', 'coach-section', 'personal-data-section', 'radio-section', 'privacy-row', 'trasy-privacy-row', 'hr-privacy-row', 'wyglad-section',
    'akcja-ukryta-section', 'dob-card', 'gender-card', 'coach-value', 'coach-icon', 'dob-value', 'icu-status-slot', 'icu-sync-btn', 'icu-connect-form', 'haslo-nowe', 'delacc-btn'])
    assert.equal((P.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  for (const o of ["_open==='usuwanie'", "_open==='icu'", "_open==='miasto'", "_open==='haslo'"]) assert.ok(P.includes(o), o);
  assert.ok(P.includes("var d=document.getElementById('danger-zone'); if(d) d.scrollIntoView"));
  assert.ok(P.includes("var s=document.getElementById('settings-city'); if(s) s.scrollIntoView"));
});

test('(3) powiadomienia push: wspólne funkcje w sb.js — stan (wyłączone wyróżnione), przełączanie, odmowa przeglądarki, brak wsparcia; zawodnik.html bez zmian', async () => {
  const kod = SB.slice(SB.indexOf('  window.bmPushStan = async function() {'), SB.indexOf('  // ─── PUSH AUTO-HEAL'));
  const mk = (o) => { const w = Object.assign({ isPushSupported: () => true, getPushPermission: () => 'default', isPushSubscribed: async () => false, subscribeToPush: async () => ({ ok: true }), unsubscribeFromPush: async () => ({ ok: true }) }, o); vm.runInNewContext(kod, { window: w }); return w; };
  let w = mk({}); let st = await w.bmPushStan(); assert.deepEqual([st.kod, st.wl, st.pill], ['wyl', false, 'Off']); assert.match(st.tekst, /^Wyłączone/);
  w = mk({ getPushPermission: () => 'granted', isPushSubscribed: async () => true }); st = await w.bmPushStan(); assert.deepEqual([st.kod, st.wl, st.pill], ['wl', true, 'On']);
  assert.equal((await mk({ getPushPermission: () => 'denied' }).bmPushStan()).kod, 'zablokowane'); assert.equal((await mk({ isPushSupported: () => false }).bmPushStan()).kod, 'niedostepne');
  const wywolania = []; w = mk({ subscribeToPush: async (id) => { wywolania.push(['on', id]); return { ok: true }; }, getPushPermission: () => 'default', isPushSubscribed: async () => false });
  let r = await w.bmPushPrzelacz('ath-1'); assert.equal(r.ok, true); assert.deepEqual(wywolania, [['on', 'ath-1']]); assert.match(r.komunikat, /włączone/);
  let wl = true; w = mk({ getPushPermission: () => 'granted', isPushSubscribed: async () => wl, unsubscribeFromPush: async () => { wl = false; wywolania.push(['off']); return { ok: true }; } });
  r = await w.bmPushPrzelacz('ath-1'); assert.equal(r.ok, true); assert.deepEqual(wywolania[1], ['off']); assert.equal(r.komunikat, 'Powiadomienia wyłączone'); assert.equal(r.stan.kod, 'wyl', 'stan po wyłączeniu');
  r = await mk({ getPushPermission: () => 'denied' }).bmPushPrzelacz('ath-1'); assert.equal(r.ok, false); assert.match(r.komunikat, /zablokowane/); r = await mk({}).bmPushPrzelacz(null); assert.equal(r.ok, false);
  r = await mk({ subscribeToPush: async () => ({ ok: false, error: 'Odmowa' }) }).bmPushPrzelacz('x'); assert.equal(r.ok, false); assert.equal(r.komunikat, 'Odmowa');
  assert.doesNotMatch(ZAW, /bmPushStan|bmPushPrzelacz/, 'zawodnik.html nie dotknięty');
  /* strona: malowanie i przełączanie */
  const el = { 'set-push': { className: '', setAttribute(k, v) { this.a = v; } }, 'set-push-opis': {}, 'set-push-pill': {} }; const toasty = [];
  const ctx = vm.createContext({ document: { getElementById: (id) => el[id] || null }, window: { bmPushStan: async () => ({ kod: 'wyl', wl: false, pill: 'Off', tekst: 'Wyłączone — dotknij, żeby włączyć' }), bmPushPrzelacz: async (id) => ({ ok: true, komunikat: 'ok ' + id, stan: { kod: 'wl', wl: true, pill: 'On', tekst: 'Włączone' } }) }, _myId: 'ja', showToast: (t) => toasty.push(t) });
  vm.runInContext(fn('_malujPush') + '\n' + fn('odswiezPush') + '\n' + fn('przelaczPush'), ctx);
  await vm.runInContext('odswiezPush()', ctx); assert.equal(el['set-push'].className, 'pb-push wyl'); assert.equal(el['set-push-pill'].textContent, 'Off'); assert.equal(el['set-push'].a, 'false');
  await vm.runInContext('przelaczPush()', ctx); assert.equal(el['set-push'].className, 'pb-push wl'); assert.deepEqual(toasty, ['ok ja']);
  assert.match(fn('openSettings'), /odswiezPush\(\);/, 'stan odświeżany przy każdym otwarciu');
});

test('(4) prywatność: opis skutków przy przełączniku zależny od stanu; tętno i trasy w tej samej grupie', () => {
  const kod = fn('updatePrivacyBtn'), opis = { textContent: '' }, el = { 'privacy-btn': { style: {} }, 'privacy-opis': opis, 'hr-privacy-row': { style: {} }, 'trasy-privacy-row': { style: {} } };
  const run = (p) => vm.runInNewContext(kod + '\nupdatePrivacyBtn(' + p + ');', { document: { getElementById: (id) => el[id] }, _trasyPubliczne: null, ikHtml: (n) => '<ik ' + n + '>' });
  run(true); assert.match(opis.textContent, /^Profil publiczny: inni widzą Twoje imię, zdjęcie, miasto, życiówki, cele, odznaki i treningi/); assert.match(opis.textContent, /Komentarze do treningów i notatki widzisz tylko Ty i Twój trener/);
  run(false); assert.match(opis.textContent, /^Profil prywatny: Twój profil widzisz tylko Ty i Twój trener/); assert.match(opis.textContent, /nie pojawią się w Społeczności/);
  const grupa = OV.slice(poz('id="grupa-prywatnosc"'), poz('id="icu-section"')); for (const id of ['privacy-btn', 'hr-privacy-btn', 'trasy-privacy-btn']) assert.ok(grupa.includes('id="' + id + '"'), id);
});

test('(5) data urodzenia: pole daty w arkuszu zamiast prompt(); walidacja, zapis, usunięcie; życiówki zostają na paczkę 3', async () => {
  assert.doesNotMatch(fn('editDateOfBirth'), /prompt\(/); assert.ok(OV.includes('<input id="dob-input" type="date" min="1900-01-01"'));
  const f = vm.runInNewContext(fn('_dobPoprawna') + '\n_dobPoprawna;', { Date });
  for (const dobra of ['1989-06-15', '2000-02-29', '1900-01-01']) assert.equal(f(dobra), true, dobra);
  { const jutro = new Date(Date.now() + 864e5); if (jutro.getUTCFullYear() === new Date().getFullYear()) assert.equal(f(jutro.toISOString().slice(0, 10)), false, 'jutro (ten sam rok)'); }
  for (const zla of ['', null, '2001-02-29', '1899-12-31', '2999-01-01', '15.06.1989', '2026-13-01', '1989-6-5']) assert.equal(f(zla), false, String(zla));
  const zapisy = [], el = { 'dob-input': { value: '1989-06-15' }, 'dob-edytor': { style: {} } }, toasty = []; const prof = { date_of_birth: null };
  const sb = { from: () => ({ update: (w) => ({ eq: async () => { zapisy.push(w); return { error: null }; } }) }) };
  const ctx = vm.createContext({ sb, _myId: 'ja', _profileData: prof, showToast: (t) => toasty.push(t), renderDOB() {}, Date, document: { getElementById: (id) => el[id] } });
  vm.runInContext(fn('_dobPoprawna') + '\n' + fn('editDateOfBirth') + '\n' + fn('closeDobEditor') + '\n' + fn('saveDateOfBirth') + '\n' + fn('clearDateOfBirth'), ctx);
  await vm.runInContext('saveDateOfBirth()', ctx); assert.equal(JSON.stringify(zapisy), JSON.stringify([{ date_of_birth: '1989-06-15' }])); assert.equal(el['dob-edytor'].style.display, 'none'); assert.ok(toasty.includes('Data zapisana ✓'));
  el['dob-input'].value = '2999-01-01'; await vm.runInContext('saveDateOfBirth()', ctx); assert.equal(zapisy.length, 1, 'zła data nie trafia do bazy'); assert.ok(toasty.includes('Nieprawidłowa data'));
  await vm.runInContext('clearDateOfBirth()', ctx); assert.equal(JSON.stringify(zapisy[1]), JSON.stringify({ date_of_birth: null }));
  vm.runInContext('editDateOfBirth()', ctx); assert.equal(el['dob-edytor'].style.display, 'block'); assert.match(el['dob-input'].max, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(P.includes("function editPB(key, label, current) {"), 'życiówki: edytor w paczce 3');
});

test('(6) „O aplikacji”: atrybucja Open-Meteo z linkiem; Konto na dole (wyloguj, usuń konto); ekran na całą wysokość, dolne menu schowane, nagłówek z ‹ 44 px', () => {
  assert.ok(OV.includes('<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer"'), 'link do open-meteo.com'); assert.ok(OV.includes('>Weather data by Open-Meteo.com</a>'));
  assert.ok(poz('id="o-aplikacji"') < poz('onclick="logout()"'), 'O aplikacji przed Kontem'); assert.ok(poz('onclick="logout()"') < poz('id="danger-zone"'));
  const css = (sel) => { const a = P.indexOf('\n' + sel + '{'); assert.ok(a >= 0, sel); return P.slice(a, P.indexOf('}', a) + 1); };
  assert.match(css('#settings-overlay .add-sheet.pb-ust,body:has(#nav-mount .bottom-nav) #settings-overlay .add-sheet.pb-ust'), /height:100vh;height:100dvh;max-height:none;border-radius:0;/);
  assert.ok(P.includes('body:has(#settings-overlay.open) #nav-mount{display:none;}')); assert.ok(P.includes('body:has(#nav-mount .bottom-nav) #settings-overlay{bottom:0;}'));
  assert.match(css('.pb-ust-wstecz'), /width:44px;height:44px;/); assert.match(css('.pb-push'), /min-height:60px;/); assert.match(css('.pb-push-t small'), /font-size:12px;/); assert.match(css('#settings-overlay .st-label'), /font-size:12px;/);
  assert.ok(P.includes('function closeSettings() {\n  if (_ustWarstwa) { var z = _ustWarstwa; _ustWarstwa = null; z(); return; }'), 'warstwa z paczki 1 zachowana');
});
