// BLIZNA 606c (14.12.2026): blok „Twój start” w formularzu Generała (decyzja Filipa).
//  1. wyszukiwarka biegu na górze; wybrany bieg = plakietka „Nazwa · data” z „zmień”, data i dystans wpisują się same,
//  2. pole „Data startu” ZAWSZE widoczne (min = jutro); ręczna zmiana daty odpina bieg, dystans zostaje,
//  3. pigułki „za 8 / 12 / 16 tyg.” wpisują datę liczoną w kodzie (nie z tekstu),
//  4. link „Nie ma go na liście? Podaj datę startu” z 477 usunięty (testy 477 dostosowane świadomie),
//  5. telemetria: generator_proby.szczegoly.zrodlo_daty = bieg | recznie | pigulka.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('../js/generator-planu.js');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');

function wytnij(poczatek, koniec) {
  const i = HTML.indexOf(poczatek), j = HTML.indexOf(koniec, i + 1);
  assert.ok(i >= 0 && j > i, 'nie znaleziono: ' + poczatek);
  return HTML.slice(i, j);
}
const FORMULARZ = wytnij('<div id="gen-modal"', '<div id="gen-wynik"');

/** Stały zegar: poniedziałek 14.12.2026 (czas lokalny). */
const Stala = class extends Date { constructor(...a) { if (a.length === 0) super(2026, 11, 14, 10, 0, 0); else super(...a); } };

function el(id, dod) {
  const kl = new Set();
  const e = Object.assign({
    id, style: { display: '' }, value: '', textContent: '', innerHTML: '', fokus: 0, attrs: {},
    focus() { this.fokus++; },
    getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; },
    classList: { toggle(k, on) { if (on === undefined) on = !kl.has(k); if (on) kl.add(k); else kl.delete(k); }, has: (k) => kl.has(k) }
  }, dod || {});
  return e;
}

function swiat() {
  const piguly = [8, 12, 16].map((n) => el('tyg' + n, { attrs: { 'data-tyg': String(n) } }));
  const dystansy = ['5k', '10k', 'half', 'marathon'].map((k) => el('d-' + k, { attrs: { onclick: "genSelDystans(this,'" + k + "')" } }));
  const e = {
    'gen-race-input': el('gen-race-input'), 'gen-date-input': el('gen-date-input'), 'gen-suggest': el('gen-suggest', { style: { display: 'block' } }),
    'gen-race-szukaj': el('gen-race-szukaj'), 'gen-race-plakietka': el('gen-race-plakietka', { style: { display: 'none' } }), 'gen-race-plakietka-tekst': el('gen-race-plakietka-tekst')
  };
  let blad = '', etykiet = 0, sciany = 0, rysowan = 0;
  const ctx = {
    window: { GeneratorPlanu: G }, Date: Stala, isNaN, parseInt, String, Array, Object,
    document: {
      getElementById: (id) => e[id] || null,
      querySelectorAll: (s) => (s === '#gen-tyg-pigulki .type-pill' ? piguly : s === '#gen-dystans .type-pill' ? dystansy : [])
    },
    _genBlad: (t) => { blad = t; }, _genCelEtykieta: () => { etykiet++; },
    /* 606g: zmiana daty i dystansu odświeża ściany wczesne i blok „Twój poziom”; tu liczymy tylko wywołania (zachowanie: blizna-606g) */
    _genScianyWczesne: () => { sciany++; }, _genPoziomRysuj: () => { rysowan++; }
  };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  const kod = 'let _genRaceDate = null, _genZrodloDaty = null, _genDystans = null;\n'
    + wytnij('function _genKluczDaty(d)', 'async function genUlozPlan()')
    + wytnij('/* ── 606c: blok „Twój start”.', 'window.genZmienBieg = genZmienBieg;')
    + wytnij('function _genDystansZKm', '/* 606b: lista podpowiedzi biegów')
    + wytnij('/** 606c: źródło daty startu', 'function _genZalogujProbe')
    + '\n;globalThis.S = { plus: _genDataPlusDni, pick: window.genPickRace, zmien: genZmienBieg, recznie: genDataRecznie, tyg: genDataZaTyg, szcz: _genSzczegolyZeZrodlem,'
    + ' zrodlo: () => _genZrodloDaty, race: () => _genRaceDate, dystans: () => _genDystans };';
  vm.runInContext(kod, ctx);
  return { S: ctx.S, e, piguly, dystansy, blad: () => blad, etykiet: () => etykiet, sciany: () => sciany, rysowan: () => rysowan };
}
const wlaczone = (b) => b.classList.has('on');

test('(3) data „za N tygodni” liczy kod: 8, 12, 16 tygodni i jutro od stałego zegara', () => {
  const w = swiat();
  assert.strictEqual(w.S.plus(1), '2026-12-15');
  assert.strictEqual(w.S.plus(8 * 7), '2027-02-08');
  assert.strictEqual(w.S.plus(12 * 7), '2027-03-08');
  assert.strictEqual(w.S.plus(16 * 7), '2027-04-05');
  assert.strictEqual(w.S.plus(1, new Date(2028, 1, 28)), '2028-02-29', 'rok przestępny');
  assert.strictEqual(w.S.plus(1, new Date(2026, 11, 31)), '2027-01-01', 'przejście roku');
  assert.strictEqual(w.S.plus(7, new Date(2027, 2, 27)), '2027-04-03', 'zmiana czasu nie przesuwa dnia');
});

test('(3) pigułka wpisuje datę, zaznacza się, ustawia źródło i zeruje komunikat', () => {
  const w = swiat();
  w.S.tyg(w.piguly[1]);
  assert.strictEqual(w.e['gen-date-input'].value, '2027-03-08');
  assert.deepStrictEqual(w.piguly.map(wlaczone), [false, true, false]);
  assert.strictEqual(w.S.zrodlo(), 'pigulka');
  w.S.tyg(w.piguly[2]);
  assert.strictEqual(w.e['gen-date-input'].value, '2027-04-05');
  assert.deepStrictEqual(w.piguly.map(wlaczone), [false, false, true]);
  w.S.tyg(el('zly', { attrs: { 'data-tyg': 'abc' } }));
  assert.strictEqual(w.e['gen-date-input'].value, '2027-04-05', 'zły atrybut nic nie zmienia');
  assert.strictEqual(w.S.zrodlo(), 'pigulka');
});

test('(1) wybór biegu: plakietka „Nazwa · data”, wyszukiwarka schowana, data i dystans wpisane, źródło „bieg”', () => {
  const w = swiat();
  w.S.pick('id1', 'Półmaraton Testowy', '2027-04-18', '21.0975');
  assert.strictEqual(w.S.race(), '2027-04-18');
  assert.strictEqual(w.e['gen-date-input'].value, '2027-04-18');
  assert.match(w.e['gen-race-plakietka-tekst'].textContent, /^Półmaraton Testowy · 18 .*2027$/);
  assert.strictEqual(w.e['gen-race-plakietka'].style.display, 'flex');
  assert.strictEqual(w.e['gen-race-szukaj'].style.display, 'none');
  assert.strictEqual(w.e['gen-suggest'].style.display, 'none');
  assert.strictEqual(w.S.dystans(), 'half');
  assert.deepStrictEqual(w.dystansy.map(wlaczone), [false, false, true, false]);
  assert.strictEqual(w.S.zrodlo(), 'bieg');
});

test('(2) ręczna zmiana daty odpina bieg (plakietka znika, dystans zostaje); ta sama data nie odpina', () => {
  const w = swiat();
  w.S.pick('id1', 'Półmaraton Testowy', '2027-04-18', '21.1');
  w.S.recznie();
  assert.strictEqual(w.S.race(), '2027-04-18', 'ta sama data: bieg zostaje');
  assert.strictEqual(w.S.zrodlo(), 'bieg');
  w.e['gen-date-input'].value = '2027-05-02';
  w.S.recznie();
  assert.strictEqual(w.S.race(), null);
  assert.strictEqual(w.e['gen-race-plakietka'].style.display, 'none');
  assert.strictEqual(w.e['gen-race-szukaj'].style.display, '');
  assert.strictEqual(w.e['gen-race-input'].value, '', 'pole wyszukiwarki czyste');
  assert.strictEqual(w.e['gen-date-input'].value, '2027-05-02', 'data zostaje taka, jak wpisał człowiek');
  assert.strictEqual(w.S.dystans(), 'half', 'dystans zostaje');
  assert.strictEqual(w.S.zrodlo(), 'recznie');
  w.e['gen-date-input'].value = '';
  w.S.recznie();
  assert.strictEqual(w.S.zrodlo(), null, 'puste pole = brak źródła');
});

test('(2) ręczna data zdejmuje zaznaczenie pigułki, pigułka odpina bieg', () => {
  const w = swiat();
  w.S.tyg(w.piguly[0]);
  w.e['gen-date-input'].value = '2027-02-20'; w.S.recznie();
  assert.deepStrictEqual(w.piguly.map(wlaczone), [false, false, false]);
  assert.strictEqual(w.S.zrodlo(), 'recznie');
  w.S.pick('id1', 'Bieg', '2027-04-18', null);
  w.S.tyg(w.piguly[0]);
  assert.strictEqual(w.S.race(), null);
  assert.strictEqual(w.e['gen-race-plakietka'].style.display, 'none');
  assert.strictEqual(w.e['gen-race-szukaj'].style.display, '');
  assert.strictEqual(w.S.zrodlo(), 'pigulka');
});

test('(1) „zmień”: wraca wyszukiwarka z fokusem, data zostaje (źródło „ręcznie”), a bez daty źródła nie ma', () => {
  const w = swiat();
  w.S.pick('id1', 'Półmaraton Testowy', '2027-04-18', '21.1');
  w.S.zmien();
  assert.strictEqual(w.e['gen-race-plakietka'].style.display, 'none');
  assert.strictEqual(w.e['gen-race-szukaj'].style.display, '');
  assert.strictEqual(w.e['gen-race-input'].fokus, 1);
  assert.strictEqual(w.e['gen-date-input'].value, '2027-04-18');
  assert.strictEqual(w.S.zrodlo(), 'recznie');
  assert.strictEqual(w.S.race(), null);
  w.e['gen-date-input'].value = ''; w.S.zmien();
  assert.strictEqual(w.S.zrodlo(), null);
});

test('(5) telemetria: źródło daty dołączone do szczegółów, bez mutowania i bez źródła bez zmian', () => {
  const w = swiat();
  const baza = { wariant: 'PIERWSZY_PLAN' };
  assert.strictEqual(w.S.szcz(baza), baza, 'bez źródła ten sam obiekt');
  assert.strictEqual(w.S.szcz(null), null);
  w.S.tyg(w.piguly[0]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.S.szcz(baza))), { wariant: 'PIERWSZY_PLAN', zrodlo_daty: 'pigulka' });
  assert.deepStrictEqual(baza, { wariant: 'PIERWSZY_PLAN' }, 'wejście nietknięte');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.S.szcz(null))), { zrodlo_daty: 'pigulka' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.S.szcz([1, 2]))), { zrodlo_daty: 'pigulka' });
  w.S.pick('id1', 'Bieg', '2027-04-18', null);
  assert.strictEqual(w.S.szcz({ a: 1 }).zrodlo_daty, 'bieg');
  w.e['gen-date-input'].value = '2027-06-01'; w.S.recznie();
  assert.strictEqual(w.S.szcz({ a: 1 }).zrodlo_daty, 'recznie');
});

test('(5) telemetria jest wpięta w zapis próby (plan i odmowa) i zerowana przy otwarciu formularza', () => {
  assert.match(HTML, /szczegoly: _genSzczegolyZeZrodlem\(_genSzczegolyPoziomu\(w\.ok\s*\n\s*\? \(function \(o\)/);
  assert.match(HTML, /: \(\(w\.sciana && w\.sciana\.szczegoly\) \|\| null\), w, poziom\)\),\n\s*\/\* Znacznik sesyjny/);
  assert.match(HTML, /function openGenModal\(\) \{\n  _genDystans = null; _genDni = null; _genRaceDate = null; _genFbDystans = null; _genZrodloDaty = null;/);
});

test('(2) pole daty: min = jutro liczone przy otwarciu, data w przeszłości zatrzymana przed silnikiem', () => {
  assert.match(HTML, /if \(di\) \{ di\.value = ''; di\.min = _genDataPlusDni\(1\); \}/);
  assert.match(HTML, /if \(data < _genDataPlusDni\(1\)\) \{ _genBlad\('Data startu musi być w przyszłości\.'\); return; \}/);
  assert.doesNotMatch(FORMULARZ, /<input id="gen-date-input"[^>]* min="\d/, 'brak zaszytej daty min w znaczniku (zestarzałaby się)');
  assert.match(HTML, /const data = \(document\.getElementById\('gen-date-input'\)\.value \|\| ''\)\.trim\(\);/);
});

test('(4) znaczniki: blok „Twój start” na górze formularza, data zawsze widoczna, trzy pigułki, link z 477 usunięty', () => {
  const i = (id) => FORMULARZ.indexOf('id="' + id + '"');
  for (const id of ['gen-start', 'gen-race-szukaj', 'gen-race-input', 'gen-suggest', 'gen-race-plakietka', 'gen-race-plakietka-tekst', 'gen-date-input', 'gen-tyg-pigulki', 'gen-dystans'])
    assert.strictEqual(FORMULARZ.split('id="' + id + '"').length - 1, 1, id);
  assert.ok(i('gen-start') < i('gen-race-input') && i('gen-race-input') < i('gen-race-plakietka') && i('gen-race-plakietka') < i('gen-date-input') && i('gen-date-input') < i('gen-tyg-pigulki') && i('gen-tyg-pigulki') < i('gen-dystans'),
    'kolejność: wyszukiwarka, plakietka, data, pigułki, dopiero potem dystans');
  const piguly = [...FORMULARZ.matchAll(/<button type="button" class="type-pill" data-tyg="(\d+)" onclick="genDataZaTyg\(this\)">([^<]+)<\/button>/g)].map((m) => [Number(m[1]), m[2]]);
  assert.deepStrictEqual(piguly, [[8, 'za 8 tyg.'], [12, 'za 12 tyg.'], [16, 'za 16 tyg.']]);
  assert.match(FORMULARZ, /<button type="button" class="gen-link"[^>]*onclick="genZmienBieg\(\)">zmień<\/button>/);
  assert.match(FORMULARZ, /<input id="gen-date-input" type="date" onchange="genDataRecznie\(\)" oninput="genDataRecznie\(\)"/);
  assert.match(FORMULARZ, /<div id="gen-race-szukaj" style="margin-bottom:6px;position:relative;">/, 'wyszukiwarka widoczna od początku');
  assert.match(FORMULARZ, /<div id="gen-race-plakietka" style="display:none;/, 'plakietka schowana, dopóki nie wybrano biegu');
  assert.match(HTML, /_genPokazSzukajke\(\); _genZaznaczTyg\(null\);\n/, 'otwarcie formularza przywraca wyszukiwarkę i zdejmuje pigułkę');
  assert.doesNotMatch(HTML, /gen-data-pokaz|gen-data-blok|genPokazDate|_genSchowajDate|gen-race-linked|Nie ma go na liście/);
  assert.match(HTML, /window\.genZmienBieg = genZmienBieg; window\.genDataRecznie = genDataRecznie; window\.genDataZaTyg = genDataZaTyg;/);
});

test('(3) pigułki nie niosą daty w tekście: liczba tygodni jest w atrybucie, a datę liczy _genDataPlusDni', () => {
  const fn = wytnij('function genDataZaTyg(btn)', '\n}\n');
  assert.match(fn, /parseInt\(btn && btn\.getAttribute\('data-tyg'\), 10\)/);
  assert.match(fn, /_genDataPlusDni\(tyg \* 7\)/);
  assert.doesNotMatch(fn, /textContent|innerText|innerHTML/, 'nie czyta tekstu pigułki');
});

test('(5) ścieżka „bliższy start” czyści też plakietkę, pigułki i źródło daty', () => {
  const fn = wytnij('function genSciezkaBlizszyStart(dystans)', '\n}\n');
  assert.match(fn, /_genOdepnijBieg\(\); _genZaznaczTyg\(null\); _genZrodloDaty = null;/);
});
