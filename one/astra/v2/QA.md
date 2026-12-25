# Odbiór Astra II

## Pięć iteracji obejrzanych w Chromium

| Iteracja | Obserwacja | Decyzja |
| --- | --- | --- |
| 1. Kadr i rytm | Otwarcie działa w ciemnym wariancie. Przy 390 px w świetle twarz dotykała krawędzi. | Osobny punkt kadrowania na telefonie, cień pod tekstem w ciemnej wersji, ciepłe rozjaśnienie w jasnej. |
| 2. Dzień | Panorama ustawia hierarchię lepiej niż seria kart. Wąskie przerwy między odcinkami trudno trafić. | Alternatywne strzałki, stan wybranego etapu, etykiety i wspólne źródło planu. |
| 3. Analiza | Legenda przykrywała ósmy kilometr. Po przewinięciu wykres tracił kontekst mapy. | Przeniesienie legendy, miniatura ze zsynchronizowanym punktem. |
| 4. Opowieść i eksport | Widok urządzenia i autentyczna meta łączą produkt z emocjami. Mobilny tytuł World nachodził na biegacza. | Zmiana skali i kadru, sprawdzenie dziewięciu PNG, dodatkowe rozpisanie trendów na dni. |
| 5. Obsługa dotykiem | Niedzielny nagłówek i szczegóły były zgodne. Na końcu wykresu odcinka pojawiała się próbka z przerwy. | Zakres kończy się ostatnią próbką pracy. Po zmianie dnia użytkownik wraca do panoramy. |
| 6. Kontrola końcowa | Największy koszt przy szerokim oknie ponosi mapa. | Jedna obserwacja rozmiaru dla obu płócien, pomijanie dzielnic poza kadrem, bufor statycznego tła i ponowna próba analizy. |

## Testy

Chromium 156, Linux, Playwright, tryb headless z wyłączonym GPU. Zrzuty przy ograniczonym ruchu. Film z włączonym ruchem, zapis klatek Chromium, H.264 bez dźwięku. W galerii 36 plików V2 oraz odwołania do 18 wcześniejszych zrzutów V1. Przy każdej szerokości otwarto trzy ekrany w dwóch motywach. Sprawdzono szerokość dokumentu także po podstawieniu wielokrotnie powtórzonego nazwiska i długiego akapitu.

36 z 36 wariantów bez poziomego przepełnienia dokumentu, błędów skryptu lub nieudanych odpowiedzi HTTP. Axe-core 4.14.1 nie zgłosił naruszeń w regułach wcag2a, wcag2aa i wcag21aa w podstawowych stanach. Dodatkowo obejrzano kontrast tekstu na zdjęciach. Testy nie stanowią certyfikacji WCAG. Brak ręcznego badania czytnikiem ekranu, fizycznym telefonem, Safari i Firefox. Kolory poszczególnych fragmentów mapy należy weryfikować także tekstowym odczytem suwaka. Ręczne przesuwanie mapy wymaga dotyku lub myszy, wybór punktu jest dostępny z klawiatury.

Dodatkowe próby na 360 i 1440 px obejmowały dotyk, zmianę kadru, motyw i jego zachowanie między ekranami, oba widoki w telefonie, wszystkie siedem dni i otwieranie planów, zamykanie klawiszem Escape, powiększenie, wybór kilometra, zmianę koloru, start i pauzę, End i strzałkę, ukończenie biegu, wybór sześciu parametrów, fragment 3,00–4,50 km oraz drugie powtórzenie i początkowo wyłączony ślad. Z galerii odczytano wszystkie kombinacje obrazów porównawczych. Eksport sprawdzono przez pobranie wszystkich formatów i odczyt wymiarów.

## Czas do zdarzenia load w ms

Jednorazowe pomiary Navigation Timing, lokalny statyczny HTTP, bez symulacji wolnego łącza. Kolejność w komórce to Dark Performance / Light Editorial. Pomiary strony głównej nie obejmują całego późniejszego doładowania elementów poza oknem. To nie jest pomiar LCP, INP ani liczby klatek na telefonie. Dla analizy podano powtórny przebieg po optymalizacji. Różnice obciążenia maszyny i pamięci podręcznej uniemożliwiają ścisłe porównanie przebiegów.

| Okno | Strona | Dzień | Analiza |
| --- | --- | --- | --- |
| 360 × 780 | 313 / 252 | 520 / 254 | 761 / 621 |
| 390 × 844 | 344 / 223 | 504 / 438 | 767 / 635 |
| 430 × 932 | 219 / 299 | 292 / 543 | 724 / 770 |
| 768 × 1024 | 343 / 540 | 633 / 676 | 769 / 796 |
| 1440 × 900 | 412 / 127 | 397 / 356 | 1002 / 749 |
| 1920 × 1080 | 531 / 152 | 377 / 422 | 1329 / 1002 |
