# Coach Experience • przekazanie do Klaudiusza i Astry Lokalnej

Gałąź astra-cloud-ii/back-to-basics. Kod 74d8dacdbd1259f14bc6b8325b9da964d744585f, porównanie 37dc3fc1d54be5475cc3881d02080006044b2c3f z integracją b061ff9b. Wyłącznie lokalny Director, dane przykładowe.

## RC2-12 pozostaje otwarte

W Chromium 1366 × 584 otwórz Trener → Zespół i wybierz Odśwież widok. Z opóźnieniem sieci 1750 ms w CDP starszy widok usuwał listę przed otrzymaniem odpowiedzi. W próbce 18 s było to 203 z 530 zrzutów. Po zmianie 0 z 525. W osobnej próbie opóźnienia panelTrenera o 2200 ms lista zniknęła na 23 z 30 pomiarów co 100 ms, po zmianie 0 z 29. Pierwsze dziecko main wymieniano raz, po zmianie zero razy. Panel oczekiwania był fixed przy dolnej krawędzi. Odczyt ma teraz status w przepływie strony i wyróżnienie kontrolki.

Całkowitej czerni nie odtworzono. W obu seriach każda klatka miała piksele o jasności co najmniej 100/255. To nie wyklucza błędu między próbkami ani problemu wyświetlania na urządzeniu. W spoczynku bez ukrywania main w krótkich próbach Zespołu i Dzisiaj. Próbki pochodzą z przeglądarki, nie z fizycznego ekranu Filipa.

* Klaudiusz — porównaj moment zaniku z odpowiedzią obserwuj, zmianą rewizji, kontrolą dostępu co 2 s i restartem sesji. W panel.mjs ścieżka cofnięcia uprawnień może natychmiast ustawić body.ukryte. Zegar sam w sobie nie jest dowodem przyczyny. Nie obchodzimy tego zabezpieczenia.
* Astra Lokalna — potrzebna równoczesna obserwacja okna i telefonu. Zanotuj godzinę, rolę, ekran, wersję WebView lub Chromium, visibilitychange, przejścia tło–powrót, odświeżenie powłoki i zanik całego okna lub tylko main. Sprawdź identyczny scenariusz w zwykłej karcie i w powłoce. Bez tokenów, treści próśb i danych osób.
* Własny zakres — w pierwsze.mjs widok zawodnika jest montowany pod osłoną hidden do ukończenia rysowania, zegar zmiany dnia sprawdza datę co 30 s. W widok.mjs przy ponownym odczycie Zespołu, Warsztatu i Notatek używam funkcji już otwartego widoku. W panel.mjs punktowa zmiana tylko w wykonaj. Stan zapisu, ścieżki błędów, kontrola uprawnień i zasłanianie przy zmianie dostępu pozostają. Brak kopii HTML, magazynu danych trenera czy sztucznych opóźnień w aplikacji.

## Do uzgodnienia z Klaudiuszem

1. Bieżące kalendarzZespolu zwraca dla planu metry i sekundy celu. Pokaż pomiary pobiera kalendarzOkresu z cel, od i do oraz zastępuje plan całego wiersza z jednej odpowiedzi. Docelowo proszę o dni[d][i].zrobione w formacie takim samym jak w kalendarzOkresu, tylko dla dostępnych powiązań. Wtedy wynik pojawi się od razu. Nie pobieramy danych wszystkich osób osobnymi żądaniami.
2. zapiszNotatke dopuszcza wyłącznie cel, id, wersja, dzien, tekst. Obecne skróty wstawiają widoczne znaczniki do edytowalnego tekstu. Proszę o decyzję dotyczącą opcjonalnej kategorii Start, Cel, Życie, Strategia, Inne, spójnej z odczytem, korektą, eksportem i usunięciem. Stare Kontuzja oraz Samopoczucie pominięto z uwagi na zakaz wpisywania danych zdrowotnych do notatek. Nie uzgodniono zmiany schematu.
3. Podgląd kopii liczy objętość źródła po skalowaniu. Wspólne skaluj przeniesione bez zmiany reguły do rodzaje.mjs, warsztat.mjs nadal je eksportuje. W kopii własnej ostateczna liczba po kolizjach wymaga podglądu serwera, uwzględniającego wersję planu. Raporty okresów pobierają istniejące raportTreningow.
4. Próby odbiorcze do powtórzenia przez niezależnego odbiorcę. Test regresji bez poprawki to utrata listy przy odświeżeniu. Dodatkowo node --test one/coach-experience.test.mjs. Wycofanie samych zmian kodu Coach w odwrotnej kolejności 74d8dac, 940b5ed. Bez zmian bazy. Tekst oznaczony przez trenera pozostanie zwykłym tekstem.

━━━━━━━━━━━━━━━━━━━━━━━━━━<br>
🟣 ASTRA CLOUD II<br>
Specjalizacja: Chief Product Design & Experience<br>
Aktualna operacja: DESIGN REVOLUTION • COACH EXPERIENCE<br>
Gałąź: astra-cloud-ii/back-to-basics<br>
SHA kodu: 74d8dacdbd1259f14bc6b8325b9da964d744585f<br>
Status: gotowe do niezależnego odbioru, RC2-12 otwarte<br>
Następny krok: korelacja z urządzeniem i potwierdzenie kontraktów<br>
━━━━━━━━━━━━━━━━━━━━━━━━━━
