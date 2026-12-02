// Blizna #442 (1.12.2026) — S-B5 (zrzut Filipa z telefonu 1.12 14:58): tablica Społeczności.
//
//   a) Każdy wpis to OSOBNA karta z odstępem (było: jedna karta na dzień, wiersze rozdzielone kreską); tak samo trening, odznaki,
//      zapis na bieg i ukończenie. Nagłówek dnia stoi nad kartami, poza nimi. „Dla Ciebie” zostaje jedną kartą z wierszami.
//   c) Przycisk braw: obrys i dłonie w kolorze zamiast szarej plamy; „dałem brawo” wypełnione kolorem akcentu; cel dotyku 44 px;
//      aria-pressed i aria-label z liczbą.
//   d) Linia „miasto · czas” zawija się zamiast urywać wielokropkiem (360 px).
//   b) Nagłówek dnia ma wąski pas zimowego pejzażu (72 px). Wybór bez zapytań: „Dziś” = pora dnia teraz (dzień do zmroku, potem noc;
//      śnieg tylko, gdy pogoda jest już w pamięci strony), „Wczoraj” = zmierzch, starsze = noc. Etykieta na cieniu od lewej, kontrast
//      z najgorszym pikselem każdego pasa co najmniej 4,5:1 (zmierzone 1.12: 5,6:1 przy cieniu .82).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const MODUL = fs.readFileSync(path.join(KORZEN, 'js', 'spolecznosc-nowa.mjs'), 'utf8').replace(/\r\n/g, '\n');
const DZIS = fs.readFileSync(path.join(KORZEN, 'js', 'dzis-nowy.mjs'), 'utf8').replace(/\r\n/g, '\n');
const regula = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, 'brak reguły ' + sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };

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
  klik() { (this._ls.click || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime();
const os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;
const iso = (dzien, h) => new Date(2026, 11, dzien, h, 0, 0).toISOString();

function strona(zdarzenia, dla = [], brawa = [], teraz = TERAZ, pogoda) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(teraz); } static now() { return teraz; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  if (pogoda !== undefined) win.BM_DZIS.pogodaKadru = typeof pogoda === 'function' ? pogoda : () => pogoda;
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const kb = brawa.slice();
  const sb = { rpc: (nazwa) => Promise.resolve(nazwa === 'spolecznosc_brawo' ? kb.shift() : { data: { zdarzenia, dalej: null, dla_ciebie: dla, tydzien: null }, error: null }) };
  return { korzen, win, start: () => win.BM_SPOL.start(korzen, sb) };
}
const ZDARZENIA = [
  { rodzaj: 'trening', klucz: 't:1', id: os(1), imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: iso(2, 18), typ: 'Wybieganie', km: 12.4, awatar: null, brawa: 3, moje: true },
  { rodzaj: 'odznaki', klucz: 'o:2:2026-12-02', id: os(2), imie: 'Marta', miasto: 'Sopot', kiedy: iso(2, 17), odznaki: [], ile: 2, awatar: null, brawa: 0, moje: false },
  { rodzaj: 'zapis', klucz: 'z:3', id: os(3), imie: 'Ola', miasto: null, kiedy: iso(2, 16), bieg: 'Bieg Próbny', awatar: null, brawa: 1, moje: false },
  { rodzaj: 'ukonczenie', klucz: 'u:4', id: os(4), imie: 'Ania', miasto: 'Kraków', kiedy: iso(1, 12), bieg: 'Bieg Próbny', km: 5, awatar: null, brawa: 7, moje: false },
  { rodzaj: 'trening', klucz: 't:5', id: os(5), imie: 'Tomek', miasto: 'Gdańsk', kiedy: iso(1, 9), typ: 'Siłownia', km: null, awatar: null, brawa: 0, moje: false },
  { rodzaj: 'trening', klucz: 't:6', id: os(1), imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: new Date(2026, 10, 30, 9, 0, 0).toISOString(), typ: 'Spokojny', km: 6.4, awatar: null },
];

test('(1) każdy wpis osobną kartą: trening, odznaki, zapis i ukończenie; nagłówek dnia nad kartami, poza nimi', async () => {
  const s = strona(ZDARZENIA); await s.start(); await plukanie();
  const lista = zKlasa(s.korzen, 'sp-lista')[0], dni = zKlasa(lista, 'sp-dzien');
  assert.equal(dni.length, 3, 'trzy dni'); for (const d of dni) assert.equal(d.tagName, 'SECTION');
  assert.deepEqual(dni.map((d) => zKlasa(d, 'sp-w').length), [3, 2, 1]);
  for (const d of dni) {
    assert.ok(!(' ' + d.className + ' ').includes(' bmb-karta '), 'dzień nie jest już jedną kartą');
    const [naglowek, ul] = d.childNodes;
    assert.equal(naglowek.tagName, 'H2'); assert.equal(naglowek.className, 'bmb-etykieta sp-dzien-n'); assert.equal(ul.className, 'sp-wiersze');
    assert.equal(zKlasa(naglowek, 'bmb-karta').length, 0);
    for (const li of ul.childNodes) { assert.equal(li.tagName, 'LI'); assert.equal(li.className, 'sp-w bmb-karta', 'wpis = karta'); }
  }
  assert.deepEqual(dni.map((d) => d.childNodes[0].textContent), ['Dziś', 'Wczoraj', dni[2].childNodes[0].textContent]);
  assert.match(dni[2].childNodes[0].textContent, /30\.11/, 'starszy dzień z datą');
  assert.equal(zKlasa(lista, 'bmb-karta').length, 6, 'sześć zdarzeń = sześć kart');
});

test('(2) „Dla Ciebie” zostaje jedną kartą z wierszami; styl karty wpisu tylko w dniu', async () => {
  const s = strona(ZDARZENIA, [{ rodzaj: 'obserwuje', id: os(7), imie: 'Ewa', kiedy: iso(2, 19) }]); await s.start(); await plukanie();
  const dla = zKlasa(s.korzen, 'sp-dla')[0];
  assert.equal(dla.hidden, false); assert.equal(zKlasa(dla, 'sp-w').length, 1); assert.equal(zKlasa(dla, 'sp-w')[0].className, 'sp-w', 'wiersz, nie osobna karta');
  const karta = regula('#spol-nowa .sp-dzien .sp-w');
  assert.match(karta, /margin:0 0 8px/, 'odstęp między kartami'); assert.match(karta, /border-top:0/, 'bez kreski'); assert.match(karta, /border-radius:18px/); assert.match(karta, /padding:12px 14px/); assert.match(karta, /min-height:72px/);
  assert.equal(regula('#spol-nowa .sp-dzien .sp-w:last-child'), 'margin-bottom:0');
  assert.equal(regula('#spol-nowa .sp-dzien'), 'margin:0 0 var(--bmb-odstep)');
  assert.match(regula('#spol-nowa .sp-w'), /border-top:1px solid var\(--bmb-kreska\)/, 'wiersze poza dniem („Dla Ciebie”) dalej z kreską');
  assert.match(MODUL, /\.bmb \.bmb-karta\{background:var\(--bmb-karta\);border:0;border-radius:var\(--bmb-promien\);padding:16px;margin:0 0 var\(--bmb-odstep\)\}/, 'klocek karty bez zmian');
});

test('(3) przycisk braw: obrys i dłonie w kolorze, „dałem brawo” w kolorze akcentu, cel dotyku 44 px', () => {
  const znaczek = regula('#spol-nowa .sp-brawo-c'), dalem = regula('#spol-nowa .sp-brawo[aria-pressed=true] .sp-brawo-c'), cel = regula('#spol-nowa .sp-brawo'), dlonie = regula('#spol-nowa .sp-brawo-z');
  assert.match(cel, /min-width:44px;min-height:44px/);
  assert.match(znaczek, /background:none;box-shadow:inset 0 0 0 1px var\(--bmb-cichy\);color:var\(--bmb-tekst\)/, 'obrys, nie szara plama');
  assert.match(znaczek, /min-height:32px/); assert.match(znaczek, /font:700 13px\/1 'DM Sans',sans-serif/);
  assert.match(dalem, /background:var\(--bmb-akcent\);box-shadow:none;color:var\(--bmb-tlo\)/, 'stan „dałem brawo”: wypełnienie akcentem, ciemny tekst');
  assert.doesNotMatch(znaczek + dlonie + dalem, /grayscale|opacity|--bmb-kreska|--bmb-akcent-tlo/, 'bez wyszarzania dłoni i bez szarego tła');
  assert.match(dlonie, /font-size:16px;line-height:1$/, 'rozmiar znaku zapasowego bez zmian (ikona: blizna-446)');
  assert.equal(MODUL.split('.sp-brawo-z{').length - 1, 1, 'jedna reguła dłoni (bez osobnej dla stanu wciśniętego)');
});

test('(4) przycisk braw czyta się czytnikiem: aria-pressed i liczba w nazwie, także po kliknięciu', async () => {
  const s = strona(ZDARZENIA, [], [{ data: { moje: true, ile: 1 }, error: null }]); await s.start(); await plukanie();
  const guziki = zKlasa(s.korzen, 'sp-brawo');
  assert.equal(guziki.length, 5, 'zdarzenie bez pola brawa nie ma przycisku');
  const stan = (b) => [b.getAttribute('aria-pressed'), b.getAttribute('aria-label'), zKlasa(b.parentNode, 'sp-brawo-n')[0].textContent /* blizna-480: liczba obok, w przycisku listy */, zKlasa(b, 'sp-brawo-z')[0].getAttribute('aria-hidden')];
  assert.deepEqual(stan(guziki[0]), ['true', 'Cofnij brawo. Brawa: 3', '3', 'true']);
  assert.deepEqual(stan(guziki[1]), ['false', 'Daj brawo. Brawa: 0', '', 'true']);
  for (const b of guziki) { assert.equal(b.tagName, 'BUTTON'); assert.equal(b.getAttribute('type'), 'button'); }
  guziki[1].klik(); assert.deepEqual(stan(guziki[1]).slice(0, 3), ['true', 'Cofnij brawo. Brawa: 1', '1']); await plukanie();
  assert.deepEqual(stan(guziki[1]).slice(0, 3), ['true', 'Cofnij brawo. Brawa: 1', '1']);
});

test('(5) „miasto · czas” zawija się, nie urywa wielokropkiem', () => {
  const m = regula('#spol-nowa .sp-m');
  assert.doesNotMatch(m, /nowrap|ellipsis|overflow:hidden/); assert.match(m, /overflow-wrap:anywhere/);
  assert.match(m, /font:400 12px\/1\.35 'DM Sans',sans-serif/);
});

test('(6) nagłówek dnia: pas pejzażu 72 px (1× i 2×, leniwie, stałe wymiary), cień i etykieta jako tekst', async () => {
  const s = strona(ZDARZENIA); await s.start(); await plukanie();
  const naglowki = zKlasa(s.korzen, 'sp-dzien-n'); assert.equal(naglowki.length, 3);
  for (const h of naglowki) {
    const [obraz, cien, tekst] = h.childNodes;
    assert.deepEqual(h.childNodes.map((c) => c.tagName + '.' + c.className), ['IMG.sp-pas-o', 'SPAN.sp-pas-c', 'SPAN.sp-pas-t']);
    const baza = obraz.getAttribute('src').replace('-390.webp', '');
    assert.match(baza, /^assets\/ui\/spolecznosc\/pas-(dzien|zmierzch|noc|snieg)$/);
    assert.equal(obraz.getAttribute('srcset'), baza + '-390.webp 1x, ' + baza + '-780.webp 2x');
    assert.deepEqual(['width', 'height', 'alt', 'loading', 'decoding'].map((a) => obraz.getAttribute(a)), ['390', '78', '', 'lazy', 'async']);
    assert.equal(cien.getAttribute('aria-hidden'), 'true'); assert.equal(cien.textContent, ''); assert.ok(tekst.textContent.length > 0);
  }
  assert.deepEqual(naglowki.map((h) => h.textContent).slice(0, 2), ['Dziś', 'Wczoraj'], 'czytnik słyszy samą etykietę');
  const n = regula('#spol-nowa .sp-dzien-n');
  assert.match(n, /height:72px/, 'stała wysokość: układ nie skacze przy wczytaniu obrazu'); assert.match(n, /overflow:hidden/); assert.match(n, /border-radius:16px/); assert.match(n, /background:var\(--bmb-tlo\)/);
  assert.match(regula('#spol-nowa .sp-pas-o'), /width:100%;height:100%;object-fit:cover/);
  assert.equal(regula('#spol-nowa .sp-pas-c'), 'position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,rgba(15,15,19,.82) 0%,rgba(15,15,19,.82) 50%,rgba(15,15,19,0) 85%)', 'cień od lewej: przy .82 najgorszy piksel pod etykietą daje 5,6:1');
  assert.match(regula('#spol-nowa .sp-pas-t'), /color:var\(--bmb-mocny\)/, 'etykieta kremowa na cieniu');
});

test('(7) wybór pasa: „Dziś” z pory dnia (śnieg tylko z pogody w pamięci strony), „Wczoraj” = zmierzch, starsze = noc', async () => {
  const pasy = async (teraz, pogoda) => { const s = strona(ZDARZENIA, [], [], teraz, pogoda); await s.start(); await plukanie(); return zKlasa(s.korzen, 'sp-pas-o').map((o) => /pas-([a-z]+)-390/.exec(o.getAttribute('src'))[1]); };
  const o = (h, m = 0) => new Date(2026, 11, 2, h, m, 0).getTime();
  assert.deepEqual(await pasy(o(20)), ['noc', 'zmierzch', 'noc'], 'wieczorem: noc');
  // zdarzenia testowe są z godzin 16–18, więc „w południe” sprawdzamy samą regułą
  const P = strona([]).win.BM_SPOL._pasDnia, klucz = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const dzis = (h, m = 0, mies = 11, dz = 2) => new Date(2026, mies, dz, h, m, 0);
  for (const [h, m, pas] of [[7, 0, 'dzien'], [12, 0, 'dzien'], [15, 59, 'dzien'], [16, 0, 'noc'], [23, 30, 'noc'], [0, 10, 'noc'], [6, 59, 'noc']]) assert.equal(P(klucz(dzis(h, m)), dzis(h, m)), pas, 'grudzień ' + h + ':' + m);
  assert.equal(P(klucz(dzis(20, 0, 5, 15)), dzis(20, 0, 5, 15)), 'dzien', 'czerwiec 20:00: jeszcze dzień'); assert.equal(P(klucz(dzis(21, 0, 5, 15)), dzis(21, 0, 5, 15)), 'noc');
  assert.equal(P(klucz(dzis(18, 30, 3, 10)), dzis(18, 30, 3, 10)), 'dzien', 'kwiecień 18:30'); assert.equal(P(klucz(dzis(18, 0, 9, 10)), dzis(18, 0, 9, 10)), 'noc', 'październik 18:00');
  const T = dzis(12), wczoraj = new Date(2026, 11, 1, 9), dawno = new Date(2026, 10, 20, 9), jutro = new Date(2026, 11, 3, 9);
  assert.equal(P(klucz(wczoraj), T), 'zmierzch'); assert.equal(P(klucz(dawno), T), 'noc'); assert.equal(P(klucz(jutro), T), 'noc', 'dzień spoza „dziś” i „wczoraj”');
  assert.equal(P(klucz(new Date(2026, 10, 30, 9)), new Date(2026, 11, 1, 12)), 'zmierzch', 'wczoraj przez granicę miesiąca');
  // śnieg: tylko gdy strona już zna pogodę; bez niej, przy deszczu i przy błędzie odczytu zostaje pora dnia
  assert.deepEqual(await pasy(o(20), 'snieg'), ['snieg', 'zmierzch', 'noc']);
  assert.deepEqual(await pasy(o(20), 'deszcz'), ['noc', 'zmierzch', 'noc']); assert.deepEqual(await pasy(o(20), null), ['noc', 'zmierzch', 'noc']);
  assert.deepEqual(await pasy(o(20), () => { throw new Error('pamięć pogody uszkodzona'); }), ['noc', 'zmierzch', 'noc']);
  assert.doesNotMatch(MODUL.slice(MODUL.indexOf('function pasDnia('), MODUL.indexOf('function naglowekDnia(')), /fetch|rpc\(|\.from\(|sessionStorage|localStorage/, 'wybór pasa nie pyta sieci ani pamięci na własną rękę');
});

test('(8) granica zmroku to kopia tabeli z nowego Dziś; komplet ośmiu plików pasów we właściwych wymiarach', () => {
  const wDzis = /ZMROK = (\{[^}]*\})/.exec(DZIS), tu = /PAS_ZMROK = (\{[^}]*\})/.exec(MODUL);
  assert.ok(wDzis && tu); assert.equal(tu[1], wDzis[1], 'gdy Dziś zmieni granice zmroku, zmienić je też tutaj');
  assert.ok(DZIS.includes('function poraRoku(t) { var m = t.getMonth(); return m === 11 || m <= 1 ? "zima" : m <= 4 ? "wiosna" : m <= 7 ? "lato" : "jesien"; }'));
  assert.ok(MODUL.includes('function pasPoraRoku(t) { var m = t.getMonth(); return m === 11 || m <= 1 ? "zima" : m <= 4 ? "wiosna" : m <= 7 ? "lato" : "jesien"; }'));
  const wymiary = (plik) => { const b = fs.readFileSync(path.join(KORZEN, 'assets/ui/spolecznosc', plik)); assert.equal(b.slice(0, 4).toString() + b.slice(8, 12).toString(), 'RIFFWEBP', plik); assert.equal(b.slice(12, 16).toString(), 'VP8 ', plik + ': WebP stratny'); return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, b.length]; };
  for (const pas of ['dzien', 'zmierzch', 'noc', 'snieg']) {
    const [w1, h1, b1] = wymiary('pas-' + pas + '-390.webp'), [w2, h2, b2] = wymiary('pas-' + pas + '-780.webp');
    assert.deepEqual([w1, h1, w2, h2], [390, 78, 780, 156], pas); assert.ok(b1 <= 8000 && b2 <= 20000, pas + ': ' + b1 + ' / ' + b2 + ' B');
  }
});
