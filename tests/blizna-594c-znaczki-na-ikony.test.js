'use strict';
/* blizna-594c (12.12.2026): strzałki i znaczki tekstowe w interfejsie (→ ← ‹ › ✓ ✕ ↑ ↓ ▾ ▴ ↗) na ikony .ik ik-<nazwa> w Dziś, Planie, Profilu, Jedzeniu,
   Społeczności i zawodnik.html. Treści wpisane przez ludzi (notatki, komentarze, nazwy miast, przepisy) zostają bez zmian.
   Wspólny pomocnik window.ikonyWTekscie (sb.js) składa tekst z węzłów tekstowych i ikon, bez innerHTML, więc komunikaty ze zmiennymi są bezpieczne. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8').replace(/\r/g, '');
const CSS = czytaj('css/styl-biegamy.css'), SB = czytaj('sb.js');
const STRONY = ['zawodnik.html', 'profil.html', 'kalendarz.html', 'nutrition.html', 'js/dzis-dane.mjs', 'js/spolecznosc-nowa.mjs'].map((f) => [f, czytaj(f)]);

function element(tag) {
  const e = { tag, className: '', dzieci: [], attr: {} };
  e.appendChild = (d) => { e.dzieci.push(d); return d; };
  e.setAttribute = (k, v) => { e.attr[k] = v; };
  Object.defineProperty(e, 'textContent', { get() { return (e._t || '') + e.dzieci.map((d) => d.textContent).join(''); }, set(v) { e._t = String(v); e.dzieci = []; } });
  return e;
}
function pomocnik(zCss) {
  const blok = SB.slice(SB.indexOf('var IKONY_ZNACZKI'), SB.indexOf('window.showToast = function'));
  assert.ok(blok.includes('window.ikonyWTekscie = function'), 'pomocnik jest w sb.js');
  const w = {};
  const document = { createElement: element, createTextNode: (t) => ({ textContent: t, tekst: true }), querySelector: () => (zCss ? {} : null) };
  new Function('window', 'document', blok)(w, document);
  return w.ikonyWTekscie;
}
const opis = (el) => el.dzieci.map((d) => (d.tekst ? 'T:' + d.textContent : 'I:' + d.className)).join('|');

test('(1) css: brakujące ikony w stylu 594b (linia 1.75, okrągłe końce), każda ma maskę', () => {
  for (const n of ['gora', 'strzalka-lewo', 'strzalka-gora', 'strzalka-dol', 'zewnetrzny', 'trend-gora', 'trend-dol']) {
    const m = new RegExp('\\.ik-' + n + ' \\{ --ik: url\\("data:image/svg\\+xml,[^"]*stroke-width=\'1\\.75\'[^"]*stroke-linecap=\'round\'[^"]*"\\); \\}').exec(CSS);
    assert.ok(m, 'ikona ' + n);
  }
  for (const n of ['ok', 'zamknij', 'strzalka', 'lewo', 'prawo', 'dol', 'odtworz', 'pauza']) assert.match(CSS, new RegExp('\\.ik-' + n + ' \\{ --ik:'), 'ikona z 594b: ' + n);
});

test('(2) ikonyWTekscie: znaczki → ikony, reszta to węzły tekstowe; tekst z kodem nie staje się znacznikami', () => {
  const f = pomocnik(true), el = element('span');
  f(el, 'Zapisz log →'); assert.equal(opis(el), 'T:Zapisz log |I:ik ik-strzalka');
  f(el, '✓ Obserwujesz'); assert.equal(opis(el), 'I:ik ik-ok|T: Obserwujesz');
  f(el, '‹ wstecz › ✕ ↗ ▾ ▴ ↑ ↓ ←'); assert.equal((opis(el).match(/I:/g) || []).length, 9);
  f(el, 'a <img src=x onerror=1> „b” ✓'); assert.equal(opis(el), 'T:a <img src=x onerror=1> „b” |I:ik ik-ok');
  f(el, 'bez znaczków'); assert.equal(opis(el), 'T:bez znaczków');
  f(el, null); assert.equal(opis(el), '');
  f(el, '× zostaje mnożeniem 3 × 4'); assert.equal(opis(el), 'T:× zostaje mnożeniem 3 × 4');
  assert.equal(el.dzieci.every((d) => d.tekst || d.attr['aria-hidden'] === 'true'), true);
  assert.equal(f(null, 'x'), null, 'brak elementu nie psuje strony');
  f(el, '↗'); assert.equal(opis(el), 'I:ik ik-trend-gora'); f(el, '↘'); assert.equal(opis(el), 'I:ik ik-trend-dol');
});

test('(2b) strzałki trendu formy (kondycja, zmęczenie, wykresiki) to ikony, nie tekst; przy braku zestawu ikon zostaje tekst', () => {
  assert.match(SB, /window\.ikonyWTekscie\(ctlArrowEl, ctlTrend > 2 \? '↗' : ctlTrend < -2 \? '↘' : '→'\);/);
  assert.match(SB, /window\.ikonyWTekscie\(atlArrowEl, atlTrend > 2 \? '↗' : atlTrend < -2 \? '↘' : '→'\);/);
  assert.ok(SB.includes("var strzalka = poprawa ? I('trend-gora') : pogorsz ? I('trend-dol') : I('strzalka');"));
});

test('(3) strona bez zestawu ikon (brak css/styl-biegamy.css) dostaje zwykły tekst, nie puste kółka', () => {
  const f = pomocnik(false), el = element('span');
  f(el, 'Zapisz log →'); assert.equal(el.dzieci.length, 0); assert.equal(el.textContent, 'Zapisz log →');
});

test('(4) showToast używa pomocnika, a toast sukcesu w zawodnik.html nie dubluje ✓ (animowany toast ma własny)', () => {
  assert.match(SB, /window\.ikonyWTekscie\(t, msg\);/);
  const z = STRONY[0][1];
  assert.ok(z.includes("Anim.successToast(msg.replace(/\\s*✓/g, ''));"));
  assert.ok(z.includes('window.ikonyWTekscie(el, msg);'), 'toast zwykły przez pomocnika');
  assert.ok(czytaj('kalendarz.html').includes('window.ikonyWTekscie(el, msg);'), 'notify w kalendarzu');
});

test('(4b) Anim.successToast: komunikat wchodzi jako tekst (ikonyWTekscie), nie przez innerHTML; < > & i cudzysłowy nie stają się HTML-em', () => {
  const z = STRONY[0][1], a = z.indexOf('successToast(message = '), b = z.indexOf('// 7. SKELETON LOADER', a);
  assert.ok(a > 0 && b > a);
  const kod = z.slice(a, b).replace(/,\s*$/, '');
  assert.doesNotMatch(kod, /\$\{message\}/, 'komunikat nie jest wstawiany do szablonu HTML');
  const zapisy = [], tekstEl = element('span');
  const el = { className: '', querySelector: (s) => (s === '#anim-toast-tekst' ? tekstEl : null), remove() {} };
  Object.defineProperty(el, 'innerHTML', { set(v) { zapisy.push(String(v)); }, get() { return ''; } });
  const dok = { querySelector: () => null, createElement: () => el, body: { appendChild() {} }, getElementById: () => null };
  const f = pomocnik(true);
  const zle = '<img src=x onerror=alert(1)> & "q" \'a\'';
  const obiekt = new Function('document', 'window', 'Anim', 'setTimeout', '"use strict"; return ({' + kod + '});')(dok, { ikonyWTekscie: f }, { _playSuccess() {} }, () => 0);
  obiekt.successToast(zle);
  assert.equal(zapisy.length, 1); assert.ok(!zapisy[0].includes('onerror') && !zapisy[0].includes('<img'), 'szablon bez komunikatu');
  assert.equal(tekstEl.textContent, zle, 'komunikat widać dosłownie jako tekst');
  assert.ok(tekstEl.dzieci.every((d) => d.tekst), 'żadnych elementów z komunikatu');
  obiekt.successToast('Zapisano ✓'); assert.ok(tekstEl.dzieci.some((d) => !d.tekst && d.className === 'ik ik-ok'), 'znaczek w komunikacie → ikona');
});

test('(5) w zakresie nie zostaje znaczek tekstowy jako cała zawartość przycisku/linku ani jako koniec napisu na przycisku', () => {
  for (const [f, s] of STRONY) {
    const linie = s.split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l));
    const zle = linie.filter((l) => />(✕|‹|›|↑|↓|✓|✔|✖)<\/(button|a|span|div|i)>/.test(l) || / →<\/(button|a)>/.test(l) || /&#1000[35];/.test(l));
    assert.deepEqual(zle.map((l) => f + ': ' + l.trim().slice(0, 90)), [], 'znaczki tekstowe w ' + f);
  }
});

test('(6) przyciski i etykiety z dynamicznym tekstem idą przez pomocnika, treści ludzi zostają surowe', () => {
  const [z, p, k] = [STRONY[0][1], STRONY[1][1], STRONY[2][1]];
  for (const t of ["window.ikonyWTekscie(btn, 'Ułóż plan →');", "window.ikonyWTekscie(btn, 'Zapisz log →');", "window.ikonyWTekscie(lbl, '← auto');", "window.ikonyWTekscie(btn, '✓ Obserwujesz');", "window.ikonyWTekscie(b, '✓ Zakończ');"]) assert.ok(z.includes(t), t);
  for (const t of ["window.ikonyWTekscie(acceptBtn, '✓ Akceptuj');", "window.ikonyWTekscie(rejectBtn, '✕');", "window.ikonyWTekscie(flb, isF ? '✓ Obserwujesz' : '+ Obserwuj');"]) assert.ok(p.includes(t), t);
  for (const t of ["window.ikonyWTekscie(btn, 'Zastosuj plan →');", "window.ikonyWTekscie(btn, 'Wyślij plan →');", "window.ikonyWTekscie(btn, 'Przenieś →');"]) assert.ok(k.includes(t), t);
  assert.ok(z.includes("const tag = '✓ z warm-upem mentalnym ("), 'komentarz do wpisu to dane, nie interfejs');
  assert.ok(z.includes("el.textContent = moment ? `silnik → ${moment.type}"), 'tekst diagnostyczny zostaje');
  assert.ok(z.includes("d.kmStart + ' → ' + d.kmSzczyt"), 'dane do kafla liczb zostają, ikona dopiero przy składaniu');
});

test('(7) miasto z profilu (wpisane przez człowieka) wchodzi tekstem, strzałka obok jako element', () => {
  const z = STRONY[0][1];
  assert.ok(z.includes("zdanie.textContent = 'Nie znam miasta „' + krotka + '”. ';"));
  assert.ok(z.includes("dalej.textContent = 'Popraw w profilu ';"));
  assert.ok(z.includes("dalejIk.className = 'ik ik-prawo'"));
});

test('(8) kafle i okna: karetki Jedzenia i ćwiczeń, zamknięcie podglądu zdjęcia w Społeczności, link „Ułóż plan” w Dziś', () => {
  const z = STRONY[0][1], n = STRONY[3][1], sp = STRONY[5][1], dd = STRONY[4][1];
  assert.ok(n.includes("(_bibOtwarta ? 'ik-gora' : 'ik-dol')"));
  assert.ok(z.includes("c.className = 'ik ' + (show ? 'ik-gora' : 'ik-dol');") && z.includes("car.className = 'ik ik-dol';"));
  assert.ok(sp.includes('xi.className = "ik ik-zamknij"') && !sp.includes('el("button", "sp-podglad-x", "×")'));
  assert.ok(sp.includes('zi.className = "ik ik-prawo"') && !/Znajdź ludzi ›/.test(sp));
  assert.ok(dd.includes('Ułóż plan <span class="ik ik-prawo" aria-hidden="true"></span></a>'));
  assert.ok(z.includes('const SPOL_V = \'' + require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(R, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10) + '\';'));
});

test('(9) zakres: sb.js dostał tylko pomocnik, jedno użycie w showToast i ikony w statycznych napisach zegarka; sw.js i migracji nie ruszono', () => {
  const sw = czytaj('sw.js');
  assert.ok(sw.includes('css/styl-biegamy.css'), 'zestaw ikon już w precache');
  assert.equal(fs.readdirSync(path.join(R, 'supabase/migrations')).filter((f) => /594c/.test(f)).length, 0);
});
