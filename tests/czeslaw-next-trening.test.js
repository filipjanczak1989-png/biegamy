const test = require('node:test');
const assert = require('node:assert/strict');
let trening, odtworz;
test.before(async () => {
  ({ trening, odtworz } = await import('../czeslaw-next/run/trening.mjs'));
});
const dane = (rodzaj, ...etapy) => ({ rodzaj, etapy, zatwierdzony: true });
const probki = Array(60).fill(Object.freeze({ tempo: 250, bpm: 149 }));

for (const rodzaj of ['fartlek', 'podbiegi', 'przebiezki']) {
  test(rodzaj + ' wykonuje dwie pary pracy i przerwy', () => {
    const plan = dane(rodzaj, { metry: 19, nachylenie: 6 }, { sekundy: 4 });
    plan.powtorzenia = 2;
    const w = odtworz(plan, probki);
    assert.deepEqual(w.zmiany.map((z) => z.ms), [5000, 9000, 14000, 18000]);
    assert.deepEqual(w.plan.map((z) => z.faza), ['praca', 'odpoczynek', 'praca', 'odpoczynek']);
    assert.equal(w.plan[2].runda, 2);
    assert.equal(w.plan[0].nachylenie, rodzaj === 'podbiegi' ? 6 : undefined);
    assert.equal(w.stan.srednieBpm, 149);
    assert.ok(w.stan.zakonczony);
    assert.deepEqual(odtworz(plan, probki), w);
  });
}

test('progresja wymaga przesunięcia obu granic ku szybszym wartościom', () => {
  const opcje = dane('progresywny', { sekundy: 5, tempo: [300, 330] }, { sekundy: 5, tempo: [290, 310] });
  assert.equal(odtworz(opcje, probki).stan.ms, 10000);
  for (const tempo of [[300, 310], [290, 330], [310, 340]]) {
    assert.throws(() => trening(dane('progresywny', opcje.etapy[0], { sekundy: 5, tempo })));
  }
  assert.throws(() => trening({ ...opcje, powtorzenia: 2 }));
});

test('czas, dystans i plan mieszany bez modyfikacji danych trenera', () => {
  assert.equal(odtworz(dane('czas', { sekundy: 7 }), probki).stan.ms, 7000);
  assert.equal(odtworz(dane('dystans', { metry: 25 }), probki).stan.ms, 7000);
  const plan = dane('trener', { sekundy: 3, tetno: [110, 150] }, { metry: 25 });
  const wynik = odtworz(plan, probki);
  wynik.plan[0].tetno[0] = 50;
  assert.equal(plan.etapy[0].tetno[0], 110);
  assert.equal(wynik.stan.ms, 10000);
});

test('brak źródeł nie uzupełnia pulsu ani kilometrów', () => {
  const w = odtworz(dane('trener', { metry: 100 }), Array(20).fill({ tempo: 300, brakGPS: true }));
  assert.equal(w.stan.m, 0);
  assert.equal(w.stan.bpm, null);
  assert.equal(w.stan.brakGPS, true);
  assert.equal(w.stan.zakonczony, false);
});

test('odrzucone błędy dawki i przekroczenie limitu', () => {
  const etap = { sekundy: 5 };
  for (const plan of [dane('dystans', etap), dane('czas', { metry: 3 }),
    dane('trener', { metry: 100, sekundy: 10 }), dane('podbiegi', etap, etap),
    dane('fartlek', etap), dane('trener', { metry: -1 }), dane('inne', etap),
    { ...dane('czas', etap), powtorzenia: 201 }, { ...dane('czas', etap), zatwierdzony: 1 }]) {
    assert.throws(() => trening(plan));
  }
  assert.equal(trening({ ...dane('czas', etap), powtorzenia: 200 }).length, 200);
});
