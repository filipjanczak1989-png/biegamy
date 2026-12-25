# Zawodnik i trener: stan funkcji

Baza rozwoju: `11ab4418bb6c7429456e1543bd84a3d40f18633d` (Grand Convergence). Gałąź: `codex/athlete-coach-ultimate`. Wydanie zamrożone do audytu pozostaje bez zmian.

Ten dokument ma dwie osobne części. **A** to braki wobec dotychczasowego BiegaMy.run i wobec tego, co One już obiecuje. **B** to funkcje, których wcześniej nie było nigdzie. Stan ustalam z kodu i prób. Główna macierz to `PARYTET.md`, tu jest wyciąg dla zawodnika i trenera.

Stany: DZIAŁA (jest próba, która to sprawdza), CZĘŚCIOWO, BRAK, ZAMKNIĘTE (gotowe, czeka na decyzję albo prawdziwą usługę).

## A. Braki istniejące na starcie

Punkt wyjścia z `PARYTET.md`, 61 wierszy: 37 działa, 12 częściowo, 9 brak, 0 regresja, 3 niezweryfikowane.

| Brak | Stan na starcie | Co z nim robię |
|---|---|---|
| Plik GPX i FIT do dziennika | ZAMKNIĘTE decyzją operatora | TCX dopisany do tej samej bramki. Otwarcie w Becie nadal wymaga decyzji Dyrektora |
| Odczyt treningu ze zrzutu ekranu | BRAK, decyzja | Nie robię. Wymaga wysłania obrazu do modelu |
| Sen, HRV, tętno spoczynkowe | ZAMKNIĘTE do zatwierdzenia tekstu zgody | Bez zmian, mechanizm należy do Klaudiusza II |
| Ból i dyskomfort | ZAMKNIĘTE jw. | Bez zmian |
| Raport tygodnia i brief bez wysyłki | CZĘŚCIOWO | Zrobione: CSV i wydruk do PDF. Wysyłki nie włączam |
| Mikroskładniki | CZĘŚCIOWO, tylko z etykiety i biblioteki | Bez zmian, zestawienia tygodnia nadal nie ma |
| Przepisy bez zdjęć | CZĘŚCIOWO | Bez zmian. Zdjęcia to materiał, a nie kod |
| Wgląd trenera w dietę | ZAMKNIĘTE, zgoda mówi, że trener posiłków nie widzi | Bez zmian |
| Wiadomości bez wideo i GIF | CZĘŚCIOWO | Zrobione: szukanie osób, szablony odpowiedzi, wiadomość do kilku osób. Wideo i GIF bez zmian |
| Powiadomienia na telefon | ZAMKNIĘTE | Godziny ciszy działają, wysyłka nadal wyłączona |
| intervals.icu i plan na zegarku | NIEZWERYFIKOWANE | Rozpisane treningi idą tą samą drogą. Odbiór na prawdziwym zegarku należy do Astry lokalnej |
| Tętno i trasa z zegarka | CZĘŚCIOWO, trasa niezapisywana | Obliczenia gotowe na wejście z okrążeń. Zapis przebiegu tętna wymaga zgody |
| Waga i tętno maksymalne w profilu | CZĘŚCIOWO | Strefy z tempa progowego, bez danych o zdrowiu |
| Dostęp trenera do społeczności | BRAK, decyzja | Nie robię bez decyzji |
| Jedna aktywność na jednostkę planu | CZĘŚCIOWO | Łączenie zrobione. Dzielenia wpisu nadal nie ma |
| Panel zespołu bez szukania i sortowania | CZĘŚCIOWO | Zrobione |

## B. Nowe funkcje

| Funkcja | Etap | Stan |
|---|---|---|
| Budowanie treningu ze strukturą, seriami w seriach i zakresami | IV | DZIAŁA · `trening.test.mjs`, próba `trening` |
| Czytanie treningu zapisanego słowami | IV | DZIAŁA · jw. |
| Wspólne obliczenia sportowe dla profilu, trenera i Wiesława | VII | DZIAŁA · `nauka.test.mjs`, `czeslaw-sport.test.mjs`. Przewyższenia i obciążenie z tętna nie, bo brak danych |
| Szukanie, filtry, ulubieni i kolejność w panelu zespołu | VIII | DZIAŁA · `narzedzia-sportowca.test.mjs`, próba `narzedzia` |
| Zmiany wielu treningów naraz z podglądem i cofnięciem | III, VIII | DZIAŁA · `operacje-planu.test.mjs`, próba `narzedzia` |
| Kalendarz miesiąca, roku, bloku i przygotowań do startu | III | DZIAŁA · jw. |
| Niedostępność, wyjazdy i obozy | III | DZIAŁA · jw. |
| Przypomnienia o treningu | III | BRAK. Powiadomienia zewnętrzne są wyłączone |
| Szczegóły treningu: teren, nawierzchnia, pogoda, zawody, sprzęt | VI | DZIAŁA · `teczka.test.mjs`, próba `narzedzia` |
| Łączenie dwóch lub więcej wpisów w jeden trening | VI | DZIAŁA · `teczka.test.mjs`. Zawodnik łączy wpisy z tego samego dnia. Dziennik zachowuje każdy osobno |
| Dzielenie jednego wpisu na kilka jednostek | VI | BRAK. Jedna aktywność rozlicza jedną jednostkę |
| Załączniki przy treningu | VI | BRAK. Zdjęcie można wysłać w rozmowie |
| Centrum startu: priorytet, międzyczasy, strategia, punkty, raport | IX | DZIAŁA · `teczka.test.mjs`, próba `narzedzia` |
| Bieg na 6, 12 i 24 godziny | IX | CZĘŚCIOWO. Tabela „Godzina po godzinie” przy celu od 6 h. Startu bez dystansu, liczonego samym czasem, nie da się zapisać |
| Siła: ćwiczenia, zestawy, zapis serii, rekordy | V | DZIAŁA · `teczka.test.mjs`, próba `narzedzia` |
| Pływanie, rower i triathlon | V | CZĘŚCIOWO. Dziennik i plan znają rodzaj, czas i dystans. Struktura treningu, strefy i moc dotyczą biegu |
| Buty i sprzęt z przebiegiem | XI | DZIAŁA · `teczka.test.mjs`, próba `narzedzia`. Bez zdjęć i historii serwisu |
| Nawodnienie | X | DZIAŁA · `teczka.test.mjs`, próba `narzedzia` |
| Posiłki przed, w trakcie i po treningu | X | BRAK. Jedzenie na trasie jest w planie startu |
| Układ Centrum dnia według wyboru zawodnika | II | DZIAŁA · `teczka.test.mjs`, próba `narzedzia` |
| Poziom zaawansowania, sprzęt i historia przygotowań w profilu | II | CZĘŚCIOWO. Sprzęt i historia mają własne ekrany, osobnego trybu dla poziomów nie ma |
| Eksport CSV, wydruk raportów do PDF | XII | DZIAŁA · `narzedzia-sportowca.test.mjs`, próba `narzedzia` |
| Szukanie osób, szablony, wiadomość do kilku osób | XII | DZIAŁA · próba `narzedzia`. Treści rozmów nie przeszukujemy |
| Godziny ciszy | XII | DZIAŁA w ustawieniach · `teczka.test.mjs`. Wysyłka na telefon nadal wyłączona |
| TCX | XIII | ZAMKNIĘTE jak GPX · odczyt w Chromium, próba `narzedzia`. Zapis czeka na decyzję operatora |
| Garmin, Polar, Suunto, COROS, Apple Health, Health Connect | XIII | BRAK. Wymagają umów i kont u producentów |
| Wiesław korzysta z tych samych obliczeń i nowych danych | XIV | DZIAŁA w laboratorium · `czeslaw-sport.test.mjs`. W Becie Wiesława nie ma |
| Wiesław pisze szkice jednostek i mikrocykli | XIV | BRAK |
| Miesiąc pracy klubu | XV | DZIAŁA · `prawdziwy-miesiac.test.mjs`, zakres w `ATHLETE-COACH-TESTY.md` |

Tabele uzupełniam po każdym etapie. Wiersz dostaje DZIAŁA dopiero z próbą, której nazwa stoi obok.

## Professional 4.0

| Funkcja | Etap | Stan i dowód |
| --- | --- | --- |
| Dzień, tydzień, dwa tygodnie, miesiąc, kwartał, rok, sezon | 2 | DZIAŁA · próba `sezon` |
| Przeciąganie, wybór dotykiem i klawiaturą, kopiowanie, cofanie, podgląd skutków | 2 | DZIAŁA · próby `sezon`, `narzedzia`, `operacje-planu.test.mjs` |
| Kalendarz wielu zawodników | 2, 10 | DZIAŁA · `pro4.test.mjs`, próba `sezon` |
| Siedem jednostek kontrolnych | 3 | DZIAŁA · `laboratorium-sportu.test.mjs`. Rower i bieg to dwie jednostki jednego dnia |
| Sezon od startu, cele tygodni, oś z planem i wykonaniem | 4 | DZIAŁA · `nauka-okresow.test.mjs`, próba `sezon` |
| Tygodnie, miesiące, lata, trend, bloki, przerwy | 5 | DZIAŁA · `nauka-okresow.test.mjs`, opis `ANALITYKA.md` |
| Wykresy, trasa, fragmenty, okrążenia, porównanie z pliku | 6 | DZIAŁA · `przebieg.test.mjs`, próba `przebieg`. Bez podkładu mapy |
| Powtórzenia, sześć pytań, porównanie z wcześniejszym | 7 | DZIAŁA · `przebieg.test.mjs`, próba `przebieg` |
| Rekordy na 19 dystansach w czterech klasach | 8 | DZIAŁA · `nauka-okresow.test.mjs`, `pro4.test.mjs` |
| Profil trasy z GPX w planie startu | 9 | DZIAŁA · `przebieg.test.mjs`, próba `narzedzia` |
| Zapis najszybszego odcinka do rekordów | 8 | DZIAŁA · `pro4.test.mjs`, próba `przebieg` |
| Filtry dnia, zapisane widoki, podsumowanie grupy, CSV | 10 | DZIAŁA · próba `sezon` |
| Przekazanie zawodnika jednym przyciskiem, tagi | 10 | BRAK · `OGRANICZENIA-ATHLETE-COACH.md` |
| Pytania trenera do Wiesława | 11 | DZIAŁA · `pro4.test.mjs`. Uzgodnienia z Klaudiuszem II nie ma |
| ICS i FIT Workout | 12 | DZIAŁA poza zegarkiem · `pro4.test.mjs`, dekoder producenta |

