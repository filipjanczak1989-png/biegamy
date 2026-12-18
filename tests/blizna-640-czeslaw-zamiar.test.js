const test = require('node:test');
const assert = require('node:assert/strict');

let rozpoznaj;
test.before(async () => {
  await import('../js/czeslaw-zamiar.mjs');
  await import('../js/cwiczenia-nazwy.mjs');
  const kontekst = {
    osoby: Object.freeze(['Kevin', 'Kasia']),
    programy: Object.freeze({ ...globalThis.BM_CWICZENIA_NAZWY.programy }),
  };
  rozpoznaj = (tekst, dane = kontekst) =>
    globalThis.BM_CZESLAW_ZAMIAR.rozpoznajZamiar(tekst, dane);
});

function sprawdz(oczekiwane, przyklady) {
  for (const tekst of przyklady) {
    test(String(tekst), () => assert.deepEqual(rozpoznaj(tekst), oczekiwane));
  }
}

sprawdz({ rodzaj: 'analiza', osoba: 'Kevin', pewnosc: 1 }, [
  'Przeanalizuj trening Kevina', 'Jak poszedł Kevinowi trening?',
  'Przeanalizuj trening z Kevinem', 'Oceń ostatni bieg Kevina',
  'Pokaż analizę treningu Kevina', 'Jak poszedł trening Kevina?',
  'analiza biegu Kevina', 'CZESŁAWIE, przeanalizuj trening KEVINA!',
]);
sprawdz({ rodzaj: 'analiza', osoba: 'Kasia', pewnosc: 1 }, [
  'Przeanalizuj trening Kasi', 'Przeanalizuj Kasię', 'Jak poszedł Kasi trening',
  'Oceń bieg Kasi', 'Przeanalizuj trening z Kasią', 'Jak wypadł trening Kasi?',
]);
sprawdz({ rodzaj: 'analiza', osoba: 'ja', pewnosc: 1 }, [
  'jak poszedł mój ostatni trening', 'Oceń mój bieg', 'Jak wypadł mój trening?',
  'jak wygladal moj ostatni bieg', 'przeanalizuj mój trening',
  'Przeanalizuj ostatni trening', 'Proszę, oceń mój ostatni trening!',
  'Czy możesz przeanalizować mój trening?', 'pokaż analizę treningu',
]);
for (const [program, przyklady] of Object.entries({
  core: ['zróbmy core', '  CORE ', 'Włącz core dla biegacza', 'trening core', 'Czesław, zróbmy core!'],
  nogi: ['trening nóg', 'zróbmy trening nóg', 'siła nóg', 'trening na nogi', 'pocwiczmy nogi'],
  rozgrzewka: ['rozgrzewka', 'zróbmy rozgrzewkę', 'rozgrzejmy się', 'rozgrzewka biegacza'],
  gora: ['góra ciała', 'trening góry ciała'],
  stabilizacja: ['stabilizacja', 'zróbmy stabilizację'],
  pelny: ['pełny zestaw', 'zacznijmy pełny zestaw'],
})) {
  sprawdz({ rodzaj: 'trening', program, pewnosc: 1 }, przyklady);
}
sprawdz({ rodzaj: 'oddech', pewnosc: 1 }, [
  'poćwiczmy oddech', 'pooddychajmy', 'oddech', 'ćwiczenia oddechowe', 'włącz oddychanie',
]);
sprawdz({ rodzaj: 'oddech', technika: '478', pewnosc: 1 }, [
  'oddech 4-7-8', '4 7 8', 'włącz oddech 478', '4-7-8', 'oddech cztery siedem osiem',
]);
sprawdz({ rodzaj: 'oddech', technika: 'box', pewnosc: 1 }, [
  'Oddech Box', 'box breathing', 'oddech kwadratowy', 'oddech pudełkowy', 'włącz box',
]);
sprawdz({ rodzaj: 'rozmowa', pewnosc: 0 }, [
  'nie chcę trenować', 'Kevin mówił, że pobiega', 'Kevin', 'Kasia biega',
  'Kevin mówił, że przeanalizuj trening Kevina', 'Nie przeanalizuj treningu Kasi',
  'Nie róbmy core', 'oddech bez ćwiczeń', 'Czy rozgrzewka pomaga?',
  'jak się robi core', 'po co mi trening nóg', 'zróbmy core i nogi',
  'Przeanalizuj trening kogoś', 'Oceń mój trening Kasi', 'Przeanalizuj trening Kasi i Kevina',
  'jutro zróbmy core', 'rozgrzewka była dobra', 'co to oddech 4-7-8',
  'oddech 4-8-7', 'oddech mocy', 'Wim Hof', 'Oddech Wima Hofa', 'wim',
  'oddech Wim-Hof', 'Wim Hof i box', 'oddech wim', 'oddech 4-7-8 lub box',
  'mam problem z oddechem', 'coreografia', 'trening', 'może', '', null, 123,
]);

test('powtórzone imię zwraca obie pozycje z listy', () => {
  assert.deepEqual(rozpoznaj('Przeanalizuj trening Kasi', { osoby: ['Kasia', 'Kevin', 'Kasia'] }), {
    rodzaj: 'dopytaj', osoby: ['Kasia', 'Kasia'], indeksy: [0, 2], pewnosc: 0,
  });
});

test('id z katalogu, również przy niestandardowym kluczu', () => {
  assert.equal(rozpoznaj('zróbmy core', { programy: { A: 'Core dla biegacza' } }).program, 'A');
  assert.equal(rozpoznaj('trening nóg', { programy: { B: 'Siła nóg' } }).program, 'B');
  assert.equal(rozpoznaj('włącz mobilność', { programy: { C: 'Mobilność' } }).program, 'C');
});

test('brak programu lub dwie możliwości nie uruchamiają treningu', () => {
  assert.equal(rozpoznaj('core', {}).rodzaj, 'rozmowa');
  assert.equal(rozpoznaj('core', { programy: { A: 'Core', B: 'Core' } }).rodzaj, 'rozmowa');
});

test('zakaz wygrywa nawet z dopasowaniem katalogu', () => {
  for (const nazwa of ['Oddech mocy', 'Wim Hof', 'Wima Hofa', 'WIM']) {
    assert.equal(rozpoznaj(nazwa, { programy: { A: nazwa } }).rodzaj, 'rozmowa');
  }
});

test('negacja blokuje też dosłowną nazwę programu', () => {
  const dane = { programy: { A: 'Nie chcę trenować' } };
  assert.deepEqual(rozpoznaj('nie chcę trenować', dane), { rodzaj: 'rozmowa', pewnosc: 0 });
});

test('nie uruchamia analizy na podstawie cytowanej prośby', () => {
  assert.equal(rozpoznaj('Kevin mówił, że jak poszedł mój ostatni trening').rodzaj, 'rozmowa');
});
