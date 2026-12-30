# Macierz dowodów

Wiersz OK oznacza zaliczenie konkretnej asercji. Wiersze informacyjne CI nie oceniają dźwięku ani baterii.

|Poziom|Próba|Wynik|Plik w wyniki/ lub instrukcja|
|---|---|---|---|
| Node | convergence-bieg-z-telefonu | 12 OK | convergence-bieg-z-telefonu.log |
| Node | convergence-intervals | 23 OK | convergence-intervals.log |
| Node | m12 | 10 OK | m12.log |
| Node | odczyt | 6 OK | odczyt.log |
| Node | plik | 1 OK | plik.log |
| Node | pomiar-pliku | 5 OK | pomiar-pliku.log |
| Node | przebieg | 17 OK | przebieg.log |
| Node | sport | 37 OK | sport.log |
| Node | voice | 35 OK | voice.log |
| Node | wartosci | 5 OK | wartosci.log |
| JVM | SamokontrolaKt | 12/12 | SamokontrolaKt.log |
| JVM | SamokontrolaZapisuKt | 16/16 | SamokontrolaZapisuKt.log |
| JVM | 12/12 halt po dopisz, zachowany prefiks, jawna przerwa, UTC końca cofnięte | obserwacja | crash.log |
| JVM | Powtórne przywrócenie x5 = 1 sesja. Po wycofaniu z lokalnym znacznikiem = 0 | obserwacja | crash.log |
| JVM | Stara kopia po utracie całego katalogu: nowy | RYZYKO | crash.log |
| JVM | Po znaczniku przed delete: wycofana=true, lista=1, doKopii=true | RYZYKO | crash.log |
| JVM | 32/32 ucięte ogony, kompletny prefiks bez fałszywego zakończenia | obserwacja | crash.log |
| JVM | Postój 30 punktów, dystans 0. Zanik i powrót: [brak-sygnalu, sygnal-wrocil] | obserwacja | crash.log |
| JVM | Limit pliku 8192 B, brak sukcesu, kod 1 prefiks 37 | obserwacja | crash.log |
| JVM + One localhost | 6 przebiegów | {'wOne': 49, 'wycofanych': 17, 'bezZgody': 18, 'metry': 48935, 'zadan': 196, 'przed': 28, 'po': 36, 'zajete': 12, 'podwojnie': 14, 'uciete': 28, 'obca': 7, 'spoznione': 26, 'zabitych': 35, 'restartow': 12} | sync.json |
| Emulator CI 52664390949 | aplikacja nie prosi o internet, mikrofon ani lokalizację w tle | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | ekran aplikacji jest na wierzchu | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | ekran nie zaczyna pomiaru sam | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | przed odpowiedzią na pytanie pomiaru nie ma | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | pomiar trwa i zapisuje odczyty GPS | OK próby 25 zdarzeń | 52664390949.json |
| Emulator CI 52664390949 | rozgrzany GPS: pierwszy odczyt najwyżej 3 s po starcie | OK próby 942 ms | 52664390949.json |
| Emulator CI 52664390949 | usługa pierwszoplanowa typu lokalizacja i widoczne powiadomienie | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | ekran wygaszony, tryb samolotowy | OK próby uśpienie: Now forced in to deep idle mode | 52664390949.json |
| Emulator CI 52664390949 | trzy minuty przy wygaszonym ekranie: dziennik bez dziur ponad 5 s | OK próby najdłuższa 1320 ms | 52664390949.json |
| Emulator CI 52664390949 | trzy minuty przy wygaszonym ekranie: odczyty GPS | OK próby 145 odczytów, najdłuższa luka 1999 ms | 52664390949.json |
| Emulator CI 52664390949 | po zabiciu procesu dziennik jest cały | OK próby strata 1317 ms | 52664390949.json |
| Emulator CI 52664390949 | strata przy zabiciu procesu najwyżej 5 sekund | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | pomiar nie wraca sam | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | telefon mówi o przerwanym pomiarze (informacja, zależy od systemu) | OK próby powiadomienie jest | 52664390949.json |
| Emulator CI 52664390949 | wznowienie zapisuje przerwę jawnie | OK próby przerwa 41875 ms | 52664390949.json |
| Emulator CI 52664390949 | trening zakończony przez człowieka | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | zapis na dysku jest zaszyfrowany: ani jednego jawnego wpisu | OK próby 61 KB | 52664390949.json |
| Emulator CI 52664390949 | po zakończeniu nie ma usługi ani blokady procesora | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | wynik z dziennika jest na ekranie | OK próby  | 52664390949.json |
| Emulator CI 52664390949 | dystans zgodny z drogą między odczytami do 2% | BŁĄD 708 m wobec 724 m, szacowane 0 m | 52664390949.json |
| Emulator CI 52664390949 | czekanie na pierwszy odczyt GPS (informacja): start i wznowienie | OK próby 942 ms, 1129 ms. Od startu biegacz przebył 728 m, więc bez odczytu przepadło 20 m | 52664390949.json |
| Emulator CI 52664390949 | czas całkowity zgodny z zegarem ściennym do 2 s | OK próby 284640 ms | 52664390949.json |
| Emulator CI 52664390949 | drugi trening: nowa sesja z planem, pauzą, okrążeniem i końcem | OK próby 254 zdarzeń | 52664390949.json |
| Emulator CI 52664390949 | ruch w pauzie nie wchodzi do dystansu | OK próby 647 m wobec 680 m w czasie aktywnym, w pauzie 66 m | 52664390949.json |
| Emulator CI 52664390949 | drugi trening: dystans zgodny z drogą między odczytami do 2% | OK próby 647 m wobec 651 m | 52664390949.json |
| Emulator CI 52664390949 | drugi trening: gdzie giną metry (informacja) | OK próby na brzegach bez odczytu 29 m, w silniku 4 m. Odczytów 48 i 127, stojących w miejscu 4, podwójnych kroków 48, szum 0.63 m, pos | 52664390949.json |
| Emulator CI 52664390949 | plan przy wygaszonym ekranie: zapowiedź i zmiana odcinka | OK próby pauza, wznowienie, koniec-odcinka-za, odcinek, koniec | 52664390949.json |
| Emulator CI 52664390949 | głos (informacja: emulator nie ma dźwięku, a często też polskiego głosu) | OK próby {"bateriaStart":100,"bateriaKoniec":100,"komunikatow":5,"wypowiedzianych":0,"wstrzymanych":0} | 52664390949.json |
| Emulator CI 52664390949 | w logach aplikacji nie ma współrzędnych ani identyfikatorów | OK próby  | 52664390949.json |
| Emulator CI 52672790226 | aplikacja nie prosi o internet, mikrofon ani lokalizację w tle | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | ekran aplikacji jest na wierzchu | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | ekran nie zaczyna pomiaru sam | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | przed odpowiedzią na pytanie pomiaru nie ma | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | pomiar trwa i zapisuje odczyty GPS | OK próby 21 zdarzeń | 52672790226.json |
| Emulator CI 52672790226 | rozgrzany GPS: pierwszy odczyt najwyżej 3 s po starcie | OK próby 787 ms | 52672790226.json |
| Emulator CI 52672790226 | usługa pierwszoplanowa typu lokalizacja i widoczne powiadomienie | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | ekran wygaszony, tryb samolotowy | OK próby uśpienie: Now forced in to deep idle mode | 52672790226.json |
| Emulator CI 52672790226 | trzy minuty przy wygaszonym ekranie: dziennik bez dziur ponad 5 s | OK próby najdłuższa 1576 ms | 52672790226.json |
| Emulator CI 52672790226 | trzy minuty przy wygaszonym ekranie: odczyty GPS | OK próby 174 odczytów, najdłuższa luka 1747 ms | 52672790226.json |
| Emulator CI 52672790226 | po zabiciu procesu dziennik jest cały | OK próby strata 203 ms | 52672790226.json |
| Emulator CI 52672790226 | strata przy zabiciu procesu najwyżej 5 sekund | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | pomiar nie wraca sam | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | telefon mówi o przerwanym pomiarze (informacja, zależy od systemu) | OK próby powiadomienie jest | 52672790226.json |
| Emulator CI 52672790226 | wznowienie zapisuje przerwę jawnie | OK próby przerwa 41198 ms | 52672790226.json |
| Emulator CI 52672790226 | trening zakończony przez człowieka | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | zapis na dysku jest zaszyfrowany: ani jednego jawnego wpisu | OK próby 64 KB | 52672790226.json |
| Emulator CI 52672790226 | po zakończeniu nie ma usługi ani blokady procesora | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | wynik z dziennika jest na ekranie | OK próby  | 52672790226.json |
| Emulator CI 52672790226 | dystans zgodny z drogą między odczytami do 2% | OK próby 723 m wobec 724 m, szacowane 0 m | 52672790226.json |
| Emulator CI 52672790226 | czekanie na pierwszy odczyt GPS (informacja): start i wznowienie | OK próby 787 ms, 1364 ms. Od startu biegacz przebył 729 m, więc bez odczytu przepadło 6 m | 52672790226.json |
| Emulator CI 52672790226 | czas całkowity zgodny z zegarem ściennym do 2 s | OK próby 284304 ms | 52672790226.json |
| Emulator CI 52672790226 | drugi trening: nowa sesja z planem, pauzą, okrążeniem i końcem | OK próby 253 zdarzeń | 52672790226.json |
| Emulator CI 52672790226 | ruch w pauzie nie wchodzi do dystansu | OK próby 667 m wobec 681 m w czasie aktywnym, w pauzie 66 m | 52672790226.json |
| Emulator CI 52672790226 | drugi trening: dystans zgodny z drogą między odczytami do 2% | OK próby 667 m wobec 670 m | 52672790226.json |
| Emulator CI 52672790226 | drugi trening: gdzie giną metry (informacja) | OK próby na brzegach bez odczytu 11 m, w silniku 3 m. Odczytów 50 i 133, stojących w miejscu 0, podwójnych kroków 42, szum 0.14 m, pos | 52672790226.json |
| Emulator CI 52672790226 | plan przy wygaszonym ekranie: zapowiedź i zmiana odcinka | OK próby pauza, wznowienie, koniec-odcinka-za, odcinek, koniec | 52672790226.json |
| Emulator CI 52672790226 | głos (informacja: emulator nie ma dźwięku, a często też polskiego głosu) | OK próby {"bateriaStart":100,"bateriaKoniec":100,"komunikatow":5,"wypowiedzianych":0,"wstrzymanych":0} | 52672790226.json |
| Emulator CI 52672790226 | w logach aplikacji nie ma współrzędnych ani identyfikatorów | BŁĄD  | 52672790226.json |
| Emulator CI 52675377254 | aplikacja nie prosi o internet, mikrofon ani lokalizację w tle | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | ekran aplikacji jest na wierzchu | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | ekran nie zaczyna pomiaru sam | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | przed odpowiedzią na pytanie pomiaru nie ma | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | pomiar trwa i zapisuje odczyty GPS | OK próby 21 zdarzeń | 52675377254.json |
| Emulator CI 52675377254 | rozgrzany GPS: pierwszy odczyt najwyżej 3 s po starcie | OK próby 1780 ms | 52675377254.json |
| Emulator CI 52675377254 | usługa pierwszoplanowa typu lokalizacja i widoczne powiadomienie | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | ekran wygaszony, tryb samolotowy | OK próby uśpienie: Now forced in to deep idle mode | 52675377254.json |
| Emulator CI 52675377254 | trzy minuty przy wygaszonym ekranie: dziennik bez dziur ponad 5 s | OK próby najdłuższa 1336 ms | 52675377254.json |
| Emulator CI 52675377254 | trzy minuty przy wygaszonym ekranie: odczyty GPS | OK próby 172 odczytów, najdłuższa luka 1917 ms | 52675377254.json |
| Emulator CI 52675377254 | po zabiciu procesu dziennik jest cały | OK próby strata 300 ms | 52675377254.json |
| Emulator CI 52675377254 | strata przy zabiciu procesu najwyżej 5 sekund | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | pomiar nie wraca sam | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | telefon mówi o przerwanym pomiarze (informacja, zależy od systemu) | OK próby powiadomienie jest | 52675377254.json |
| Emulator CI 52675377254 | wznowienie zapisuje przerwę jawnie | OK próby przerwa 41501 ms | 52675377254.json |
| Emulator CI 52675377254 | trening zakończony przez człowieka | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | zapis na dysku jest zaszyfrowany: ani jednego jawnego wpisu | OK próby 64 KB | 52675377254.json |
| Emulator CI 52675377254 | po zakończeniu nie ma usługi ani blokady procesora | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | wynik z dziennika jest na ekranie | OK próby  | 52675377254.json |
| Emulator CI 52675377254 | dystans zgodny z drogą między odczytami do 2% | OK próby 720 m wobec 721 m, szacowane 0 m | 52675377254.json |
| Emulator CI 52675377254 | czekanie na pierwszy odczyt GPS (informacja): start i wznowienie | OK próby 1780 ms, 1563 ms. Od startu biegacz przebył 731 m, więc bez odczytu przepadło 12 m | 52675377254.json |
| Emulator CI 52675377254 | czas całkowity zgodny z zegarem ściennym do 2 s | OK próby 285267 ms | 52675377254.json |
| Emulator CI 52675377254 | drugi trening: nowa sesja z planem, pauzą, okrążeniem i końcem | OK próby 256 zdarzeń | 52675377254.json |
| Emulator CI 52675377254 | ruch w pauzie nie wchodzi do dystansu | OK próby 674 m wobec 685 m w czasie aktywnym, w pauzie 66 m | 52675377254.json |
| Emulator CI 52675377254 | drugi trening: dystans zgodny z drogą między odczytami do 2% | OK próby 674 m wobec 679 m | 52675377254.json |
| Emulator CI 52675377254 | drugi trening: gdzie giną metry (informacja) | OK próby na brzegach bez odczytu 6 m, w silniku 5 m. Odczytów 51 i 134, stojących w miejscu 0, podwójnych kroków 43, szum 0.11 m, post | 52675377254.json |
| Emulator CI 52675377254 | plan przy wygaszonym ekranie: zapowiedź i zmiana odcinka | OK próby pauza, wznowienie, koniec-odcinka-za, odcinek, koniec | 52675377254.json |
| Emulator CI 52675377254 | głos (informacja: emulator nie ma dźwięku, a często też polskiego głosu) | OK próby {"bateriaStart":100,"bateriaKoniec":100,"komunikatow":5,"wypowiedzianych":0,"wstrzymanych":0} | 52675377254.json |
| Emulator CI 52675377254 | w logach aplikacji nie ma współrzędnych ani identyfikatorów | OK próby 10 wpisów | 52675377254.json |
| Emulator CI update | wersja 3 instaluje się | OK próby  | update.json |
| Emulator CI update | paczka do instalacji nie daje się debugować | OK próby  | update.json |
| Emulator CI update | pierwszy trening jest na liście | OK próby 0,15 | update.json |
| Emulator CI update | drugi trening przerwany w pół, pliki na dysku | OK próby 6 plików | update.json |
| Emulator CI update | obcy podpis: telefon odmawia | OK próby  | update.json |
| Emulator CI update | następna wersja z tym samym podpisem wchodzi bez odinstalowania | OK próby  | update.json |
| Emulator CI update | wszystkie pliki treningów są bajt w bajt te same | OK próby  | update.json |
| Emulator CI update | starsza wersja nie zastąpi nowszej | OK próby  | update.json |
| Emulator CI update | po aktualizacji przerwany trening czeka na decyzję | OK próby  | update.json |
| Emulator CI update | po aktualizacji oba treningi czytają się, pierwszy ma ten sam dystans | OK próby 0,09 i 0,15 | update.json |
| Emulator CI update | kopia zapisana i odczytana z powrotem | OK próby Kopia zapisana Treningów w kopii: 2.&#10;&#10;Przenieś ją poza telefon i zapamiętaj hasło. | update.json |
| Emulator CI update | złe hasło niczego nie oddaje | OK próby  | update.json |
| Emulator CI update | kopia na komputerze: dwa całe dzienniki | OK próby  | update.json |
| Emulator CI update | w pliku kopii nie widać trasy | OK próby  | update.json |
| Emulator CI update | po odinstalowaniu telefon nie ma treningów | OK próby  | update.json |
| Emulator CI update | po przywróceniu są oba treningi z tymi samymi dystansami | OK próby 0,09 i 0,15 | update.json |
| Emulator CI update | plik podsumowania: One go przyjmuje, trasy w nim nie ma | OK próby {"sesja":"b0c64ea0-2cbf-4c58-9a7a-a64201a2b6cf","utc":1798603751802,"strefa":"Etc/UTC","rodzaj":"Spacer","metry":159,"szacowa | update.json |
| Emulator CI update | usunięty trening nie wraca z kopii | OK próby Przywrócone treningi: 0.&#10;Były już w telefonie: 1.&#10;Usunięte wcześniej, więc nie wróciły: 1. | update.json |
| Emulator CI update | w logach aplikacji nie ma współrzędnych, hasła ani identyfikatorów | OK próby  | update.json |
| Node | before • GPX w ruchu z szumem | MAE 354.03 m, ponad 3% 81/120 | gpx.json |
| Node | after • GPX w ruchu z szumem | MAE 41.53 m, ponad 3% 46/120 | gpx.json |
| Node | Import | prosta czysto { n: 10, mae: 0, max: 0 } { n: 10, mae: 0, max: 0 } | import.log |
| Node | Import | prosta szum { n: 30, mae: 360.24, max: 1609.23 } { n: 30, mae: 21.4, max: 82.06 } | import.log |
| Node | Import | kolo czysto { n: 10, mae: 0.46, max: 0.88 } { n: 10, mae: 0.46, max: 0.88 } | import.log |
| Node | Import | kolo szum { n: 30, mae: 359.97, max: 1635.09 } { n: 30, mae: 22.27, max: 78.85 } | import.log |
| Node | Import | nawroty czysto { n: 10, mae: 0.08, max: 0.08 } { n: 10, mae: 0.08, max: 0.08 } | import.log |
| Node | Import | nawroty szum { n: 30, mae: 369.39, max: 1635.44 } { n: 30, mae: 102.54, max: 197.98 } | import.log |
| Node | Import | postoj czysto { n: 10, mae: 0, max: 0 } { n: 10, mae: 0, max: 0 } | import.log |
| Node | Import | postoj szum { n: 30, mae: 842.4, max: 2624.09 } { n: 30, mae: 239.36, max: 510.47 } | import.log |
| Node | Import | luka czysto { n: 10, mae: 0, max: 0 } { n: 10, mae: 0, max: 0 } | import.log |
| Node | Import | luka szum { n: 30, mae: 326.52, max: 1444.52 } { n: 30, mae: 19.89, max: 71.89 } | import.log |
| Node | Import | doFit [ 1200, 460, 400, 2, 'bieg', 1791010800000 ] ucięty odrzucony krótki odrzucony | import.log |
| Node | Import | zdublowany lap [ 1200, 460, 400, 3, 'bieg', 1791010800000 ] | import.log |
| Node | Import | doGpx [ 1200.000424003481, 460, 400, 0, 'bieg', 1791010800000 ] ucięty odrzucony krótki odrzucony | import.log |
| Node | Import | zdublowany lap [ 1200.000424003481, 460, 400, 0, 'bieg', 1791010800000 ] | import.log |
| Node | Import | doTcx [ 1200, 460, 399, 2, 'bieg', 1791010800000 ] ucięty odrzucony krótki odrzucony | import.log |
| Node | Import | zdublowany lap [ 1200, 460, 399, 3, 'bieg', 1791010800000 ] | import.log |
| Node | Import | FIT multisport [ 1200, 460, 400, 2, 'bieg', 1791010800000 ] [ 299.78, 60, 60, 1, 'rower', 1791011400000 ] | import.log |
| Node | Import | FIT bez GPS [ 539.63, 180, 180, 1, 'bieg', 1791010800000 ] | import.log |
| Node | Import | Intervals {} [ 7315, 2700, 2580, 'bieg', 1792890900000, 'Europe/Warsaw' ] | import.log |
| Node | Import | Intervals { moving_time: 0 } [ 7315, 2700, null, 'bieg', 1792890900000, 'Europe/Warsaw' ] | import.log |
| Node | Import | Intervals { moving_time: 2900 } [ 7315, 2900, 2900, 'bieg', 1792890900000, 'Europe/Warsaw' ] | import.log |
| Node | Import | Intervals { distance: -5 } [ 0, 2700, 2580, 'bieg', 1792890900000, 'Europe/Warsaw' ] | import.log |
| Node | Import | Intervals { start_date: 'bad' } [ 7315, 2700, 2580, 'bieg', 1792887300000, 'Europe/Warsaw' ] | import.log |
| Node | Import | Intervals { id: '' } null | import.log |
| Node | Import | manual { metry: 7500, czas: 2475, tempo: 330, wyliczone: 'czas' } | import.log |
| Node | Import | FIT bieżnia [ 540, 180, 180, 1, 'bieg', 1791010800000 ] true | import.log |
| Node | Import | Kontrola dystansu urządzenia doFit 1200 1200 | import.log |
| Node | Import | Kontrola dystansu urządzenia doTcx 1200 1200 | import.log |
| Atrapa | Głos | { zrodlo: 'tekst' } | cache.log |
| Atrapa | Głos | błąd po syntezie ENOSPC 1 | cache.log |
| Atrapa | Głos | { zrodlo: 'nagranie', plik: 'lab' } | cache.log |
| Tesseract.js + parser | 8 syntetycznych obrazów | {"ok":18,"missing":4,"wrong":2,"wrongConfident":2} | ocr.log |
| Odbiór sprzętowy | restart Androida | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | aktualizacja podczas aktywnego pomiaru | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | odłączenie Bluetooth | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | połączenie | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | alarm | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | brak pamięci RAM | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | GPS i bateria M12 | NIE WYKONANO | M12.md |
| Odbiór sprzętowy | instalacja bazy 3 | NIE WYKONANO | M12.md |

ASTRA CLOUD III — OPERATION NEVER LOSE A RUN
