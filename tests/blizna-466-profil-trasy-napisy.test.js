// Blizna #466 (2.12.2026) — profil: napisy na przełączniku zgody na trasy „Trasy na mapie widoczne / ukryte” (decyzja Filipa 2.12).
//
// Od blizna-464 opis pod przełącznikiem mówi „Pokazuj moje trasy na mapie innym. Start i meta są ukryte.”, a sam przycisk dalej pokazywał
// „Kształt tras widoczny / ukryty”. Teraz przycisk mówi tym samym językiem co opis i karta pytania w Dziś („na mapie”). Kolory, ikony
// i zachowanie przełącznika bez zmian; test uruchamia prawdziwą funkcję updateTrasyBtn z profil.html w atrapie dokumentu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PROFIL = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8').replace(/\r\n/g, '\n');
const KOD = (() => { const a = PROFIL.indexOf('function updateTrasyBtn(wlaczone) {'), b = PROFIL.indexOf('\n}\n', a); assert.ok(a >= 0 && b > a); return PROFIL.slice(a, b + 2); })();
function przelacznik(wlaczone, publiczny = true) {
  const btn = { innerHTML: '', style: {} }, wiersz = { style: {} };
  const ctx = vm.createContext({ document: { getElementById: (id) => (id === 'trasy-privacy-btn' ? btn : id === 'trasy-privacy-row' ? wiersz : null) }, _isPublic: publiczny, _trasyPubliczne: null, ikHtml: (n) => '<ik ' + n + '>' });
  vm.runInContext('var _trasyPubliczne = null, _isPublic = ' + JSON.stringify(publiczny) + ';\n' + KOD + '\nupdateTrasyBtn(' + JSON.stringify(wlaczone) + ');', ctx);
  return { btn, wiersz };
}

test('(1) napisy przycisku: „Trasy na mapie widoczne” przy zgodzie, „Trasy na mapie ukryte” bez niej; ikony i kolory jak dotąd', () => {
  const tak = przelacznik(true), nie = przelacznik(false);
  assert.equal(tak.btn.innerHTML, '<ik swiat> Trasy na mapie widoczne — kliknij aby ukryć'); assert.equal(tak.btn.style.color, 'var(--st-ok)');
  assert.equal(nie.btn.innerHTML, '<ik klodka> Trasy na mapie ukryte — kliknij aby pokazać'); assert.equal(nie.btn.style.color, 'var(--st-blad)');
  assert.equal(tak.wiersz.style.display, 'block'); assert.equal(przelacznik(null).wiersz.style.display, 'none', 'nie wiadomo (brak kolumny): przełącznika nie ma');
  assert.equal(przelacznik(true, false).wiersz.style.display, 'none', 'profil prywatny: przełącznika nie ma');
});

test('(2) stary język „kształt tras” zniknął z przełącznika; opis pod nim z blizna-464 zostaje', () => {
  assert.doesNotMatch(KOD, /Kształt tras/);
  assert.equal(PROFIL.split('Kształt tras widoczny').length + PROFIL.split('Kształt tras ukryty').length, 2, 'starych napisów nie ma nigdzie w profilu');
  assert.ok(PROFIL.includes('Pokazuj moje trasy na mapie innym. Start i meta są ukryte.'));
});
