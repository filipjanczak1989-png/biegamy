/* BLIZNA 584 (10.12.2026): Jedzenie, przegląd stylu + wzornik + pierwsze poprawki.
   css/styl-biegamy.css (tokeny, ikony liniowe, klocki) i wzornik.html; okienko „Zdjęcie posiłku” bez emoji i bez „AI”; w Jedzeniu żadnego „AI” w tekstach widocznych dla użytkownika;
   baner bez mignięcia (ciemne tło do ustalenia typu dnia, fade 200 ms, ostatni typ dnia w localStorage); widok przepisu z jednym nagłówkiem (zdjęcie 3:2 albo ciemne tło). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(K, p), 'utf8').replace(/\r\n/g, '\n');
const NUT = czytaj('nutrition.html'), CSS = czytaj('css/styl-biegamy.css'), WZ = czytaj('wzornik.html');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };
const IKONY = ['aparat', 'galeria', 'kod', 'lupa', 'serce', 'serce-pelne', 'zegar', 'plus', 'zamknij', 'strzalka', 'ogien', 'kalendarz'];
const BEZ_KOMENTARZY = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

test('(1) w Jedzeniu żadnego „AI” w tekstach widocznych dla użytkownika (komentarze poza oceną); nowe teksty na miejscu', () => {
  for (const p of ['nutrition.html', 'js/jedzenie-paliwo.mjs', 'js/przepisy-szukaj.mjs', 'js/tekst.mjs']) {
    const tresc = BEZ_KOMENTARZY(czytaj(p)).split('\n').filter((l) => /\bAI\b/.test(l));
    assert.deepEqual(tresc, [], p + ': napis AI poza komentarzem');
  }
  for (const t of ['title="Zdjęcie posiłku"', 'Wyliczam wartości…', '<b>Szacunek</b> · oszacowane', "photo: 'zdjęcie'", "'Wynik ze zdjęcia'", 'Dzienny limit zdjęć osiągnięty (5/5)', 'Możesz dalej dodawać skanem kodu kreskowego albo ręcznie.', "'Problem z rozpoznaniem, spróbuj ponownie'", "'Nic nie znaleziono, spróbuj inaczej'", "title || 'Wynik'", 'Popraw gramaturę, jeśli coś się nie zgadza', 'Analizuję zdjęcie…'])
    assert.ok(NUT.includes(t), 'brak: ' + t);
  assert.match(NUT, /title="Dodaj zdjęciem" aria-label="Dodaj zdjęciem"><span class="ik ik-aparat"/, 'przycisk przy posiłku: ikona zamiast napisu AI');
});

test('(2) okienko „Zdjęcie posiłku”: bez emoji i obrazków-ikon, ikony aparatu i galerii z zestawu, podpis i wskazówka zwykłą czcionką', () => {
  const m = wytnij('<div id="photo-modal" class="modal hidden">', '<!-- MODAL: AI RESULT REVIEW');
  assert.doesNotMatch(m, /\p{Extended_Pictographic}/u, 'bez emoji'); assert.doesNotMatch(m.replace('<img id="photo-preview" class="photo-preview" alt="">', ''), /data-ic=|<img/, 'bez rastrowych ikon (poza podglądem zdjęcia)'); assert.doesNotMatch(m, /\bAI\b/);
  assert.match(m, /<span class="ik ik-aparat" aria-hidden="true"><\/span> Zdjęcie posiłku/); assert.match(m, /st-przycisk" onclick="document.getElementById\('photo-input-cam'\)\.click\(\)"><span class="ik ik-aparat" aria-hidden="true"><\/span>Aparat/); assert.match(m, /st-przycisk st-przycisk--drugi" onclick="document.getElementById\('photo-input-gal'\)\.click\(\)"><span class="ik ik-galeria" aria-hidden="true"><\/span>Galeria/);
  assert.match(m, /<div class="modal-sub">Zrób zdjęcie, rozpoznamy składniki i policzymy porcję\.<\/div>/);
  assert.match(m, /<div class="photo-wskazowka">Najlepsze wyniki: dobre światło, posiłek w centrum, kąt z góry\.<\/div>/);
  const OKN = fs.readFileSync(path.join(__dirname, '..', 'css', 'okienka.css'), 'utf8'); const reg = OKN.match(/\.photo-wskazowka \{[^}]*\}/)[0]; assert.match(reg, /font-family: var\(--st-font-tekst\)/); assert.doesNotMatch(reg, /Mono|monospace/); const okienko = OKN.match(/\.modal-sub \{[^}]*\}/)[0]; assert.match(okienko, /font-size: 14px/); assert.doesNotMatch(okienko, /Mono|monospace/); const okienkoTekst = okienko; void okienkoTekst;
});

test('(3) styl-biegamy.css: tokeny (kolory, odstępy, promienie, cienie, pismo), 12 ikon liniowych o grubości 1,75, bez czcionki maszynowej', () => {
  for (const t of ['--st-tlo', '--st-karta', '--st-akcent', '--st-tekst', '--st-ok', '--st-odstep-1', '--st-odstep-6', '--st-r-1', '--st-r-3', '--st-r-pill', '--st-cien-1', '--st-cien-3', '--st-font-naglowek', '--st-font-tekst', '--st-ikona-linia'])
    assert.match(CSS, new RegExp(t + ':'), 'token ' + t);
  assert.match(CSS, /--st-font-naglowek: 'Bebas Neue'/); assert.match(CSS, /--st-font-tekst: 'DM Sans'/); assert.match(CSS, /--st-ikona-linia: 1\.75/);
  assert.doesNotMatch(BEZ_KOMENTARZY(CSS), /DM Mono|monospace/, 'zero czcionki maszynowej');
  for (const k of IKONY) { const w = CSS.match(new RegExp('\\.ik-' + k + ' \\{ --ik: url\\("data:image/svg\\+xml,([^"]+)"\\); \\}')); assert.ok(w, 'ikona ' + k); assert.match(w[1], /stroke-width='1\.75'/); assert.match(w[1], /stroke-linecap='round'/); assert.ok(decodeURIComponent(w[1]).startsWith('<svg'), 'poprawny SVG: ' + k); }
  assert.match(CSS, /\.ik \{[^}]*background-color: currentColor; -webkit-mask: var\(--ik\)/, 'kolor z currentColor');
  assert.match(CSS, /\.st-przepis-glowa:has\(\.zdj-img\), \.st-przepis-glowa\.st-oczekuje \{ aspect-ratio: 3 \/ 2; \}/);
  assert.match(CSS, /\.st-przepis-glowa::after \{[^}]*linear-gradient\(180deg, rgba\(7,7,10,0\) 38%, rgba\(7,7,10,0\.88\) 100%\)/, 'tytuł na gradiencie u dołu');
});

test('(4) wzornik.html: nielinkowany, noindex, bez skryptów i danych, wszystkie klocki i ikony, tylko pismo z tokenów', () => {
  assert.match(WZ, /<meta name="robots" content="noindex, nofollow">/); assert.match(WZ, /<link rel="stylesheet" href="css\/styl-biegamy\.css">/); assert.doesNotMatch(WZ, /<script/, 'bez skryptów i bazy');
  for (const id of ['kolory', 'ikony', 'karta', 'przyciski', 'zakladki', 'pole', 'chip', 'pusty', 'naglowek', 'lista', 'przepis', 'arkusz']) assert.match(WZ, new RegExp('<section id="' + id + '"'), 'klocek ' + id);
  for (const k of IKONY) assert.match(WZ, new RegExp('class="ik ik-' + k + '"'), 'ikona na wzorniku: ' + k);
  for (const k of ['st-karta', 'st-przycisk st-przycisk--drugi', 'st-zakladki', 'st-pole-wiersz', 'st-chip', 'st-pusty', 'st-naglowek', 'st-lista', 'st-miniatura', 'st-arkusz', 'st-przepis-glowa']) assert.ok(WZ.includes(k), 'klasa ' + k);
  for (const f of WZ.match(/font-family:[^;}"]+/g) || []) assert.match(f, /var\(--st-font-(naglowek|tekst)\)/, 'pismo tylko z tokenów: ' + f);
  assert.doesNotMatch(WZ, /DM Mono|monospace/); assert.doesNotMatch(WZ, /\p{Extended_Pictographic}/u, 'bez emoji');
  const inne = fs.readdirSync(K).filter((f) => /\.(html|js|json|webmanifest)$/.test(f) && f !== 'wzornik.html');
  for (const f of inne) assert.ok(!czytaj(f).includes('wzornik.html'), f + ' linkuje do wzornika');
  assert.doesNotMatch(czytaj('sw.js'), /wzornik/, 'sw.js bez wzornika (od blizna-594 precache ma css/styl-biegamy.css, bo zawodnik.html i kalendarz.html go wczytują)');
});

function hero() {
  const attrs = {}, kl = new Set(), img = { attrs: {}, classList: { add: (x) => kl.add('img:' + x), remove: (x) => kl.delete('img:' + x), contains: (x) => kl.has('img:' + x) }, getAttribute(k) { return this.attrs[k] || null; }, setAttribute(k, v) { this.attrs[k] = v; }, src: '' };
  const el = { setAttribute(k, v) { attrs[k] = v; }, getAttribute: (k) => attrs[k], classList: { add: (x) => kl.add('hero:' + x), remove: (x) => kl.delete('hero:' + x), contains: (x) => kl.has('hero:' + x) } };
  return { attrs, kl, img, el };
}
function ctxBaner({ pamiec, dzis = '2026-12-10', rzuca = false } = {}) {
  const h = hero(), zapisy = [];
  const ctx = vm.createContext({ console, JSON, Date, Math, Set, Object, Array, String, Number });
  ctx.window = ctx; ctx.document = { getElementById: (id) => (id === 'jedz-hero' ? h.el : id === 'jedz-baner' ? h.img : null) };
  ctx.localStorage = { getItem: () => { if (rzuca) throw new Error('prywatny'); return pamiec === undefined ? null : pamiec; }, setItem: (k, v) => { if (rzuca) throw new Error('prywatny'); zapisy.push([k, v]); } };
  const RealDate = Date; ctx.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [dzis + 'T12:00:00'])); } };
  vm.runInContext(fs.readFileSync(path.join(K, 'js/jedzenie-paliwo.mjs'), 'utf8'), ctx);
  return { ctx, h, zapisy };
}
const wczesny = NUT.match(/<script>\n\/\* blizna-584: baner bez mignięcia[\s\S]*?<\/script>/)[0].replace(/^<script>/, '').replace(/<\/script>$/, '');

test('(5) baner bez mignięcia: start ciemny bez obrazka; zapamiętany typ z dzisiejszą datą wchodzi od razu, stary albo zepsuty nie; fade 200 ms', () => {
  assert.match(NUT, /<section class="bm-hero z-obrazem" data-bm-hero="nutrition" data-baner="brak-planu" data-baner-stan="ladowanie" id="jedz-hero">/);
  assert.match(NUT, /\.bm-hero\[data-bm-hero="nutrition"\]\[data-baner-stan="ladowanie"\], \.bm-hero\[data-bm-hero="nutrition"\]\[data-baner-stan="obraz"\] \{ background: linear-gradient\(135deg, var\(--card3\) 0%, var\(--bg\) 100%\); \}/);
  assert.match(NUT, /\.bm-hero\[data-baner-stan="ladowanie"\] \.bm-hero-grafika \{ display: none; \}/, 'stary emblemat nie miga w oczekiwaniu'); assert.match(NUT, /#jedz-baner \{ transition: opacity 200ms ease-out; \}/); assert.match(NUT, /prefers-reduced-motion: reduce\) \{ #jedz-baner \{ transition: none; \} \}/);
  let c = ctxBaner({ pamiec: JSON.stringify({ d: '2026-12-10', k: 'dlugi' }) }); vm.runInContext(wczesny, c.ctx);
  assert.equal(c.h.img.src, 'assets/ui/jedzenie/baner-dlugi.webp'); assert.equal(c.h.attrs['data-baner'], 'dlugi'); assert.equal(c.h.img.attrs['data-k'], 'dlugi');
  c.h.img.onload(); assert.ok(c.h.kl.has('img:on') && c.h.kl.has('hero:z-baner')); assert.equal(c.h.attrs['data-baner-stan'], 'obraz');
  c.h.img.onerror(); assert.equal(c.h.attrs['data-baner-stan'], 'zapas');
  for (const pamiec of [JSON.stringify({ d: '2026-12-09', k: 'dlugi' }), JSON.stringify({ d: '2026-12-10', k: 'nie-ma-takiego' }), '{zepsute', 'null', undefined]) { c = ctxBaner({ pamiec }); vm.runInContext(wczesny, c.ctx); assert.equal(c.h.img.src, '', 'nic nie wchodzi z: ' + pamiec); assert.equal(c.h.attrs['data-baner'], undefined); }
  c = ctxBaner({ rzuca: true }); assert.doesNotThrow(() => vm.runInContext(wczesny, c.ctx), 'localStorage rzuca: bez błędu');
});

test('(6) ustawBaner: zapisuje typ dnia z dzisiejszą datą (try/catch), stany ladowanie/obraz/zapas, ten sam typ nie przeładowuje obrazu', () => {
  const kod = wytnij('function ustawBaner(kategoria) {', '/* blizna-579: karta „Tydzień startowy”') + '\nthis.f = { ustawBaner };';
  let c = ctxBaner({}); vm.runInContext(kod, c.ctx);
  c.ctx.f.ustawBaner('jakosci'); assert.equal(c.h.attrs['data-baner-stan'], 'ladowanie'); assert.equal(c.h.img.src, 'assets/ui/jedzenie/baner-jakosci.webp');
  assert.deepEqual(JSON.parse(JSON.stringify(c.zapisy)), [['bm_jedz_baner', JSON.stringify({ d: '2026-12-10', k: 'jakosci' })]]);
  c.h.img.onload(); assert.equal(c.h.attrs['data-baner-stan'], 'obraz'); c.h.img.src = 'zmienione'; c.ctx.f.ustawBaner('jakosci'); assert.equal(c.h.img.src, 'zmienione', 'ten sam typ: bez ponownego ładowania');
  c.ctx.f.ustawBaner('wolny'); assert.equal(c.h.attrs['data-baner-stan'], 'ladowanie'); assert.ok(!c.h.kl.has('img:on'), 'stary obraz schodzi, nowy wchodzi przez fade');
  c.h.img.onerror(); assert.equal(c.h.attrs['data-baner-stan'], 'zapas'); c.ctx.f.ustawBaner(null); assert.equal(c.h.attrs['data-baner-stan'], 'zapas'); assert.equal(c.zapisy.length, 3, 'null nie zapisuje typu');
  c = ctxBaner({ rzuca: true }); vm.runInContext(kod, c.ctx); assert.doesNotThrow(() => c.ctx.f.ustawBaner('dlugi'), 'pamięć niedostępna: bez błędu');
  assert.match(NUT, /bm_jedz_baner/);
});

test('(7) widok przepisu: jeden nagłówek, bez pomarańczowego pasa i emoji; serduszka z zestawu ikon', () => {
  assert.doesNotMatch(NUT, /\.recipe-head|\.recipe-emoji|class="recipe-head"/); assert.doesNotMatch(BEZ_KOMENTARZY(NUT), /recipe-emoji/);
  const karta = wytnij('function _recipeCardHtml', 'function _recipeMealTypeFromTags'); assert.equal((karta.match(/st-przepis-tytul/g) || []).length, 1);
  assert.match(NUT, /id="pw-ramka"><img id="pw-zdj" class="przepis-zdj" alt="" style="display:none;"><div class="st-przepis-tytul" id="pw-tytul"><\/div>/);
  assert.doesNotMatch(NUT, /'♥'|'♡'/, 'serduszko tekstowe zastąpione ikoną'); assert.match(wytnij('function _serceHtml', 'function _ustawSerca'), /ik-serce-pelne.*ik-serce/);
});
