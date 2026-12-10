/* BLIZNA 572 (10.12.2026), część Przepisy: sekcja pod kartą Paliwa widoczna zawsze.
   1) szukanie w przepisach ręcznych i w bibliotece; bez wyniku „Wygeneruj przepis” (generate-recipe przez proposeMeal, bez zmian w niej);
   2) puste pole: podpowiedzi z kategorii dnia (PORY_DNIA) i pory dnia;
   3) formularz przepisu: treść przewijana nad przyciskami, etykiety czasu i porcji w jednej linii;
   4) znacznik „od trenerów” na ręcznych. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };

function strona({ reczne = [], biblioteka = [], kategoria = 'dlugi', pora = 'lunch' } = {}) {
  const el = {};
  const get = (id) => el[id] || (el[id] = { id, value: '', innerHTML: '', style: {}, scrollIntoView() {} });
  const ctx = vm.createContext({ console, Promise, Array, Object, Number, String, JSON, Set, Math, escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  ctx.document = { getElementById: get };
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(K, 'js', 'tekst.mjs'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(K, 'js', 'przepisy-szukaj.mjs'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(K, 'js', 'jedzenie-paliwo.mjs'), 'utf8'), ctx);
  const zapytania = [];
  ctx.sb = { from: (t) => { zapytania.push(t); const q = { select: () => q, order: () => q, then: (ok) => ok({ data: biblioteka, error: null }) }; return q; } };
  ctx.guessMealType = () => pora;
  ctx.MEAL_KEY2RECIPEPL = { breakfast: 'śniadanie', lunch: 'obiad', dinner: 'obiad', snack: 'przekąska', evening: 'kolacja' };
  ctx._renderRecipeCard = (r) => { ctx.__karta = r; };
  ctx._loadFavs = async () => {};
  const kod = 'let _libRecipes = []; let _libFavs = new Set(); let _przepisy = ' + JSON.stringify(reczne) + '; let _paliwoKategoria = ' + JSON.stringify(kategoria) + ';\n' +
    wytnij('function przepisPaliwoMod()', 'function tekstPorcji') + wytnij('let _libDaneProba', '/* M3c: filtr w miejscu') + '\nthis.f = { przepisySzukajWyslij, przepisySzukajWpis, _przepisyPodpowiedzi, przepisyPokazZBiblioteki };';
  vm.runInContext(kod, ctx);
  return { f: ctx.f, el: get, zapytania, ctx };
}
const BIB = [
  { id: 'b1', title: 'Pizza z patelni', tags: ['obiad', 'wysokowęglowe'], ingredients: [{ item: 'mąka' }], kcal: 600 },
  { id: 'b2', title: 'Owsianka', tags: ['śniadanie', 'zbalansowane'], ingredients: [{ item: 'płatki' }], kcal: 400 },
  { id: 'b3', title: 'Makaron z sosem', tags: ['obiad', 'wysokowęglowe'], ingredients: [{ item: 'makaron' }], kcal: 700 },
];
const REC = [{ id: 'r1', tytul: 'Pizza domowa', skladniki: ['mąka', 'ser'], pory: ['dzien_przed_startem'], opublikowany: true, czas_min: 40 }, { id: 'r2', tytul: 'Zupa', skladniki: ['marchew'], pory: ['dzien_odpoczynku'], opublikowany: true }];

test('(1) „pizza”: ręczne i biblioteka razem, ręczne pierwsze ze znacznikiem „od trenerów”; zapytanie o bibliotekę raz', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB });
  s.el('fridge-input').value = 'pizza';
  await s.f.przepisySzukajWyslij({ preventDefault() {} });
  const h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Znaleziono: 2/); assert.ok(h.indexOf('Pizza domowa') < h.indexOf('Pizza z patelni'), 'ręczne na górze');
  assert.match(h, /od trenerów/); assert.match(h, /otworzPrzepis\(this\.dataset\.id\)/); assert.match(h, /przepisyPokazZBiblioteki/);
  assert.doesNotMatch(h, /Zupa/); assert.match(h, /Wygeneruj nowy przepis/);
  await s.f.przepisySzukajWyslij({ preventDefault() {} });
  assert.equal(s.zapytania.filter((t) => t === 'recipes').length, 1, 'biblioteka pobrana raz');
});

test('(1b) bez wyniku: „Wygeneruj przepis” wołający proposeMeal; dotknięcie wyniku z biblioteki rysuje kartę przepisu', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB });
  s.el('fridge-input').value = 'kotlet schabowy';
  await s.f.przepisySzukajWyslij({ preventDefault() {} });
  const h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Nie ma jeszcze takiego przepisu/); assert.match(h, /onclick="proposeMeal\(this\)">Wygeneruj przepis</);
  s.f.przepisyPokazZBiblioteki('b1'); assert.equal(s.ctx.__karta.title, 'Pizza z patelni');
});

test('(2) puste pole: podpowiedzi z kategorii dnia (ręczne pasujące) i pory dnia (biblioteka); krótki tekst też', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB, kategoria: 'przed-startem', pora: 'lunch' });
  await s.f.przepisySzukajWpis();
  const h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Na dziś i o tej porze/); assert.match(h, /Pizza domowa/, 'ręczny na dzień przed startem'); assert.doesNotMatch(h, /Zupa/);
  assert.ok(h.includes('Pizza z patelni') && h.includes('Makaron z sosem') && !h.includes('Owsianka'), 'obiad + wysokowęglowe przed startem');
  s.el('fridge-input').value = 'pi'; await s.f.przepisySzukajWyslij({ preventDefault() {} });
  assert.match(s.el('przepisy-wyniki').innerHTML, /Na dziś/);
});

test('(3) formularz: treść przewijana nad przyciskami, etykiety czasu i porcji w jednej linii; sekcja w znacznikach przed dziennikiem', () => {
  assert.match(NUT, /#przepis-form \.przepis-tresc \{[^}]*overflow-y:auto/);
  assert.match(NUT, /#przepis-form \.btn-row \{ position:static/);
  assert.match(NUT, /#przepis-form \.field-row \.field-label \{ white-space:nowrap/);
  const f = wytnij('<div id="przepis-form"', '<div id="recipe-library-modal"');
  assert.ok(f.indexOf('class="przepis-tresc"') < f.indexOf('id="pf2-plik"') && f.indexOf('id="pf2-plik"') < f.indexOf('class="btn-row"'), 'pole zdjęcia w przewijanej treści, nad przyciskami');
  assert.ok(f.indexOf('id="pf2-publ"') < f.indexOf('class="btn-row"'));
  assert.ok(NUT.indexOf('id="przepisy-szukaj"') > NUT.indexOf('id="paliwo-przepisy"') && NUT.indexOf('id="przepisy-szukaj"') < NUT.indexOf('id="dz-zwij"'));
  assert.match(NUT, /placeholder="Wpisz danie albo składniki"/); assert.match(NUT, /<span class="przepisy-znacznik">od trenerów<\/span><\/button>/);
});
