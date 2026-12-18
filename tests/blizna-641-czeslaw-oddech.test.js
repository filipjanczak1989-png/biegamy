const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const czytaj = (plik) => fs.readFileSync(path.join(__dirname, '..', plik), 'utf8');
let modul;

test.before(async () => {
  await import('../js/cwiczenia-nazwy.mjs');
  await import('../js/czeslaw-oddech.mjs');
  modul = globalThis.BM_CZESLAW_ODDECH;
});

function zegar(id) {
  let teraz = 12345;
  const sesja = modul.utworz(id, () => teraz);
  return {
    ...sesja,
    przesun(ms) {
      teraz += ms;
      return sesja.krok();
    },
  };
}

test('tylko dwie dozwolone nazwy z katalogu', () => {
  assert.deepEqual(modul.techniki(), [
    { id: '478', nazwa: '4-7-8', cykle: 4 },
    { id: 'box', nazwa: 'Box', cykle: 6 },
  ]);
  assert.deepEqual(modul.techniki({ box: 'Test', wim: 'Inna' }), [
    { id: 'box', nazwa: 'Test', cykle: 6 },
  ]);
});

test('nieznane i niedozwolone techniki są odrzucane', () => {
  for (const id of ['wim', 'Wim Hof', 'Oddech mocy', 'constructor', '__proto__', null, ['478']]) {
    assert.throws(() => zegar(id), RangeError);
  }
});

for (const id of ['478', 'box']) {
  test(id + ' odpowiada każdej fazie i liczbie cykli w zawodnik.html', () => {
    const zrodlo = czytaj('zawodnik.html').split('const BREATH_TECHNIQUES = {')[1].split('};')[0];
    const wpis = zrodlo.split(id === '478' ? "'478':" : 'box:')[1].split(']')[0];
    const cykle = Number(wpis.match(/cycles:\s*(\d+)/)[1]);
    const fazy = [...wpis.matchAll(/label:\s*'([^']+)',\s*sec:\s*(\d+),\s*scale:\s*([\d.]+)/g)];
    assert.equal(fazy.length, id === '478' ? 3 : 4);
    const s = zegar(id);
    let wynik = s.start();
    for (let cykl = 1; cykl <= cykle; cykl++) {
      for (const [, faza, sekundy, skala] of fazy) {
        assert.equal(wynik.stan, 'trwa');
        assert.equal(wynik.cykl, cykl);
        assert.equal(wynik.ukonczone, cykl - 1);
        assert.equal(wynik.faza, faza);
        assert.equal(wynik.pozostalo, Number(sekundy));
        assert.deepEqual(wynik.mowa, [faza + '.']);
        assert.ok(modul.kwestie().includes(wynik.mowa[0]));
        const koncowka = s.przesun(Number(sekundy) * 1000 - 1);
        assert.equal(koncowka.faza, faza);
        assert.equal(koncowka.pozostalo, 1);
        assert.ok(Math.abs(koncowka.skala - Number(skala)) < 0.001);
        assert.deepEqual(koncowka.mowa, []);
        wynik = s.przesun(1);
      }
    }
    assert.equal(wynik.stan, 'koniec');
    assert.equal(wynik.ukonczone, cykle);
    assert.equal(wynik.cykl, cykle);
    assert.equal(wynik.pozostalo, 0);
    assert.deepEqual(wynik.mowa, ['To już koniec.']);
    assert.deepEqual(s.krok().mowa, []);
  });
}

test('koło rośnie, zatrzymuje się i maleje w rytmie faz', () => {
  const s = zegar('478');
  assert.equal(s.start().skala, 0.55);
  assert.equal(s.przesun(2000).skala, 0.775);
  assert.equal(s.przesun(2000).skala, 1);
  assert.equal(s.przesun(7000).skala, 1);
  assert.equal(s.przesun(4000).skala, 0.775);
});

test('pauza zamraża czas, fazę i koło, wznowienie nie powtarza kwestii', () => {
  const s = zegar('box');
  s.start();
  s.przesun(3500);
  const pauza = s.pauza();
  assert.equal(pauza.stan, 'pauza');
  assert.deepEqual(s.przesun(50000), pauza);
  assert.deepEqual(s.pauza(), pauza);
  assert.deepEqual(s.start(), pauza);
  assert.deepEqual(s.wznow().mowa, []);
  assert.equal(s.przesun(499).faza, 'Wdech');
  assert.equal(s.przesun(1).faza, 'Wstrzymaj');
});

test('stop kończy sesję i zachowuje liczbę ukończonych cykli', () => {
  const s = zegar('box');
  assert.equal(s.krok().stan, 'gotowy');
  s.start();
  s.przesun(17000);
  s.pauza();
  const wynik = s.stop();
  assert.equal(wynik.stan, 'stop');
  assert.equal(wynik.ukonczone, 1);
  assert.equal(wynik.faza, null);
  assert.deepEqual(wynik.mowa, []);
  assert.deepEqual(s.wznow(), wynik);
  assert.deepEqual(s.przesun(90000), wynik);
  assert.equal(s.start().ukonczone, 0);
});

test('skok zegara nie odtwarza pominiętych kwestii', () => {
  const s = zegar('478');
  s.start();
  assert.deepEqual(s.przesun(19000).mowa, ['Wdech.']);
  assert.deepEqual(s.przesun(12000).mowa, ['Wydech.']);
  assert.equal(s.przesun(999999).ukonczone, 4);
  assert.deepEqual(s.start().mowa, ['Wdech.']);
});

test('cofnięcie zegara i ponowny start nie cofają ćwiczenia', () => {
  const s = zegar('box');
  s.start();
  const przed = s.przesun(1500);
  assert.deepEqual(s.przesun(-500), przed);
  assert.deepEqual(s.start(), przed);
  assert.deepEqual(s.przesun(500), przed);
});

test('kwestie są zamknięte i bez powtórzeń', () => {
  assert.deepEqual(modul.kwestie(), ['Wdech.', 'Wstrzymaj.', 'Wydech.', 'To już koniec.']);
});

test('demo ogranicza ruch i używa wyłącznie lokalnych zasobów', () => {
  const css = czytaj('css/czeslaw-oddech.css');
  const html = czytaj('czeslaw-oddech-demo.html');
  assert.match(css, /prefers-reduced-motion: reduce[^}]+transition: none;[^}]+transform: none !important/);
  assert.match(html, /css\/styl-biegamy.css/);
  assert.match(html, /kwestie\.has\(tekst\)/);
  assert.match(html, /g\.localService/);
  for (const kod of [html, css, czytaj('js/czeslaw-oddech.mjs')]) {
    assert.doesNotMatch(kod, /innerHTML|https?:|[\u2013\u2014]|localStorage|fetch\(/);
  }
});
