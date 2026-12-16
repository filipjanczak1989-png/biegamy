'use strict';
/* blizna-606i: ocena adaptacji (#plan-ocena) stała w karcie #today-card, którą nowe „Dziś” ukrywa
   (html.dzis-nowy.dzis-gotowy body > #today-card), więc zawodnik z nowym „Dziś” nigdy jej nie widział.
   Kontener stoi teraz na poziomie strony, nad „Dziś”, i jest widoczny tylko w sekcji głównej. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };

test('strona: kontener oceny jest jeden, na poziomie strony nad nowym „Dziś”, poza ukrywaną kartą', () => {
  assert.strictEqual(HTML.split('id="plan-ocena"').length - 1, 1);
  assert.match(HTML, /\n<div id="plan-ocena" style="display:none;margin:8px 16px 0;"><\/div>\n<div id="plan-kontrolny" /);
  const karta = HTML.indexOf('id="today-card"'), nowe = HTML.indexOf('<div id="dzis-nowy" hidden>'), ocena = HTML.indexOf('id="plan-ocena"');
  assert.ok(ocena > -1 && ocena < nowe && nowe < karta, 'ocena przed korzeniem nowego Dziś, a ten przed starą kartą');
  /* reguła, która ukrywa starą kartę, nie obejmuje kontenera oceny */
  const regula = HTML.slice(HTML.indexOf('html.dzis-nowy.dzis-gotowy body > #today-card'), HTML.indexOf('{', HTML.indexOf('html.dzis-nowy.dzis-gotowy body > #today-card')));
  assert.ok(regula.length > 0 && !/plan-ocena|plan-kontrolny/.test(regula));
  assert.ok(!/#plan-ocena\s*\{[^}]*display\s*:\s*none/.test(HTML), 'żadna reguła CSS nie chowa oceny');
});

function swiat(wynik, sekcja) {
  const el = { style: { display: 'none' }, innerHTML: '' };
  const win = { GeneratorPlanu: {}, escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), _currentSection: sekcja };
  const ctx = { window: win, _athleteId: 'zawodnik-testowy', document: { getElementById: (id) => (id === 'plan-ocena' ? el : null) },
    oceniMojPlan: async () => { if (wynik === 'awaria') throw new Error('x'); return wynik; } };
  const kod = wytnij('const _OCENA_STYL = {', 'window._odswiezOcenePlanu = _odswiezOcenePlanu;')
    + '\n' + HTML.match(/function _genKontrolnyNaDzis\(\) \{[^\n]*\}/)[0]
    + '\nfunction przelacz(name) {' + HTML.match(/\{ const _po = document\.getElementById\('plan-ocena'\);[^\n]*\}/)[0] + '}'
    + '\n;globalThis.S = { odswiez: _odswiezOcenePlanu, przelacz };';
  vm.runInNewContext(kod, ctx);
  return { S: ctx.S, el, win };
}
const OBNIZ = { ocena: { akcja: 'obniz', komunikat: 'Od teraz mierzę Cię 32 km/tydz zamiast 40.' }, dane: {} };

test('ocena z treścią: widoczna w sekcji głównej (także zanim sekcja jest ustawiona), z nagłówkiem i zdaniem silnika', async () => {
  for (const sekcja of ['home', undefined]) {
    const s = swiat(OBNIZ, sekcja);
    await s.S.odswiez();
    assert.strictEqual(s.el.style.display, 'block', String(sekcja));
    assert.match(s.el.innerHTML, /Plan schodzi niżej/);
    assert.match(s.el.innerHTML, /Od teraz mierzę Cię 32 km\/tydz zamiast 40\./);
  }
});

test('poza sekcją główną ocena się nie pokazuje, ale treść zostaje i wraca po powrocie na „Dziś” bez nowego odczytu', async () => {
  const s = swiat(OBNIZ, 'stats');
  await s.S.odswiez();
  assert.strictEqual(s.el.style.display, 'none');
  assert.match(s.el.innerHTML, /Plan schodzi niżej/);
  s.S.przelacz('home');
  assert.strictEqual(s.el.style.display, 'block');
  s.S.przelacz('profile');
  assert.strictEqual(s.el.style.display, 'none');
  s.S.przelacz('home');
  assert.strictEqual(s.el.style.display, 'block');
});

test('tygodnie pod opieką trenera: zdanie o trenerze też tylko w sekcji głównej', async () => {
  const trener = { ocena: { akcja: 'brak' }, dane: { pominieteTygodnie: 2 } };
  let s = swiat(trener, 'home');
  await s.S.odswiez();
  assert.strictEqual(s.el.style.display, 'block');
  assert.match(s.el.innerHTML, /W ostatnich 2 tygodniach trener zmieniał Twoje treningi/);
  s = swiat(trener, 'social');
  await s.S.odswiez();
  assert.strictEqual(s.el.style.display, 'none');
});

test('nic do powiedzenia, awaria odczytu albo nieznana akcja: kontener pusty i schowany, także po przełączeniu sekcji', async () => {
  for (const w of [null, 'awaria', { ocena: { akcja: 'brak' }, dane: { pominieteTygodnie: 0 } }, { ocena: { akcja: 'nieznana', komunikat: 'x' }, dane: {} }]) {
    const s = swiat(OBNIZ, 'home');
    await s.S.odswiez();
    assert.strictEqual(s.el.style.display, 'block');
    const t = swiat(w, 'home'); t.el.innerHTML = s.el.innerHTML; t.el.style.display = 'block';
    await t.S.odswiez();
    assert.strictEqual(t.el.style.display, 'none', JSON.stringify(w));
    assert.strictEqual(t.el.innerHTML, '', JSON.stringify(w));
    t.S.przelacz('home');
    assert.strictEqual(t.el.style.display, 'none', 'pusty kontener nie wraca');
  }
});

test('przycisk „ułóż od nowa” tylko pod akcjami bez własnego mechanizmu', async () => {
  for (const [akcja, jest] of [['sciana', true], ['cofnij', true], ['mniej_dni', true], ['obniz', false], ['przywroc', false], ['tylko_powiedz', false]]) {
    const s = swiat({ ocena: { akcja, komunikat: 'k' }, dane: {} }, 'home');
    await s.S.odswiez();
    assert.strictEqual(/openGenModal\(\)/.test(s.el.innerHTML), jest, akcja);
  }
});
