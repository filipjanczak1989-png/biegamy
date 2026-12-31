# Ostatnia potwierdzona wersja biegu

Wersję ustalamy oddzielnie dla źródła, dziennika, eksportu i odbiorcy. Nowszy lokalny szkic nie zastępuje potwierdzenia zapisu serwerowego. Ta tabela wyznacza punkty kontroli końcowego AFTER. Zapis sensora i urządzenia fizyczne pozostają do odbioru.

| Etap | Gdzie szukać ostatniego potwierdzenia | Czego oczekiwać po przerwaniu |
|---|---|---|
| Start | Native Run w prywatnym dzienniku sesji lub lokalna aktywność zegarka. W One tylko plan | Odzyskaj to samo ID i właściciela. Bez potwierdzonego startu nie obiecywać nagrywania |
| Pauza | Ostatnia trwała sekwencja natywna lub potwierdzony stan zegarka | Pauza oddzielna od zaniku GPS. Bez dodawania dystansu |
| Wznowienie | Zdarzenie po pauzie z monotonicznym czasem i UTC | Zachować lukę, nie interpolować brakującego biegu |
| Zakończenie | Lokalnie zamknięta sesja. W FIT oryginalny plik i podsumowanie, w Intervals aktywność źródłowa | Zachować oryginał do uzgodnienia wersji i właściciela |
| Lokalny zapis ręczny i PWA | Ostatni pomyślnie zaszyfrowany szkic konta i organizacji na dopuszczonym urządzeniu. Plik FIT pozostaje odrębny | Przy braku miejsca wskazać poprzedni zapis. Po odwołaniu zgody nie ujawniać kopii. Szkic nie potwierdza wpisu |
| Wysyłka | Do odpowiedzi właścicielem potwierdzenia pozostaje źródło. Native Run wysyła podsumowanie bez trasy. FIT wymaga podglądu i decyzji | Przed wysłaniem oczekiwanie. Po zerwaniu po wysłaniu niepewność. Nie zmieniaj klucza operacji |
| Potwierdzenie | Transakcja One oraz odczyt tego samego ID i wartości. Przy eksporcie planu odrębnie odczyt właściwego wpisu Intervals | Brak wpisu po 200 wymaga ponownego odczytu. Nie wolno potwierdzić zapisu z samego statusu transportu |
| Drugie urządzenie | Nowe logowanie właściciela, porównanie ID, wersji, czasów i metrów z One | Nie używać cache poprzedniego profilu. Odmowa lub 401 pozostawia stan nieuzgodniony |
| Korekta | Rewizja One z korektą i pochodzeniem. Oryginał na urządzeniu może być inny | W konflikcie pokazać obie wartości. Przesunięcie godziny nie jest samoistnym dowodem nowego treningu |
| Ponowienie | Ponowny odczyt istniejącej rewizji, odpowiedź idempotentna lub 409 z weryfikacją stanu | Nigdy nie zastępować świadomej korekty starszym importem |
| Usunięcie | Stan wycofania w One lub potwierdzony stan w źródle. To dwie operacje | Stara retransmisja nie wskrzesza. Nie usuwać obcego wpisu. Zniknięcie w Intervals nie upoważnia do usunięcia dziennika |
| Eksport | CSV odczytany z konkretnej rewizji. Plan ma dodatkowe etapy One, Intervals, producent, zegarek | CSV nie jest kopią całej historii. Wysłanie planu nie potwierdza wykonania ani odbioru urządzenia |
| Przywrócenie | Ostatni spójny punkt kopii, następnie odczyt na świeżej instancji, porównanie z nowszymi potwierdzeniami | Wznów dopiero po uzgodnieniu niepewnych operacji. Po cofnięciu zgody nie przywracaj uprawnień ze starej kopii |
| Pomocnik | Tylko autoryzowany odczyt aktualnej wersji z One. Odpowiedź, historia i lektor nie są poświadczeniem transakcji | Po zmianie konta, STOP lub wybudzeniu unieważnij starą turę. Nie powtarzaj zapisu na podstawie tekstu rozmowy |

**Ślad wykonany w XI**. W [journey.log](logs/journey.log) odpowiedź celowo pominięto. Druga sesja widzi wersję 1 i 10000 m. Obce konto ma zero. Wersja 2 ma 9901 m mimo powtórki. Eksporter danych CSV widzi 9,901 km. Wersja 3 ma zero aktywnych po wycofaniu i ponowieniu. Wersja 4 odzyskuje 9901 m. Kopia po zamknięciu serwera, odczytana w nowym katalogu, zawiera jeden taki bieg. Użyto odpowiednika telefonu przez lokalne HTTP i kopii testowego katalogu SQLite wraz ze świadkiem. To nie test fizycznej rejestracji, odtwarzania kopii z hasłem ani całkowitej utraty dysku.
