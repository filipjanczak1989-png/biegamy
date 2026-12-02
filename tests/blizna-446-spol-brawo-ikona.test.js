// Blizna #446 (1.12.2026) — przycisk braw ma ikonę w stylu B zamiast emoji.
//
//   Emoji dłoni wyglądało inaczej na każdym telefonie i odstawało od ilustracji stylu B. Teraz w przycisku jest mała ikona (kremowe
//   dłonie na morskim kole, wybór Filipa z planszy 1.12): koło z przezroczystym tłem, bo leży na przycisku w dwóch kolorach (obrys
//   przed brawem, akcent po brawie). Gdy plik nie dojdzie, wraca znak dłoni: przycisk nigdy nie zostaje pusty.
//   Karta stylu: docs/styl-b-ilustracje.md (rodzaj „ikona przycisku”).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const MODUL = fs.readFileSync(path.join(KORZEN, 'js', 'spolecznosc-nowa.mjs'), 'utf8').replace(/\r\n/g, '\n');
const KARTA = fs.readFileSync(path.join(KORZEN, 'docs', 'styl-b-ilustracje.md'), 'utf8');
const regula = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, 'brak reguły ' + sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };
const DLONIE = String.fromCodePoint(0x1F44F);

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarzenie(t) { (this._ls[t] || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime();
const os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;

function strona(zdarzenia, brawa = []) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace(".", ",") : "—"), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const kb = brawa.slice();
  const sb = { rpc: (nazwa) => Promise.resolve(nazwa === 'spolecznosc_brawo' ? kb.shift() : { data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) };
  return { korzen, start: () => win.BM_SPOL.start(korzen, sb) };
}
const ZD = [
  { rodzaj: 'trening', klucz: 't:1', id: os(1), imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: new Date(2026, 11, 2, 18).toISOString(), typ: 'Wybieganie', km: 12.4, awatar: null, brawa: 3, moje: true },
  { rodzaj: 'trening', klucz: 't:2', id: os(2), imie: 'Tomek', miasto: 'Gdańsk', kiedy: new Date(2026, 11, 2, 17).toISOString(), typ: 'Spokojny', km: 6, awatar: null, brawa: 0, moje: false },
];

test('(1) przycisk braw: ikona stylu B 22 px z plikiem 44 i 88, ukryta przed czytnikiem; emoji nie ma, dopóki plik dochodzi', async () => {
  const s = strona(ZD); await s.start(); await plukanie();
  const guziki = zKlasa(s.korzen, 'sp-brawo'); assert.equal(guziki.length, 2);
  for (const b of guziki) {
    const dlonie = zKlasa(b, 'sp-brawo-z'); assert.equal(dlonie.length, 1); assert.equal(dlonie[0].getAttribute('aria-hidden'), 'true');
    assert.equal(dlonie[0].childNodes.length, 1); const i = dlonie[0].childNodes[0];
    assert.equal(i.tagName, 'IMG'); assert.equal(i.className, 'sp-brawo-i');
    assert.equal(i.getAttribute('src'), 'assets/ui/spolecznosc/brawo-44.webp');
    assert.equal(i.getAttribute('srcset'), 'assets/ui/spolecznosc/brawo-44.webp 1x, assets/ui/spolecznosc/brawo-88.webp 2x');
    assert.equal(i.getAttribute('width'), '22'); assert.equal(i.getAttribute('height'), '22'); assert.equal(i.getAttribute('alt'), '', 'ozdoba: nazwę niesie aria-label przycisku');
    assert.ok(!b.textContent.includes(DLONIE), 'bez emoji obok ikony');
    assert.match(b.getAttribute('aria-label'), /^(Daj|Cofnij) brawo\. Brawa: \d+$/);
  }
  /* blizna-480: przełącznik to same dłonie (bez tekstu), liczba jest obok w przycisku listy osób */
  assert.equal(guziki[0].textContent, '', 'przełącznik bez tekstu'); assert.equal(guziki[1].textContent, '');
  assert.equal(zKlasa(guziki[0].parentNode, 'sp-brawo-ile')[0].textContent, '3', 'widoczna liczba w przycisku obok'); assert.equal(zKlasa(guziki[1].parentNode, 'sp-brawo-ile')[0].textContent, '');
});

test('(2) plik ikony nie doszedł: w miejscu ikony wraca znak dłoni, przycisk nie zostaje pusty i dalej działa', async () => {
  const s = strona(ZD, [{ data: { moje: true, ile: 1 }, error: null }]); await s.start(); await plukanie();
  const b = zKlasa(s.korzen, 'sp-brawo')[1], dlonie = zKlasa(b, 'sp-brawo-z')[0];
  dlonie.childNodes[0].zdarzenie('error');
  assert.equal(dlonie.childNodes.filter((c) => c.tagName === 'IMG').length, 0, 'zepsuty obraz usunięty');
  assert.equal(dlonie.textContent, DLONIE); assert.equal(dlonie.getAttribute('aria-hidden'), 'true');
  (b._ls.click || []).forEach((f) => f({ target: b })); await plukanie();
  assert.equal(b.getAttribute('aria-pressed'), 'true'); assert.equal(b.textContent, DLONIE); assert.equal(zKlasa(b.parentNode, 'sp-brawo-ile')[0].textContent, '1', 'blizna-480: liczba obok dłoni');
  const inny = zKlasa(zKlasa(s.korzen, 'sp-brawo')[0], 'sp-brawo-z')[0];
  assert.equal(inny.childNodes[0].tagName, 'IMG', 'błąd jednej ikony nie rusza pozostałych');
});

test('(3) styl: ikona 22 px w znaczku 32 px, miejsce trzymane także przed wczytaniem; bez filtrów zmieniających kolor po brawie', () => {
  const dlonie = regula('#spol-nowa .sp-brawo-z'), ikona = regula('#spol-nowa .sp-brawo-i');
  assert.equal(dlonie, 'display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;font-size:16px;line-height:1');
  assert.equal(ikona, 'display:block;width:22px;height:22px');
  assert.match(regula('#spol-nowa .sp-brawo-c'), /min-height:32px/); assert.match(regula('#spol-nowa .sp-brawo'), /min-width:44px;min-height:44px/);
  assert.equal(MODUL.split('.sp-brawo-i{').length - 1, 1); assert.doesNotMatch(MODUL, /sp-brawo-i[^}]*\{[^}]*(filter|opacity|grayscale)/);
  assert.equal(MODUL.split('brawo-44.webp').length - 1, 2); assert.equal(MODUL.split('brawo-88.webp').length - 1, 1);
});

test('(4) pliki ikony: WebP z przezroczystością, 44 i 88 px, lekkie; rodzaj „ikona przycisku” opisany w karcie stylu', () => {
  for (const [plik, bok, limit] of [['brawo-44.webp', 44, 2048], ['brawo-88.webp', 88, 4096]]) {
    const b = fs.readFileSync(path.join(KORZEN, 'assets/ui/spolecznosc', plik));
    assert.equal(b.slice(0, 4).toString() + b.slice(8, 16).toString(), 'RIFFWEBPVP8X', plik + ': WebP rozszerzony');
    assert.ok(b[20] & 0x10, plik + ': kanał przezroczystości (koło leży na przycisku w dwóch kolorach)');
    assert.deepEqual([1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)], [bok, bok], plik + ': wymiary');
    assert.ok(b.length <= limit, plik + ': ' + b.length + ' B > ' + limit);
  }
  assert.match(KARTA, /\| \*\*ikona przycisku\*\* \(brawo\) \|[^\n]*tło przezroczyste[^\n]*\| 44 i 88 \(z alfą\) \| 22 px \| 2 kB \/ 4 kB \|[^\n]*assets\/ui\/spolecznosc\/brawo-44\.webp/);
});
