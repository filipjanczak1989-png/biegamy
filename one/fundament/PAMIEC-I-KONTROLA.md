# Pamięć i kontrola odpowiedzi

> Stan z dostawy `64568fb8`. Co zmieniło się przy włączeniu do wspólnego wydania: [PO-INTEGRACJI.md](PO-INTEGRACJI.md).

## Co Wiesław o mnie wie?

Własne okno zawodnika → Styl i humor albo Co Wiesław pamięta. Nagłówek przedstawia sposób zwracania się, stały tryb i humor. Domyślne wartości są oznaczone. Niżej można edytować i usuwać pojedyncze preferencje, potwierdzać starsze wpisy oraz usunąć wszystkie. Osobno można wyczyścić rozmowę. Sekcja profilu pokazuje dostępny cel i start, a sekcja zgód rozróżnia pomiary i posiłki. Czasowy styl rozmowy może odbiegać od ustawień stałych.

| Dane | Skąd pochodzą i jak długo służą |
|---|---|
| Pytanie i projekcje | Bieżące wywołanie. Diagnostyka jest przypisana do wyniku w WeakMap i nie tworzy dziennika. |
| Kontekst | Pamięć procesu, do 30 minut ciszy. Kody tematu i pojęcia, poprzedni temat, nazwy źródeł, dzień i roboczy wariant. Po powrocie do tematu odczyt danych następuje ponownie. |
| Historia | Dotychczasowe 30 dni i limit 200 wpisów. Rozmowa o podopiecznym nie jest historią zespołu. Użycie danych zdrowotnych w wypowiedzi wyłącza zapis pary przez flagę zdrowie. Samo sprawdzenie dostępności, bez podania tych danych, nie usuwa zwykłej odpowiedzi z historii. Źródła zdrowotne pomijamy w pamięci nawiązań. |
| Preferencje | Tylko własne zatwierdzone ustawienia. Po pół roku wymagają ponownego potwierdzenia. Rozmowa o stylu w prywatnym czacie może ustawić styl chwilowy. |
| Cele | Bieżący odczyt celu, planu i startów. Preferencja tekstowa o celu nie zastępuje wartości w One. |
| Fakty | Obliczenia z bieżących, dozwolonych źródeł. Brak danych, cofnięcie zgody i nieobecny trening nie upoważniają do odtwarzania danych z historii. |

Nie dodano tabel ani nie wydłużono retencji. Mechanizm rozpoznawania ryzykownych zdań w języku naturalnym ma ograniczenia. Dzisiejsze wykrywanie objawów nie stanowi gwarancji wykrycia każdej informacji w dowolnej prozie. Przed dostępem do rzeczywistych danych potrzebna jest osobna walidacja ochrony tekstu swobodnego.

## Jak odrzucamy niepotwierdzone twierdzenia

Kontekst żądania wybiera rodzaj wyniku i pobiera dane przez daj. Fakt ma dokładnie cztery pola. Przykład dla środowego hasła „Pokaż mi ostatnią aktywność biegową” z danych laboratorium

```json
{"id":"ostatni","dzien":"2026-12-21","wartosc":7000,"jednostka":"m"}
```

Własny serwer ustala id. Słownik definicji wiąże go z projekcją źródła, jednostką i etykietą. Walidator odrzuca m.in. odpowiedź 67000 m, nazwę jednostki km zamiast m, inną datę, wskazanie planu w miejsce wykonania, dodatkowy komentarz, a także dowolne pole deklarujące wykonanie. Zmiana dystansu w planie podlega ponadto wersjonowaniu po stronie operacji One. Dla braku wpisu lub braku dostępu nie powstaje potwierdzony fakt. Dla tego samego dnia z więcej niż jedną jednostką projekcja planu nie zgaduje, którą wybrać. Wynik w kilometrach formatuje lokalny renderer.

W czacie deterministycznym ten sam fakt służy do zbudowania wypowiedzi, więc sprawdzenie samo w sobie nie jest niezależnym przeliczeniem źródła. W symulacji kandydat pochodzi osobno z adaptera. Integrator musi przekazywać do sprawdz jako pierwszy argument wyłącznie projekcję serwera. Nie wolno przyjąć wzorca faktu od klienta. Wiadomości robocze nie mogą poświadczać wykonania, o wyniku zapisu informuje tylko istniejący serwer po zatwierdzeniu.

Granica kontroli jest celowa. Nie analizujemy semantycznie każdego zdania starszego silnika. Przy starszych odpowiedziach panel podaje „Reguły One · bez kontroli pełnej treści”. Kontrola formatu, cytowanie publicznego artykułu i zgodność pojedynczego faktu to trzy różne właściwości. Zgodność faktu nie rozwiąże błędnego wyboru intencji ani nie dowodzi poprawności całej bazy źródłowej.

## Interfejs laboratoryjny

symulacja(tryb, awaria).pytaj(kontekst, id) rozdziela dostęp od propozycji wyniku. Tryby reguly, lokalny, serwer, zewnetrzny i offline to warianty bez sieci. Pozytywna próba zwraca projekcję. Usterki siec, niedostepny, opoznienie, odpowiedz, budzet, uprawnienia i narzedzie pokrywają awarie łączności, usługi, czasu i wiarygodności. Limit 20 ms i 45 ms sztucznej zwłoki są parametrami testu. Przy odrzuceniu odpowiedzi dostępny fakt renderują reguły. Brak uprawnień lub wadliwy odczyt kończy się odmową. Do adaptera nie przekazujemy sesji, dostępu do daj, pełnego pytania ani danych kontaktowych.
