// Jedyna lista wypowiedzi i dozwolonych źródeł. Model może wskazać wyłącznie
// publiczne zdanie rozmowy. Surowa odpowiedź nigdy nie trafia do napisów ani głosu.
const kwestie = {
  witaj: ['rozmowa', 'Cześć! Zaczynamy?'],
  razem: ['rozmowa', 'Jestem tutaj. Słucham.'],
  rozgrzewka: ['etap', 'Zaczynamy rozgrzewkę.'],
  odcinek: ['etap', 'Teraz szybszy odcinek.'],
  odpoczynek: ['etap', 'Czas na odpoczynek.'],
  schlodzenie: ['etap', 'Pora na schłodzenie.'],
  pauza: ['etap', 'Pauza.'],
  wznow: ['etap', 'Wracamy do treningu.'],
  meta: ['etap', 'Koniec. Dobra robota!'],
  bol: ['alarm', 'Jak coś boli, przerywamy i mówimy trenerowi.'],
  box: ['rozmowa', 'Wybrano oddech pudełkowy.'],
  '478': ['rozmowa', 'Wybrano rytm cztery, siedem, osiem.'],
  analiza: ['rozmowa', 'To podsumowanie symulacji.'],
};

export const katalog = Object.freeze(Object.fromEntries(
  Object.entries(kwestie).map(([k, [rodzaj, tekst]]) => [k, Object.freeze({ rodzaj, tekst })]),
));

const panel = new Map([
  ['zamknij', 0], ['stop', 1], ['bol', 2], ['przerwij', 3],
  ['pauza', 4], ['wznow', 4], ['trening', 5], ['rozmowa', 5],
  ['oddech', 5], ['analiza', 5], ['pytanie', 7],
]);
const techniki = new Set(['478', 'box']);
const etapy = new Set(['rozgrzewka', 'odcinek', 'odpoczynek', 'schlodzenie']);
const numery = (x) => Number.isSafeInteger(x) && x > 0;
const tylko = (e, ...pola) => Object.keys(e).every((k) => k === 'typ' || pola.includes(k));

// Źródło ustala adapter, poza treścią zdarzenia. Brak reguły oznacza odmowę.
// Liczba jest priorytetem kolejki. Zero to najwyższy priorytet.
export function priorytet(zrodlo, e) {
  if (!e || typeof e !== 'object' || typeof e.typ !== 'string') return null;
  if (zrodlo === 'panel' && panel.has(e.typ)) {
    if (e.typ === 'oddech') {
      if (!tylko(e, 'technika') || !techniki.has(e.technika)) return null;
    } else if (!tylko(e)) return null;
    return panel.get(e.typ);
  }
  if (zrodlo === 'model' && e.typ === 'odpowiedz' && tylko(e, 'klucz', 'sesja') &&
      e.klucz === 'razem' && numery(e.sesja)) return 8;
  if (zrodlo === 'zegar' && e.typ === 'tik' && tylko(e, 'sesja') && numery(e.sesja)) return 6;
  if (zrodlo === 'audio' && ['start', 'koniec', 'blad', 'awaria'].includes(e.typ) &&
      tylko(e, 'sesja', 'id') && numery(e.sesja) && numery(e.id)) return 5;
  return null;
}

export function dozwolone(zrodlo, e, s) {
  if (priorytet(zrodlo, e) === null || s.zamkniety) return false;
  if (zrodlo !== 'panel' && e.sesja !== s.sesja) return false;
  if (zrodlo === 'audio') return e.id === s.id;
  if (['stop', 'zamknij', 'przerwij'].includes(e.typ)) return true;
  if (s.tryb === 'alarm') return false;
  if (e.typ === 'bol') return true;
  if (e.typ === 'pauza' || e.typ === 'tik') return s.tryb === 'trening' && !s.pauza;
  if (e.typ === 'wznow') return s.tryb === 'trening' && s.pauza;
  if (e.typ === 'odpowiedz' || e.typ === 'pytanie') return s.tryb === 'rozmowa';
  if (s.tryb === 'trening') return false;
  if (e.typ === 'analiza') return s.ukonczony;
  return ['oddech', 'rozmowa', 'trening'].includes(e.typ);
}

// Weryfikacja kontekstu również na wyjściu, po ewentualnym oczekiwaniu w kolejce.
export function wypowiedz(klucz, s) {
  if (s.zamkniety || typeof klucz !== 'string' || !Object.hasOwn(katalog, klucz)) return null;
  const zgodna =
    (s.tryb === 'alarm' && klucz === 'bol') ||
    (s.tryb === 'rozmowa' && ['witaj', 'razem'].includes(klucz)) ||
    (s.tryb === 'oddech' && techniki.has(klucz) && s.technika === klucz) ||
    (s.tryb === 'analiza' && klucz === 'analiza' && s.ukonczony) ||
    (s.tryb === 'wynik' && klucz === 'meta' && s.ukonczony) ||
    (s.tryb === 'trening' && (s.pauza ? klucz === 'pauza' :
      klucz === 'wznow' || (etapy.has(klucz) && klucz === s.etap)));
  return zgodna ? katalog[klucz].tekst : null;
}
