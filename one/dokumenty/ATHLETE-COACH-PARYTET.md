# Zawodnik i trener: stan funkcji

Baza rozwoju: `11ab4418bb6c7429456e1543bd84a3d40f18633d` (Grand Convergence). Gałąź: `codex/athlete-coach-ultimate`. Wydanie zamrożone do audytu pozostaje bez zmian.

Ten dokument ma dwie osobne części. **A** to braki wobec dotychczasowego BiegaMy.run i wobec tego, co One już obiecuje. **B** to funkcje, których wcześniej nie było nigdzie. Stan ustalam z kodu i prób. Główna macierz to `PARYTET.md`, tu jest wyciąg dla zawodnika i trenera.

Stany: DZIAŁA (jest próba, która to sprawdza), CZĘŚCIOWO, BRAK, ZAMKNIĘTE (gotowe, czeka na decyzję albo prawdziwą usługę), W BUDOWIE (etap przypisany).

## A. Braki istniejące na starcie

Punkt wyjścia z `PARYTET.md`, 61 wierszy: 37 działa, 12 częściowo, 9 brak, 0 regresja, 3 niezweryfikowane.

| Brak | Stan na starcie | Co z nim robię |
|---|---|---|
| Plik GPX i FIT do dziennika | ZAMKNIĘTE decyzją operatora | Dopisuję TCX do tej samej bramki. Otwarcie w Becie nadal wymaga decyzji Dyrektora |
| Odczyt treningu ze zrzutu ekranu | BRAK, decyzja | Nie robię. Wymaga wysłania obrazu do modelu |
| Sen, HRV, tętno spoczynkowe | ZAMKNIĘTE do zatwierdzenia tekstu zgody | Bez zmian, mechanizm należy do Klaudiusza II |
| Ból i dyskomfort | ZAMKNIĘTE jw. | Bez zmian |
| Raport tygodnia i brief bez wysyłki | CZĘŚCIOWO | Eksport CSV i wydruk do PDF. Wysyłki nie włączam |
| Mikroskładniki | CZĘŚCIOWO, tylko z etykiety i biblioteki | Zestawienie tygodnia z podaniem, ilu wpisów dotyczy |
| Przepisy bez zdjęć | CZĘŚCIOWO | Bez zmian. Zdjęcia to materiał, a nie kod |
| Wgląd trenera w dietę | ZAMKNIĘTE, zgoda mówi, że trener posiłków nie widzi | Bez zmian |
| Wiadomości bez wideo i GIF | CZĘŚCIOWO | Szukanie, szablony odpowiedzi, komunikat do grupy. Wideo i GIF bez zmian |
| Powiadomienia na telefon | ZAMKNIĘTE | Godziny ciszy przygotowane, wysyłka nadal wyłączona |
| intervals.icu i plan na zegarku | NIEZWERYFIKOWANE | Rozpisane treningi idą tą samą drogą. Odbiór na prawdziwym zegarku należy do Astry lokalnej |
| Tętno i trasa z zegarka | CZĘŚCIOWO, trasa niezapisywana | Obliczenia gotowe na wejście z okrążeń. Zapis przebiegu tętna wymaga zgody |
| Waga i tętno maksymalne w profilu | CZĘŚCIOWO | Strefy z tempa progowego, bez danych o zdrowiu |
| Dostęp trenera do społeczności | BRAK, decyzja | Nie robię bez decyzji |
| Jedna aktywność na jednostkę planu | CZĘŚCIOWO | Łączenie i dzielenie wpisów (etap VI) |
| Panel zespołu bez szukania i sortowania | CZĘŚCIOWO | Etap VIII |

## B. Nowe funkcje

| Funkcja | Etap | Stan |
|---|---|---|
| Budowanie treningu ze strukturą, seriami w seriach i zakresami | IV | DZIAŁA · `trening.test.mjs`, próba `trening` |
| Czytanie treningu zapisanego słowami | IV | DZIAŁA · jw. |
| Wspólne obliczenia sportowe dla profilu, trenera i Czesława | VII | DZIAŁA · `nauka.test.mjs`, `czeslaw-sport.test.mjs`. Przewyższenia i obciążenie z tętna nie, bo brak danych |
| Szukanie, filtry, ulubieni i oznaczenia w panelu zespołu | VIII | W BUDOWIE |
| Zmiany wielu treningów naraz z podglądem i cofnięciem | III, VIII | W BUDOWIE |
| Kalendarz miesiąca, roku, bloku i przygotowań do startu | III | W BUDOWIE |
| Niedostępność, wyjazdy i obozy | III | W BUDOWIE |
| Szczegóły treningu: teren, nawierzchnia, pogoda, zawody, sprzęt | VI | W BUDOWIE |
| Łączenie i dzielenie wpisów dziennika | VI | W BUDOWIE |
| Centrum startu: priorytet, międzyczasy, strategia, punkty, raport | IX | W BUDOWIE |
| Siła: ćwiczenia, zestawy, zapis serii, rekordy | V | W BUDOWIE |
| Buty i sprzęt z przebiegiem | XI | W BUDOWIE |
| Nawodnienie i jedzenie wokół treningu | X | W BUDOWIE |
| Układ Centrum dnia według wyboru zawodnika | II | W BUDOWIE |
| Eksport CSV, wydruk raportów | XII | W BUDOWIE |
| Czesław korzysta z tych samych obliczeń i nowych danych | XIV | W BUDOWIE |

Tabele uzupełniam po każdym etapie. Wiersz dostaje DZIAŁA dopiero z próbą, której nazwa stoi obok.
