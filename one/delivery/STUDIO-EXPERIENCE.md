# Studio, recepcja, lustro i podcast w Centrum

Główny przycisk **BiegaMy One — URUCHOM** otwiera cały produkt w jednym oknie. Ta strona opisuje wejścia z rozwijanej sekcji „Recepcja, lustro, podcast i sprzęt”: otwierają to samo wydanie i to samo studio, tylko od razu na wybranym ekranie. Jak postawić nowe wydanie, mówi [README.md](README.md).

- **Oprowadź gościa** i **Zarządzaj stanowiskami** wchodzą na konto Filipa jako właściciela. Pokaz można prowadzić samym tekstem.
- **Podcast Studio** też jest dla właściciela. Użyj fikcyjnego scenariusza i wyjścia „Otwórz okno OBS”, a w OBS przechwytuj tylko okno publiczne. Dźwięku, synchronizacji i samego OBS nikt jeszcze nie odebrał na prawdziwym sprzęcie.
- **Wiesław Next** i **Smart Mirror** wchodzą na konto zawodnika. W lustrze wybierz „Uruchom bez kamery”, „Ustaw serię” albo „Spokojny oddech”. Next ma własne przykłady. Zapis wizyty to osobna droga w One, „Moje wizyty”.
- Gdy One już działa, te przyciski są ukryte. Wróć do otwartego okna i tam zmień kontekst: panel nie przełącza osoby, która właśnie pracuje.
- Po zamknięciu okna daj serwerowi chwilę na zakończenie. Panel odświeża stan co minutę. Nie usuwaj plików bazy ani blokady.

**Duże studio · 500 klientów** to osobna baza i osobne okno. Wejścia z tej sekcji go nie dotyczą. Role: właściciel, administrator, trenerzy klubowi, recepcja, instruktorzy, technik i księgowość wybiera się na pierwszym ekranie.

## Czego to nie sprawdza

- Diagnostyka pokazuje możliwości przeglądarki. Próba sygnału podaje zmyślone wartości po normalizacji: nie testuje pakietów BLE, Kinecta, tabletu ani sterowania World i nie włącza sprzętu.
- Robot to model stanów bez transportu i sterownika. O gest prosi operator, przy potwierdzonym połączeniu i wolnej strefie. Stop, awaria i nieznana czynność blokują model aż do osobnego resetu. Prawdziwą ochronę musi dać niezależny sterownik bezpieczeństwa.

## Historia: próby 25 grudnia na wydaniu 56d0ecc9

Pierwsze 422 wynikało z niepełnego sparse checkout. Test zmiany roli wyprzedzał gotowość nawigacji. Po poprawkach wspólny start 1/1 z trzema rolami. Pierwsze przejścia między scenariuszami kolidowały z zamykaniem SQLite. Po oczekiwaniu na zakończenie procesu 6/6 wraz z czterema wejściami. Późniejszy test gotowości Next przeszedł, a Enter do lustra przekroczył limit. Po wybraniu konkretnego przycisku w ramce ponowna próba lustra 1/1. Kontrole panelu i sprzętu 12/12, osobno moduły One 22/22. Chrome na panelu z wstrzykniętym uchwytem startu sprawdził kliknięcie, ukrycie skrótów i sześć wyników diagnostyki. Zrzuty w studio-odbior. Nie sumować różnych przebiegów. Nie uruchamiano pełnych mutacji ani sprzętu.
