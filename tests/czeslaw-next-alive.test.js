const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (plik) => fs.readFileSync(path.resolve(__dirname, '..', plik), 'utf8').replaceAll('\r', '');
const html = czytaj('czeslaw-next/alive/index.html');
const css = czytaj('czeslaw-next/alive/alive.css');
const kod = czytaj('czeslaw-next/alive/alive.js');
const ctx = {};
vm.runInNewContext(kod, ctx);
const { stany, ustaw } = ctx.BM_NEXT_ALIVE;

test('oryginalny rysunek i paleta stanowiska', () => {
  const postac = (s) => s.match(/<svg class="cz-postac"[\s\S]*?<\/svg>/)[0];
  assert.equal(postac(html), postac(czytaj('czeslaw-demo.html')));
  assert.ok(html.includes('../../css/czeslaw-demo.css'));
  assert.doesNotMatch(html + kod, /innerHTML|setInterval|fetch\(|requestAnimationFrame|<audio|<video/);
});

function scena() {
  const pola = { '.cz-postac': { dataset: {} }, '#podpis': {}, '.wynik text': {} };
  return { dataset: {}, querySelector: (k) => pola[k] };
}
test('18 rozróżnialnych stanów i szybki powrót do spoczynku', () => {
  const s = scena();
  const nazwy = new Set();
  for (const stan of stany) {
    ustaw(s, stan, 14);
    assert.equal(s.dataset.stan, stan);
    assert.match(s.querySelector('.cz-postac').dataset.usta, /^[0-4]$/);
    assert.ok(css.includes('[data-stan="' + stan + '"]'));
    nazwy.add(s.querySelector('#podpis').textContent);
  }
  assert.equal(nazwy.size, 18);
  ustaw(s, 'liczy', 99);
  assert.equal(s.querySelector('.wynik text').textContent, '99');
  ustaw(s, 'gotowy');
  assert.equal(s.querySelector('.cz-postac').dataset.usta, '0');
  assert.equal(s.querySelector('#podpis').textContent, 'Gotowość');
});

test('nieznane stany i zły licznik nie zmieniają sceny', () => {
  const s = scena();
  ustaw(s, 'slucha');
  for (const zly of ['constructor', 'inne', '__proto__']) assert.throws(() => ustaw(s, zly));
  for (const n of [0, -1, 100, '5', NaN, 1.5]) assert.throws(() => ustaw(s, 'liczy', n));
  assert.equal(s.dataset.stan, 'slucha');
});
test('ograniczony ruch wyłącza też oszczędne usta, oczy gwizdka są nieruchome', () => {
  assert.match(css, /\.cz-glowa \.cz-oko/);
  assert.match(css, /#scena\.oszczedny \* \{ animation: none !important/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*oszczedny[\s\S]*animation: none !important; transition: none !important/);
  for (const nazwa of ['mruganie', 'spojrzenie', 'oddech', 'machaj', 'sylaby', 'taniec']) {
    assert.ok(css.includes('@keyframes ' + nazwa));
  }
});
