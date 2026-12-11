/* BLIZNA 595 (11.12.2026): zdjęcia w Dzienniku posiłków i onboardingu Jedzenia, tylko z istniejących plików assets/ui/jedzenie/ (grupa-*.webp, baner-*.webp), bez generowania i bez precache.
   Sloty: miniatura 56 px; karta dnia: zdjęcie typu dnia po prawej, kontrast tekstu >= 4,5:1 policzony z liczb w CSS; pusty dzień: zdjęcie + „Dodaj pierwszy posiłek” + przycisk; onboarding: 4 zdjęcia 16:9. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8').replace(/\r\n/g, '\n');
const NUT = czytaj('nutrition.html'), DZ = czytaj('css/dziennik.css'), ONB = czytaj('css/onboarding.css');
const istnieje = (n) => fs.existsSync(path.join(R, 'assets/ui/jedzenie', n));
const funkcja = (nazwa) => { const i = NUT.indexOf('function ' + nazwa + '('); assert.ok(i >= 0, nazwa); let d = 0, j = NUT.indexOf('{', i); const s = j; for (; j < NUT.length; j++) { if (NUT[j] === '{') d++; else if (NUT[j] === '}' && --d === 0) break; } return NUT.slice(i, j + 1); };

test('sloty: każdy z 5 slotów ma istniejące zdjęcie, śniadanie/obiad/kolacja/przekąski z ustalonych grup, polskie etykiety (lunch = Drugie śniadanie)', () => {
  const m = NUT.match(/const SLOT_FOTO = \{([^}]*)\};/); assert.ok(m);
  const mapa = Object.fromEntries([...m[1].matchAll(/(\w+): '([^']+)'/g)].map((x) => [x[1], x[2]]));
  assert.deepEqual(Object.keys(mapa), ['breakfast', 'lunch', 'dinner', 'snack', 'evening']);
  assert.equal(mapa.breakfast, 'grupa-sniadania.webp'); assert.equal(mapa.dinner, 'grupa-obiady.webp'); assert.equal(mapa.evening, 'grupa-kolacje.webp'); assert.equal(mapa.snack, 'grupa-przekaski.webp');
  assert.equal(mapa.lunch, 'grupa-przed-treningiem.webp');
  for (const f of Object.values(mapa)) assert.ok(istnieje(f), f);
  assert.match(NUT, /lunch:     \{ label: 'Drugie śniadanie'/);
  assert.ok(!/label: 'Lunch'/.test(NUT));
  for (const e of ['Śniadanie', 'Drugie śniadanie', 'Obiad', 'Przekąska', 'Kolacja']) assert.ok(NUT.includes("label: '" + e + "'"), e);
  assert.match(NUT, /foto: SLOT_FOTO\[k\]/);
});

test('slot w dzienniku: miniatura 56 px z lazy, ikona liniowa tylko jako zapas pod zdjęciem; styl: kwadrat 56, zaokrąglenie, object-fit cover', () => {
  const kod = funkcja('renderMealSlots') + funkcja('pustyDzienHtml');
  const sloty = ['breakfast', 'lunch', 'dinner', 'snack', 'evening'].map((k) => ({ key: k, label: k, defaultHour: 8, iconSvg: '<i></i>', foto: 'grupa-' + k + '.webp' }));
  const render = (posilki) => { const wrap = { innerHTML: '' }; const ctx = { document: { getElementById: () => wrap }, window: {}, _todayMeals: posilki, MEAL_TYPES: sloty, escapeHtml: (s) => s, mealIcHtml: () => '', console }; vm.runInNewContext(kod + ';globalThis.__r = renderMealSlots;', ctx); ctx.__r(); return wrap.innerHTML; };
  const pusty = render([]);
  assert.equal((pusty.match(/<img src="assets\/ui\/jedzenie\/grupa-[a-z]+\.webp" alt="" width="56" height="56" loading="lazy" decoding="async"/g) || []).length, 5);
  assert.match(pusty, /class="meal-slot-icon meal-slot-foto"><i><\/i><img /);
  assert.match(DZ, /\.meal-slot-foto \{[^}]*width: 56px; height: 56px; border-radius: var\(--st-r-1\)/);
  assert.match(DZ, /\.meal-slot-foto img \{[^}]*object-fit: cover/);
  const bezFoto = vm.runInNewContext(kod.replace(/slot\.foto \?/g, 'false ?') + ';globalThis.__r = renderMealSlots;', { document: { getElementById: () => ({}) }, window: {}, _todayMeals: [], MEAL_TYPES: sloty, escapeHtml: (s) => s, mealIcHtml: () => '' });
  assert.equal(typeof bezFoto, 'function');
});

test('pusty dzień: zdjęcie, „Dodaj pierwszy posiłek”, przycisk otwierający dodawanie; znika, gdy jest wpis', () => {
  const kod = funkcja('renderMealSlots') + funkcja('pustyDzienHtml');
  const render = (posilki) => { const wrap = { innerHTML: '' }; const ctx = { document: { getElementById: () => wrap }, window: {}, _todayMeals: posilki, MEAL_TYPES: [{ key: 'breakfast', label: 'Śniadanie', iconSvg: '' }], escapeHtml: (s) => s, mealIcHtml: () => '' }; vm.runInNewContext(kod + ';globalThis.__r = renderMealSlots;', ctx); ctx.__r(); return wrap.innerHTML; };
  const p = render([]);
  assert.match(p, /id="dz-pusty"/); assert.match(p, /Dodaj pierwszy posiłek/); assert.match(p, /baner-brak-planu\.webp" alt="" width="600" height="262" loading="lazy"/);
  assert.match(p, /<button type="button" class="st-przycisk st-przycisk--pelny" onclick="addMealToSlot\(guessMealType\(\)\)">/);
  assert.ok(istnieje('baner-brak-planu.webp'));
  assert.ok(!render([{ id: 'x', name: 'Jajka', meal_type: 'breakfast', kcal: 200 }]).includes('dz-pusty'));
  assert.match(DZ, /\.dz-pusty-foto \{[^}]*aspect-ratio: 16 \/ 7; object-fit: cover/);
});

test('karta dnia: zdjęcie typu dnia ustawia ustawBaner (src z banerPaliwa, błąd ukrywa), lazy, tekst po lewej nie dotknięty', () => {
  assert.match(NUT, /<img class="hero-foto" id="hero-foto" alt="" width="600" height="262" loading="lazy" decoding="async" hidden>/);
  const f = funkcja('ustawBaner');
  assert.match(f, /fotoKarty\.src = adres; fotoKarty\.hidden = false/); assert.match(f, /fotoKarty\.onerror = function \(\) \{ fotoKarty\.hidden = true; \}/);
  const i = NUT.indexOf('<div class="hero-card">'); assert.ok(NUT.indexOf('id="hero-foto"') > i && NUT.indexOf('id="hero-foto"') < NUT.indexOf('<div class="hero-stats">'));
  const M = czytaj('js/jedzenie-paliwo.mjs').match(/baner-\$\{|baner-' ?\+|baner-<typ|assets\/ui\/jedzenie\/baner-/); assert.ok(M, 'banerPaliwa składa adres z assets/ui/jedzenie/baner-<typ>.webp');
});

test('karta dnia: kontrast tekstu >= 4,5:1 nawet na białym zdjęciu (liczby z dziennik.css: szerokość, maska, krycie; tekst kończy się 124 px od prawej)', () => {
  const css = DZ.match(/\.hero-foto \{[^}]*\}/)[0];
  const szer = parseFloat(css.match(/width: ([0-9.]+)%/)[1]) / 100, kryc = parseFloat(css.match(/opacity: ([0-9.]+)/)[1]), stop = parseFloat(css.match(/black ([0-9.]+)%/)[1]) / 100;
  const karta = 320, tekstDo = (karta - 124) / karta;
  const x = Math.max(0, (tekstDo - (1 - szer)) / szer);
  const alfa = Math.min(1, x / stop) * kryc;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const theme = czytaj('theme.css');
  const kartaRgb = hex(theme.match(/--card:(#[0-9a-f]{6})/)[1]), fg = hex(theme.match(/--fg:(#[0-9a-f]{6})/)[1]);
  const [fa] = theme.match(/--fg2:rgba\(([^)]*)\)/)[1].split(',').slice(3).map(Number);
  const tlo = kartaRgb.map((k) => k * (1 - alfa) + 255 * alfa);
  const tekst2 = fg.map((c, i) => c * fa + tlo[i] * (1 - fa));
  const kontrast = (lum(tekst2) + 0.05) / (lum(tlo) + 0.05), kontrastGlowny = (lum(fg) + 0.05) / (lum(tlo) + 0.05);
  assert.ok(kontrast >= 4.5, 'tekst drugorzędny ' + kontrast.toFixed(2));
  assert.ok(kontrastGlowny >= 4.5, 'tekst główny ' + kontrastGlowny.toFixed(2));
  assert.match(DZ, /\.hero-ring-wrap::before \{[^}]*var\(--st-nakladka\)/, 'kółko na przyciemnionej podkładce');
});

test('onboarding: u góry każdego z 4 kroków zdjęcie 16:9 z gradientem w dół (1 biblioteka, 2 długi, 3 obiady, 4 lekki), przed ikoną kroku, lazy', () => {
  const plik = { 1: 'grupa-biblioteka', 2: 'baner-dlugi', 3: 'grupa-obiady', 4: 'baner-lekki' };
  for (const [n, p] of Object.entries(plik)) {
    const i = NUT.indexOf('id="ob-step-' + n + '"'); assert.ok(i > 0, 'krok ' + n);
    const blok = NUT.slice(i, i + 700);
    assert.ok(blok.indexOf('class="onboard-foto"') > 0 && blok.indexOf('class="onboard-foto"') < blok.indexOf('class="onboard-hero"'), 'zdjęcie przed ikoną, krok ' + n);
    assert.match(blok, new RegExp('<img src="assets/ui/jedzenie/' + p + '\\.webp" alt="" width="640" height="360" loading="lazy" decoding="async"'));
    assert.ok(istnieje(p + '.webp'), p);
  }
  assert.match(ONB, /\.onboard-foto \{[^}]*aspect-ratio: 16 \/ 9/);
  assert.match(ONB, /\.onboard-foto::after \{[^}]*linear-gradient\(180deg, transparent 40%, var\(--st-tlo\) 100%\)/);
  assert.match(ONB, /\.onboard-foto img \{[^}]*object-fit: cover/);
});

test('bez generowania i bez precache: tylko istniejące pliki, żadnych nowych w assets/ui/jedzenie ani w sw.js; zdjęcia lazy, bez fetchpriority', () => {
  const uzyte = new Set([...NUT.matchAll(/assets\/ui\/jedzenie\/((?:grupa|baner)-[a-z-]+\.webp)/g)].map((m) => m[1]));
  assert.ok(uzyte.size >= 10, 'użyte pliki: ' + uzyte.size);
  for (const f of uzyte) assert.ok(istnieje(f), f);
  assert.ok(!/ui\/jedzenie/.test(czytaj('sw.js')), 'sw.js bez precache zdjęć Jedzenia');
  const imgs = [...NUT.matchAll(/<img (?:class="(?:hero-foto|dz-pusty-foto)"|src="assets\/ui\/jedzenie\/[^"]+")[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length >= 6);
  for (const t of imgs) { assert.match(t, /loading="lazy"/); assert.match(t, /decoding="async"/); assert.ok(!/fetchpriority/.test(t), t); }
  const sl = NUT.match(/<img src="assets\/ui\/jedzenie\/' \+ slot\.foto[^;]*;/); assert.ok(sl && /loading="lazy"/.test(sl[0]) && /decoding="async"/.test(sl[0]));
});
