// Osobny port dla każdego producenta. Numer sesji pochodzi z chwili podłączenia
// portu, a źródło z domknięcia. Ładunek nie może wybrać swoich uprawnień.
const liczba = (x) => Number.isSafeInteger(x) && x > 0;
const strony = new Set(['lewa', 'prawa', null]);
const fazy = new Set(['kalibracja', 'czekaj', 'gora', 'zejscie', 'dol']);
const przyciski = new Set(['start', 'przysiad', 'kamera', 'recznie', 'dodaj', 'pauza',
  'wznow', 'stop', 'powrot', 'bol', 'przerwij']);
const pola = (e, ...klucze) => {
  const wszystkie = ['sesja', 'nr', 'typ', ...klucze];
  return Reflect.ownKeys(e).length === wszystkie.length && wszystkie.every((k) =>
    Object.prototype.propertyIsEnumerable.call(e, k) &&
    Object.hasOwn(Object.getOwnPropertyDescriptor(e, k) ?? {}, 'value'));
};

export function bramka(sesja, odbierz, odrzuc) {
  if (!liczba(sesja)) throw new RangeError('Nieprawidłowa sesja.');
  const porty = {};
  let zamknieta = false;
  function zgodne(z, e) {
    if (z === 'panel') return pola(e) && przyciski.has(e.typ);
    if (z === 'system') return pola(e) && ['ukrycie', 'koniecKamery'].includes(e.typ);
    if (z === 'audio') {
      return pola(e, 'id', 'generacja') && liczba(e.id) && liczba(e.generacja) &&
        ['start', 'koniec', 'awaria', 'blad'].includes(e.typ);
    }
    if (z !== 'vision' || !pola(e, 'faza', 'jakosc', 'strona', 'licznik')) return false;
    if (!Number.isInteger(e.jakosc) || e.jakosc < 0 || e.jakosc > 100 ||
        !strony.has(e.strona) || !Number.isSafeInteger(e.licznik) || e.licznik < 0) return false;
    if (e.typ === 'utrata') return e.faza === 'brak' && e.strona === null;
    // Minimum pięć punktów przysiadu w Vision, nos i jeden pełny bok.
    if (e.jakosc < 29 || !fazy.has(e.faza)) return false;
    return e.typ === 'sylwetka' || (e.typ === 'powtorzenie' && e.faza === 'gora');
  }
  for (const z of ['panel', 'system', 'vision', 'audio']) {
    let ostatni = 0;
    porty[z] = (e) => {
      if (zamknieta) return false;
      if (!e || Object.getPrototypeOf(e) !== Object.prototype || !zgodne(z, e) ||
          e.sesja !== sesja || !liczba(e.nr) || e.nr <= ostatni) {
        odrzuc();
        return false;
      }
      ostatni = e.nr;
      const przyjeto = odbierz(z, Object.freeze({ ...e }));
      if (!przyjeto) odrzuc();
      return przyjeto;
    };
  }
  return Object.freeze({ ...porty, zamknij() { zamknieta = true; } });
}

export function nadajnik(sesja, port) {
  let nr = 0;
  return (dane) => port({ ...dane, sesja, nr: ++nr });
}
