/* BLIZNA 598 (11.12.2026): Społeczność (zakładki Aktywność, Wyzwania, Znajomi, Obserwowani, Znajdź, pojedynki) w zawodnik.html na tokenach wzornika.
   Stare aliasy kolorów (--muted, --border, --accent, --fg, --card, --bg, --green…) na --st-*, kolorowe rgba na tokeny -rgb, hexy statusów na tokeny.
   Funkcje bez zmian: escapeHtml, safeUrlAttr i textContent w tych miejscach nie ubywają (przegląd 14+ innerHTML: zmiany tylko w kolorach).
   WYJĄTKI (opisane): kolory rodzajów treningów w mapie `tc` (dane karty wpisu), fiolet #9a6fe8, biel #fff, szare i czarne rgba (nakładki, cienie), tablica
   js/spolecznosc-nowa.mjs (paleta awatarów po imieniu, już w stylu z 594a). DM Mono, Inter, emoji interfejsu i natywne okna usunęły 594 i 594b. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ZAW = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8');

const miedzy = (od, doo) => { const a = ZAW.indexOf(od), b = ZAW.indexOf(doo, a + od.length); assert.ok(a > 0 && b > a, 'kotwice: ' + od.slice(0, 40)); return ZAW.slice(a, b); };
const OBSZARY = {
  markup: miedzy('<div id="section-social"', '<!-- PASEK BIEGU'),
  zakladki: miedzy('function switchSocialTab(tab) {', 'function switchCwiczeniaTab(tab) {'),
  funkcje: miedzy('function _spolNowaZglos(etap) {', 'async function checkNotifications() {'),
  pojedynki: miedzy('// ── DUELS / POJEDYNKI 1v1', '<!-- SEKCJA: STATYSTYKI -->'),
};
const WSZYSTKO = Object.values(OBSZARY).join('\n');
const bezKom = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const KOD = bezKom(WSZYSTKO);

test('598: obszary Społeczności bez starych aliasów kolorów (tylko --st-*)', () => {
  const stare = KOD.match(/var\(--(?:muted2?|border2?|accent[23]?|accent-rgb|fg2?|card[23]?|bg|green|red|yellow|blue)[,)]/g) || [];
  assert.deepEqual(stare, []);
  assert.ok((KOD.match(/var\(--st-/g) || []).length >= 200, 'tokeny użyte w obszarach');   /* 598b: zakładki, pole szukania i stany puste przeszły z atrybutów style do klas st-* i arkusza #spol-zakladki-598b (te same tokeny) */
});

test('598: kolorowe rgba na tokeny -rgb; zostają tylko biel, czerń i ciemne tło nakładek', () => {
  const kolor = (KOD.match(/rgba\((?!var\(--st-)[^)]*\)/g) || []).filter((m) => !/^rgba\((?:255,\s*255,\s*255|0,\s*0,\s*0|7,\s*5,\s*12),/.test(m));
  assert.deepEqual(kolor, []);
  assert.equal((KOD.match(/rgba\(var\(--(?!st-)/g) || []).length, 0);
});

test('598: hex w obszarach tylko z listy wyjątków (biel, fiolet, mapa rodzajów treningów)', () => {
  const MAPA_TC = /const tc = \{[^\n]*\};|const col = tc\[type\] \|\| '#66636e';/;
  const kod = KOD.split('\n').filter((l) => !MAPA_TC.test(l)).join('\n');
  const obce = (kod.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || []).filter((h) => !['#fff', '#ffffff', '#9a6fe8'].includes(h.toLowerCase()));
  assert.deepEqual(obce, []);
  assert.match(KOD, /const statusColor = won \? 'var\(--st-ok\)' : \(draw \? 'var\(--st-tekst2\)' : 'var\(--st-blad\)'\);/);
});

test('598: wyjątki z wcześniejszych paczek dalej czyste: bez DM Mono, Inter, natywnych okien i emoji w etykietach', () => {
  assert.equal((KOD.match(/DM Mono|monospace|\bInter\b/g) || []).length, 0);
  assert.equal((KOD.match(/(?<![\w.$])(alert|confirm|prompt)\s*\(/g) || []).length, 0);
});

test('598: treść użytkownika nie osłabiona: liczba escapeHtml, safeUrlAttr, innerHTML i textContent w obszarach bez zmian względem 594b', () => {
  const c = (s, re) => (s.match(re) || []).length;
  const stan = (s) => [c(s, /escapeHtml\(/g), c(s, /safeUrlAttr\(/g), c(s, /innerHTML/g), c(s, /textContent/g)];
  assert.deepEqual(stan(OBSZARY.funkcje), [24, 12, 29, 24]);   /* 594c: jedno przypisanie textContent ze znaczkiem w stałym napisie przeszło na ikonę; escapeHtml, safeUrlAttr i innerHTML bez zmian */
  assert.deepEqual(stan(OBSZARY.pojedynki), [9, 2, 4, 4]);
  assert.deepEqual(stan(OBSZARY.markup).concat(stan(OBSZARY.zakladki)), [0, 0, 0, 0, 0, 0, 0, 0]);
});

test('598: funkcje Społeczności i deep-linki bez zmian (nazwy, rpc, zakładki)', () => {
  for (const f of ['loadSocialFeed', 'loadFriends', 'loadFollowing', 'loadChallenges', 'socialSearch', 'toggleFollow', 'unfollowAthlete', 'switchSocialTab'])
    assert.ok(new RegExp('function ' + f + '\\(').test(ZAW), f);
  for (const tab of ['feed', 'challenges', 'friends', 'following', 'find']) assert.ok(ZAW.includes("switchSocialTab('" + tab + "')") || ZAW.includes('id="stab-' + tab + '"'), tab);
  assert.ok((ZAW.match(/await potwierdz\(/g) || []).length >= 13);
});

test('598: skrypty strony się kompilują', () => {
  const m = ZAW.match(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g) || [];
  let n = 0;
  for (const x of m) {
    if (/type=.module/.test(x.slice(0, 60))) continue;
    const c = x.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    new vm.Script('(async function(){' + c + '\n})', { filename: 'zawodnik-' + (n++) + '.js' });
  }
  assert.ok(n >= 10);
});

test('598: tablica js/spolecznosc-nowa.mjs bez zmian w kolorach: hex tylko paleta awatarów (wyjątek opisany)', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', 'js/spolecznosc-nowa.mjs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const h = new Set((s.match(/#[0-9a-fA-F]{6}\b/g) || []).map((x) => x.toLowerCase()));
  assert.deepEqual([...h].sort(), ['#1e7f8a', '#1e9aa8', '#2f6b3a', '#3d5a99', '#8a4fbf', '#9a6a00', '#b0452f']);
});
