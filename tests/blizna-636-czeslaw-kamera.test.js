const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gotowe = import('../js/czeslaw-kamera.mjs');
const punkt = (x, y) => ({ x, y, score: 1 });
function sylwetka(typ) {
  const p = Array.from({ length: 17 }, () => punkt(0, 0));
  const uklady = {
    gora: [
      [0, 0],
      [0, 40],
      [0, 80],
      [0, 120],
    ],
    dol: [
      [0, 0],
      [0, 80],
      [40, 80],
      [40, 120],
    ],
    kat98: [
      [0, 0],
      [0, 40],
      [30, 70],
      [0, 110],
    ],
    deska: [
      [0, 40],
      [50, 40],
      [80, 40],
      [100, 40],
    ],
    nisko: [
      [0, 40],
      [50, 55],
      [80, 40],
      [100, 40],
    ],
    wysoko: [
      [0, 40],
      [50, 25],
      [80, 40],
      [100, 40],
    ],
  };
  for (const [j, i] of [5, 11, 13, 15].entries())
    p[i] = punkt(...uklady[typ][j]);
  for (const i of [6, 12, 14, 16]) p[i].score = 0;
  return p;
}
async function proba(cwiczenie) {
  await gotowe;
  const m = globalThis.BM_CZESLAW_KAMERA;
  const a = m.utworz(cwiczenie);
  let t = 0;
  return {
    m,
    seria(typ, n = 20) {
      let w;
      for (let i = 0; i < n; i++)
        w = a.krok(typeof typ === 'string' ? sylwetka(typ) : typ, (t += 70));
      for (const zdanie of w.mowa) assert.ok(m.kwestie().includes(zdanie));
      return w;
    },
  };
}
test('kąty', async () => {
  const { m } = await proba();
  assert.equal(m.kat(punkt(0, 1), punkt(0, 0), punkt(1, 0)), 90);
  assert.equal(m.kat(punkt(-1, 0), punkt(0, 0), punkt(1, 0)), 180);
});
test('pełny przysiad', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  assert.equal(a.seria('gora').licznik, 1);
});
test('przysiad do około 98 stopni', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('kat98');
  assert.equal(a.seria('gora').licznik, 1);
});
test('drgania bez powrotu', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  for (let i = 0; i < 5; i++) {
    a.seria('kat98');
    assert.equal(a.seria('dol').licznik, 0);
  }
});
test('utrata punktów kasuje rozpoczęte powtórzenie', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  const w = a.seria([], 1);
  assert.equal(w.licznik, 0);
  assert.equal(w.wskazowka, 'Nie widzę cię całego. Odsuń się trochę.');
  assert.equal(a.seria([], 1).mowa.length, 0);
  assert.equal(a.seria('gora').licznik, 0);
});
test('deska poprawna', async () => {
  const a = await proba('deska');
  assert.ok(a.seria('deska').czas > 0);
});
test('zamknięta lista kwestii', async () => {
  const a = await proba();
  const lista = a.m.kwestie();
  assert.equal(new Set(lista).size, lista.length);
  for (const typ of ['gora', 'dol', 'kat98'])
    for (const x of a.seria(typ).mowa) assert.ok(lista.includes(x));
  assert.ok(lista.every((x) => !/[—–]/.test(x)));
});
test('prywatność źródeł', () => {
  for (const plik of [
    'js/czeslaw-kamera.mjs',
    'czeslaw-kamera.html',
    'css/czeslaw-kamera.css',
  ]) {
    const kod = fs.readFileSync(path.join(__dirname, '..', plik), 'utf8');
    assert.doesNotMatch(
      kod,
      /toDataURL|toBlob|MediaRecorder|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|innerHTML|[—–]/,
    );
  }
});

// Pionowa goleń, udo długości 100 px obrócone względem goleni.
function przysiad(stopnie) {
  const radiany = (stopnie * Math.PI) / 180;
  const p = sylwetka('gora');
  p[15] = punkt(300, 400);
  p[13] = punkt(300, 300);
  p[11] = punkt(300 - 100 * Math.sin(radiany), 300 + 100 * Math.cos(radiany));
  p[5] = punkt(p[11].x, p[11].y - 100);
  return p;
}
test('120 stopni to za płytko, 100 wystarcza', async () => {
  const a = await proba();
  a.seria('gora');
  assert.equal(a.seria(przysiad(120)).wskazowka, 'Głębiej.');
  assert.equal(a.seria(przysiad(180)).licznik, 0);
  assert.equal(a.seria(przysiad(180)).wskazowka, '');
  a.seria(przysiad(100));
  assert.equal(a.seria(przysiad(180)).licznik, 1);
});
test('start od dołu i drgania przed wyprostem', async () => {
  const a = await proba();
  a.seria(przysiad(100));
  assert.equal(a.seria(przysiad(180)).licznik, 0);
  assert.equal(a.seria(przysiad(150)).wskazowka, '');
  assert.equal(a.seria(przysiad(144)).wskazowka, 'Głębiej.');
  a.seria(przysiad(104));
  for (const kat of [107, 103, 150, 164, 103, 164]) {
    assert.equal(a.seria(przysiad(kat)).licznik, 0);
  }
  assert.equal(a.seria(przysiad(166)).licznik, 1);
});
test('pojedyncza klatka na dole nie przechodzi filtra', async () => {
  const a = await proba();
  a.seria(przysiad(180));
  a.seria(przysiad(90), 1);
  assert.equal(a.seria(przysiad(180)).licznik, 0);
});
for (const kroki of [4, 24]) {
  test('10 przysiadów z szumem, liczba kroków w dół ' + kroki, async () => {
    const a = await proba();
    // Stałe ziarno generatora liniowego, zakłócenia do 3 px.
    let ziarno = 636;
    function szum() {
      ziarno = (Math.imul(1664525, ziarno) + 1013904223) >>> 0;
      return (6 * ziarno) / 2 ** 32 - 3;
    }
    function klatka(kat) {
      const p = przysiad(kat);
      for (const v of p) {
        v.x += szum();
        v.y += szum();
      }
      return a.seria(p, 1);
    }
    klatka(180);
    for (let numer = 1; numer <= 10; numer++) {
      for (let i = 1; i <= kroki; i++) klatka(180 - (80 * i) / kroki);
      for (let i = 0; i < 4; i++) klatka(100);
      for (let i = 1; i <= kroki; i++) klatka(100 + (80 * i) / kroki);
      assert.equal(klatka(180).licznik, numer);
    }
  });
}
test('kolana z przodu i pochylenie tułowia', async () => {
  const a = await proba();
  a.seria(przysiad(180));
  const p = przysiad(120);
  p[5].x -= 160;
  assert.equal(a.seria(p).wskazowka, 'Plecy prosto.');
  for (const i of [5, 11, 13, 15]) p[i + 1] = punkt(700 - p[i].x, p[i].y);
  p[5].x = p[11].x;
  p[6].x = p[12].x;
  p[13].x = 320;
  p[14].x = 380;
  assert.equal(a.seria(p).wskazowka, 'Kolana na zewnątrz.');
});
test('deska mierzy wyłącznie odstępy między poprawnymi klatkami', async () => {
  for (const [typ, rada] of [
    ['nisko', 'Biodra wyżej.'],
    ['wysoko', 'Biodra niżej.'],
  ]) {
    const a = await proba('deska');
    assert.equal(a.seria('gora').czas, 0);
    const blad = a.seria(typ);
    assert.equal(blad.wskazowka, rada);
    assert.equal(blad.czas, 0);
    assert.equal(a.seria('deska', 1).czas, 0);
    assert.equal(a.seria('deska', 10).czas, 700);
    assert.equal(a.seria('deska', 1).wskazowka, 'Dobrze, trzymaj.');
    assert.equal(a.seria([], 1).czas, 770);
  }
});
test('deska odrzuca pion i zgięte nogi', async () => {
  const a = await proba('deska');
  const p = sylwetka('deska');
  p[13].y += 10;
  for (const typ of ['gora', p])
    assert.equal(
      a.seria(typ).wskazowka,
      'Nie widzę cię całego. Odsuń się trochę.',
    );
});
test('pewność, przerwa i głos dokładnie po czterech sekundach', async () => {
  const { m } = await proba();
  assert.equal(m.pewny({ ...punkt(1, 1), score: 0.54 }), false);
  assert.equal(m.pewny({ ...punkt(1, 1), score: 0.55 }), true);
  const a = m.utworz();
  const brak = 'Nie widzę cię całego. Odsuń się trochę.';
  assert.deepEqual(a.krok([], 0).mowa, [brak]);
  assert.deepEqual(a.krok([], 3999).mowa, []);
  assert.deepEqual(a.krok([], 4000).mowa, [brak]);
  const b = m.utworz('deska');
  b.krok(sylwetka('deska'), 0);
  assert.equal(b.krok(sylwetka('deska'), 250).czas, 250);
  assert.equal(b.krok(sylwetka('deska'), 501).czas, 250);
});
test('każde powtórzenie wymawia liczebnik, po 20 stałą kwestię', async () => {
  const { m } = await proba();
  const a = m.utworz();
  const liczby = [];
  for (let i = 0; i < 43; i++) {
    for (let j = 0; j < 8; j++) {
      const w = a.krok(przysiad(i % 2 ? 90 : 180), (8 * i + j) * 70);
      if (w.powtorzenie) liczby.push(w.mowa[0]);
    }
  }
  assert.equal(liczby.length, 21);
  assert.equal(liczby[0], 'Jeden.');
  assert.equal(liczby[19], 'Dwadzieścia.');
  assert.equal(liczby[20], 'Kolejne powtórzenie.');
  assert.equal(new Set(liczby).size, 21);
  assert.ok(liczby.every((x) => m.kwestie().includes(x)));
  assert.ok(m.kwestie().includes(m.BOL));
});

test('skośna pozycja stojąca nie jest deską', async () => {
  const a = await proba('deska');
  const p = sylwetka('gora');
  for (const i of [5, 11, 13, 15]) p[i].x = p[i].y / 2;
  assert.equal(a.seria(p).wskazowka, 'Nie widzę cię całego. Odsuń się trochę.');
});
test('przerwa w obrazie i zdegenerowane kolano kasują zejście', async () => {
  const { m } = await proba();
  for (const przerwa of [true, false]) {
    const a = m.utworz();
    a.krok(przysiad(180), 0);
    for (let i = 1; i <= 12; i++) a.krok(przysiad(90), 70 * i);
    if (!przerwa) {
      const p = przysiad(90);
      p[15] = punkt(300, 200);
      a.krok(p, 910);
    }
    let wynik;
    for (let i = 0; i < 12; i++)
      wynik = a.krok(przysiad(180), (przerwa ? 1200 : 980) + 70 * i);
    assert.equal(wynik.licznik, 0);
  }
});
