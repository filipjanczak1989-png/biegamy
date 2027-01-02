# 1.5.0 (sekwencja 30): prywatny serwer, Dostawa A

Następca 1.4.12. Pierwsze wydanie, które działa na serwerze pod jednym prywatnym adresem HTTPS i otwiera się ikoną na telefonie. Budowa danych taka sama jak w 1.4.11, powrót kodu jest możliwy w obie strony.

## Co weszło i od kogo

| Co | Źródło | Co zmieniłem przy włączaniu |
|---|---|---|
| Tryb zawodów: plik, mapa, analiza i powtórka bez serwera, zapis po zawodach | Wicedyrektor, `wicedyrektor/m3-arm64` `4ea4f9fa8c3a201d6b70e28d80210d0bf359fd05`, trzy pliki produktu i test | podgląd zamykał się po pięciu minutach bez serwera, a po schowaniu telefonu od razu. Teraz zostaje 12 godzin, tylko na własnym urządzeniu zawodnika |
| Brama prywatnego serwera | Wicedyrektor, `wicedyrektor/one-oracle` `8b132d237a3f294e7a7b5d1f63c90c7e2a3e3735` | część One (`prywatne/serwer.mjs`), a nie dopisek do gotowej paczki. Otwarta karta nie wstrzymuje już aktualizacji: długie czekanie na zmianę dostępu było liczone jako praca |
| Podpisany kanał, kopia, próba na kopii, powrót | ten sam, `host/live.py` | odrzucone wydanie nie wraca co minutę i nie blokuje następnych, powrót nie wpada w limit startów systemd, zostaje pięć kopii |
| Kalendarz i ochrona zawodów | `wicedyrektor/m3-arm64`, `zawody/guard.py` | pilnuje usługi zamiast kontenera, aktualizacja patrzy pół godziny naprzód |
| Wiesław tekstowy | okno: Wicedyrektor, liczby: Cloud II, rozumienie pytań: moduły Cloud III obecne w One | włącznik w ustawieniach, domyślnie wyłączony, droga do „Pomoc i bezpieczeństwo”, osobna odpowiedź w kryzysie |

Laboratorium M3 (QEMU, kontener, symulator wyników) zostaje na gałęzi Wicedyrektora.

## Co naprawiłem po drodze

- **Aktualizacja i zamknięcie aplikacji wylogowywały.** Na serwerze logowanie przeżywa restart. „Nie wylogowuj mnie na tym urządzeniu” działa 30 dni od ostatniego użycia.
- **Pół godziny w kieszeni kasowało zapamiętane logowanie.** Zadanie w tle brało wygasłą sesję za wylogowanie. Dotyczyło też „Zapamiętaj mnie” w pozostałych trybach.
- **Restart serwera zabierał otwarty formularz.** One odnawia teraz sesję po cichu, na tym samym ekranie, jeśli to nadal ta sama osoba w tej samej roli.
- **Zgubiona odpowiedź w słabym zasięgu wylogowywała.** Stary żeton działa, dopóki nikt nie użył następnego.

## Wiesław: co jest, a czego nie ma

Pełna rozmowa Cloud III (`claude-cloud/your-running-companion` `484fec870f8ee53ebd1bb358fa44abf848214d5f`) nie weszła: to osobny program z otwartymi J17-01, B1 i B2. Gałąź One w tej dostawie pochodzi z 1.4.1, a jej moduły sportowe są w One w nowszej postaci. Wersja w 1.5.0 tylko czyta dziennik i plan, nie zna modelu, mikrofonu ani zdrowia.

## Ograniczenia ochrony wyników

Pomiar Wicedyrektora nie daje podstaw, żeby BiegaMy działało razem z zawodami: cel poniżej 10% spełniły 4 z 5 i 3 z 5 rund. Dlatego na czas zawodów serwer staje, a telefon analizuje plik sam.
