'use strict';
/* blizna-597a (11.12.2026): Plan (kalendarz.html, js/plan-zmiany.mjs) na klockach wzornika, część a: kolory z tokenów, pismo, okienka, teksty bez „AI”.
   Część b (emoji na ikony) osobno; testy emoji tu nie ma. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const KAL = czytaj('kalendarz.html');
const ZMIANY = czytaj('js/plan-zmiany.mjs');
const SW = czytaj('sw.js');
const bezKomentarzy = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const K = bezKomentarzy(KAL);

test('(1) pismo: ani jednego DM Mono w kodzie Planu, tabular-nums na stronie', () => {
  assert.equal((K.match(/DM Mono/g) || []).length, 0);
  assert.equal((bezKomentarzy(ZMIANY).match(/DM Mono/g) || []).length, 0);
  assert.match(K, /html,body\{height:100%;font-variant-numeric:tabular-nums;/);
});

test('(2) kolory: starych aliasów var(--muted|border|accent|fg|card|bg|green) nie ma, statusy z tokenów', () => {
  assert.equal((K.match(/var\(--(?:muted|border|accent-rgb|accent2|accent|fg2|fg3|fg|card2|card|bg|green)(?![\w-])/g) || []).length, 0);
  assert.equal((bezKomentarzy(ZMIANY).match(/var\(--(?:muted|border|accent|fg|card|bg|green)(?![\w-])/g) || []).length, 0);
  assert.doesNotMatch(K, /rgba\(61,\s?184,\s?112,/, 'zielony status z tokena --st-ok-rgb');
  assert.doesNotMatch(K, /rgba\(224,\s?80,\s?80,/, 'czerwony status z tokena --st-blad-rgb');
  assert.doesNotMatch(K, /#e05050\b/);
  assert.match(K, /rgba\(var\(--st-ok-rgb\),/);
  assert.match(K, /rgba\(var\(--st-blad-rgb\),/);
});

test('(3) wyjątek: kolory typów treningu zostają jako dane (mapy typ -> kolor), bez przeróbki na statusy', () => {
  assert.match(K, /'Bieg spokojny':'#5090e0','Interwały':'#e8b840','Tempo':'#d4501a','Wybieganie':'#9a6fe8','Regeneracja':'#3db870','Wzmacniający':'#f0a830','Odpoczynek':'#44424a'/);
  assert.match(K, /'Spokojny':'#3db870','Interw\.':'#e8b840','Tempo':'#f06030'/);
});

test('(4) okienka: żadnego alert, confirm i prompt w Planie, dialogi z js/dialogi.js w precache', () => {
  assert.equal((K.match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/gm) || []).length, 0);
  assert.equal((bezKomentarzy(ZMIANY).match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/gm) || []).length, 0);
  assert.equal((K.match(/await potwierdz\(/g) || []).length, 8, '8 pytań, w tym usuwanie posiłku, celu, szablonów, logu i kroków');
  assert.equal((K.match(/await okno\(/g) || []).length, 4, '4 komunikaty z dawnych alert');
  assert.ok(KAL.indexOf('<script src="js/dialogi.js"></script>') > 0);
  assert.ok(SW.includes("'/js/dialogi.js',"), 'okienka w precache (Plan offline)');
  assert.match(K, /async function _seTemplate\(k\)\{/);
  assert.match(K, /btnDel\.addEventListener\('click', async \(\) => \{\n\s*const fakeEvt|btnDel\.addEventListener\('click', async \(\) => \{/);
  for (const [nazwa, wzor] of [
    ['usunięcie celu', /!await potwierdz\('Usunąć ten cel startowy\?',\{tak:'Usuń',niebezpieczne:true\}\)/],
    ['usunięcie szablonu', /!await potwierdz\('Usunąć ten szablon\?',\{tak:'Usuń',niebezpieczne:true\}\)/],
    ['usunięcie wpisu planu', /!await potwierdz\('Usunąć: ' \+ label \+ '\?',\{tak:'Usuń',niebezpieczne:true\}\)/],
  ]) assert.match(K, wzor, nazwa);
});

test('(5) „AI” w tekstach widocznych dla zawodnika zastąpione opisem tego, co się dzieje', () => {
  assert.doesNotMatch(K, /z planu AI/);
  assert.match(K, /_seEl\('span','se-suf','z planu'\)/);
  assert.doesNotMatch(K, /textContent = 'AI odczyta/);
  assert.match(K, /ocrLabel\.textContent = 'Odczytamy dane ze zdjęcia'/);
  assert.equal((K.match(/>AI<\/span>/g) || []).length, 0, 'plakietki „AI” przy szablonach');
  assert.equal((K.match(/>Gotowy plan<\/span>/g) || []).length, 2, 'szablony z planu generatora: „Gotowy plan”');
  assert.match(K, /t\.source === 'from_ai_plan'/, 'warunek (dane z bazy) bez zmian');
});

test('(6) funkcje bez zmian: skrypty inline kompilują się, a zapytania do bazy zostają', () => {
  const re = /<script(?![^>]*\ssrc)[^>]*>([\s\S]*?)<\/script>/g; let m; let n = 0;
  while ((m = re.exec(KAL))) { assert.doesNotThrow(() => new Function(m[1].replace(/^\s*import .*$/gm, '')), 'skrypt ' + n); n++; }
  assert.ok(n >= 3);
  assert.match(K, /sb\.from\('nutrition_meals'\)\.delete\(\)\.eq\('id', mealId\)/);
  assert.match(K, /sb\.from\('coach_workout_templates'\)\.delete\(\)\.eq\('id', id\)/);
  assert.match(K, /sb\.from\('coach_week_templates'\)\.delete\(\)\.eq\('id', id\)/);
});
