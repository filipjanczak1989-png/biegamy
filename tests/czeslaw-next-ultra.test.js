const test = require('node:test');
const assert = require('node:assert/strict');
let strategiaStartu, raportStartu, silnik;
test.before(async () => {
  ({ strategiaStartu, raportStartu } = await import('../czeslaw-next/run/ultra.mjs'));
  silnik = await import('../czeslaw-next/run/bieg.mjs');
});
const opcje = { dystans: '100km', tempo: 360, zatwierdzona: true };
for (const [dystans, m, liczba] of [
  ['polmaraton', 21097.5, 22], ['maraton', 42195, 43], ['50km', 50000, 50], ['100km', 100000, 100],
]) {
  test('czas i końcówka dla ' + dystans, () => {
    const start = { ...opcje, dystans };
    const plan = strategiaStartu(start);
    assert.deepEqual(plan.plan, [{ metry: m, tempo: [360, 360] }]);
    assert.equal(plan.miedzyczasy.length, liczba);
    assert.equal(plan.miedzyczasy.at(-1).odcinek, (m - (liczba - 1) * 1000) * 360);
    assert.equal(plan.celMs, m * 360);
    const w = raportStartu(start, [{ ms: (m - 1) * 350, m: m - 1 }, { ms: (m + 1) * 350, m: m + 1 }]);
    assert.equal(w.tempo, 350);
    assert.equal(w.prognozaMs, m * 350);
    assert.equal(w.roznicaMs, -10 * m);
    assert.equal(w.pozostaloM, 0);
    assert.ok(w.meta);
  });
}

test('100 km w istniejącym silniku i jednorazowe zdarzenia w historii', () => {
  const start = { ...opcje, przypomnienia: [
    { rodzaj: 'picie', sekundy: 600 }, { rodzaj: 'jedzenie', metr: 10000 },
  ] };
  const bieg = silnik.bieg(strategiaStartu(start));
  function* probki() {
    for (let t = 0; t <= 36010; t += 10) {
      const w = bieg.krok(t * 1000, silnik.symulator(t, 360, 140));
      yield { ms: w.ms, m: w.m, zakonczony: w.zakonczony };
      if (w.zakonczony) break;
    }
  }
  const w = raportStartu(start, probki());
  assert.equal(w.meta, true);
  assert.equal(Math.round(w.ms), 36000000);
  assert.deepEqual(w.zdarzenia.map((z) => z.rodzaj), ['picie', 'jedzenie']);
  assert.equal(w.zdarzenia[0].ms, 600000);
  assert.ok(Math.abs(w.zdarzenia[1].m - 10000) < 30);
});

test('utrata GPS nie blokuje czasu, pauza i meta wyciszają zdarzenia', () => {
  const start = { ...opcje, przypomnienia: [
    { rodzaj: 'picie', sekundy: 10 }, { rodzaj: 'jedzenie', metr: 25 }, { rodzaj: 'picie', sekundy: 60 },
  ] };
  const historia = [{ m: 25, ms: 10000, pauza: true }, { m: 25, ms: 12000, brakGPS: true }];
  const brak = raportStartu(start, historia);
  assert.equal(brak.prognozaMs, null);
  assert.equal(brak.luka, true);
  assert.deepEqual(brak.zdarzenia, [{ rodzaj: 'picie', ms: 12000, m: 25 }]);
  const w = raportStartu(start, [...historia, { m: 25, ms: 13000 }, { m: 100000, ms: 36000000 }]);
  assert.equal(w.zdarzenia.length, 2);
  assert.equal(w.zdarzenia[1].ms, 13000);
});

test('przerwanie, brak próbek, prognoza i cofnięcie zegara', () => {
  const stan = { m: 1000, ms: 350000 };
  assert.equal(raportStartu(opcje, []).prognozaMs, null);
  assert.equal(raportStartu(opcje, [stan]).prognozaMs, 35000000);
  assert.equal(raportStartu(opcje, [{ ...stan, zakonczony: true }]).prognozaMs, null);
  assert.throws(() => raportStartu(opcje, [stan, { m: 1100, ms: 1 }]));
});

test('bez zgody, duplikatów i niejednoznacznych progów', () => {
  assert.throws(() => strategiaStartu({ ...opcje, zatwierdzona: 1 }));
  const wpis = { rodzaj: 'picie', sekundy: 10 };
  for (const przypomnienia of [[wpis, wpis], [{ ...wpis, metr: 2 }], [{ ...wpis, sekundy: -1 }],
    [{ rodzaj: 'picie', metr: 100000 }], [{ rodzaj: 'inne', sekundy: 60 }]]) {
    assert.throws(() => strategiaStartu({ ...opcje, przypomnienia }));
  }
  assert.deepEqual(strategiaStartu(opcje).przypomnienia, []);
});
