const test = require('node:test');
const assert = require('node:assert/strict');
let obserwacja;
test.before(async () => {
  ({ obserwacja } = await import('../czeslaw-next/vision/seria.mjs'));
});

function klatka(lewa = 0, prawa = 0) {
  const p = Array(17).fill(null);
  p[0] = { score: 1, x: 250, y: 40 };
  for (const [i, podnies] of [lewa, prawa].entries()) {
    for (const [j, y] of [80, 140, 190, 180, 270, 365 - podnies].entries()) {
      p[5 + 2 * j + i] = { score: 1, x: 300 + 130 * i, y };
    }
  }
  return p;
}

function cykl(id) {
  const krok = obserwacja(id, 1000);
  let t = 0;
  return (p, ile = 1, dt = 100) => {
    let w;
    for (let i = 0; i < ile; i++) w = krok(p, t += dt);
    return w;
  };
}

test('deska mierzy odrębne serie, skok punktu nie niszczy pozycji', () => {
  const daj = cykl('deska');
  const p = klatka();
  for (const [i, x] of [[5, 170], [11, 300], [13, 400], [15, 500]]) p[i] = { x, y: 170, score: 1 };
  const w = daj(p, 12);
  assert.equal(w.faza, 'utrzymanie');
  assert.equal(w.seriaMs, 700);
  const szum = structuredClone(p);
  szum[11].y = 390;
  assert.equal(daj(szum).seriaMs, 800);
  assert.equal(daj(p, 1, 0), null);
  assert.equal(daj(p, 1, 751).przerwa, 'pomiar');
  const teraz = daj(p, 10);
  assert.equal(teraz.seriaMs, 600);
  assert.equal(teraz.czasMs, 1400);
  assert.equal(teraz.strony.wspolnie, 1400);
});

test('strona podporowa, zmiana strony i utrata kostki', () => {
  const daj = cykl('jaskolka');
  daj(klatka(), 10);
  const lewa = daj(klatka(0, 60), 10);
  assert.equal(lewa.strona, 'lewa');
  assert.ok(lewa.seriaMs > 0);
  const prawa = daj(klatka(60, 0), 12);
  assert.equal(prawa.strona, 'prawa');
  assert.equal(prawa.strony.prawa, prawa.seriaMs);
  assert.equal(prawa.strony.lewa, lewa.strony.lewa + 100);
  assert.equal(prawa.czasMs, prawa.strony.lewa + prawa.strony.prawa);
  const brak = klatka();
  brak[15] = null;
  assert.equal(daj(brak).przerwa, 'pomiar');
  assert.equal(daj(brak).seriaMs, 0);
});

test('ruch symetryczny, powrót i odpoczynek dopiero po rozpoczęciu serii', () => {
  const daj = cykl('wspiecia');
  assert.equal(daj(klatka(), 25).przerwa, null);
  assert.equal(daj(klatka(13, 13), 10).faza, 'ruch');
  let wynik;
  for (let i = 0; i < 10 && !wynik?.licznik; i++) wynik = daj(klatka());
  assert.equal(wynik.faza, 'powrot');
  assert.equal(wynik.strona, null);
  assert.equal(wynik.strony.wspolnie, 1);
  assert.equal(daj(klatka(), 9).przerwa, null);
  assert.equal(daj(klatka()).przerwa, 'odpoczynek');
  assert.equal(daj(klatka(13, 13), 10).przerwa, null);
  assert.equal(daj([]).przerwa, 'pomiar');
});

test('nieznane ćwiczenie i niewłaściwy próg', () => {
  assert.throws(() => obserwacja('inne'));
  assert.throws(() => obserwacja('deska', 0), RangeError);
});
