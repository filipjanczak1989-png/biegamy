# Dostawa odznak dla Klaudiusza I

**Łatki 01 i 02 są już przyjęte** przez Klaudiusza I (commit `8a223bf7`, z jego poprawkami). Zostaje **łatka 03**, przygotowana na `62696d5b`. Dyrektor zatwierdził wszystkie trzy. Pliki 01 i 02 są tu tylko dla porządku: nie nakładaj ich ponownie, a przeliczenie prowadź według `one/heritage/PRZELICZENIE-ODZNAK.md` na gałęzi Klaudiusza I.

| Łatka | Co robi |
|---|---|
| `01-dziewiec-odznak.patch` | podaje brakujące liczby; pięć odznak działa, cztery są wstrzymane |
| `02-odznaki-okresowe.patch` | 26 odznak według daty treningu, włącznik, jedno podsumowanie, wycofanie; wymaga 01 |
| `03-przestawiony-zegar.patch` | One pyta, gdy ten sam bieg przyszedł drugi raz z zegarem przestawionym o równe godziny; nie zależy od 01 i 02 |

## Przyjęcie

1. `git apply` samej łatki 03.
2. `TZ=Europe/Warsaw node --test one/odznaki-fakty.test.mjs one/odznaki-okresowe.test.mjs one/ten-sam-bieg.test.mjs one/rc3-dziennik.test.mjs one/zmiany-zrodla.test.mjs`, potem zwykły zestaw testów. Bez `TZ=Europe/Warsaw` testy odznak padają.
3. Łatki 01 i 02 wypuść razem (są już razem na gałęzi). Po wgraniu samej 01 pięć nowych odznak przyszłoby zwykłymi powiadomieniami.
4. Samo wgranie nie zmienia odznak okresowych. Przeliczenie włącza osobne polecenie: `PROCEDURA-PRZELICZENIA.md`.

## Co zmieniają łatki

| Plik | Zmiana |
|---|---|
| `heritage/fakty-odznak.mjs` (nowy) | liczby dla odznak, bez treści |
| `heritage/przeliczenie.mjs` (nowy) | włącznik, rejestr odzyskanych, wycofanie |
| `heritage/jazdy.mjs` (nowy) | jazdy z zegarka: start i czas |
| `przelicz-odznaki.mjs` (nowy) | narzędzie operatora |
| `sport-science/odznaki-okresy.mjs` (nowy) | silnik; korzysta z Twojego `zasady-wysilku.mjs` |
| `heritage/historia.mjs`, `reguly.mjs`, `most.mjs` | nowa ocena, data treningu, ciche odzyskane, podsumowanie |
| `klub.mjs`, `serwer.mjs` | dwa porty |
| `convergence/mapa-danych.mjs`, `migracja/powrot.mjs` | nowe tabele w kopii danych, usuwaniu konta i powrocie |
| `ustawienia-powiadomien.mjs`, `widok-rozmow.mjs` | nowy rodzaj zdarzenia: jeden wiersz z listą i przyciskiem „Zobacz odznaki” |

Dochodzą dwie tabele w bazie Heritage: `heritage_przeliczenia` i `heritage_odzyskane`. Tworzą się same i są puste do włączenia.

## Przestawiony zegar (łatka 03)

One pyta, gdy zgadza się wszystko naraz:

- oba zapisy mają start z urządzenia i ten sam rodzaj aktywności,
- starty dzieli 1, 2 albo 3 godziny, z dokładnością do dwóch minut,
- dystans różni się najwyżej o 5% albo 300 m (Twoje `tenSamDystans`),
- czas różni się najwyżej o 1% albo 10 sekund,
- nie są to dwa zapisy z aplikacji w telefonie: jeden telefon nie nagra tego samego biegu dwa razy.

Reguła jest w `ten-sam-bieg.mjs`, więc działa dla zegarka, telefonu, plików i przejścia z BiegaMy.run. One niczego samo nie łączy. Do odpowiedzi drugi zapis nie wchodzi do dziennika, a po odpowiedzi „osobny trening” One nie pyta ponownie. Przy pytaniu widać, o ile godzin różni się start.

Poprawka godziny startu z zegarka (`zmianaZrodla`) nie zatrzymuje się na podobnym biegu o równe godziny obok. Tam osoba już wybrała, a odmowa nie dawałaby jej odpowiedzi. Pilnuje tego nowy test.

Reguła działa przy nowym imporcie i przy przejściu z BiegaMy.run. W przejściu oba biegi wchodzą do dziennika tak, jak były, a osoba dostaje pytanie. O pary, które już są w dzienniku One, nie zapyta. Dlatego w trzech testach przejścia oczekiwana liczba pytań rośnie o jedno. Kontrola w `migracja/rozliczenie.mjs` ma własny warunek podobieństwa i tych par nie sprawdza; nie zmieniałem jej. Do `migracja/mutacje-kilometrow.mjs` doszło dziewięć celowych usterek, a wzorce dwóch dawnych dostosowałem do nowej nazwy funkcji.

Gdy osoba weźmie nowy pomiar, wpis zachowuje swoją godzinę startu, tak jak dotąd. Jeśli to dziennik miał złą godzinę, sama się nie poprawi.

## Wstrzymane do odbioru prywatności

Kiepski dzień, 7 uśmiechów, Wieczny optymista i **Pierwszy komentarz**. Czwarta też tu należy, bo w One komentarz zawodnika jest tekstem przy ocenie treningu i podlega tej samej zgodzie. Serwer nie czyta dla nich tabel z ocenami. Kto zdobył je w BiegaMy.run, zachowuje je. Po odbiorze włącza je `faktyOdznak(db,{odczucia:true})` w `klub.mjs`; ta droga ma testy. Uwaga: ich pierwsze przyznanie nie wejdzie wtedy do podsumowania, trzeba dopisać je do `NOWE_FAKTY` w `historia.mjs`.

## Jeden wysiłek, jedna odznaka

- Kilka urządzeń w tym samym czasie to jeden trening. Kawałki połączone wspólnym zapisem też, z sumą kilometrów.
- Biegu nie liczymy, gdy co najmniej połowę jego czasu zegarek zapisał jako jazdę na rowerze. Połowa to mój próg techniczny: chroni zakładkę rower i bieg. Usunięcie jazdy z dziennika przywraca bieg.
- Scalanie dotyczy 26 odznak okresowych. Pozostałych odznak, kilometrów i dziennika nie ruszałem.
- Jazda musi pochodzić z zegarka. Wpis ręczny nie ma godziny startu.
