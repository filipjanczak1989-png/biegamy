/* BLIZNA 587 (11.12.2026): Jedzenie, okienka, pasek dodawania (Szukaj, Skanuj, Zdjęcie) i zakładki główne na klockach wzornika.
   1) css/okienka.css: tylko tokeny --st-*, bez DM Mono, Intera, hex-ów, kolorów rgb i emoji; okienko to arkusz od dołu;
   2) stare reguły okienek, paska i zakładek wyszły z nutrition.html;
   3) markup okienek: ikony z zestawu zamiast obrazków 3D, emoji i znaków tekstowych, bez stylów inline z kolorami i czcionką maszynową;
   4) pasek dodawania i zakładki główne: klocki, aria-selected ustawia switchTab;
   5) skrypty okienek (skaner, wyszukiwarka, wynik rozpoznania) bez emoji i inline kolorów. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\r\n/g, '\n');
const NUT = R('nutrition.html'), ST = R('css', 'styl-biegamy.css'), OK = R('css', 'okienka.css'), WZ = R('wzornik.html');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };
const bezKomentarzy = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const EMOJI = /[\u{1F300}-\u{1FAFF}☀-➿⭐]/u;
const MODALE = () => wytnij(NUT, '<div id="scanner-modal" class="modal hidden">', '<!-- MODAL: AI RESULT REVIEW') + wytnij(NUT, '<div id="ai-result-modal" class="modal hidden">', '<div id="toast"');

test('(1) css/okienka.css: tylko tokeny, bez czcionki maszynowej, Intera, hex-ów, kolorów rgb i emoji', () => {
  const css = bezKomentarzy(OK);
  assert.doesNotMatch(css, /DM Mono|monospace|Inter|#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /rgba?\((?!var\(--st-akcent-rgb\))/, 'kolor tylko z tokenów (rgba tylko z --st-akcent-rgb)');
  assert.doesNotMatch(css, /var\(--(?!st-)/, 'tylko zmienne --st-*');
  assert.doesNotMatch(OK, EMOJI);
  assert.match(css, /font-family: var\(--st-font-naglowek\)/); assert.match(css, /font-family: var\(--st-font-tekst\)|font: 600 15px\/1 var\(--st-font-tekst\)/);
  assert.match(NUT, /<link rel="stylesheet" href="css\/okienka\.css">/);
  assert.match(ST, /--st-nakladka: rgba\(0, 0, 0, 0\.62\)/);
});

test('(2) okienko to arkusz od dołu z uchwytem; przyciski okienek to klocek st-przycisk pod starymi nazwami klas', () => {
  assert.match(OK, /\.modal \{ position: fixed; inset: 0; z-index: 100; display: flex; align-items: flex-end;/);
  assert.match(OK, /\.modal-card \{[^}]*border-radius: var\(--st-r-3\) var\(--st-r-3\) 0 0/);
  assert.match(OK, /\.modal-card::before \{ content: ""; display: block; width: 40px; height: 4px;/);
  assert.match(OK, /\.pc-card::before \{ display: none !important; \}/);
  assert.match(OK, /\.btn-primary \{ background: linear-gradient\(135deg, var\(--st-akcent\), var\(--st-akcent2\)\)/);
  assert.match(OK, /\.btn-secondary \{ background: var\(--st-karta2\); border-color: var\(--st-linia2\)/);
  assert.match(OK, /\.btn-primary, \.btn-secondary \{[^}]*min-height: 48px/);
  assert.match(OK, /@media \(prefers-reduced-motion: reduce\) \{ \.ai-spinner, \.spinner-sm \{ animation: none; \} \}/);
  assert.match(OK, /\.pc-tab\.active, \.pc-preset\.active, \.preset-btn\.active \{[^}]*var\(--st-akcent3\)/);
});

test('(3) stare reguły okienek, paska i zakładek wyszły z nutrition.html, zostały w okienka.css', () => {
  const style = [...NUT.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => bezKomentarzy(m[1])).join('\n').replace(/^(#przepis-form|body\.pasek-schowany|body\.klawiatura-otwarta) [^\n]*\n/gm, '');
  for (const k of ['modal', 'modal-card', 'modal-title', 'field', 'field-label', 'btn-primary', 'btn-secondary', 'btn-row', 'pc-hero', 'pc-tab', 'ai-item', 'ai-total', 'search-result-item', 'sr-thumb', 'scanner-hint', 'fab-row', 'fab-btn', 'photo-preview', 'tab', 'tabs']) {
    assert.doesNotMatch(style, new RegExp('(^|[\\s,}])\\.' + k + '(?![\\w-])[^{]*\\{'), 'stara reguła .' + k);
    if (!['tab', 'tabs'].includes(k)) assert.match(OK, new RegExp('\\.' + k + '(?![\\w-])'), 'okienka.css .' + k);
  }
  assert.doesNotMatch(style, /@keyframes (modalFade|modalSlide)/);
});

test('(4) markup okienek: ikony z zestawu, bez obrazków 3D, emoji, kolorów i czcionki maszynowej w stylach inline', () => {
  const m = MODALE();
  assert.doesNotMatch(m, EMOJI);
  assert.doesNotMatch(m.replace(/<img id="(photo-preview|pw-zdj|pf2-podglad)"[^>]*>/g, '').replace(/<img src="assets\/ui\/jedzenie\/(grupa|baner)-[a-z-]+\.webp"[^>]*>/g, ''), /data-ic=|<img/, 'obrazki tylko jako zdjęcia (podgląd zdjęcia posiłku i zdjęcia przepisów; od 595 także zdjęcia kroków onboardingu z assets/ui/jedzenie)');
  assert.doesNotMatch(m, /DM Mono|font-family|rgba\(|#[0-9a-fA-F]{3,6}\b|var\(--(?!st-)/);
  assert.match(m, /<span class="ik ik-kod" aria-hidden="true"><\/span>Skan kodu kreskowego/);
  assert.match(m, /<span class="ik ik-lupa" aria-hidden="true"><\/span>Znajdź produkt/);
  assert.match(m, /class="btn-secondary st-odstep-dol" onclick="openEditMeal\(\)"><span class="ik ik-edytuj"/);
  assert.match(m, /class="btn-secondary st-odstep-dol" onclick="duplicateMeal\(\)"><span class="ik ik-powtorz"/);
  assert.match(m, /class="btn-secondary btn-blad st-odstep-dol" onclick="deleteMealConfirm\(\)"><span class="ik ik-kosz"/);
  assert.match(m, /<button class="pc-close" onclick="closeMealConfirm\(\)" aria-label="Zamknij">\s*<span class="ik ik-zamknij" aria-hidden="true"><\/span>/);
  assert.equal((m.match(/class="pc-macro-icon">/g) || []).length, 3);
  assert.match(m, /<span class="ik ik-lupa search-ikona" aria-hidden="true"><\/span>\s*<input id="search-input"/);
  assert.match(m, /<div class="ai-total-makro">/);
  for (const n of ['edytuj', 'powtorz', 'kosz']) { assert.match(ST, new RegExp('\\.ik-' + n + ' \\{ --ik: url\\("data:image/svg\\+xml[^"]*stroke-width=\'1\\.75\'')); assert.ok(WZ.includes('ik-' + n), 'wzornik: ' + n); }
});

test('(5) pasek dodawania: trzy przyciski z ikonami z zestawu, Skanuj jako główny', () => {
  const p = wytnij(NUT, '<div class="fab-row" id="fab-row">', '<!-- ─────');
  assert.equal((p.match(/<button type="button" class="fab-btn/g) || []).length, 3);
  assert.match(p, /ik-lupa[\s\S]*fab-label">Szukaj[\s\S]*fab-btn primary" onclick="openScanner\(\)"[^>]*><span class="ik ik-kod"[\s\S]*fab-label">Skanuj[\s\S]*ik-aparat[\s\S]*fab-label">Zdjęcie/);
  assert.doesNotMatch(p, /<svg|<img|DM Mono/);
  assert.match(OK, /\.fab-btn\.primary \{ background: linear-gradient\(135deg, var\(--st-akcent\), var\(--st-akcent2\)\)/);
  assert.match(OK, /\.fab-row \{ position: fixed; bottom: calc\(86px \+ env\(safe-area-inset-bottom, 0px\)\); left: 50%;/);
  assert.match(NUT, /body\.pasek-schowany \.fab-row \{ transform:translate\(-50%, 170%\)/);
});

test('(6) zakładki główne: klocek st-zakladki, switchTab ustawia aria-selected', () => {
  const z = wytnij(NUT, '<div class="tabs st-zakladki"', '</div>');
  assert.match(z, /role="tablist"/); assert.equal((z.match(/class="tab st-zakladka" role="tab"/g) || []).length, 3);
  assert.match(z, /id="tab-today"[^>]*aria-selected="true"|aria-selected="true"[^>]*id="tab-today"/);
  const kod = wytnij(NUT, 'function switchTab(tab)', '/* blizna-577: zakres dziennika');
  const el = () => { const o = { attrs: {}, k: new Set(), style: {}, classList: { toggle(k, v) { v ? o.k.add(k) : o.k.delete(k); } }, setAttribute(k, v) { o.attrs[k] = v; } }; return o; };
  const E = {}; ['tab-today', 'tab-week', 'tab-ulubione', 'view-today', 'view-week', 'view-ulubione'].forEach((i) => { E[i] = el(); });
  const ctx = vm.createContext({ document: { getElementById: (i) => E[i] }, odswiezPasekDodawania() {}, zaladujTydzien() {}, ulubOtworz() {} });
  vm.runInContext(kod + '\nthis.f = switchTab;', ctx);
  ctx.f('week'); assert.equal(E['tab-week'].attrs['aria-selected'], 'true'); assert.equal(E['tab-today'].attrs['aria-selected'], 'false'); assert.equal(E['tab-ulubione'].attrs['aria-selected'], 'false'); assert.equal(E['view-week'].style.display, '');
  ctx.f('ulubione'); assert.equal(E['tab-ulubione'].attrs['aria-selected'], 'true'); assert.equal(E['tab-week'].attrs['aria-selected'], 'false'); assert.ok(E['tab-ulubione'].k.has('active'));
});

test('(7) skrypty okienek: skaner, wyszukiwarka i wynik rozpoznania bez emoji i inline kolorów', () => {
  const poza = NUT.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const skaner = wytnij(poza, 'status.textContent = \'Inicjuję kamerę...\';', 'async function ');
  assert.doesNotMatch(skaner, EMOJI); assert.match(skaner, /Ta przeglądarka nie obsługuje kamery\./); assert.match(skaner, /Kamera jest zajęta przez inną aplikację\./);
  const szukaj = wytnij(poza, 'results.innerHTML = all.map((food, i) => {', 'pickSearchResult(window._searchHits');
  assert.doesNotMatch(szukaj, EMOJI); assert.doesNotMatch(szukaj, /rgba\(|#[0-9a-fA-F]{3,6}\b|DM Mono/);
  assert.match(szukaj, /sr-thumb sr-thumb-placeholder"><span class="ik ik-obiad"/); assert.match(szukaj, /<span class="sr-czesto">\$\{usageCount\}×<\/span>/);
  assert.match(poza, /const confLabels = \{ high: 'Wysoka pewność', medium: 'Średnia pewność', low: 'Niska pewność, sprawdź' \};/);
  assert.match(poza, /class="ai-item-remove" onclick="removeAIItem\(\$\{i\}\)" title="Usuń" aria-label="Usuń"><span class="ik ik-zamknij"/);
  assert.doesNotMatch(poza, /showToast\('(⚡|📤)/);
});
