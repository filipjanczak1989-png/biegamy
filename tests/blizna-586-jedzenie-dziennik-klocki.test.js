/* BLIZNA 586 (11.12.2026): Jedzenie, Dziennik posiłków na klockach wzornika.
   1) wzornik: zapas bez zdjęcia bez fioletu (ciemna karta z pomarańczową poświatą), Aparat główny a Galeria drugorzędna, nowe klocki (toast, szkielet, przełącznik, pole liczby);
   2) css/dziennik.css: tylko tokeny --st-*, bez DM Mono, Inter, hex-ów, kolorów rgb i emoji; stare reguły dziennika usunięte z nutrition.html;
   3) markup i skrypt dziennika: zakładki z klocka, ikony z zestawu zamiast emoji i obrazków 3D, toast z ikoną;
   4) Inter i Google Fonts zostają w nutrition.html tylko dopóki coś z nich korzysta. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\r\n/g, '\n');
const NUT = R('nutrition.html'), ST = R('css', 'styl-biegamy.css'), DZ = R('css', 'dziennik.css'), WZ = R('wzornik.html');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };
const bezKomentarzy = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const EMOJI = /[\u{1F300}-\u{1FAFF}☀-➿⭐⬆↔-↪]/u;

test('(1) zapas bez zdjęcia: ciemna karta z pomarańczową poświatą, bez fioletu', () => {
  assert.match(ST, /--st-zapas: radial-gradient\(120% 120% at 100% 0%, rgba\(var\(--st-akcent-rgb\), 0\.2\)/);
  for (const reg of ['\\.st-miniatura', '\\.st-przepis-glowa', '\\.st-naglowek']) assert.match(ST.match(new RegExp(reg + ' \\{[^}]*\\}'))[0], /background: var\(--st-zapas\)|var\(--st-zapas\) center/, reg);
  assert.doesNotMatch(ST, /5a2d6e|purple|fiolet|linear-gradient\(135deg, var\(--st-karta3\), var\(--st-tlo\)\)/);
  assert.doesNotMatch(WZ, /5a2d6e|#ffb26b|var\(--purple\)/);
  assert.match(WZ, /\.przyklad-zdjecie \{ background: radial-gradient\(/);
});

test('(2) okienko zdjęcia we wzorniku i w aplikacji: Aparat główny, Galeria drugorzędna', () => {
  assert.match(WZ, /<button type="button" class="st-przycisk"><span class="ik ik-aparat"><\/span>Aparat<\/button><button type="button" class="st-przycisk st-przycisk--drugi"><span class="ik ik-galeria"><\/span>Galeria<\/button>/);
  const m = wytnij(NUT, '<div id="photo-modal" class="modal hidden">', 'id="photo-stage-loading"');
  assert.match(m, /class="st-przycisk" onclick="document\.getElementById\('photo-input-cam'\)\.click\(\)">[^>]*><\/span>Aparat</);
  assert.match(m, /class="st-przycisk st-przycisk--drugi" onclick="document\.getElementById\('photo-input-gal'\)\.click\(\)">[^>]*><\/span>Galeria</);
  assert.doesNotMatch(m, /btn-secondary|Kamera/);
});

test('(3) nowe klocki: toast, szkielet z prefers-reduced-motion, przełącznik, pole liczby; wszystkie są we wzorniku', () => {
  assert.match(ST, /\.st-toast \{[^}]*position: fixed[^}]*bottom: calc\(var\(--dolny-odstep, 0px\) \+ var\(--st-odstep-4\)\)/);
  assert.match(ST, /\.st-toast--widac \{ opacity: 1;/);
  assert.match(ST, /\.st-szkielet \{[^}]*animation: st-miganie/);
  assert.match(ST, /@media \(prefers-reduced-motion: reduce\) \{ \.st-szkielet \{ animation: none;/);
  assert.equal((ST.match(/\.st-przelacznik input:checked \+ \.st-przelacznik-suwak/g) || []).length, 2);
  assert.match(ST, /\.st-liczba \{/); assert.match(ST, /\.st-liczba input \{[^}]*font: 600 16px\/1 var\(--st-font-tekst\)/);
  for (const id of ['toast', 'szkielet', 'przelacznik', 'liczba']) assert.match(WZ, new RegExp('<section id="' + id + '">'), id);
  assert.match(WZ, /role="switch"/); assert.match(WZ, /class="st-liczba"[\s\S]*ik-minus[\s\S]*type="number"[\s\S]*ik-plus/);
  const ikony = ['sniadanie', 'lunch', 'obiad', 'przekaska', 'kolacja', 'eksport', 'dol', 'lewo', 'prawo', 'minus', 'ok'];
  for (const n of ikony) { assert.match(ST, new RegExp('\\.ik-' + n + ' \\{ --ik: (?:url\\("data:image/svg\\+xml[^"]*stroke-width=\'1\\.75\'|var\\(--ik-' + n + '\\))')); assert.ok(WZ.includes('ik-' + n), 'wzornik: ' + n); }
  assert.match(ST, /\.st-zakladka\[aria-selected="true"\], \.st-zakladka\[aria-pressed="true"\]/);
});

test('(4) css/dziennik.css: tylko tokeny, bez czcionki maszynowej, Intera, hex-ów, kolorów rgb i emoji', () => {
  const css = bezKomentarzy(DZ);
  assert.doesNotMatch(css, /DM Mono|monospace|Inter|#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /rgba?\((?!var\(--st-akcent-rgb\))/, 'kolor tylko z tokenów (rgba tylko z --st-akcent-rgb)');
  assert.doesNotMatch(css, /var\(--(?!st-|dolny-odstep)/, 'tylko zmienne --st-*');
  assert.doesNotMatch(DZ, EMOJI);
  assert.match(css, /font-family: var\(--st-font-naglowek\)/); assert.match(css, /font-family: var\(--st-font-tekst\)/);
  assert.doesNotMatch(css, /animation:|@keyframes/);
  assert.match(NUT, /<link rel="stylesheet" href="css\/dziennik\.css">/);
});

test('(5) stare reguły dziennika wyszły z nutrition.html, zostały w dziennik.css', () => {
  const style = [...NUT.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => bezKomentarzy(m[1])).join('\n');
  for (const k of ['date-bar', 'hero-card', 'hero-kcal', 'macro-pill', 'meal-slot', 'meal-slot-btn', 'meal-item', 'week-chart', 'macro-week-card', 'mwc-bar', 'summary-card', 'hm-cell', 'quick-card', 'dz-zakres-btn', 'zw-blok', 'range-btn', 'profile-prompt', 'disclaimer']) {
    assert.doesNotMatch(style, new RegExp('(^|[\\s,}])\\.' + k + '\\b[^{]*\\{'), 'stara reguła .' + k);
    assert.match(DZ, new RegExp('\\.' + k + '\\b'), 'dziennik.css .' + k);
  }
  assert.doesNotMatch(style, /@keyframes (heroGlow|pulse|progressShine)|\.toast\b/);
  assert.doesNotMatch(NUT, /ringGlow/);
});

test('(6) markup dziennika: zakładki z klocka, ikony z zestawu, bez emoji, strzałek tekstowych i obrazków 3D', () => {
  const dz = wytnij(NUT, '<div class="zw-blok" id="dz-zwij">', '<!-- blizna-602: wiersz „Co widzi trener”');
  assert.match(dz, /<div class="dz-zakres st-zakladki" role="group"/);
  assert.equal((dz.match(/class="dz-zakres-btn st-zakladka/g) || []).length, 3);
  assert.equal((dz.match(/class="range-btn st-zakladka/g) || []).length, 2);
  assert.match(dz, /id="range-week" aria-pressed="true"/);
  assert.match(dz, /ik-lewo[\s\S]*ik-prawo/); assert.match(dz, /ik ik-eksport/);
  assert.doesNotMatch(dz, EMOJI); assert.doesNotMatch(dz, /[▾‹]|<img(?! class="hero-foto" id="hero-foto")|DM Mono|font-family|rgba\(/);
  assert.doesNotMatch(dz.replace(/<!--[\s\S]*?-->/g, ''), /Tap dzień|kcal\/dzień| — /);
  const ring = wytnij(NUT, '<svg class="hero-ring"', '</svg>');
  assert.match(ring, /var\(--st-akcent3\)/); assert.match(ring, /class="hero-ring-track"/); assert.doesNotMatch(ring, /#[0-9a-f]{3,6}|rgba\(|filter/);
  assert.equal((NUT.match(/class="zw-str ik ik-dol" aria-hidden="true"/g) || []).length, 3);
  const tr = wytnij(NUT, 'id="zt-tresc"', '<div class="btn-row">');
  assert.equal((tr.match(/class="zt-wiersz st-przelacznik"/g) || []).length, 2);
  assert.match(tr, /role="switch" id="zt-posilki"/); assert.match(tr, /role="switch" id="zt-waga"/); assert.doesNotMatch(tr, /DM Mono|font-family/);
  assert.match(NUT, /<button type="button" class="st-przycisk" onclick="openProfileModal\(\)">Skonfiguruj<\/button>/);
});

test('(7) sloty i listy posiłków: ikony pór z zestawu zamiast emoji i obrazków 3D', () => {
  const mealIc = wytnij(NUT, 'const MEAL_IC =', 'const LIB_MEAL_IC');
  const ctx = vm.createContext({});
  vm.runInContext(mealIc + '\nthis.f = mealIcHtml; this.M = MEAL_IC;', ctx);
  assert.equal(ctx.f('breakfast'), '<span class="ik ik-sniadanie" aria-hidden="true"></span>');
  assert.equal(ctx.f('lunch'), '<span class="ik ik-lunch" aria-hidden="true"></span>');
  assert.equal(ctx.f('dinner'), '<span class="ik ik-obiad" aria-hidden="true"></span>');
  assert.equal(ctx.f('snack'), '<span class="ik ik-przekaska" aria-hidden="true"></span>');
  assert.equal(ctx.f('evening'), '<span class="ik ik-kolacja" aria-hidden="true"></span>');
  assert.equal(ctx.f('meal'), '<span class="ik ik-obiad" aria-hidden="true"></span>');
  assert.equal(ctx.f('nieznany'), '<span class="ik ik-obiad" aria-hidden="true"></span>');
  const meal = wytnij(NUT, 'const MEAL = {', 'const MEAL_ORDER');
  assert.doesNotMatch(meal, EMOJI); assert.doesNotMatch(meal, /icon:/);
  const sloty = wytnij(NUT, 'function renderMealSlots', 'function addMealToSlot(');
  assert.match(sloty, /<span class="ik ik-aparat" aria-hidden="true"><\/span><\/button>/); assert.match(sloty, /<span class="ik ik-plus" aria-hidden="true"><\/span><\/button>/);
  assert.doesNotMatch(sloty, EMOJI); assert.doesNotMatch(sloty, />\+<\/button>/);
  const poza = NUT.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(wytnij(poza, 'function renderMealsList', '// LEGACY: stara funkcja deleteMeal'), EMOJI);
  assert.doesNotMatch(wytnij(poza, 'async function openDayDetails', 'function closeDayDetails'), EMOJI);
});

test('(8) toast: ikona z zestawu zamiast emoji, drugi argument ok albo blad, zwykły tekst bez ikony', () => {
  assert.match(NUT, /<div id="toast" class="st-toast" role="status" aria-live="polite"><\/div>/);
  const kod = wytnij(NUT, 'function showToast', '// Count-up animation');
  const t = { dzieci: [], klasy: new Set(), replaceChildren() { this.dzieci = []; }, appendChild(d) { this.dzieci.push(d); }, classList: { add: (k) => t.klasy.add(k), remove: (k) => t.klasy.delete(k), toggle: (k, v) => (v ? t.klasy.add(k) : t.klasy.delete(k)) } };
  const el = (tag) => ({ tag, className: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  const ctx = vm.createContext({ document: { getElementById: () => t, createElement: el, createTextNode: (x) => ({ tekst: x }) }, setTimeout: () => 1, clearTimeout() {}, String });
  vm.runInContext(kod + '\nthis.f = showToast;', ctx);
  const wynik = () => t.dzieci.map((d) => (d.tag ? '<' + d.className + '>' : d.tekst)).join('|');
  ctx.f('Zapisano', 'ok'); assert.equal(wynik(), '<ik ik-ok>|Zapisano'); assert.ok(t.klasy.has('st-toast--widac')); assert.ok(!t.klasy.has('st-toast--blad'));
  ctx.f('Dodano: 420 kcal', 'ok'); assert.equal(wynik(), '<ik ik-ok>|Dodano: 420 kcal');
  ctx.f('Brak danych o kaloriach', 'blad'); assert.equal(wynik(), '<ik ik-zamknij>|Brak danych o kaloriach'); assert.ok(t.klasy.has('st-toast--blad'));
  ctx.f('Szukam: 590'); assert.equal(wynik(), 'Szukam: 590'); assert.ok(!t.klasy.has('st-toast--blad'));
  ctx.f('Usunięto'); assert.equal(wynik(), 'Usunięto');
  ctx.f(null); assert.equal(wynik(), '');
});

test('(9) wykresy i historia: legenda i podpisy zwykłą czcionką, zakładki 7/30 ustawiają aria-pressed', () => {
  const kod = wytnij(NUT, 'function setWeekRange', '// SVG ikony dla makro');
  const mk = () => { const o = { attrs: {}, k: new Set(), classList: { toggle(k, v) { v ? o.k.add(k) : o.k.delete(k); } }, setAttribute(k, v) { o.attrs[k] = v; } }; return o; };
  const w = mk(), m = mk();
  const ctx = vm.createContext({ document: { getElementById: (id) => (id === 'range-week' ? w : m) }, loadWeekView() {}, _weekRange: 'week' });
  vm.runInContext(kod + '\nthis.f = setWeekRange;', ctx);
  ctx.f('month'); assert.equal(m.attrs['aria-pressed'], 'true'); assert.equal(w.attrs['aria-pressed'], 'false'); assert.ok(m.k.has('active') && !w.k.has('active'));
  ctx.f('week'); assert.equal(w.attrs['aria-pressed'], 'true'); assert.equal(m.attrs['aria-pressed'], 'false');
  assert.match(DZ, /\.week-chart-legenda i\.m \{ background: rgba\(var\(--st-akcent-rgb\), 0\.4\)/);
  assert.match(DZ, /\.hm-cell\.l5 \{ background: rgba\(var\(--st-akcent-rgb\), 1\)/);
  assert.match(DZ, /\.mwc-bar\.over \{ background: var\(--st-blad\)/); assert.match(DZ, /\.mwc-bar\.good \{ background: var\(--st-ok\)/);
  assert.match(DZ, /\.mwc-icon svg \{[^}]*stroke-width: 1\.75/);
});

test('(10) Inter i Google Fonts: zostają w nutrition.html tylko, gdy coś jeszcze z nich korzysta', () => {
  const style = [...NUT.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => bezKomentarzy(m[1])).join('\n');
  const uzycia = (style.match(/'Inter'/g) || []).length;
  const link = /fonts\.googleapis\.com\/css2\?family=Inter/.test(NUT);
  assert.equal(link, uzycia > 0, 'link do Intera ' + (link ? 'jest' : 'nie ma') + ', użyć w CSS: ' + uzycia);
  assert.doesNotMatch(DZ, /Inter/);
});
