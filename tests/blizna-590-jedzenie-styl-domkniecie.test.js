/* BLIZNA 590 (11.12.2026): domknięcie stylu Jedzenia na klockach wzornika.
   1) onboarding (4 kroki) na css/onboarding.css, ikony z zestawu, przyciski z ikonami;
   2) przyciski i karta przepisu (recipe-*, rp-*, fridge-*) na css/przepisy.css, bez emoji;
   3) karta dnia bez slajdów ze zdjęciami ludzi w tle;
   4) body na DM Sans, Inter i Google Fonts znikają;
   5) przejście kontrolne nutrition.html: 0 emoji w tekstach dla ludzi, 0 „AI”, 0 DM Mono, 0 hex spoza tokenów.
   Wyjątki (jawne): hex w <meta name="theme-color"> i biały kolor płótna przy skalowaniu zdjęcia (g.fillStyle);
   „AI” zostaje tylko w komentarzach kodu; kolory rgba(...) w starszych regułach nutrition.html poza zakresem tej blizny. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\r\n/g, '\n');
const NUT = R('nutrition.html'), ONB = R('css', 'onboarding.css'), PRZ = R('css', 'przepisy.css'), ST = R('css', 'styl-biegamy.css'), DZ = R('css', 'dziennik.css'), WZ = R('wzornik.html');
const wytnij = (t, od, doPrzed) => { const i = t.indexOf(od), j = t.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return t.slice(i, j); };
const bezKomentarzy = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const EMOJI = /[\u{1F300}-\u{1FAFF}☀-➿⭐←-⇿✓✔✕]/u;
const KOD = bezKomentarzy(NUT);

test('(1) przejście kontrolne nutrition.html: 0 emoji, 0 „AI”, 0 DM Mono, 0 Inter i Google Fonts, hex tylko wyjątki', () => {
  assert.doesNotMatch(KOD, EMOJI);
  assert.doesNotMatch(KOD, /\bAI\b/);
  assert.doesNotMatch(NUT, /DM Mono|monospace/);
  assert.doesNotMatch(NUT, /\bInter\b|fonts\.googleapis|fonts\.gstatic/);
  const hex = [...KOD.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => KOD.slice(Math.max(0, m.index - 28), m.index + m[0].length));
  const dozwolone = hex.filter((h) => /name="theme-color" content="#07070a$|g\.fillStyle = '#ffffff$/.test(h));
  assert.deepEqual(hex.filter((h) => !dozwolone.includes(h)), [], 'hex spoza wyjątków');
  assert.equal(dozwolone.length, 2);
});

test('(2) body na DM Sans z tokenów, Bebas i DM Sans ładuje theme.css (bez Google Fonts)', () => {
  const b = NUT.match(/^body \{[^}]*\}/m)[0];
  assert.match(b, /font-family: var\(--st-font-tekst\)/); assert.match(b, /background: var\(--st-tlo\)/); assert.match(b, /color: var\(--st-tekst\)/);
  const th = R('theme.css'); assert.match(th, /@font-face\{font-family:'Bebas Neue'/); assert.match(th, /@font-face\{font-family:'DM Sans'/);
  for (const k of [ONB, PRZ, DZ]) assert.doesNotMatch(bezKomentarzy(k), /Inter|DM Mono/);
});

test('(3) css/onboarding.css i css/przepisy.css: tylko tokeny, bez hex, rgb, emoji, DM Mono; stare reguły wyszły z nutrition.html', () => {
  for (const css of [ONB, PRZ]) {
    const k = bezKomentarzy(css);
    assert.doesNotMatch(k, /#[0-9a-fA-F]{3,8}\b|DM Mono|monospace|Inter/);
    assert.doesNotMatch(k, /rgba?\((?!var\(--st-akcent-rgb\))/);
    assert.doesNotMatch(k, /var\(--(?!st-)/);
    assert.doesNotMatch(css, EMOJI);
  }
  assert.match(NUT, /<link rel="stylesheet" href="css\/onboarding\.css">/); assert.match(NUT, /<link rel="stylesheet" href="css\/przepisy\.css">/);
  const style = [...NUT.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => bezKomentarzy(m[1])).join('\n');
  assert.doesNotMatch(style, /(^|[\s,}])\.onboard[\w-]*[^{]*\{/); assert.doesNotMatch(style, /(^|[}\n])[ \t]*\.(recipe-|rp-)[\w-]*[^{]*\{/); assert.doesNotMatch(style, /@keyframes (onboardIn|contentSlide|heroPulse|heroFloat|fabShimmer|orbFloat1|orbFloat2)/);
  assert.match(style, /\.przepisy-szukaj \.recipe-btn-secondary \{ margin-top:10px; \}/);
  for (const k of ['recipe-btn', 'recipe-journal-btn', 'rp-mult', 'fridge-input', 'recipe-macros']) assert.match(PRZ, new RegExp('\\.' + k + ' \\{'));
  assert.match(PRZ, /\.recipe-btn \{[^}]*min-height: 48px[^}]*var\(--st-akcent\), var\(--st-akcent2\)/);
  for (const k of ['onboard', 'onboard-top', 'onboard-dot', 'onboard-content', 'onboard-hero-circle', 'onboard-feature', 'onboard-btn-next', 'onboard-btn-back']) assert.match(ONB, new RegExp('\\.' + k + ' \\{'));
  assert.match(ONB, /\.onboard-title \{[^}]*var\(--st-font-naglowek\)/);
});

test('(4) onboarding: 4 kroki, ikony z zestawu zamiast svg, przyciski z ikonami, kroki w skrypcie', () => {
  const o = wytnij(NUT, '<div id="onboarding" class="onboard hidden">', '<!-- MODAL: PROFILE -->');
  for (const n of [1, 2, 3, 4]) assert.match(o, new RegExp('id="ob-step-' + n + '"')), assert.match(o, new RegExp('id="ob-dot-' + n + '"'));
  assert.doesNotMatch(o, /<svg|<img(?! src="assets\/ui\/jedzenie\/(grupa|baner)-[a-z-]+\.webp")|DM Mono|font-family|rgba\(|#[0-9a-fA-F]{3,6}\b/);
  assert.doesNotMatch(bezKomentarzy(o), EMOJI);
  for (const ik of ['jablko', 'cel', 'kalendarz', 'ogien', 'obiad', 'kod', 'aparat', 'edytuj', 'osoba', 'ok-kolo', 'lupa', 'prawo']) assert.match(o, new RegExp('ik ik-' + ik + '[ "]'), 'ikona: ' + ik);
  assert.match(o, /id="ob-btn-back" onclick="onboardingBack\(\)" style="display:none;"><span class="ik ik-lewo" aria-hidden="true"><\/span>Wstecz<\/button>/);
  assert.match(o, /id="ob-btn-next" onclick="onboardingNext\(\)">Dalej<span class="ik ik-prawo" aria-hidden="true"><\/span><\/button>/);
  assert.equal((o.match(/onboard-feature-arrow/g) || []).length, 3);
  const js = wytnij(NUT, 'function showOnboardStep', 'function onboardingNext');
  assert.match(js, /btnNext\.innerHTML = 'Zaczynam<span class="ik ik-ok" aria-hidden="true"><\/span>'/);
  assert.match(js, /btnNext\.innerHTML = 'Zapisz profil<span class="ik ik-prawo" aria-hidden="true"><\/span>'/);
  assert.match(js, /btnNext\.innerHTML = 'Dalej<span class="ik ik-prawo" aria-hidden="true"><\/span>'/);
  for (const n of ['jablko', 'cel', 'osoba', 'ok-kolo']) { assert.match(ST, new RegExp('\\.ik-' + n + ' \\{ --ik: url\\("data:image/svg\\+xml[^"]*stroke-width=\'1\\.75\'')); assert.ok(WZ.includes('ik-' + n), 'wzornik: ' + n); }
});

test('(5) przepisy: karta bez emoji, ikony z zestawu, przyciski z klocków, komunikaty bez emoji', () => {
  const karta = wytnij(NUT, 'const kBase = Number(recipe.kcal) || 0;', 'function _recipeSetMult');
  assert.doesNotMatch(karta, EMOJI); assert.match(karta, /class="recipe-macros"><span class="ik ik-ogien" aria-hidden="true"><\/span><span class="rm-kcal">/);
  assert.match(karta, /<span class="ik ik-zegar" aria-hidden="true"><\/span>' \+ mv\(recipe\.prep_minutes\)/); assert.match(karta, /onclick="addRecipeToJournal\(this\)"><span class="ik ik-ok" aria-hidden="true"><\/span>Dodaj do dziennika<\/button>/);
  assert.match(karta, /Błonnik <span class="rm-fiber">/); for (const k of ['rm-fiber', 'rm-sugar', 'rm-salt', 'rm-kcal', 'rm-p', 'rm-c', 'rm-f']) assert.ok(karta.includes(k), 'klasa dla przeliczania porcji: ' + k);
  assert.match(NUT, /fridgeMode \? 'Kombinuję…' : 'Szukam posiłku…'/); assert.match(NUT, /usun\.innerHTML = '<span class="ik ik-zamknij" aria-hidden="true"><\/span>'/);
  assert.match(NUT, /<button type="button" class="recipe-btn recipe-btn-secondary" onclick="przepisyWiecej\(\)">Pokaż więcej<\/button>/);
  assert.match(NUT, /b\.className = 'recipe-btn przepisy-wyn-gen'/);
});

test('(6) karta dnia: czysta, bez slajdów ze zdjęciami ludzi w tle', () => {
  assert.doesNotMatch(NUT, /hero-img-slider|hero-img-overlay|hero-img-slide|_heroSliderState|setupHeroImageSlider|startHeroAutoRotate|FOOD_IMG_COUNT|FOOD_IMG_BASE \+ 'j'/);
  assert.doesNotMatch(DZ, /hero-img-/);
  assert.match(DZ, /\.hero-stats \{[^}]*width: 100%;[^}]*padding: var\(--st-odstep-5\) 124px var\(--st-odstep-5\) var\(--st-odstep-5\)/);
  assert.match(DZ, /@media \(prefers-reduced-motion: reduce\) \{ #hero-ring-arc \{ transition: none; \} \}/);
  const h = wytnij(NUT, '<div class="hero-card">', '<div class="hero-stats">'); assert.doesNotMatch(h, /<div class="hero-img/);
});

test('(7) toast: drugi argument ok albo blad, żadnych symboli na początku tekstu', () => {
  const kod = wytnij(NUT, 'function showToast', '// Count-up animation');
  const t = { dzieci: [], klasy: new Set(), replaceChildren() { this.dzieci = []; }, appendChild(d) { this.dzieci.push(d); }, classList: { add: (k) => t.klasy.add(k), remove: (k) => t.klasy.delete(k), toggle: (k, v) => (v ? t.klasy.add(k) : t.klasy.delete(k)) } };
  const el = (tag) => ({ tag, className: '', setAttribute() {} });
  const ctx = vm.createContext({ document: { getElementById: () => t, createElement: el, createTextNode: (x) => ({ tekst: x }) }, setTimeout: () => 1, clearTimeout() {}, String });
  vm.runInContext(kod + '\nthis.f = showToast;', ctx);
  const w = () => t.dzieci.map((d) => (d.tag ? '<' + d.className + '>' : d.tekst)).join('|');
  ctx.f('Zapisano', 'ok'); assert.equal(w(), '<ik ik-ok>|Zapisano'); assert.ok(!t.klasy.has('st-toast--blad'));
  ctx.f('Błąd serwera (500)', 'blad'); assert.equal(w(), '<ik ik-zamknij>|Błąd serwera (500)'); assert.ok(t.klasy.has('st-toast--blad'));
  ctx.f('Szukam: 590'); assert.equal(w(), 'Szukam: 590'); assert.ok(!t.klasy.has('st-toast--blad'));
  ctx.f('✓ Zapisano', 'ok'); assert.equal(w(), '<ik ik-ok>|✓ Zapisano', 'symbol w tekście zostaje tekstem: wywołania go nie mają');
  assert.doesNotMatch(KOD, /showToast\((['"`])\s*[✓✔✅❌✕⚠🔍]/u);
  assert.ok((KOD.match(/showToast\([^;]*, 'ok'\)/g) || []).length >= 10); assert.ok((KOD.match(/showToast\([^;]*, 'blad'\)/g) || []).length >= 8);
});
