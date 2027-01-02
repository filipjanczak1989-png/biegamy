const test = require('node:test');
const assert = require('node:assert/strict');
let glos;
test.before(async () => {
  ({ glos } = await import('../czeslaw-next/voice/glos.mjs'));
});
const katalog = {
  witaj: { tekst: 'Cześć!', rodzaj: 'rozmowa' },
  zegnaj: { tekst: 'Do zobaczenia!', rodzaj: 'rozmowa' },
  teraz: { tekst: 'Zaczynamy.', rodzaj: 'etap' },
  zmiana: { tekst: 'Zmień stronę.', rodzaj: 'etap' },
  widok: { tekst: 'Odsuń się trochę.', rodzaj: 'korekta' },
  stop: { tekst: 'Przerywamy.', rodzaj: 'alarm' },
};
const powiedz = (klucz) => ({ typ: 'powiedz', klucz });
const gotowe = (id, audio = Uint8Array.of(7, 8)) => ({ typ: 'gotowe', id, audio });
const zakoncz = (id) => ({ typ: 'koniec', id });

test('napis czeka na faktyczny start i znika przed kolejną wypowiedzią', () => {
  const { przyjmij: p } = glos(katalog);
  assert.deepEqual(p(powiedz('teraz')), [{ typ: 'przygotuj', id: 1, klucz: 'teraz', tekst: 'Zaczynamy.' }]);
  assert.deepEqual(p({ typ: 'start', id: 1 }), []);
  assert.deepEqual(p(zakoncz(1)), []);
  assert.equal(p(gotowe(1))[0].typ, 'odtworz');
  assert.deepEqual(p(gotowe(1)), []);
  assert.deepEqual(p({ typ: 'start', id: 1 }), [{ typ: 'napis', tekst: 'Zaczynamy.' }]);
  assert.deepEqual(p({ typ: 'start', id: 1 }), []);
  p(powiedz('zmiana'));
  const koniec = p(zakoncz(1));
  assert.deepEqual(koniec[0], { typ: 'napis', tekst: '' });
  assert.equal(koniec[1].klucz, 'zmiana');
});

test('pilny komunikat przerywa mowę i usuwa czekające wskazówki', () => {
  const { przyjmij: p, stan } = glos(katalog);
  p(powiedz('teraz'));
  p(gotowe(1));
  p({ typ: 'start', id: 1 });
  p(powiedz('widok'));
  p(powiedz('zmiana'));
  assert.deepEqual(p(powiedz('stop')), [
    { typ: 'anuluj', id: 1 }, { typ: 'napis', tekst: '' },
    { typ: 'przygotuj', id: 2, klucz: 'stop', tekst: 'Przerywamy.' },
  ]);
  assert.equal(stan().oczekuje, 0);
  assert.deepEqual(p(zakoncz(1)), []);
  assert.equal(stan().aktywna, 'stop');
});

test('stare przygotowanie i spóźniony błąd nie dotykają nowego odtworzenia', () => {
  const { przyjmij: p, stan } = glos(katalog);
  p(powiedz('witaj'));
  assert.equal(p(powiedz('widok'))[0].typ, 'anuluj');
  assert.deepEqual(p(gotowe(1)), []);
  assert.equal(stan().wpisy, 0);
  p(gotowe(2));
  p({ typ: 'blad', id: 1 });
  assert.equal(stan().aktywna, 'widok');
});

test('użytkownik przerywa, a po zamknięciu nic nie pozostaje', () => {
  const { przyjmij: p, stan } = glos(katalog);
  p(powiedz('teraz'));
  p(powiedz('witaj'));
  p(gotowe(1));
  p({ typ: 'start', id: 1 });
  assert.deepEqual(p({ typ: 'przerwij' }), [{ typ: 'anuluj', id: 1 }, { typ: 'napis', tekst: '' }]);
  assert.equal(stan().oczekuje, 0);
  assert.equal(p(powiedz('teraz'))[0].typ, 'odtworz');
  assert.deepEqual(p({ typ: 'zamknij' }), [{ typ: 'anuluj', id: 2 }]);
  assert.deepEqual(p(powiedz('teraz')), []);
  assert.deepEqual(stan(), { zamkniety: true, zajete: 0, wpisy: 0, oczekuje: 0, aktywna: null, faza: null });
});

test('powtórki, limit i kolejność oczekujących', () => {
  const { przyjmij: p, stan } = glos(katalog, { kolejka: 3 });
  p(powiedz('teraz'));
  for (const nazwa of ['teraz', 'witaj', 'witaj', 'zegnaj', 'widok', 'zmiana']) {
    assert.deepEqual(p(powiedz(nazwa)), []);
  }
  assert.equal(stan().oczekuje, 3);
  assert.equal(p(gotowe(1, new Uint8Array()))[0].klucz, 'zmiana');
  assert.equal(p({ typ: 'blad', id: 2 })[0].klucz, 'widok');
  assert.equal(p({ typ: 'blad', id: 3 })[0].klucz, 'witaj');
  assert.deepEqual(p({ typ: 'blad', id: 4 }), []);
});

test('bufor izoluje bajty, odświeża kolejność i usuwa najdawniej używane', () => {
  const { przyjmij: p, stan } = glos(katalog, { wpisy: 2, bajty: 10 });
  const a = gotowe(1);
  p(powiedz('witaj'));
  p(a);
  a.audio[0] = 9;
  p(zakoncz(1));
  p(powiedz('zegnaj'));
  p(gotowe(2));
  p(zakoncz(2));
  const trafienie = p(powiedz('witaj'))[0];
  assert.equal(trafienie.audio[0], 7);
  trafienie.audio[0] = 1;
  p(zakoncz(3));
  p(powiedz('teraz'));
  p(gotowe(4));
  p(zakoncz(4));
  assert.equal(stan().zajete, 4);
  assert.equal(p(powiedz('witaj'))[0].audio[0], 7);
  p(zakoncz(5));
  assert.equal(p(powiedz('zegnaj'))[0].typ, 'przygotuj');
});

test('limit bajtów działa niezależnie od limitu wpisów', () => {
  const { przyjmij: p, stan } = glos(katalog, { bajty: 3 });
  for (const [i, k] of ['witaj', 'teraz', 'widok'].entries()) {
    p(powiedz(k));
    p(gotowe(i + 1, new Uint8Array(i === 2 ? 4 : 2)));
    p(zakoncz(i + 1));
  }
  assert.equal(stan().zajete, 2);
  assert.equal(stan().wpisy, 1);
  assert.equal(p(powiedz('teraz'))[0].typ, 'odtworz');
});

test('wyłącznie zatwierdzone wpisy i dodatnie limity', () => {
  assert.throws(() => glos(katalog, { bajty: 0 }));
  assert.throws(() => glos({ zly: { rodzaj: 'inne', tekst: 'Nie.' } }));
  assert.throws(() => glos(katalog).przyjmij(powiedz('constructor')));
});
