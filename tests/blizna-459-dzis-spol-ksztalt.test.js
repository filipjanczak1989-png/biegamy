// Blizna #459 (2.12.2026) — kafel Społeczność w Dziś: mała linia trasy przy biegu (MAPKI T4c, front; pole ksztalt z 20261240, blizna-453).
//
// spolecznosc_dzis() oddaje przy każdym z dwóch biegów pole ksztalt: publiczny kształt trasy (pudełko 0–1000, bez współrzędnych, początek i koniec
// ucięte) tylko gdy autor ma profil publiczny I włączył zgodę na trasy; inaczej null. Decyzja Filipa 2.12: przy biegu mała linia trasy w kolorze
// akcentu, bez mapy, bez znaczników startu i mety, tylko gdy ksztalt nie jest null; null = jak dotąd (bez pustej ramki). Ten sam dekoder co
// _icuDekodujKsztalt z 447 (jedna funkcja, nie kopia). Zero nowych zapytań.
// Linia staje w polu ilustracji rodzaju (44 px): drugi obrazek 44 px nie mieści się w wierszu przy 360 px (tekst już dochodzi do ilustracji).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { strona, czytaj, MODUL, TERAZ } = require('./_dzis-nowy-strona.js');

const WSPOLNY = czytaj('s' + 'b.js');
/* dekoder z pliku wspólnego co do znaku (ten sam, którego używa szczegół treningu, blizna-447) */
const KOD_DEK = (() => { const a = WSPOLNY.indexOf('window._icuDekodujKsztalt = function (napis) {'), b = WSPOLNY.indexOf('\nwindow._icuTrasaSvg', a); assert.ok(a >= 0 && b > a); return WSPOLNY.slice(a, b); })();
const DEK = (() => { const okno = {}; new Function('window', KOD_DEK)(okno); return okno._icuDekodujKsztalt; })();
const wspolny = () => import(pathToFileURL(path.join(__dirname, '..', 'supabase', 'functions', '_shared', 'trasa-ksztalt.mjs')).href);
const U = (n) => '0000000' + n + '-1111-4222-8333-44444444444' + n;
const temu = (min) => new Date(TERAZ - min * 60000).toISOString();
const bieg = (n, o) => Object.assign({ id: U(n), imie: n === 1 ? 'Kasia' : 'Piotr', miasto: 'Poznań', rodzaj: n === 1 ? 'Spokojny' : 'Interwały', km: n === 1 ? 10.2 : 6.4, kiedy: temu(30 * n), awatar: null }, o || {});
const dane = (b1, b2) => ({ osob: 2, km: 16.6, miasta: ['Poznań'], od_polnocy: true, biegi: [b1, b2] });
async function ksztalty() {
  const K = await wspolny(), petla = [], prosta = [];
  for (let i = 0; i <= 40; i++) { const t = 0.3 + (i / 40) * 5.8; petla.push([900 * Math.cos(t) * 1.3, 900 * Math.sin(t) + 120 * Math.sin(3 * t)]); }
  for (let i = 0; i <= 20; i++) prosta.push([i * 150, 40 * Math.sin(i / 2)]);
  return { petla: K.koduj(K.normalizuj([petla])), prosta: K.koduj(K.normalizuj([prosta])), K };
}
const zDekoderem = (o) => { const s = strona(o); s.w._icuDekodujKsztalt = DEK; return s; };
const wiersze = (h) => h.split('<li>').slice(1);

test('(1) bieg z kształtem: linia trasy w polu ilustracji (44 px), sama polilinia z dekodera, bez mapy i bez znaczników; drugi bieg z null = ilustracja jak dotąd', async () => {
  const { petla } = await ksztalty(), s = zDekoderem();
  const h = s.B.spolHtml(dane(bieg(1, { ksztalt: petla }), bieg(2, { ksztalt: null })), TERAZ), [, w1, w2] = wiersze(h);
  assert.match(w1, /<\/span><span class="dn-trasa" aria-hidden="true"><svg viewBox="-?\d+ -?\d+ \d+ \d+" focusable="false">(<polyline points="[-\d, ]+"\/>)+<\/svg><\/span><span class="dn-sp-p">/, 'linia stoi tam, gdzie ilustracja, przed km');
  assert.doesNotMatch(w1, /class="dn-ilu"/, 'zamiast ilustracji, nie obok niej (bez drugiego obrazka w wierszu)');
  const svg = /<svg[\s\S]*<\/svg>/.exec(w1)[0];
  assert.doesNotMatch(svg, /<(circle|path|rect|image|text|marker|g|line)\b|marker-(start|end)|href/, 'bez mapy, bez znaczników startu i mety');
  const punkty = [...svg.matchAll(/points="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(punkty, DEK(petla).map((odc) => odc.map((p) => Math.round(p[0]) + ',' + Math.round(p[1])).join(' ')), 'punkty = wynik dekodera z pliku wspólnego');
  assert.match(w2, /<img class="dn-ilu" src="assets\/ui\/rodzaje\/interwaly-[123]-96\.webp"[^>]*>/); assert.doesNotMatch(w2, /dn-trasa/);
});

test('(2) null, brak pola i każdy zły napis = wiersz co do znaku jak przed T4c (bez pustej ramki)', async () => {
  const { petla } = await ksztalty(), s = zDekoderem(), stare = s.B.spolHtml(dane(bieg(1), bieg(2)), TERAZ);
  const ZLE = [null, undefined, '', 42, {}, ['x'], true, 'x'.repeat(4001), petla + ' ' + 'x'.repeat(4001 - petla.length), '?', '??', '?????', '~~~~~~~~', '\u0000\u0001'];
  for (const k of ZLE) assert.equal(s.B.spolHtml(dane(bieg(1, { ksztalt: k }), bieg(2, { ksztalt: k })), TERAZ), stare, 'ksztalt = ' + String(JSON.stringify(k)).slice(0, 30));
  assert.equal(s.B.trasaMini('??'), '', 'jeden punkt: bez rozpiętości, bez rysunku');
  const bezDek = strona(); assert.equal(bezDek.B.spolHtml(dane(bieg(1, { ksztalt: petla }), bieg(2)), TERAZ), stare, 'strona bez dekodera (sb.js jeszcze nie ma): ilustracja');
  const zlyDek = strona(); zlyDek.w._icuDekodujKsztalt = () => { throw new Error('x'); }; assert.equal(zlyDek.B.spolHtml(dane(bieg(1, { ksztalt: petla }), bieg(2)), TERAZ), stare);
  const smiec = strona(); smiec.w._icuDekodujKsztalt = () => [[['1"><img src=x onerror=alert(1)>', 2], [3, 4]]];
  assert.equal(smiec.B.spolHtml(dane(bieg(1, { ksztalt: petla }), bieg(2)), TERAZ), stare, 'nie-liczby z dekodera: nic nie trafia do znacznika');
});

test('(3) dekoder JEDEN: moduł woła window._icuDekodujKsztalt z napisem z bazy i nie ma własnej kopii', async () => {
  const { petla } = await ksztalty(), s = strona(), wolania = [];
  s.w._icuDekodujKsztalt = (n) => { wolania.push(n); return DEK(n); };
  assert.match(s.B.spolHtml(dane(bieg(1, { ksztalt: petla }), bieg(2)), TERAZ), /dn-trasa/); assert.deepEqual(wolania, [petla]);
  const bezKom = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(bezKom, /charCodeAt\([^)]*\)\s*-\s*63|0x1f\)\s*<</, 'bez kopii dekodowania polilinii');
  assert.match(bezKom, /w\._icuDekodujKsztalt/);
  assert.match(KOD_DEK, /zgodność pilnuje blizna-447/, 'dekoder w pliku wspólnym ten sam, którego pilnuje 447');
});

test('(4) kadr linii: kwadrat wokół kształtu z marginesem 18%, kształt w środku; długi płaski bieg nie jest rozciągany', async () => {
  const { petla, prosta } = await ksztalty(), B = zDekoderem().B;
  for (const n of [petla, prosta]) {
    const odc = DEK(n), xs = odc.flat().map((p) => p[0]), ys = odc.flat().map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), r = Math.max(x1 - x0, y1 - y0);
    const [vx, vy, vw, vh] = /viewBox="([^"]+)"/.exec(B.trasaMini(n))[1].split(' ').map(Number);
    assert.equal(vw, vh, 'kwadrat: kształt bez zniekształcenia'); assert.ok(Math.abs(vw - r * 1.36) <= 1, 'margines 18% z każdej strony');
    assert.ok(Math.abs(vx + vw / 2 - (x0 + x1) / 2) <= 1 && Math.abs(vy + vh / 2 - (y0 + y1) / 2) <= 1, 'kształt w środku');
  }
});

test('(5) wygląd: to samo pole co ilustracja (44 px, tło, zaokrąglenie), kreska w kolorze akcentu kafla, stałej grubości, bez wypełnienia', () => {
  const css = (sel) => { const m = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(MODUL); assert.ok(m, sel); return m[1]; };
  const ilu = css('#dzis-nowy img.dn-ilu'), tr = css('#dzis-nowy .dn-trasa'), lin = css('#dzis-nowy .dn-trasa polyline'), link = css('#dzis-nowy .dn-link');
  for (const k of ['width:44px', 'height:44px', 'border-radius:12px', 'flex:none']) { assert.ok(ilu.includes(k)); assert.ok(tr.includes(k), k); }
  assert.equal(/background:(#[0-9a-f]+|var\(--st-[a-z0-9]+\))/.exec(tr)[1], /background:(#[0-9a-f]+|var\(--st-[a-z0-9]+\))/.exec(ilu)[1], 'to samo tło pola');
  assert.equal(/stroke:(#[0-9a-f]+|var\(--st-[a-z0-9]+\))/.exec(lin)[1], /color:(#[0-9a-f]+|var\(--st-[a-z0-9]+\))/.exec(link)[1], 'akcent kafla (kolor linku „Wszystko”)');
  assert.match(lin, /fill:none/); assert.match(lin, /vector-effect:non-scaling-stroke/); assert.match(lin, /stroke-linecap:round/);
});

test('(6) zero nowych zapytań: pierwszy ekran bez Społeczności, po przewinięciu JEDNO rpc, kształt z tej samej odpowiedzi; moduł nie czyta tabeli trasy', async () => {
  const { petla, prosta } = await ksztalty();
  const s = zDekoderem({ spol: dane(bieg(1, { ksztalt: petla }), bieg(2, { ksztalt: prosta })) }), v = { obs: [] };
  s.w.IntersectionObserver = function (f, o) { const ob = { f, o, cele: [] }; v.obs.push(ob); this.observe = (el) => { ob.cele.push(el); }; this.unobserve = () => {}; };
  s.B.start(); await s.doKonca();
  const przed = s.zapytania.length;
  v.obs.filter((x) => x.o && x.o.rootMargin === '400px 0px').forEach((x) => x.f(x.cele.map((t) => ({ target: t, isIntersecting: true })))); await s.doKonca();
  assert.equal(s.zapytania.length - przed, 1); assert.equal(s.zapytania.filter((q) => q.nazwa === 'rpc spolecznosc_dzis').length, 1);
  assert.equal((s.kafel('spol').innerHTML.match(/class="dn-trasa"/g) || []).length, 2, 'oba biegi z linią');
  const kodSpol = MODUL.slice(MODUL.indexOf('function spolUzbroj'), MODUL.indexOf('function zalogujHtml'));   // od blizna-468 moduł pyta o trasę „Ostatniego treningu”, kafel Społeczność dalej nie
  assert.ok(kodSpol.length > 2000); assert.doesNotMatch(kodSpol, /from\(\s*["']trasy["']\)|_icuTrasa\(/, 'kafel nie pyta o trasy osobno');
});
