/* BLIZNA 569 (10.12.2026): Jedzenie, porządki dziennika po nowym pierwszym ekranie (568).
   1) miniatury posiłków bez losowych zdjęć: zdjęcie tylko gdy zrobił je użytkownik (posiłki nie przechowują zdjęcia użytkownika), w innym razie ikona pory posiłku;
   2) powitanie po polsku, opisuje pierwszy ekran, nie licznik kalorii;
   3) pasek Szukaj, Skanuj, Zdjęcie widać tylko przy rozwiniętym dzienniku;
   4) „Zaproponuj posiłek” i „Biblioteka przepisów” (AI) we wnętrzu dziennika. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const NUT = fs.readFileSync(path.join(__dirname, '..', 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };

const MEAL_TYPES = [{ key: 'breakfast', label: 'Śniadanie', iconSvg: '<i></i>' }, { key: 'lunch', label: 'Lunch', iconSvg: '<i></i>' }, { key: 'snack', label: 'Przekąska', iconSvg: '<i></i>' }];
const POSILKI = [
  { id: 'm1', name: 'Owsianka z bananem', meal_type: 'breakfast', eaten_at: '2026-12-10T07:30:00', kcal: 420, protein_g: 14, carbs_g: 68, fat_g: 9, weight_g: 300 },
  { id: 'm2', name: 'Jogurt', meal_type: 'snack', eaten_at: '2026-12-10T16:00:00', kcal: 150, protein_g: 9, carbs_g: 12, fat_g: 6 },
  { id: 'm3', name: 'Stary typ', meal_type: 'meal', eaten_at: '2026-12-10T13:00:00', kcal: 600, protein_g: 40, carbs_g: 70, fat_g: 15 }
];

function stronaPosilkow() {
  const wrap = { innerHTML: '' }; const wywolania = [];
  const ctx = vm.createContext({ window: {}, document: { getElementById: (id) => (id === 'meal-slots' ? wrap : null) }, MEAL_TYPES, _todayMeals: POSILKI, console, Math, Date,
    escapeHtml: (s) => String(s), mealIcHtml: (typ, rozm) => { wywolania.push([typ, rozm]); return '<svg data-ikona="' + typ + '"></svg>'; },
    getFoodImageSync: () => { throw new Error('losowe zdjęcie'); }, cssUrlJedzenia: () => { throw new Error('adres zdjęcia'); }, prefetchFoodImages: () => { throw new Error('pobieranie zdjęć'); }, prefetchAndUpdateMealImages: () => { throw new Error('podmiana zdjęć'); } });
  ctx.window = ctx;
  vm.runInContext(wytnij(NUT, 'function renderMealSlots', 'function addMealToSlot(') + '\nthis.f = renderMealSlots;', ctx);
  ctx.f();
  return { html: wrap.innerHTML, wywolania };
}

test('(1) miniatury posiłków: ikona pory posiłku, żadnego losowego zdjęcia, żadnego tła z adresem', () => {
  const s = stronaPosilkow();
  assert.equal((s.html.match(/meal-slot-item-icon meal-ikona/g) || []).length, 3, 'trzy miniatury jako ikony');
  assert.doesNotMatch(s.html, /background-image|url\(|data-meal-name/);
  assert.deepEqual(s.wywolania.map((w) => w[0]).sort(), ['breakfast', 'meal', 'snack'], 'ikona z pory posiłku (w tym stary typ „meal”)');
  assert.match(s.html, /data-ikona="breakfast"/);
  for (const zakazane of ['getFoodImageSync', 'prefetchAndUpdateMealImages', 'prefetchFoodImages']) assert.ok(!NUT.includes(zakazane + '('), 'strona nie woła ' + zakazane);
  const szybkie = wytnij(NUT, 'window._quickAddCache = {};', 'async function quickAddMeal');
  assert.match(szybkie, /quick-card-thumb meal-ikona/); assert.doesNotMatch(szybkie, /background-image|cssUrlJedzenia|getFoodImageSync/);
  const legacy = wytnij(NUT, 'function renderMealsList', '// LEGACY: stara funkcja deleteMeal');
  assert.match(legacy, /class="meal-icon" aria-hidden="true">\$\{mealIcHtml\(m\.meal_type, 22\)\}/); assert.doesNotMatch(legacy, /background-image|cssUrlJedzenia|getFoodImageSync/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'css', 'dziennik.css'), 'utf8'), /\.meal-ikona \{ display: flex;/);
});

test('(2) powitanie po polsku, o pierwszym ekranie, bez licznika kalorii', () => {
  const od = NUT.indexOf('id="onboarding"'), doo = NUT.indexOf('id="ob-btn-next"');
  assert.ok(od > 0 && doo > od);
  const tekst = NUT.slice(od, doo).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<option[\s\S]*?<\/option>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');   /* opcje formularza profilu (cel z korektą kcal) to nie treść powitania */
  assert.doesNotMatch(tekst, /barcode|\btap\b|tracker|Nutrition|\bAI\b|kcal|kalori|Dashboard|scan\b|search\b/i);
  for (const fraza of ['Witaj w Jedzeniu', 'Paliwo na dziś', 'Dziennik posiłków', 'kod kreskowy', 'rozpoznamy składniki ze zdjęcia']) assert.ok(new RegExp(fraza, 'i').test(tekst), fraza);
  assert.match(tekst, /To ogólne wskazówki, nie dieta/);
});

function pasek(otwarty, widok) {
  const el = {}; const dom = (id) => el[id] || (el[id] = { style: { display: id === 'fab-row' ? 'none' : '' }, hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, classList: { toggle() {} } });
  const ctx = vm.createContext({ document: { getElementById: dom }, console, loadWeekView() {}, loadHistoryView() {}, zaladujTydzien() {}, ulubOtworz() {} });
  vm.runInContext(wytnij(NUT, 'function ustawDziennik', 'function tekstLicznikaPosilkow') + '\n' + wytnij(NUT, 'function switchTab', '// ═══════════════════════════════════════════════════════') + '\nthis.f = { ustawDziennik, przelaczDziennik, odswiezPasekDodawania, switchTab };', ctx);
  return { f: ctx.f, el: dom };
}

test('(3) pasek Szukaj, Skanuj, Zdjęcie (od 572): widać zawsze na karcie „Dzisiaj”, także przy zwiniętym dzienniku; znika na Tygodniu i w Ulubionych', () => {
  assert.match(NUT, /<div class="fab-row" id="fab-row">/);
  const s = pasek();
  s.f.ustawDziennik(false); assert.equal(s.el('fab-row').style.display, '', 'zwinięty dziennik: pasek jest');
  s.f.przelaczDziennik(); assert.equal(s.el('fab-row').style.display, '', 'rozwinięty: pasek jest'); s.f.przelaczDziennik(); assert.equal(s.el('fab-row').style.display, '');
  s.f.switchTab('week'); assert.equal(s.el('fab-row').style.display, 'none', 'Tydzień: bez paska'); s.f.switchTab('ulubione'); assert.equal(s.el('fab-row').style.display, 'none');
  s.f.switchTab('today'); assert.equal(s.el('fab-row').style.display, '', 'powrót na „Dzisiaj”: pasek wraca');
});

test('(4) „Zaproponuj posiłek”, „Biblioteka przepisów” i „Często jadane” (od 572) poza wnętrzem dziennika, pod jego paskiem; cytat dnia usunięty', () => {
  const od = NUT.indexOf('id="dz-zwij-tresc"'), doo = NUT.indexOf('<!-- blizna-572: Często jadane');
  assert.ok(od > 0 && doo > od);
  const dz = NUT.slice(od, doo);
  for (const w of ['class="fridge-row', 'id="przepisy-wyniki"', 'id="quick-add-wrap"']) {
    assert.ok(!dz.includes(w), 'nie w dzienniku: ' + w);
  }
  for (const w of ['class="fridge-row', 'id="przepisy-wyniki"']) { const x = NUT.indexOf(w); assert.ok(x > NUT.indexOf('id="paliwo-karta"') && x < NUT.indexOf('id="dz-zwij"'), 'nad dziennikiem, pod kartą Paliwa i przepisami: ' + w); }
  { const x = NUT.indexOf('id="quick-add-wrap"'); assert.ok(x > doo && x < NUT.indexOf('id="zgoda-trenera"'), 'Często jadane pod dziennikiem, nad wierszem trenera'); }
  assert.ok(!NUT.includes('id="quote-card"'), 'cytat dnia usunięty w 570');
});
