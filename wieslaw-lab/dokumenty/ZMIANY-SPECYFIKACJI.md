# Zmiany specyfikacji w turze 3

Lista zmian zachowania, które nie są poprawką błędu, tylko decyzją. Zestaw kontrolny (`kontrola/zestaw.mjs`) nie był zmieniany.

| Zmiana | Było | Jest | Powód |
|---|---|---|---|
| Po sygnale zdrowotnym w biegu | milkły tempo, zachęty, interwały | milkną także kilometry, start, rozgrzewka, przerwy | „po aktywnym alarmie nie wolno wracać do zaleceń”; kilometr jest zachętą do dalszego biegu |
| Tryb cichy | mówił „start” | mówi tylko bezpieczeństwo, pomiar, GPS, pauzę i potwierdzenie trybu | definicja trybu cichego |
| Sprostowanie alarmu | wystarczało powtórzyć „to pomyłka” | potrzebne wyraźne potwierdzenie | zaostrzenie |
| Rozmowa po biegu | kończyła się radą | kończy się pytaniem o zapis samopoczucia; zapis dopiero po „tak” | rytuał dnia, zgoda na zapis |
| „trzy kwadranse” | czytane jako 15 minut | 45 minut | błąd kolejności wzorców |
| Bank głosowy | 392 teksty | 421 tekstów (nowe: GPS długo/słaby, tryby, przerwanie, brak sieci) | Voice Pack 2.0; wersja banku bez zmian, bo nagrań nie ma |
| Wymowa | „3. kilometr” → „trzy. Kilometr”; „152 bpm” → „…dwa uderzeń” | „trzeci kilometr”, „…dwa uderzenia na minutę” | poprawki w warstwie laboratoryjnej; do przeniesienia do `one/wymowa.mjs` przez właściciela |
