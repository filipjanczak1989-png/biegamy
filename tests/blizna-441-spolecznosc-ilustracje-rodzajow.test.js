// Blizna #441 (1.12.2026) — tablica Społeczności bierze wspólny zestaw ilustracji rodzajów (assets/ui/rodzaje/), ten sam co nowe Dziś.
//
//   Reguły powtórzone z js/dzis-nowy.mjs CO DO ZNAKU (tablica nie woła Dziś: bywa niezaładowane), więc test porównuje obie kopie:
//   słowa podtypów, liczbę wariantów (bieg 4, reszta 3), wariant z FNV-1a i regułę sąsiadów — na tych samych danych wynik musi być ten sam.
//   Ilustracja 44 px stoi przy km, rodzaj słowem po imieniu (jak kafel Społeczność w Dziś); prawa strona wiersza ma tę samą minimalną
//   szerokość co w Dziś (68 px), żeby obrazki stały w jednej kolumnie. Listy typów biegowych w module NIE MA: bieg rozpoznaje window.isRunType.
//   Gdy Dziś zmieni wybór sceny biegu (pora dnia), ten test zaświeci się na czerwono i wskaże, co dostosować.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), DZIS = czytaj('js/dzis-nowy.mjs');
const BIEGOWE = ['spokojny', 'bieg spokojny', 'wybieganie', 'długi', 'tempo', 'progresja', 'interwały', 'start', 'wyścig', 'regeneracja'];
const jestBiegiem = (t) => BIEGOWE.includes(String(t || '').toLowerCase().trim());

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 1, 20, 0, 0).getTime();
const os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;
const iso = (h, m = 0) => new Date(2026, 11, 1, h, m, 0).toISOString();

function strona(zdarzenia, zIsRunType = true) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [] };
  if (zIsRunType) win.isRunType = jestBiegiem;
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = { rpc: () => Promise.resolve({ data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) };
  return { win, korzen, B: win.BM_STYL_B, start: () => win.BM_SPOL.start(korzen, sb) };
}
/** Reguły z nowego Dziś, wycięte z pliku (bez uruchamiania całego modułu). */
function zDzis(isRunType) {
  const i = DZIS.indexOf('  var RODZAJE_KAT = "assets/ui/rodzaje/"'), j = DZIS.indexOf('  function ilustracjaRodzaju(', i);
  assert.ok(i > 0 && j > i, 'reguły rodzajów w js/dzis-nowy.mjs');
  return new Function('w', DZIS.slice(i, j) + '\nreturn { RODZAJE_KAT: RODZAJE_KAT, WARIANTOW: WARIANTOW, WARIANTY_RODZAJU: WARIANTY_RODZAJU, RODZAJ_SLOWA: RODZAJ_SLOWA, rodzajIlu: rodzajIlu, ileWariantow: ileWariantow, wariantZId: wariantZId, wariantyWpisow: wariantyWpisow };')({ isRunType });
}
const TYPY = ['Spokojny', 'Bieg spokojny', 'spokojny', 'Interwały', 'Tempo', 'Progresja', 'Regeneracja', 'Start', 'Wyścig', 'Wybieganie', 'Długi', 'Spacer', 'Marsz', 'Nordic walking', 'Rower', 'Siłownia', 'Wzmacniający',
  'Pływanie', 'Zastępczy', 'Joga', 'Odpoczynek', 'Orbitrek', 'inny', 'bieg', '', null, undefined, ' TEMPO ', 'Bieg w terenie'];

test('(1) reguły rodzaju i wariantu identyczne z nowym Dziś: stałe co do znaku, wynik ten sam dla każdego typu, id i listy', () => {
  const { B } = strona([]), D = zDzis(jestBiegiem);
  assert.equal(B.RODZAJE_KAT, D.RODZAJE_KAT); assert.equal(B.WARIANTOW, D.WARIANTOW); assert.deepEqual(JSON.parse(JSON.stringify(B.WARIANTY_RODZAJU)), JSON.parse(JSON.stringify(D.WARIANTY_RODZAJU)));
  assert.deepEqual(Array.from(B.RODZAJ_SLOWA).map((x) => [String(x[0]), x[1]]), D.RODZAJ_SLOWA.map((x) => [String(x[0]), x[1]]), 'słowa podtypów w tej samej kolejności');
  for (const typ of TYPY) for (const zBiegu of [true, false, undefined]) assert.equal(B.rodzajIlu(typ, zBiegu), D.rodzajIlu(typ, zBiegu), 'rodzaj: ' + typ + ' / ' + zBiegu);
  const RODZAJE = ['bieg', 'wybieganie', 'interwaly', 'tempo', 'regeneracja', 'start', 'spacer', 'rower', 'silownia', 'plywanie', 'inne'];
  assert.deepEqual([...new Set(TYPY.map((t) => B.rodzajIlu(t)))].sort(), RODZAJE.slice().sort(), 'jedenaście rodzajów');
  for (const r of RODZAJE.concat(['constructor', 'toString', '__proto__', ''])) assert.equal(B.ileWariantow(r), D.ileWariantow(r), 'liczba wariantów: ' + r);
  assert.equal(B.ileWariantow('bieg'), 4); assert.equal(B.ileWariantow('rower'), 3); assert.equal(B.ileWariantow('constructor'), 3, 'przez hasOwnProperty, nie zwykły odczyt');
  const IDS = ['', null, 'a', 'l1', os(1) + '|' + iso(8), os(2) + '|' + iso(9), '00000000-0000-4000-8000-000000000001', 'ł', 'x'.repeat(200)];
  for (const id of IDS) for (const n of [3, 4, 0, -1, undefined]) assert.equal(B.wariantZId(id, n), D.wariantZId(id, n), 'wariant: ' + id + ' mod ' + n);
  const listy = [[], [{ id: 'a', training_type: 'Spokojny' }], TYPY.map((t, i) => ({ id: 'w' + i, training_type: t })), Array.from({ length: 12 }, (_, i) => ({ id: 'ten-sam', training_type: 'Spokojny' })),
    Array.from({ length: 9 }, (_, i) => ({ id: 'r' + (i % 2), training_type: 'Rower' })), [{ id: 'k', training_type: 'Wybieganie', bieg: true }, { id: 'k', training_type: 'Wybieganie', bieg: true }, null, { id: 'k' }]];
  for (const l of listy) assert.deepEqual(Array.from(B.wariantyWpisow(l)), D.wariantyWpisow(l), 'lista ' + l.length + ' wpisów');
  const ten = Array.from(B.wariantyWpisow(listy[3])); for (let i = 1; i < ten.length; i++) assert.notEqual(ten[i], ten[i - 1], 'sąsiedzi tego samego rodzaju nie dostają tej samej sceny');
});

test('(2) adres ilustracji i komplet plików: każdy rodzaj × wariant w 96 i 144 px', () => {
  const { B } = strona([]);
  assert.equal(B.ikonaRodzaju('Rower', 0), 'assets/ui/rodzaje/rower-1'); assert.equal(B.ikonaRodzaju('Rower', 2), 'assets/ui/rodzaje/rower-3');
  assert.equal(B.ikonaRodzaju('Spokojny', 3), 'assets/ui/rodzaje/bieg-4'); assert.equal(B.ikonaRodzaju('Interwały', 1), 'assets/ui/rodzaje/interwaly-2');
  for (const zly of [3, 7, -1, 'x', null, undefined, NaN, 1.5]) assert.match(B.ikonaRodzaju('Rower', zly), zly === 1.5 ? /rower-2$/ : /rower-1$/, 'zły wariant = pierwszy: ' + zly);
  assert.equal(B.ikonaRodzaju('cokolwiek', 0, true), 'assets/ui/rodzaje/bieg-1', 'zBiegu jak w Dziś');
  const pliki = new Set(fs.readdirSync(path.join(KORZEN, 'assets/ui/rodzaje')));
  let ile = 0;
  for (const r of ['bieg', 'wybieganie', 'interwaly', 'tempo', 'regeneracja', 'start', 'spacer', 'rower', 'silownia', 'plywanie', 'inne']) for (let v = 1; v <= B.ileWariantow(r); v++) for (const bok of [96, 144]) { assert.ok(pliki.has(r + '-' + v + '-' + bok + '.webp'), 'brak pliku ' + r + '-' + v + '-' + bok); ile++; }
  assert.equal(ile, 68); assert.equal(pliki.size, 68, 'w katalogu nie ma plików spoza reguł');
});

test('(3) wiersz treningu: ilustracja 44 px przy km (1× i 2×, leniwie), rodzaj słowem po imieniu; inne zdarzenia bez ilustracji', async () => {
  const s = strona([
    { rodzaj: 'trening', klucz: 't:1', id: os(1), imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: iso(18), typ: 'Wybieganie', km: 12.4, awatar: null },
    { rodzaj: 'trening', klucz: 't:2', id: os(2), imie: 'Tomek', miasto: null, kiedy: iso(17), typ: 'Siłownia', km: null, awatar: null },
    { rodzaj: 'zapis', klucz: 'z:3', id: os(3), imie: 'Ola', miasto: null, kiedy: iso(16), bieg: 'Bieg Próbny', awatar: null },
    { rodzaj: 'odznaki', klucz: 'o:4:2026-12-01', id: os(4), imie: 'Piotr', miasto: null, kiedy: iso(15), odznaki: [], ile: 1, awatar: null },
  ]);
  await s.start(); await plukanie();
  const [bieg, sil, zapis, odzn] = zKlasa(s.korzen, 'sp-w');
  const ilu = zKlasa(bieg, 'sp-ilu'); assert.equal(ilu.length, 1);
  assert.match(ilu[0].getAttribute('src'), /^assets\/ui\/rodzaje\/wybieganie-[1-3]-96\.webp$/);
  const baza = ilu[0].getAttribute('src').replace('-96.webp', '');
  assert.equal(ilu[0].getAttribute('srcset'), baza + '-96.webp 1x, ' + baza + '-144.webp 2x');
  assert.deepEqual(['width', 'height', 'alt', 'loading', 'decoding'].map((a) => ilu[0].getAttribute(a)), ['44', '44', '', 'lazy', 'async']);
  const dzieci = bieg.childNodes.map((c) => c.className);
  assert.deepEqual(dzieci.slice(-3), ['sp-t', 'sp-ilu', 'sp-r'], 'kolejność: opis, ilustracja, km');
  assert.equal(zKlasa(bieg, 'sp-g')[0].textContent, 'Zuzanna Wybieganie', 'rodzaj słowem po imieniu');
  assert.equal(wszystkie(zKlasa(bieg, 'bmb-rodzaj')[0]).filter((x) => x.tagName === 'IMG').length, 0, 'bez małej ikony w linii');
  assert.match(zKlasa(sil, 'sp-ilu')[0].getAttribute('src'), /^assets\/ui\/rodzaje\/silownia-[1-3]-96\.webp$/, 'trening bez km też ma ilustrację');
  assert.equal(zKlasa(zapis, 'sp-ilu').length + zKlasa(odzn, 'sp-ilu').length, 0, 'zapis i odznaki: bez ilustracji rodzaju');
});

test('(4) styl: ilustracja 44 px z promieniem 12 px na tle klocków; prawa strona wiersza jak w Dziś (min. 68 px, co do znaku)', () => {
  assert.ok(MODUL.includes('"#spol-nowa .sp-ilu{flex:none;display:block;width:44px;height:44px;border-radius:12px;background:var(--bmb-tlo)}" +'));
  const wDzis = /#dzis-nowy \.dn-sp-p\{([^}]*)\}/.exec(DZIS), naTablicy = /#spol-nowa \.sp-p\{([^}]*)\}/.exec(MODUL);
  assert.ok(wDzis && naTablicy); assert.equal(naTablicy[1], wDzis[1], 'te same deklaracje co .dn-sp-p w Dziś');
  assert.match(naTablicy[1], /min-width:68px/);
  assert.match(/#spol-nowa \.sp-r\{([^}]*)\}/.exec(MODUL)[1], /min-width:68px/, 'wiersz bez km trzyma tę samą kolumnę');
  assert.match(MODUL, /--bmb-tlo:var\(--st-karta\)/);
});

test('(5) sąsiedzi na liście: ten sam rodzaj i ten sam wariant → następny; inne zdarzenie przerywa sąsiedztwo; klucz jak w kaflu Dziś', async () => {
  const { B } = strona([]);
  // dwa biegi tej samej osoby o tej samej chwili: ten sam klucz, więc ten sam wariant z FNV; reguła sąsiadów musi je rozdzielić
  const t = (klucz, h) => ({ rodzaj: 'trening', klucz, id: os(1), imie: 'Zuzanna', miasto: null, kiedy: iso(h), typ: 'Spokojny', km: 5, awatar: null });
  const src = async (zd) => { const s = strona(zd); await s.start(); await plukanie(); return zKlasa(s.korzen, 'sp-ilu').map((x) => x.getAttribute('src')); };
  const v0 = B.wariantZId(os(1) + '|' + iso(18), 4);
  const obok = await src([t('t:1', 18), t('t:2', 18), t('t:3', 18)]);
  assert.deepEqual(obok, [v0, (v0 + 1) % 4, v0].map((v) => 'assets/ui/rodzaje/bieg-' + (v + 1) + '-96.webp'), 'drugi dostaje następny wariant, trzeci wraca do swojego');
  const przerwane = await src([t('t:1', 18), { rodzaj: 'zapis', klucz: 'z:9', id: os(2), imie: 'Ola', miasto: null, kiedy: iso(18), bieg: 'Bieg Próbny', awatar: null }, t('t:2', 18)]);
  assert.deepEqual(przerwane, [v0, v0].map((v) => 'assets/ui/rodzaje/bieg-' + (v + 1) + '-96.webp'), 'zapis na bieg między treningami: sąsiedztwa nie ma');
  const rozne = await src([t('t:1', 18), Object.assign(t('t:2', 18), { typ: 'Rower' })]);
  assert.match(rozne[1], /rower-[1-3]-96\.webp$/, 'inny rodzaj: własny wariant bez przesunięcia');
  assert.ok(MODUL.includes('STYL_B.wariantyWpisow(_ciag.map(function (x) { return { id: x.id + "|" + x.kiedy, training_type: x.typ }; }))'), 'klucz osoba + chwila, jak w kaflu Społeczność w Dziś');
  assert.ok(DZIS.includes('{ id: b.id + "|" + b.kiedy, training_type: b.rodzaj, bieg: true }'), 'w Dziś klucz dalej ten sam; gdy się zmieni, dostosować tablicę');
});

test('(6) bieg rozpoznaje wspólna reguła strony, nie własna lista; bez niej bieg bez słowa podtypu to „inne”, jak w Dziś', async () => {
  assert.doesNotMatch(MODUL, /BIEGI = \[|"bieg spokojny"|"wyścig"\]/, 'lista typów biegowych nie jest kopiowana do modułu');
  assert.ok(MODUL.includes('if (!bieg) { try { bieg = typeof w.isRunType === "function" && !!w.isRunType(t); } catch (e) {} }'));
  const bez = strona([], false).B, D = zDzis(undefined);
  for (const typ of TYPY) assert.equal(bez.rodzajIlu(typ), D.rodzajIlu(typ), 'bez isRunType: ' + typ);
  assert.equal(bez.rodzajIlu('Spokojny'), 'inne'); assert.equal(bez.rodzajIlu('Interwały'), 'interwaly', 'słowa podtypów działają bez wspólnej reguły');
  assert.doesNotMatch(MODUL, /assets\/ui\/spolecznosc\/rodzaj-|"rodzaj-" \+/, 'stare sześć ikon nie jest już używane (pliki zostają w repo)');
});
