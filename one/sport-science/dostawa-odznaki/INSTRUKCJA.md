# Dostawa odznak dla Klaudiusza I

Podstawa: `codex/claudius-stabilizacja-133`, commit `0a7266d7`. Dyrektor zatwierdził obie łatki 31.12.2026. We wspólnym produkcie nic jeszcze nie zmieniono. Ta wersja zastępuje pliki z commitu `dd212b6e`.

| Łatka | Co robi |
|---|---|
| `01-dziewiec-odznak.patch` | podaje brakujące liczby; pięć odznak działa, cztery są wstrzymane |
| `02-odznaki-okresowe.patch` | 26 odznak według daty treningu, włącznik, jedno podsumowanie, wycofanie; wymaga 01 |

## Przyjęcie

1. `git apply` obu łatek po kolei.
2. `TZ=Europe/Warsaw node --test one/odznaki-fakty.test.mjs one/odznaki-okresowe.test.mjs`, potem zwykły zestaw testów. Bez `TZ=Europe/Warsaw` testy odznak padają.
3. Obie łatki wypuść razem. Po wgraniu samej 01 pięć nowych odznak przyszłoby zwykłymi powiadomieniami.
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

## Wstrzymane do odbioru prywatności

Kiepski dzień, 7 uśmiechów, Wieczny optymista i **Pierwszy komentarz**. Czwarta też tu należy, bo w One komentarz zawodnika jest tekstem przy ocenie treningu i podlega tej samej zgodzie. Serwer nie czyta dla nich tabel z ocenami. Kto zdobył je w BiegaMy.run, zachowuje je. Po odbiorze włącza je `faktyOdznak(db,{odczucia:true})` w `klub.mjs`; ta droga ma testy. Uwaga: ich pierwsze przyznanie nie wejdzie wtedy do podsumowania, trzeba dopisać je do `NOWE_FAKTY` w `historia.mjs`.

## Jeden wysiłek, jedna odznaka

- Kilka urządzeń w tym samym czasie to jeden trening. Kawałki połączone wspólnym zapisem też, z sumą kilometrów.
- Biegu nie liczymy, gdy co najmniej połowę jego czasu zegarek zapisał jako jazdę na rowerze. Połowa to mój próg techniczny: chroni zakładkę rower i bieg. Usunięcie jazdy z dziennika przywraca bieg.
- Scalanie dotyczy 26 odznak okresowych. Pozostałych odznak, kilometrów i dziennika nie ruszałem.
- Jazda musi pochodzić z zegarka. Wpis ręczny nie ma godziny startu.
