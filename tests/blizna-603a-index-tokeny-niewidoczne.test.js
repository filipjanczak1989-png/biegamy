const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const bezDanych = html.split('\n').filter((l) => !l.includes('data:image/jpeg;base64')).join('\n');

test('603a: index.html ładuje styl-biegamy.css po theme.css', () => {
  const a = html.indexOf('<link rel="stylesheet" href="theme.css">');
  const b = html.indexOf('<link rel="stylesheet" href="css/styl-biegamy.css">');
  assert.ok(a > 0 && b > a);
});

test('603a: aliasy kolorów zamienione na tokeny --st-* (bez starych var(--accent|fg|green|border...))', () => {
  assert.equal((bezDanych.match(/var\(--(accent|accent2|accent3|accent-rgb|fg|fg2|fg3|green|border|border2)[,)]/g) || []).length, 0);
  assert.ok((bezDanych.match(/var\(--st-/g) || []).length >= 60);
});

test('603a: --bg lokalnego motywu landingu zostaje definicją, a użycia idą przez --st-tlo', () => {
  assert.match(bezDanych, /--bg:#12111a;/);
  assert.doesNotMatch(bezDanych, /var\(--bg[,)]/);
});

test('603a: literały rgb statusów (zielony, niebieski, czerwony) idą przez tokeny -rgb', () => {
  assert.doesNotMatch(bezDanych, /rgba\(\s*(61,\s*184,\s*112|78,\s*140,\s*214|224,\s*80,\s*80)\s*,/);
  assert.match(bezDanych, /rgba\(var\(--st-ok-rgb\), /);
  assert.match(bezDanych, /rgba\(var\(--st-blad-rgb\), /);
});

test('603a: klasy ix-* z atrybutów style mają dokładnie jedną definicję i są użyte', () => {
  const uzyte = new Set();
  for (const m of bezDanych.matchAll(/class="([^"]*\bix-[a-z0-9]+[^"]*)"/g)) m[1].split(/\s+/).filter((c) => c.startsWith('ix-')).forEach((c) => uzyte.add(c));
  assert.ok(uzyte.size >= 10);
  for (const c of uzyte) assert.equal((bezDanych.match(new RegExp('^\\.' + c + '\\{', 'gm')) || []).length, 1, c);
});

test('603a: elementy, którym JS lub reguły arkusza zmieniają styl, zostają z atrybutem style', () => {
  assert.match(bezDanych, /id="pwa-cloud"[^>]*style="display:none/);
  assert.match(bezDanych, /id="login-ponownie"[^>]*style="display:none/);
  assert.match(bezDanych, /id="form-register"[^>]*style="display:none/);
});
