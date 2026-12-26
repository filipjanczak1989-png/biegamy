# Wydajność laboratoryjna

Chromium 156.0.8078.79, 1440 × 900, loopback, trzy świeże konteksty na widok. Mediany Navigation Timing i Paint Timing w ms. Transfer obejmuje rozmiar transferSize dokumentu oraz zasobów zarejestrowanych 480 ms po gotowości fontów i wejściu do widoku. W tle działały testy regresji. Przykładowo load logowania wyniósł 220, 266 i 1659 ms. To próba diagnostyczna. Nie wyznacza czasu interaktywności, Core Web Vitals ani parametrów sieci komórkowej.

| Widok | load | FCP | Transfer KiB | Zasoby |
|---|---:|---:|---:|---:|
|Start|160|692|506|13|
|Wejście|266|360|550|16|
|Zawodnik|331|392|3723|66|
|Trener|307|348|3610|49|
|Właściciel|377|328|3573|34|

Filtr 1000 par z nazwą długości ponad 220 znaków w drzewie odłączonym od dokumentu dał 1 wynik w 11,6 ms w pojedynczej próbie. Nie obejmuje kosztu układu, zapytań i renderowania 1000 osób. Widoki aplikacji pobierają ponad 3 MiB. Przed promocją warto zmierzyć osobno największe media oraz liczbę żądań PWA na telefonie. Nie zmieniano pamięci podręcznej, reguł offline ani polityki CSP.
