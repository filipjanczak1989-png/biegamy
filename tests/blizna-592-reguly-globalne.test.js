const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sb = czytaj('sb.js');
const theme = czytaj('theme.css');
const styl = czytaj('css/styl-biegamy.css');
const nutrition = czytaj('nutrition.html');
const wzornik = czytaj('wzornik.html');

test('592: sb.js bez DM Mono i Intera', () => {
  assert.equal((sb.match(/DM Mono/g) || []).length, 0);
  assert.equal((sb.match(/\bInter\b/g) || []).length, 0);
});

test('592: sb.js parsuje się (zamiana czcionek nie zepsuła napisów)', () => {
  const vm = require('node:vm');
  assert.doesNotThrow(() => new vm.Script(sb));
});

test('592: theme.css bez reguł DM Mono (zostają tylko @font-face do czasu przejścia stron)', () => {
  const reguly = theme.split('\n').filter((l) => /font-family:\s*'DM Mono'/.test(l) && !/@font-face/.test(l));
  assert.deepEqual(reguly, []);
});

test('592: theme.css ma kanały rgb statusów i klasę tabular-nums', () => {
  for (const k of ['--green-rgb', '--yellow-rgb', '--red-rgb', '--blue-rgb']) assert.match(theme, new RegExp(k + ':\\d+,\\d+,\\d+'));
  assert.match(theme, /\.liczby\{font-variant-numeric:tabular-nums;\}/);
  assert.doesNotMatch(theme, /rgba\(224,80,80,/);
});

test('592: styl-biegamy.css ma 4 tokeny statusów i ich kanały rgb', () => {
  for (const k of ['ok', 'uwaga', 'info', 'blad']) {
    assert.match(styl, new RegExp('--st-' + k + ':\\s*var\\('));
    assert.match(styl, new RegExp('--st-' + k + '-rgb:\\s*var\\('));
  }
  assert.match(styl, /\.st-liczby\s*\{\s*font-variant-numeric:\s*tabular-nums/);
});

test('592: wzornik pokazuje statusy', () => {
  assert.match(wzornik, /id="statusy"/);
  for (const k of ['ok', 'uwaga', 'info', 'blad']) assert.match(wzornik, new RegExp('var\\(--st-' + k + '\\)'));
});

test('592: onboarding Jedzenia opisuje, co się dzieje, zamiast „sztucznej inteligencji”', () => {
  assert.match(nutrition, /rozpoznamy składniki ze zdjęcia/);
  assert.match(nutrition, /Rozpoznamy posiłek i policzymy porcję/);
  const widoczne = nutrition.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(widoczne, /sztuczn/i);
});

test('592: żółte tło ostrzeżeń w sb.js bierze kanał z tokenu', () => {
  assert.doesNotMatch(sb, /rgba\(232,184,64,\.\d+\)/);
  assert.match(sb, /rgba\(var\(--yellow-rgb,232,184,64\),\.08\)/);
});
