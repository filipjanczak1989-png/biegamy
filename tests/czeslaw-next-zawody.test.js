const test = require('node:test');
const assert = require('node:assert/strict');
let run, silnik, sym;
test.before(async () => {
  run = await import('../czeslaw-next/run/zawody.mjs');
  silnik = await import('../czeslaw-next/run/bieg.mjs');
  sym = await import('../czeslaw-next/run/symulator.mjs');
});

// Progi sztuczne służą wyłącznie do sprawdzenia granic.
const progi = Object.freeze({
  tetno: Object.freeze([120, 140, 160, 180]),
  tempo: Object.freeze([360, 330, 300, 270]),
});
const opcje = Object.freeze({ dystans: '5km', tempo: 300, zatwierdzona: true });
const probka = Object.freeze({ bpm: 142, wygladzone: 290, chwilowe: 240 });

for (const [bpm, wygladzone, numer] of [
  [119, 361, 1], [120, 360, 2], [139, 330.01, 2], [140, 330, 3],
  [159, 300.01, 3], [160, 300, 4], [179, 270.01, 4], [180, 270, 5], [255, 240, 5],
]) {
  test('granice stref dla ' + bpm + ' i ' + wygladzone, () => {
    assert.deepEqual(run.strefy({ bpm, wygladzone }, progi), { tetno: numer, tempo: numer });
  });
}

test('niezależna utrata czujników i przerwy', () => {
  const sprawdz = (dane) => run.strefy({ ...probka, ...dane }, progi);
  assert.deepEqual(sprawdz({ brakGPS: true }), { tetno: 3, tempo: null });
  assert.deepEqual(sprawdz({ brakBpm: true }), { tetno: null, tempo: 4 });
  for (const dane of [{ pauza: true }, { zakonczony: true }, { bpm: 256, wygladzone: Infinity },
    { bpm: 120.5, wygladzone: NaN }, { bpm: 0, wygladzone: -1 }, { bpm: '150', wygladzone: 0 }]) {
    assert.deepEqual(sprawdz(dane), { tetno: null, tempo: null });
  }
});

test('nieprawidłowa konfiguracja nie przechodzi nawet bez próbki', () => {
  for (const zmiana of [
    { tetno: [110, 110, 140, 150] }, { tetno: [100, 140, 110, 150] },
    { tempo: [200, 220, 240, 250] }, { tempo: [320, 300, 280, 280] },
    { tempo: [300] }, { tempo: [350, 330, , 300] }, { tetno: [100, 120, 140, 256] },
  ]) assert.throws(() => run.strefy({}, { ...progi, ...zmiana }), RangeError);
});

test('stan istniejącego symulatora po utracie obu sygnałów i powrocie', () => {
  const sesja = sym.symulacja('kilometr');
  const dane = { tempo: 310, puls: 162 };
  assert.deepEqual(run.strefy(sesja.krok(dane, 20), progi), { tetno: 4, tempo: 3 });
  const luka = sesja.krok({ ...dane, brakBpm: true, brakGPS: true }, 16);
  assert.deepEqual(run.strefy(luka, progi), { tetno: null, tempo: null });
  assert.deepEqual(run.strefy(sesja.krok(dane), progi), { tetno: 4, tempo: null });
  assert.deepEqual(run.strefy(sesja.krok(dane), progi), { tetno: 4, tempo: 3 });
});

test('tylko jawne zatwierdzenie daje plan, szkic pokazuje cel', () => {
  for (const zatwierdzona of [undefined, false, 1, 'tak']) {
    const szkic = { ...opcje, zatwierdzona };
    assert.equal(run.strategia(szkic).plan, null);
    assert.equal(run.strategia(szkic).celMs, 1500000);
    assert.throws(() => run.przebieg(szkic, {}), /zatwierdź/);
  }
  for (const tempo of [0, -1, Infinity, NaN, '300', Number.MAX_VALUE]) {
    assert.throws(() => run.strategia({ ...opcje, tempo }), RangeError);
  }
  assert.throws(() => run.strategia({ ...opcje, dystans: 'maraton' }), RangeError);
});

for (const [dystans, metry, celMs, ile] of [
  ['5km', 5000, 1500000, 5], ['10km', 10000, 3000000, 10], ['polmaraton', 21097.5, 6329250, 22],
]) {
  test('pełny symulowany start i meta przy innym tempie, ' + dystans, () => {
    const ustawienia = { ...opcje, dystans };
    const plan = run.strategia(ustawienia);
    assert.deepEqual(plan.plan, [{ metry, tempo: [300, 300] }]);
    assert.equal(plan.celMs, celMs);
    assert.equal(plan.miedzyczasy.length, ile);
    assert.equal(plan.miedzyczasy.at(-1).odcinek, ile === 22 ? 29250 : 300000);
    const sesja = silnik.bieg({ plan: plan.plan });
    let stan;
    for (let t = 0; t <= Math.ceil(metry * 0.32) + 1; t += 1) {
      stan = sesja.krok(t * 1000, silnik.symulator(t, 320, 145));
      if (stan.zakonczony) break;
    }
    assert.ok(stan.zakonczony);
    const wynik = run.przebieg(ustawienia, stan);
    assert.ok(wynik.meta);
    assert.equal(wynik.pozostaloM, 0);
    assert.equal(wynik.wyniki.length, ile);
    assert.equal(Math.round(wynik.prognozaMs), metry * 320);
    assert.equal(Math.round(wynik.roznicaMs), metry * 20);
    for (const [i, punkt] of wynik.wyniki.entries()) {
      assert.equal(punkt.metr, Math.min(metry, (i + 1) * 1000));
      assert.equal(Math.round(punkt.ms), punkt.metr * 320);
      assert.equal(Math.round(punkt.roznicaMs), punkt.metr * 20);
      assert.equal(Math.round(punkt.odcinek), i === 21 ? 31200 : 320000);
    }
  });
}

test('prognoza w trakcie biegu i przewaga względem planu, bez zmiany wejścia', () => {
  const stan = Object.freeze({ ms: 420000, m: 1500, kilometry: Object.freeze([
    Object.freeze({ metr: 1000, ms: 290000 }),
  ]) });
  const wynik = run.przebieg(opcje, stan);
  assert.deepEqual(wynik, {
    meta: false, prognozaMs: 1400000, pozostaloM: 3500, roznicaMs: -30000,
    wyniki: [{ metr: 1000, ms: 290000, odcinek: 290000, roznicaMs: -10000 }],
  });
  for (const zmiana of [{ pauza: true }, { brakGPS: true }, { zakonczony: true },
    { m: 0, ms: 0, kilometry: [] }]) {
    const brak = run.przebieg(opcje, { ...stan, ...zmiana });
    assert.equal(brak.prognozaMs, null);
    assert.equal(brak.roznicaMs, null);
  }
  for (const zmiana of [{ m: -1 }, { ms: NaN }, { kilometry: [] },
    { kilometry: [{ metr: 990, ms: 290000 }] }, { kilometry: [{ metr: 1000, ms: 450000 }] }]) {
    assert.throws(() => run.przebieg(opcje, { ...stan, ...zmiana }), RangeError);
  }
});
