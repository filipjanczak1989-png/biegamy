/* Zgody na przekazanie danych o zdrowiu do zewnętrznych modeli AI (blizna 645). Jedno miejsce: numer zgody w tabeli zgody i wersje tekstu, które się liczą.

   LISTA WERSJI JEST PUSTA. Teksty zgód czekają na prawnika i decyzję Filipa (docs/prywatnosc-ai-2026-12-24.md). Pusta lista znaczy: nikt nie ma tej zgody,
   więc dane o zdrowiu nie wychodzą. Włączenie = dopisanie zatwierdzonej wersji tutaj i karta, która ją zapisuje przez zgody_wyraz.
   Karta „Analiza Czesława” (wersja analiza-czeslawa-1, numery 1 i 2) mówi tylko o analizie Czesława i tu nie wystarcza.
   Numery 3-7 zostawiła migracja 20261280 paczkom 627a/b/c: przed włączeniem potwierdzić, że 6 i 7 są wolne. */
export const ZGODY_AI = Object.freeze({
  trener: Object.freeze({ nr: 6, wersje: Object.freeze([]) }),    // raporty, brief i plany, które robi trener
  zdjecia: Object.freeze({ nr: 7, wersje: Object.freeze([]) }),   // zrzut treningu, zdjęcie albo opis posiłku: to, co osoba wysyła sama
});
