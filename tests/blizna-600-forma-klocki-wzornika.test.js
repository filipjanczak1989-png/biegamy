/* BLIZNA 600 (11.12.2026): zakładka Forma na klockach wzornika. Markup i CSS #section-forma, kod Formy w zawodnik.html (przełączniki wykresu, karta predykcji,
   wybór znajomego do porównania) i js/forma-zakladka.mjs: niewidoczne porządki: akcent na --st-akcent*, dwa dokładne odpowiedniki (#3db870 ok, #e8b840 uwaga) na --st-ok/--st-uwaga. Wygląd Formy bez zmian (zrzuty przed/po identyczne).
   Funkcje bez zmian. DM Mono, Inter, emoji interfejsu i natywne okna usunęły 594 i 594b (test pilnuje, że nie wracają).
   ŚWIADOMY WYJĄTEK (decyzja Filipa 11.12): fioletowe tła kart Formy (rgba(30,20,40), rgba(16,11,22), w oknie porównania #241b34 i #16111f) zostają jak były, Forma zachowuje obecny wygląd.
   WYJĄTKI (opisane): statusowe rgba i hexy Formy o innym odcieniu niż tokeny, kolory serii wykresów i kropek przełączników (dane: forma #ff5a1f, kondycja #63a6f4, zmęczenie #f4c04a, wspólne z panelem trenera, test 552),
   fiolet #a78bfa paska, biel i czarne rgba, kolory Chart.js w _renderCharts, emblematy Formy (grafika na miejscu). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ZAW = czytaj('zawodnik.html'), ZAK = czytaj('js/forma-zakladka.mjs'), ZDA = czytaj('js/forma-zdanie.mjs'), STA = czytaj('js/forma-stany.mjs');

const miedzy = (od, doo) => { const a = ZAW.indexOf(od), b = ZAW.indexOf(doo, a + od.length); assert.ok(a > 0 && b > a, 'kotwice: ' + od.slice(0, 40)); return ZAW.slice(a, b); };
const bezKom = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const OBSZARY = {
  markup: miedzy('<div id="section-forma"', '(function resolveDataIc(){'),
  kod: miedzy('function applyToggleVisualState(', '// ── SILNIK MOMENTU (Slice 3'),
  zakladka: ZAK, zdanie: ZDA, stany: STA,
};
const KOD = bezKom(Object.values(OBSZARY).join('\n'));

test('600: akcent w Formie z tokenów (--st-akcent*), bez starych aliasów akcentu i zielono-żółtych literałów tokenów', () => {
  assert.deepEqual(KOD.match(/var\(--(?:accent[23]?|accent-rgb)[,)]/g) || [], []);
  assert.ok((KOD.match(/var\(--st-akcent/g) || []).length >= 7, 'akcent na tokenach');
});

test('600: dokładne odpowiedniki literałów na tokeny (#3db870 ok, #e8b840 uwaga); reszta statusów literałami (wyjątek)', () => {
  assert.equal((KOD.match(/#3db870|#e8b840/g) || []).length, 0);
  assert.match(OBSZARY.kod, /const kolor = maRekord \? 'var\(--st-ok\)' : \(sprzecznosc \? 'rgba\(255,255,255,0\.35\)' : '#e8561e'\);/);
  assert.match(OBSZARY.kod, /const kolorPod = wiek\.ostrzega \? 'var\(--st-uwaga\)' : 'rgba\(255,255,255,0\.4\)';/);
});

test('600: ŚWIADOME WYJĄTKI wyglądu: fiolet kart, statusowe rgba i hex z innym odcieniem niż token, kolory serii wykresu', () => {
  /* decyzja Filipa 11.12: Forma zachowuje obecny wygląd; tokeny statusów mają inne odcienie niż literały Formy (np. uwaga 232,184,64 vs 251,191,36), więc literały zostają */
  assert.ok((OBSZARY.markup.match(/rgba\(30,20,40,/g) || []).length >= 10, 'fiolet kart Formy zostaje');
  assert.match(OBSZARY.kod, /linear-gradient\(140deg,#241b34,#16111f\)/);
  assert.ok(/rgba\(251,191,36,/.test(OBSZARY.markup) && /rgba\(96,165,250,/.test(OBSZARY.markup), 'statusowe rgba bez zmian');
  for (const h of ['#ff5a1f', '#63a6f4', '#f4c04a']) assert.ok(OBSZARY.markup.includes(h), h);
});

test('600: DM Mono, Inter, natywne okna i emoji interfejsu nie wracają', () => {
  assert.equal((KOD.match(/DM Mono|monospace|\bInter\b/g) || []).length, 0);
  assert.equal((KOD.match(/(?<![\w.$])(alert|confirm|prompt)\s*\(/g) || []).length, 0);
  assert.equal((KOD.match(/\p{Extended_Pictographic}/gu) || []).length, 0);
});

test('600: treść z bazy dalej bez innerHTML w module zakładki; emblematy i dane bez zmian', () => {
  assert.equal((bezKom(ZAK).match(/innerHTML/g) || []).length, 0);
  assert.ok(ZDA.includes('assets/ui/forma/'), 'emblematy Formy na miejscu');
  assert.ok((czytaj('sw.js').match(/assets\/ui\/forma\/forma-[a-z-]+\.webp/g) || []).length >= 7, 'siedem emblematów w precache');
  assert.match(OBSZARY.kod, /window\.loadFormaSection = async function\(\)/);
  assert.match(OBSZARY.kod, /async function _renderPredykcje\(\)/);
});

test('600: skrypty strony i moduły Formy się kompilują', () => {
  let n = 0;
  for (const x of ZAW.match(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g) || []) {
    if (/type=.module/.test(x.slice(0, 60))) continue;
    new vm.Script('(async function(){' + x.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '') + '\n})', { filename: 'zawodnik-' + (n++) + '.js' });
  }
  assert.ok(n >= 10);
});
