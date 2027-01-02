const test = require('node:test');
const assert = require('node:assert/strict');
let poczatek, zdarzenie, obraz;
test.before(async () => {
  ({ poczatek, zdarzenie, obraz } = await import('../czeslaw-next/robot/gesty.mjs'));
});
const gest = { typ: 'gest', gest: 'machanie', czas: 0, numer: 1, strona: 'lewa' };
const tik = (s, czas) => zdarzenie(s, { typ: 'tik', czas });

for (const [nazwa, koniec, strona] of [
  ['machanie', 2200, 'lewa'], ['wskazanie', 2400, 'prawa'], ['powitanie', 1750], ['gratulacje', 2100],
]) {
  test(nazwa + ' mieści się w kadrze i kończy w spoczynku', () => {
    const s = zdarzenie(poczatek(), { ...gest, gest: nazwa, strona });
    for (let czas = 0; czas < koniec; czas += 13) {
      const w = obraz(tik(s, czas));
      assert.equal(w.tryb, nazwa);
      for (const reka of [w.lewa, w.prawa]) {
        for (const x of Object.values(reka)) assert.ok(x >= 0 && x <= 1);
      }
      if (!strona) assert.deepEqual(w.prawa, w.lewa);
    }
    assert.deepEqual(obraz(tik(s, koniec)), obraz(poczatek()));
  });
}

test('druga ręka w lustrze i łagodny początek', () => {
  const obrazek = (strona) => obraz(tik(zdarzenie(poczatek(), { ...gest, strona }), 150));
  assert.equal(obrazek('lewa').lewa.uniesienie, 0.125);
  assert.deepEqual(obrazek('prawa').prawa, obrazek('lewa').lewa);
  assert.equal(obrazek('prawa').lewa.zgiecie, 0);
});

test('zajętość, powtórzenie i stary czas nie odtwarzają gestu', () => {
  const s = zdarzenie(Object.freeze(poczatek()), gest);
  const nastepny = { ...gest, gest: 'wskazanie', czas: 100, numer: 2 };
  const w = zdarzenie(s, nastepny);
  assert.equal(w.akcja.gest, 'machanie');
  assert.equal(tik(w, 50), w);
  assert.equal(zdarzenie(w, { ...nastepny, czas: 3000 }).akcja, null);
  assert.equal(zdarzenie(w, { ...nastepny, czas: 3000, numer: 3 }).akcja.gest, 'wskazanie');
});

test('odłączenie i Stop blokują aż do nowej sesji', () => {
  for (const typ of ['stop', 'rozlaczenie']) {
    const s = zdarzenie(tik(zdarzenie(poczatek(), gest), 600), { typ, czas: 1 });
    assert.deepEqual(obraz(s), { tryb: 'blokada', lewa: null, prawa: null });
    assert.equal(zdarzenie(s, { ...gest, numer: 3, czas: 4000 }), s);
  }
});

test('odmowa nieznanych poleceń, stron i złych numerów', () => {
  for (const zmiana of [{ gest: 'inne' }, { strona: null }, { gest: 'powitanie' }, { numer: NaN }, { czas: -1 }]) {
    assert.equal(zdarzenie(poczatek(), { ...gest, ...zmiana }).akcja, null);
  }
});
