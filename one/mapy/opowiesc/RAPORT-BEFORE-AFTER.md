# Odbiór laboratoryjny · Pokaż ten fragment

**Można oceniać lokalnie.** Nie ma zgody na włączenie w wydaniu. [Zakres i kontrakty](SHOW-ME-WHAT-YOU-MEAN.md) · [Źródłowe wersje](dowody/zrodla.txt).

W poprzedniej wersji ręczny suwak prowadził po pojedynczej aktywności. Teraz wskazanie zdarzenia ustawia oba końce zakresu, wykresy, liczby i pozycję. Rozmowa jest przykładowa. Nie potwierdziliśmy jakości diagnozy sportowej, głosu ani samodzielnego wykrywania zdarzeń przez asystenta. Dane i historie są syntetyczne. Trening z telefonu otwieramy z eksportu, bo serwer roboczy odbiera podsumowanie bez pełnej trasy.

- [37/37 prób modułów, DOM i obciążenie](dowody/ostateczny.txt). W tym 9 par uszkodzenie/kontrola. [20 przypadków granicznych](dowody/fragment2.csv), [historia](dowody/historia1.txt), [okrążenia](dowody/cykl3.txt).
- [Dziennik](dowody/one5.txt) 8 prób, dwie szerokości ekranu. Pierwsze otwarcie z parametrem URL odrzucone przez serwer. Włączenie laboratoryjne przez sessionStorage bez zmiany serwera.
- [Pierwsza próba](dowody/pierwsze.txt), [kolejne wyniki](dowody). Poprawiono błędne dane sesji testowej i sprawdzanie spacji tysięcy. Ujawniono też rzeczywiste problemy ze wznowieniem po pauzie, opcjonalnym zdarzeniem przy cofnięciu zegara oraz porównaniem sprzecznych dystansów. Te próby zachowano osobno. Wynik końcowy nie sumuje powtórek.
- [Tryb bez sieci](dowody/offline3.txt). Zewnętrzne usługi 0 USD. Wymagany odbiór telefonu i Windows. Nie badano stabilności w ciągłym odtwarzaniu przez dobę.

## Chromium, szerokość 360 px, spowolnienie CPU ×4

Jedna seria, czas w ms. Otwarcie obejmuje ponowne indeksowanie i oczekiwanie na wyświetlenie. RAF oznacza wywołania przeglądarki na sekundę, zmiany oznaczają kolejne próbki pozycji, a nie wydajność GPU. Sterta po wymuszonej zbiórce, bez pomiaru szczytu. Ostatnie dwa wiersze odpowiadają 8 i 24 godzinom danych.

|m|próbki|indeks|otwarcie|wybór|odświeżenie|start|RAF/s|zmiany/s|MiB|
|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
|3000|751|15|79.8|3.3|43.1|30.2|56.29|0.91|2.07|
|5000|1251|25.2|91|1.7|52.5|31.1|59.92|0.89|2.1|
|10000|2501|22.4|160.7|2.9|46.2|30.1|59.94|0.91|2.11|
|21097.5|5276|69.4|187.8|3.7|46.4|33.5|59.01|0.91|2.18|
|42195|10550|121|351.4|4.2|35.1|33.1|55.33|0.91|2.18|
|100000|25001|227.8|539.7|5|71|34.2|57.12|0.91|2.23|
|115200|28801|223.5|930.4|8.8|66.7|34.7|59.72|0.9|2.24|
|345600|86401|640.6|1933.6|12.1|107.3|30.4|59.81|0.91|2.26|

1000 zmian zajęło 2189 ms, odchylenie czasu i dystansu 0. Po zamknięciu nadal 26 nasłuchów i 209 węzłów, sterta 2,28 wobec 1,99 MiB. Największy koszt to otwieranie długiego zapisu. Na M12 trzeba szczególnie sprawdzić blokowanie interakcji w tym momencie.

🔵 ASTRA CLOUD I — PRODUCT PARITY, MAPS, REPLAY & RELEASE DOCTOR
