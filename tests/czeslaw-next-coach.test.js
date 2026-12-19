const test = require('node:test');
const assert = require('node:assert/strict');
let raport, okres, porownaj, porownajOkresy, trening;
test.before(async () => {
  ({ raport, okres, porownaj, porownajOkresy, trening } = await import('../czeslaw-next/coach/raport.mjs'));
});

const dzien = '2024-03-03';
const a = Object.freeze({ dzien, typ: 'spokojny', km: 5, tempo: '5:00', tetno: 140, odczucie: 'good' });
const b = Object.freeze({ ...a, dzien: '2024-02-26', typ: 'Bieg spokojny', km: 15, tempo: '6:00', tetno: 160 });

test('tydzień przez granicę roku i luty przestępny', () => {
  assert.deepEqual(okres('2025-01-01', 'tydzien'), { od: '2024-12-30', do: '2025-01-05' });
  assert.deepEqual(okres(b.dzien, 'miesiac'), { od: '2024-02-01', do: '2024-02-29' });
  assert.equal(okres('2025-12-31', 'miesiac').do, '2025-12-31');
  assert.throws(() => okres('2025-02-29', 'tydzien'), RangeError);
  assert.throws(() => okres(dzien, 'rok'), RangeError);
});

test('objętość, tempo ważone dystansem, tętno sesji i cel ponad 100 procent', () => {
  const r = raport(Object.freeze([a, b]), dzien, 'tydzien', 16);
  assert.equal(r.procentCelu, 125);
  assert.deepEqual(r.razem, {
    liczba: 2, dni: 2, km: 20, brakiKm: 0, najdluzszyZnanyKm: 15,
    liczbaTemp: 2, liczbaTeten: 2, sekundyKm: 345, tetno: 150,
    odczucia: { bad: 0, mid: 0, good: 2, great: 0 },
  });
  assert.deepEqual(r.wgTypu, { spokojny: r.razem });
});

test('odrzuca przyszłość, zły dzień i inne sporty, nie zaokrągla każdego dystansu', () => {
  const historia = [{ ...b, km: 4.54 }, { ...b, km: 4.54 }, a,
    { ...b, typ: 'rower' }, { ...b, dzien: '2024-02-30' }, { ...b, dzien: '2024-02-25' }];
  const r = raport(historia, '2024-02-29', 'tydzien');
  assert.equal(r.razem.km, 9.08);
  assert.equal(r.razem.dni, 1);
  assert.equal(r.razem.liczba, 2);
  assert.equal(r.zamkniety, false);
  assert.equal(r.procentCelu, null);
});

test('brakujące pomiary i pusta historia nie udają zer', () => {
  const brak = { ...a, km: NaN, tempo: '5:00-6:00', tetno: 999, odczucie: 'constructor' };
  const r = raport([brak, b], dzien, 'tydzien', 10);
  assert.equal(r.razem.brakiKm, 1);
  assert.equal(r.razem.km, null);
  assert.equal(r.procentCelu, null);
  assert.equal(r.razem.sekundyKm, 360);
  assert.equal(r.razem.tetno, 160);
  assert.equal(r.razem.liczbaTeten, 1);
  assert.equal(trening(brak).odczucie, null);
  assert.equal(trening(brak).sekundyKm, null);
  assert.equal(raport([], dzien, 'tydzien').razem.km, null);
  assert.equal(raport([a], dzien, 'tydzien', 0).procentCelu, null);
});

test('porównanie planu uwzględnia obie granice tempa i nie przenosi notatek', () => {
  for (const [tempo, wynik] of [['4:59', false], ['5:00', true], ['5:30', true], ['5:31', false]]) {
    const w = trening({ ...a, tempo, planKm: 6, planTempo: '5:00-5:30', tekst: 'pomijamy' });
    assert.equal(w.tempoWPlanie, wynik);
    assert.equal(w.roznicaKm, -1);
    assert.equal(Object.hasOwn(w, 'tekst'), false);
  }
  assert.equal(trening(a).tempoWPlanie, null);
});

test('porównanie dwóch jednostek tylko jednego rodzaju, kolejność i brak tętna', () => {
  assert.deepEqual(porownaj(a, b), { km: -10, sekundyKm: -60, tetno: -20 });
  assert.equal(porownaj(b, a), null);
  assert.equal(porownaj({ ...a, typ: 'tempo' }, b), null);
  assert.equal(porownaj({ ...a, tetno: null }, b).tetno, null);
});

test('zmiany między pełnymi okresami tylko dla wspólnych rodzajów', () => {
  const historia = [a, { ...b, dzien: '2024-02-25' }, { ...a, typ: 'interwały', km: 7 }];
  const r = porownajOkresy(historia, dzien, 'tydzien');
  assert.equal(r.zmianaKm, -3);
  assert.deepEqual(r.zmiany, { spokojny: { sekundyKm: -60, tetno: -20 } });
  assert.equal(porownajOkresy(historia, dzien, 'miesiac'), null);
  assert.equal(porownajOkresy(historia, '2024-03-31', 'miesiac').poprzedni.do, '2024-02-29');
});

test('bez kompletu danych nie ma procentu celu ani różnicy objętości', () => {
  for (const historia of [[], [null], [{ ...a, km: 301 }], [{ ...a, km: 0 }]]) {
    assert.equal(raport(historia, dzien, 'tydzien', 20).procentCelu, null);
    assert.equal(porownajOkresy(historia, dzien, 'tydzien').zmianaKm, null);
  }
  assert.equal(raport([a], dzien, 'tydzien', 20).procentCelu, 25);
});
