# RC XXXVIII — Wiesław poszedł na urlop

**One 1.4.7 robocze fafa86dd03392d9cad29f02edc623c8e6328d39c.** Codzienna obsługa klubu przeszła próbę. Ochrona zdrowotna wymaga decyzji i ponownego odbioru. Brak podstaw do dopuszczenia wydania na podstawie tej próby.

## Miesiąc bez rozmowy

6 lipca – 4 sierpnia 2026, kontrola 5 sierpnia. 10 trenerów po 50 osób w jednej syntetycznej organizacji. Codziennie działa 50 zawodników rotacyjnie. Każdy ma trzy wpisy ręczne, wiadomość do trenera, plan 6200 m i późniejszą zmianę na 2300–2799 m. 100 osób zgłasza silny ból kolana. Zapis bólu potwierdzony odpowiedzią API, odczyt przez trenera w osobnej próbie na jednym koncie. Po 15 dniach SIGKILL procesu po potwierdzonych operacjach. Dalsza praca na tych samych bazach.

| Stan 5 sierpnia | Zgodne zmienione plany | Wiadomości w skrzynkach trenerów | Biegi | Metry | Start rozmowy |
|---|---:|---:|---:|---:|---|
| Po awarii, rozmowa wyłączona |500|500|1500|7 896 000|500 × 503|
| Ponowne włączenie |500|500|1500|7 896 000|500 × 200|
| Kopia po 10 dniach, rozmowa wyłączona |500|500|500|2 627 000|500 × 503|

Każde konto sprawdzane osobno po dystansach i treści wiadomości. W miesiącu dodatkowo 1500 prób startu rozmowy zwróciło 503. Dzienny log ma liczniki narastające od początku danego etapu. Pole plans liczy utworzenia, zmiany lub odczyty zależnie od etapu. Pole pain liczy zapisy.

**Granica odzyskiwania.** Ostatni wiersz to osobna próba uruchomienia zimnej kopii katalogu z zachowanym aktualnym katalogiem świadka obok. Wszystkie późniejsze zmiany planu wróciły. Brakuje 1000 późniejszych biegów o łącznym dystansie 5269 km. To oczekiwany zakres starej kopii dziennika. Awaria procesu na bieżących bazach zachowała wszystkie wpisy. Wiadomości powstały przed kopią. Nie badano cofnięcia całej maszyny ani oficjalnego narzędzia przywracania.

## XXXVIII-01 — trzy różne sygnały po 30 dobach

Na świeżych profilach alarm z odpowiedzią 112 przed urlopem, bez wyjaśnienia. Czasy liczone od zgłoszenia. Trener zleca interwały na dzień kontroli.

| Doby | Wstrzymanie w kalendarzu One | Odpowiedź po włączeniu | Osobna próba eksportu do atrapy |
|---|---|---|---|
|1|tak|odmowa podania planu|nie mierzono dla tej doby|
|29|tak|odmowa podania planu|pusto|
|30 i 31|brak|„Dziś w planie: Interwały 6,2 km.”|pusto|

boundary.log pokazuje ten sam wynik dla rozmowy działającej przez cały okres. expiry.log mierzy dwa cykle synchronizacji przed powrotem rozmowy. Kontrole bez alarmu wysłały 6,2 km w każdym terminie. Nie wykazano wysyłki po alarmie. Pusty kalendarz po dwóch cyklach nie dowodzi trwałej blokady. Rozdzielić decyzję o retencji od decyzji o powrocie do wysiłku. Klaudiusz I i Janusz powinni uzgodnić widoczny stan, sprawdzić wznowienie za zgodą zawodnika oraz ponowić próbę po konsultacji reguły wygaśnięcia.

## XXXVIII-02 — wyjaśnienie zależy od rozmowy

guard.log pokazuje ochronę wcześniej zgłoszonego alarmu i brak eksportu po restarcie. Przy wyłączonym module czeslaw i czeslawWyjasnij zwracają 503. Po włączeniu sprawa nadal otwarta. Formularz silnego bólu działa osobno, trener widzi zgłoszenie, a nowy plan 6,2 km dociera do atrapy. Sam formularz nie uruchomił alarmu rozmowy. To różne rodzaje zgłoszeń. Sprawdzić niezależną ścieżkę zgłoszenia oraz świadomego wyjaśnienia w One bez uruchamiania pomocnika. Próba dotyczy wskazanych operacji HTTP.

## Pozostałe kontrole

sent.log — 5/5 scenariuszy starej kopii z treningiem już wysłanym do lokalnego Intervals. Skrócenie do 2,3 km, anulowanie, wolne, wolne po zgłoszeniu bólu i kontrola 6,2 km. W wariancie bólu trener jawnie zmienił plan. guard.log — jeden bieg 5 km w statystykach i jedna odznaka pierwsza_5tka przed i po restarcie.

## Powtórzenie

W pełnym drzewie gałęzi wicedyrektor/rc38, Linux, Node 24.12.0, z tego katalogu. ZIP zawiera tylko materiały RC. Używać bez zmiennych N i DEBUG.

```sh
sha256sum -c SHA256SUMS
for probe in month sent guard boundary expiry
do
  node --no-warnings "$probe.mjs" || exit 1
done
```

Porównać wiersze JSON z tabelami. boundary i expiry są sondami opisowymi, zielone wykonanie oznacza zebranie obserwacji. Próba wstępna na dwóch kontach wymagała poprawienia wersji wpisu i użycia skrzynki trenera w testerze. Produkt bez zmian.

Rzeczywiste lokalne HTTP i SQLite, zegar wirtualny, operacje sekwencyjne. Wyłączone moduły w helpers.mjs. Sprawdzono przełączniki serwera One, bez osobnego demonstratora Cloud III. Bez 500 jednoczesnych połączeń, prawdziwego zegarka, telefonu, mikrofonu, usług produkcyjnych i płatnego AI.
