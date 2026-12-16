// BLIZNA 606b (14.12.2026): poprawki formularza Generała po teście Filipa na produkcji.
//  (2) sekundy celu zaczynają puste (wpisane „00” wyglądało jak podany cel),
//  (3) wybór biegu z kalendarza startów ustawia dystans i nagłówek celu,
//  (4) lista podpowiedzi jest w przepływie (nie przykrywa pigułek dni) i zamyka się sama.
// Punkt (1): pole daty było schowane za linkiem od blizny 477 (2.12), więc to nie regresja 606; test pilnuje, że dalej tak jest
// i że przy „Brak w kalendarzu” pole daty samo się pokazuje.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('../js/generator-planu.js');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8');

function wytnij(poczatek, koniec) {
  const i = HTML.indexOf(poczatek), j = HTML.indexOf(koniec, i);
  assert.ok(i >= 0 && j > i, 'nie znaleziono: ' + poczatek);
  return HTML.slice(i, j);
}

function pole(wartosc) { return { value: wartosc }; }
function ctxCzas(pola) {
  const ctx = { window: {}, document: { getElementById: (id) => pola[id] || null } };
  vm.createContext(ctx);
  vm.runInContext(wytnij('var SEKUNDY_DOMYSLNE', '/* NAGROBEK (07.10.2026)') + '\n;globalThis.API = { stan: _czasStan, sek: _czasZPol, reset: _czasResetPol, html: _czasPolaHtml, dom: SEKUNDY_DOMYSLNE };', ctx);
  return ctx.API;
}

test('(2) sekundy celu startują puste: znacznik, reset i stan „pusty”', () => {
  const pola = { 'gen-cel-h': pole('9'), 'gen-cel-m': pole('9'), 'gen-cel-s': pole('9') };
  const A = ctxCzas(pola);
  assert.strictEqual(A.dom, '');
  A.reset('gen-cel');
  assert.strictEqual(pola['gen-cel-h'].value, '');
  assert.strictEqual(pola['gen-cel-m'].value, '');
  assert.strictEqual(pola['gen-cel-s'].value, '');
  assert.strictEqual(A.stan('gen-cel'), 'pusty');
  assert.strictEqual(A.sek('gen-cel'), null);
  const html = A.html('gen-cel');
  assert.doesNotMatch(html, /value="00"/, 'żadne pole nie może startować od „00”');
  assert.strictEqual((html.match(/value=""/g) || []).length, 3);
});

test('(2) puste sekundy dalej znaczą zero, a same sekundy to cel niepełny', () => {
  const pola = { 'gen-cel-h': pole(''), 'gen-cel-m': pole('28'), 'gen-cel-s': pole('') };
  const A = ctxCzas(pola);
  assert.strictEqual(A.stan('gen-cel'), 'ok');
  assert.strictEqual(A.sek('gen-cel'), 28 * 60);
  pola['gen-cel-m'].value = ''; pola['gen-cel-s'].value = '30';
  assert.strictEqual(A.stan('gen-cel'), 'niepelny');
  pola['gen-cel-h'].value = '1'; pola['gen-cel-m'].value = '40'; pola['gen-cel-s'].value = '59';
  assert.strictEqual(A.sek('gen-cel'), 3600 + 40 * 60 + 59);
});

function ctxBieg() {
  const klasy = [];
  const piguly = ['5k', '10k', 'half', 'marathon'].map((k) => {
    const b = { onclick: "genSelDystans(this,'" + k + "')", on: false, getAttribute(n) { return n === 'onclick' ? this.onclick : null; }, classList: { toggle(c, v) { b.on = !!v; } } };
    return b;
  });
  const el = { 'gen-race-input': pole(''), 'gen-date-input': pole(''), 'gen-suggest': { style: { display: 'block' }, innerHTML: 'x' }, 'gen-race-plakietka': { style: {} }, 'gen-race-plakietka-tekst': { textContent: '' }, 'gen-race-szukaj': { style: {} } };
  let etykiet = 0;
  const ctx = {
    window: { GeneratorPlanu: G }, _genDystans: null, _genRaceDate: null,
    document: { getElementById: (id) => el[id] || null, querySelectorAll: () => piguly },
    _genCelEtykieta: () => { etykiet++; }, _genZaznaczTyg: () => {}, _genBlad: () => {},
    _genScianyWczesne: () => {}, _genPoziomRysuj: () => {}   /* 606g: odświeżenie ścian wczesnych i bloku „Twój poziom”; zachowanie w blizna-606g */
  };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(wytnij('function _genDystansZKm', '/* 606b: lista podpowiedzi biegów') + '\n;globalThis.API = { z: _genDystansZKm, wybierz: window.genPickRace };', ctx);
  return { ctx, el, piguly, etykiet: () => etykiet };
}

test('(3) kilometry biegu → klucz dystansu (granice i brak zgadywania)', () => {
  const { ctx } = ctxBieg();
  const z = ctx.API.z;
  for (const [km, k] of [[5, '5k'], ['5.0', '5k'], [10, '10k'], [21.0975, 'half'], [21.1, 'half'], [42.195, 'marathon'], [42.2, 'marathon']]) assert.strictEqual(z(km), k, String(km));
  for (const km of [null, '', undefined, 0, -3, 7, 15, 30, 50, 100, 'abc']) assert.strictEqual(z(km), null, String(km));
  for (const k of ['5k', '10k', 'half', 'marathon']) assert.ok(G.DYSTANSE[k], 'silnik zna dystans ' + k);
});

test('(3) wybór półmaratonu z listy ustawia dystans, pigułkę i nagłówek celu', () => {
  const { ctx, el, piguly, etykiet } = ctxBieg();
  ctx._genDystans = '5k'; piguly[0].on = true;
  ctx.API.wybierz('id1', 'Półmaraton Testowy', '2027-04-12', '21.0975');
  assert.strictEqual(ctx._genDystans, 'half');
  assert.deepStrictEqual(piguly.map((b) => b.on), [false, false, true, false]);
  assert.ok(etykiet() >= 1, 'nagłówek celu odświeżony');
  assert.strictEqual(el['gen-race-input'].value, 'Półmaraton Testowy');
  assert.strictEqual(el['gen-date-input'].value, '2027-04-12');
  assert.match(el['gen-race-plakietka-tekst'].textContent, /^Półmaraton Testowy · 12 .*2027$/);   /* 606c: plakietka „Nazwa · data” zamiast zielonej linii */
  assert.strictEqual(el['gen-suggest'].style.display, 'none');
});

test('(3) bieg bez znanego dystansu nie rusza wyboru człowieka', () => {
  const { ctx, piguly, etykiet } = ctxBieg();
  ctx._genDystans = '10k'; piguly[1].on = true;
  ctx.API.wybierz('id2', 'Bieg Dziwny', '2027-05-01', '7');
  assert.strictEqual(ctx._genDystans, '10k');
  assert.deepStrictEqual(piguly.map((b) => b.on), [false, true, false, false]);
  assert.strictEqual(etykiet(), 0);
  ctx.API.wybierz('id3', 'Bieg Bez Km', '2027-05-01', null);
  assert.strictEqual(ctx._genDystans, '10k');
});

test('(3) wiersz podpowiedzi niesie dystans, a klik przekazuje go do wyboru', () => {
  assert.match(HTML, /data-data="' \+ e\(r\.date\) \+ '" data-km="' \+ e\(r\.distance_km == null \? '' : r\.distance_km\) \+ '"'/);
  assert.match(HTML, /window\[f\]\(w\.getAttribute\('data-race-id'\), w\.getAttribute\('data-nazwa'\), w\.getAttribute\('data-data'\), w\.getAttribute\('data-km'\)\)/);
  assert.match(HTML, /sb\.from\('races'\)\s*\.select\('id,name,date,city,distance_km'\)/);
});

test('(4) lista podpowiedzi jest w przepływie, nie nakładką, i zamyka się po kliknięciu poza nią oraz Escape', () => {
  const m = /<div id="gen-suggest" style="([^"]*)"/.exec(HTML);
  assert.ok(m, 'jest #gen-suggest');
  assert.doesNotMatch(m[1], /position:absolute/, 'nakładka przykrywała pigułki dni');
  assert.match(m[1], /position:relative/);
  assert.match(HTML, /document\.addEventListener\('click', function \(ev\) \{\s*const sg = document\.getElementById\('gen-suggest'\);/);
  assert.match(HTML, /if \(sg\.contains\(ev\.target\) \|\| ev\.target\.id === 'gen-race-input'\) return;\s*sg\.style\.display = 'none';/);
  assert.match(HTML, /ev\.key !== 'Escape'/);
});

test('(4) zachowanie nasłuchów: klik poza listą ją chowa, klik w listę i w pole biegu nie', () => {
  const sg = { style: { display: 'block' }, contains: (t) => t === 'wiersz' };
  const nasluch = {};
  const ctx = { document: { addEventListener: (n, f) => { nasluch[n] = f; }, getElementById: () => sg } };
  vm.createContext(ctx);
  vm.runInContext(wytnij('document.addEventListener(\'click\', function (ev) {\n  const sg = document.getElementById(\'gen-suggest\')', '/* Poziom wyjściowy'), ctx);
  nasluch.click({ target: 'wiersz' }); assert.strictEqual(sg.style.display, 'block');
  nasluch.click({ target: { id: 'gen-race-input' } }); assert.strictEqual(sg.style.display, 'block');
  nasluch.click({ target: { id: 'gen-dni' } }); assert.strictEqual(sg.style.display, 'none');
  sg.style.display = 'block'; nasluch.keydown({ key: 'Enter' }); assert.strictEqual(sg.style.display, 'block');
  nasluch.keydown({ key: 'Escape' }); assert.strictEqual(sg.style.display, 'none');
});

test('(1) data startu: link z 477 usunięty w 606c, pole daty zawsze widoczne (zachowanie: blizna-606c)', () => {
  assert.doesNotMatch(HTML, /gen-data-pokaz|gen-data-blok|genPokazDate/);
  assert.match(HTML, /<input id="gen-date-input" type="date"/);
});
