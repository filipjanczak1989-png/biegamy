/* BLIZNA 601c (12.12.2026): zakładki karty zawodnika w panelu trenera (.panel-tabs / .ptab) mieszczą się całe na 360 px.
   Było: siatka 6 kolumn i ucinanie wielokropkiem („NOTA…”, „RAPO…”, „STATYST…”). Jest: zawijanie do kolejnych rzędów, bez ucinania.
   Zmiana wyłącznie w CSS; przyciski, ich kolejność i wywołania ptab bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const T = fs.readFileSync(path.join(__dirname, '..', 'trener.html'), 'utf8');
const reguła = (sel) => { const m = new RegExp('^' + sel.replace(/\./g, '\\.') + '\\{([^}]*)\\}', 'm').exec(T); assert.ok(m, 'brak reguły ' + sel); return m[1]; };

test('601c (1) .panel-tabs zawija zakładki do kolejnych rzędów, nie ma sztywnej siatki 6 kolumn', () => {
  const r = reguła('.panel-tabs');
  assert.match(r, /display:flex/);
  assert.match(r, /flex-wrap:wrap/);
  assert.doesNotMatch(r, /grid-template-columns/);
});

test('601c (2) .ptab nie ucina tekstu: bez overflow:hidden i text-overflow, nowrap zostaje, rośnie do treści', () => {
  const r = reguła('.ptab');
  assert.doesNotMatch(r, /overflow\s*:\s*hidden/);
  assert.doesNotMatch(r, /text-overflow/);
  assert.match(r, /white-space:nowrap/);
  assert.match(r, /flex:1 1 auto/);
  assert.match(r, /font-size:9\.5px/, 'rozmiar pisma bez zmian');
});

test('601c (3) zakładki i ich wywołania bez zmian: 12 przycisków w tej samej kolejności', () => {
  const blok = /<div class="panel-tabs">([\s\S]*?)<\/div>/.exec(T);
  assert.ok(blok);
  const wyw = [...blok[1].matchAll(/<button class="ptab[^"]*" onclick="([^"]*)"/g)].map((m) => m[1].replace(/,this\)|,document[^)]*\)\)?/g, ')'));
  /* 627a: martwy kod Stravy usunięty (zasady Stravy: bez AI, bez trenera) */
  assert.equal(wyw.length, 12);
  assert.deepEqual(wyw.map((w) => (/ptab\('(\w+)'/.exec(w) || [0, 'plan'])[1]), ['ov', 'plan', 'lg', 'ms', 'cl', 'pb', 'st', 'fo', 'di', 'no', 'ai', 'tp']);
});

test('601c (4) .ptab.on i obrys aktywnej zakładki bez zmian', () => {
  assert.match(T, /^\.ptab\.on\{color:var\(--st-tekst\);border-bottom-color:var\(--st-akcent\);\}/m);
});
