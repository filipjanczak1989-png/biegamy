const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const mjs = fs.readFileSync(path.join(__dirname, '..', 'js', 'akcja.mjs'), 'utf8').replace(/\r/g, '');

test('603c: CSS karty akcji używa tokenów --st-* zamiast aliasów theme.css', () => {
  assert.equal((mjs.match(/var\(--(border|fg2?|card|accent)[,)]/g) || []).length, 0);
  assert.ok((mjs.match(/var\(--st-(linia|tekst2?|karta|akcent),/g) || []).length >= 20);
});

test('603c: wartości awaryjne zostają, bo dla-fabianka, bieg i miasto nie ładują ani theme.css, ani styl-biegamy.css', () => {
  assert.match(mjs, /var\(--st-karta,#0f0f14\)/);
  assert.match(mjs, /var\(--st-linia,rgba\(255,255,255,\.1\)\)/);
  assert.match(mjs, /var\(--st-tekst,#f0ede8\)/);
  assert.match(mjs, /var\(--st-tekst2,rgba\(240,237,232,\.7\)\)/);
  assert.match(mjs, /var\(--st-akcent,#ff8a3c\)/);
  for (const p of ['dla-fabianka.html', 'bieg.html', 'miasto.html']) {
    const h = fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
    assert.doesNotMatch(h, /styl-biegamy\.css/, p);
  }
});

test('603c: strony ze styl-biegamy.css mają też theme.css, więc token pokazuje tę samą wartość co dawny alias', () => {
  for (const p of ['index.html', 'zawodnik.html', 'profil.html', 'trener.html']) {
    const h = fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
    assert.match(h, /styl-biegamy\.css/, p);
    assert.match(h, /theme\.css/, p);
  }
});

test('603c: bieg.html ma ?v= równy skrótowi zmienionego akcja.mjs', () => {
  const sk = require('node:crypto').createHash('sha256').update(mjs).digest('hex').slice(0, 8);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'bieg.html'), 'utf8'), new RegExp('js/akcja\\.mjs\\?v=' + sk));
});

test('603c: literały kolorów karty zostają (pismo zmieniła 603d: DM Sans zamiast Intera)', () => {
  assert.match(mjs, /font-family:'DM Sans',system-ui,sans-serif/);
  assert.match(mjs, /linear-gradient\(90deg,#e8561e,#ff8a3d\)/);
});
