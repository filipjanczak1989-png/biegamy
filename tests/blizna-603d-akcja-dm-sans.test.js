const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const mjs = fs.readFileSync(path.join(__dirname, '..', 'js', 'akcja.mjs'), 'utf8').replace(/\r/g, '');

test('603d: CSS kart akcji bez Intera, pismo to DM Sans i Bebas Neue', () => {
  assert.doesNotMatch(mjs, /\bInter\b/);
  assert.ok((mjs.match(/'DM Sans',system-ui,sans-serif/g) || []).length >= 7);
  assert.ok((mjs.match(/'Bebas Neue','DM Sans',sans-serif/g) || []).length >= 3);
});

test('603d: kluczowe selektory mają DM Sans (karta, zwinięty pasek, Dziś, przyciski, mur)', () => {
  assert.match(mjs, /\.akcja-karta\{[^}]*font-family:'DM Sans',system-ui,sans-serif\}/);
  assert.match(mjs, /\.akcja-dzis\{color:#fff;font-family:'DM Sans',system-ui,sans-serif\}/);
  assert.match(mjs, /\.akcja-dzis-zwiniety\{[^}]*font:700 14px\/1\.2 'DM Sans',system-ui,sans-serif/);
  assert.match(mjs, /\.akcja-dzis-film\{[^}]*font:700 14px 'DM Sans',system-ui,sans-serif/);
  assert.match(mjs, /\.akcja-mur-cegla\{[^}]*font:700 12px\/1\.2 'DM Sans',system-ui,sans-serif/);
});

test('603d: CSS jest w literale z cudzysłowami podwójnymi, więc pojedyncze w nazwie czcionki nie psują łańcucha', () => {
  assert.doesNotThrow(() => new Function(mjs.replace(/^\s*(?:\/\/.*)?$/gm, '')));
});

test('603d: bieg.html ma ?v= równy skrótowi zmienionego akcja.mjs', () => {
  const sk = crypto.createHash('sha256').update(mjs).digest('hex').slice(0, 8);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'bieg.html'), 'utf8'), new RegExp('js/akcja\\.mjs\\?v=' + sk));
});

test('603d: kolory i tokeny z 603c bez zmian', () => {
  assert.match(mjs, /var\(--st-karta,#0f0f14\)/);
  assert.match(mjs, /linear-gradient\(90deg,#e8561e,#ff8a3d\)/);
});
