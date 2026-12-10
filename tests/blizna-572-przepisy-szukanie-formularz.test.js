/* BLIZNA 572 (10.12.2026), część Przepisy: formularz przepisu (treść przewijana nad przyciskami, etykiety czasu i porcji w jednej linii) i położenie sekcji pod kartą Paliwa. Zachowanie szukania: blizna-575. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };

test('(1) formularz: treść przewijana nad przyciskami, etykiety czasu i porcji w jednej linii; sekcja w znacznikach przed dziennikiem', () => {
  assert.match(NUT, /#przepis-form \.przepis-tresc \{[^}]*overflow-y:auto/);
  assert.match(NUT, /#przepis-form \.btn-row \{ position:static/);
  assert.match(NUT, /#przepis-form \.field-row \.field-label \{ white-space:nowrap/);
  const f = wytnij('<div id="przepis-form"', '<div id="profile-modal"');
  assert.ok(f.indexOf('class="przepis-tresc"') < f.indexOf('id="pf2-plik"') && f.indexOf('id="pf2-plik"') < f.indexOf('class="btn-row"'), 'pole zdjęcia w przewijanej treści, nad przyciskami');
  assert.ok(f.indexOf('id="pf2-publ"') < f.indexOf('class="btn-row"'));
  assert.ok(NUT.indexOf('id="przepisy-szukaj"') > NUT.indexOf('id="paliwo-przepisy"') && NUT.indexOf('id="przepisy-szukaj"') < NUT.indexOf('id="dz-zwij"'));
  assert.match(NUT, /placeholder="Wpisz danie albo składniki"/); assert.match(NUT, /<span class="przepisy-znacznik">od trenerów<\/span><\/button>/);
});
