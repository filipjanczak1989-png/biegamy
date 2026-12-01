// Blizna #412 (27.11.2026) — nowe Dziś, paczka I1: ikony skrótów jednym językiem z dolnym menu.
//
// Skróty (Ciało, Odżywianie, Starty, Wyzwania, Odznaki, Radio, Czat, Gra) były kolorowymi obrazkami-emotkami (8 plików .webp,
// ok. 23 kB na pierwszym ekranie), a dolne menu rysuje kreską (ścieżki Feather w window.NAV, siatka 24, zaokrąglone końce i łączenia,
// 22 px, kreska 1,7). Od 27.11 skróty były inline SVG z Lucide 1.72.0 (kontynuacja Feathera; licencja ISC, tekst w LICENSES/lucide.txt).
// Od 1.12 (D-B paczka 1, blizna-435) skróty to ilustracje stylu B (decyzja Filipa i szefa: Lucide w skrótach „średnio się podobają”);
// ten plik pilnuje teraz tego, co z paczki I1 zostało: trzech ikon Lucide poza skrótami (dzwonek, medal przy odznace, strzałka wyboru
// „Napisz do trenera”), ich ścieżek bez zmian, braku powtórek z menu i licencji. Dolne menu zostaje na Feather/Lucide.
// Stare pliki .webp zostają w repo (decyzja Filipa: nie kasujemy).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { strona, czytaj, MODUL } = require('./_dzis-nowy-strona.js');

const KLIENT = czytaj('s' + 'b.js');
const MAPA = /  var IKONY_SVG = \{\n([\s\S]*?)\n  \};/.exec(MODUL);
const IKONY = Object.fromEntries([...MAPA[1].matchAll(/^    ([a-z]+): '([^']*)'/gm)].map((m) => [m[1], m[2]]));
const NAV = (() => { const m = /_ic: \{([\s\S]*?)\n    \},/.exec(KLIENT); return Object.fromEntries([...m[1].matchAll(/([a-z]+):'([^']*)'/g)].map((x) => [x[1], x[2]])); })();
const GLOWA = '<svg class="dn-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';

test('(1) od blizna-435 skróty bez SVG (ilustracje B); w tabeli Lucide zostają tylko ikony spoza skrótów', () => {
  const s = strona(); s.B.start();
  const nav = /<nav class="dn-skroty"[\s\S]*?<\/nav>/.exec(s.korzen.innerHTML)[0];
  assert.doesNotMatch(nav, /<svg/, 'w skrótach nie ma już rysunku wektorowego');
  assert.deepEqual(Object.keys(IKONY), ['medal', 'rozwin', 'dzwonek'], 'medal (odznaka w kaflu Społeczność), rozwin (wybór „Napisz do trenera”, blizna-429), dzwonek (blizna-413)');
  for (const stara of ['biceps', 'sztucce', 'flaga', 'puchar', 'nutki', 'dymek', 'pad']) assert.ok(!(stara in IKONY), 'ikona skrótu ' + stara + ' usunięta razem ze skrótami SVG');
});

test('(2) ścieżki: Lucide 1.72.0 bez zmian (przypięte skrótem), same kształty, nic aktywnego', () => {
  assert.equal(crypto.createHash('sha256').update(MAPA[1]).digest('hex').slice(0, 16), '947f7acc65c97953', 'zmiana ścieżek = świadoma decyzja i nowy skrót');
  for (const [k, v] of Object.entries(IKONY)) {
    assert.match(v, /^(<(path|circle|line|rect|polyline) [^<>]*\/>)+$/, k + ': same proste kształty');
    for (const a of v.matchAll(/ ([a-z0-9-]+)="/g)) assert.ok(['d', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'rx', 'points'].includes(a[1]), k + ': atrybut ' + a[1]);
  }
  const B = strona().B; assert.equal(typeof B.ikonaSvg, 'undefined', 'funkcja wewnętrzna');
  assert.match(MODUL, /return Object\.prototype\.hasOwnProperty\.call\(IKONY_SVG, nazwa\) \?/, 'nieznana nazwa (także __proto__) = pusty napis');
});

test('(3) jeden język z dolnym menu: te same założenia rysunku, ta sama grubość kreski na ekranie, bez powtórek ikon menu', () => {
  assert.match(KLIENT, /_svg: function\(k\)\{ return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">'/, 'menu: siatka 24, zaokrąglenia');
  const css = czytaj('theme.css'), m = /\.nav-it svg\{width:22px;height:22px;stroke:var\(--muted\);stroke-width:([0-9.]+);/.exec(css);
  assert.ok(m, 'kreska menu w theme.css');
  assert.ok(Math.abs(1.6 - Number(m[1]) * 22 / 24) < 0.05, 'na ekranie: ' + (Number(m[1]) * 22 / 24).toFixed(2) + ' px w menu, 1,6 px w ikonach modułu');
  for (const [k, v] of Object.entries(IKONY)) for (const [n, w] of Object.entries(NAV)) assert.notEqual(v, w, k + ' powtarza ikonę menu ' + n);
});

test('(5) Społeczność: medal w wierszu odznaki to ten sam SVG (od blizna-430 mały, przy tekście; kółko należy do osoby)', () => {
  const h = strona().B.spolHtml({ osob: 0, km: 0, miasta: [], biegi: [], odznaka: { id: '00000003-1111-4222-8333-444444444443', imie: 'Tomek', odznaka: 'x', kiedy: new Date().toISOString() } });
  assert.ok(h.includes('<span class="dn-sp-ik" aria-hidden="true">' + GLOWA + IKONY.medal + '</svg></span>'));
  assert.doesNotMatch(h, /\.webp/, 'nieznana odznaka: bez miniatury');
});

test('(6) licencja: ISC Lucide (i MIT Feather) w LICENSES/lucide.txt, wersja paczki w komentarzu modułu', () => {
  const l = czytaj('LICENSES/lucide.txt');
  assert.match(l, /lucide-static@1\.72\.0/);
  assert.match(l, /^ISC License$/m); assert.match(l, /Copyright \(c\) 2026 Lucide Icons and Contributors/);
  assert.match(l, /Permission to use, copy, modify, and\/or distribute this software for any\npurpose with or without fee is hereby granted, provided that the above\ncopyright notice and this permission notice appear in all copies\./);
  assert.match(l, /The MIT License \(MIT\)/); assert.match(l, /Cole Bemis/);
  assert.match(MODUL, /Lucide 1\.72\.0 \(lucide\.dev\), licencja ISC; tekst: LICENSES\/lucide\.txt\./);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/ui/dzis/ikony/hantla-64.webp')), 'stare pliki zostają (nie kasujemy)');
});

test('(7) Radio: od 1.12 ilustracja B (głośnik z nutkami), a fal „radio” z Lucide nie ma nigdzie w module', () => {
  const radio = strona().B.SKROTY.find((x) => x[0] === 'radio');
  assert.equal(radio[1], 'Radio'); assert.equal(radio[2], 'radio', 'plik ilustracji skrótu Radio (blizna-435)');
  assert.ok(!('radio' in IKONY) && !('nutki' in IKONY), 'ani fal, ani nutek Lucide w tabeli');
  assert.doesNotMatch(MODUL, /M16\.247 7\.761|M19\.075 4\.933/, 'fal radia nie ma nigdzie w module');
});
