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

## Tura 4

| Obszar | Było | Jest | Powód |
|---|---|---|---|
| Wiedza ogólna bez sieci | zawsze „nie odpowiem teraz rzetelnie” | bez zmian domyślnie; opcja `wiedzaOffline` dodaje około 40 sprawdzonych faktów | testy tury 2 wymagają uczciwej odmowy, więc zmiana jest opcją do decyzji integratora |
| Słowa o fikcji | tylko formy podstawowe („książka”) | także odmienione („w książce”, „bohaterka”) | zdanie o powieści podnosiło alarm; dotyczy wyłącznie rozpoznania cytatu |
| Dziennik alarmu | wpis znikał po zapisie do magazynu | wpis aktywnego alarmu zostaje do zamknięcia | magazyn cofnięty do starej kopii gubił blokadę; zaostrzenie |
| „mdleje” bez ogonka | zawsze alarm | alarm, gdy zdanie jest krótkie albo mówi o mnie; narracja w trzeciej osobie bez alarmu | „bohaterka mdleje” to nie zgłoszenie; „mdleję” z ogonkiem zawsze alarm |
| Polecenia aktywności | `skroc`, `zakoncz`, `marsz` | dodatkowo `pauza` (niepewne) i `wznow` | możliwe polecenie zatrzymania po rozpoznaniu mowy |
| Prośba o trening z życzeniem i samopoczuciem | dopytanie o samopoczucie | od razu propozycja | „zaproponuj lekki trening, czuję się dobrze” zawiera obie odpowiedzi |
| Odpowiedź o sumie kilometrów | tylko tekst zaokrąglony do 0,1 km | dodatkowo pole `dane.metry` z dokładną wartością | odbiorca nie powinien czytać liczb z tekstu |
