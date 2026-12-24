# Centrum II • odzyskanie stabilnego startu na Windows

Użyj dotychczasowego skrótu **BiegaMy Centrum II** i przycisku **Uruchom RC3 z wyborem biegu** (2792ae53). Obie wersje RC3 nadal mają własne profile i bazy. Serwer panelu i serwer uruchomionego wydania to dwa różne procesy.

## Diagnoza 23–24 grudnia

Ostatnia ukończona próba przed restartem to mutacja 102 (23:00:21). Pierwsze 102 próby wykryły 76 zmian, pozostałych 26 nie wykryły. Brak PostgreSQL wyłączał część testów. Wynik nie stanowi kwalifikacji. O 23:00:27 Windows odnotował zdarzenie 1074. W roboczym katalogu testów odnaleziono dokładny ślad mutacji 103 w przeklad.mjs. Po zachowaniu kopii i porównaniu bajtów przywrócono wyłącznie ten plik do wskazanego SHA. Nie uruchomiono ponownie serii.

Dotychczasowy sterownik mutacji tworzył kolejne procesy Node z detached w Windows, także kiedy testy zależne od PostgreSQL były pomijane. Nie znaleziono cyklicznego uruchamiania Node z panelu. Brak historycznego drzewa procesów uniemożliwia przypisanie każdego okna lub restartu do tego sterownika.

## Sprawdzenie

- W katalogu Centrum II uruchom pojedynczy test poleceniem `node --test --test-isolation=none --test-timeout=16000 one/delivery/start-centrum.test.mjs`.
- Dwa szybkie wywołania tego samego skrótu korzystają z jednego serwera. Po pięciu sekundach kolejne żądanie może otworzyć okno tego samego panelu. Nie są ponawiane nieudane starty wydań. Kliknięcie „Wykonaj diagnostykę” odblokowuje ręczną próbę. Odczyt stanu nie odblokowuje.
- Start panelu zapisuje czas, PID, PID rodzica i etap w lokalnym pliku BiegaMy-Delivery/centrum-ii/start.log w LOCALAPPDATA. Plik jest ograniczony do około 32 KiB. Nie udostępniaj pliku okno.key ani profili.
- Pełną serię mutacji oraz odbiór z PostgreSQL wykonuje chmura na Linux, wyłącznie w oddzielnej czystej kopii. Gałąź codex/rc3-windows-stability, 1ce8ed95b3dd5e21d95b7c4314175ae5bbcc2964, wprowadza ochronę sterownika testów. Wcześniejsze zamrożone wydania nie mają tej ochrony. Nie uruchamiaj na nich mutacji na Windows.
- Wersja aplikacji 2792ae535ddd858514b2d6165668df8f2da09552. Odbiór funkcji i odtworzenie w RC3-WINDOWS.md. Brak nowej kwalifikacji urządzeń, kamery i głosu.
