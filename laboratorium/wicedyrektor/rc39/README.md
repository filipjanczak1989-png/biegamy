# RC XXXIX — Dzień Świstaka

One 1.4.7 robocze, 37a8c607edd7fa7e181346180ee07abf129f47ae, gałąź codex/claudius-stabilizacja-133. Bez nominacji. Linux, Node 24.12.0, syntetyczny klub, lokalne HTTP i SQLite, zegar wirtualny. Testy sekwencyjne.

## Pięć powrotów

500 zawodników, 10 trenerów. Pierwszy zapis to syntetyczny import FIT na 12 000 m na osobę. Kolejne dwa wpisy ręczne mają 5000+i i 6000+i metrów dla i od 0 do 499. Niezależna suma wynosi 11 749 500 m. Na każdym koncie porównujemy pary UTC i dystansu, dystanse w statystykach oraz zbiór identyfikatorów odznak z przebiegiem bazowym. Dla każdej osoby sprawdzamy obecność pierwsze_10km i brak podwójnego identyfikatora. Liczymy wpisy w historii odznak, bez oceny grafiki i powiadomień.

| Powrót | Po otwarciu kopii | Dopisane przez tester | Po uzupełnieniu | Metry | Odznaki |
|---|---:|---:|---:|---:|---:|
|1|1500|0|1500|11 749 500|4500|
|2|1000|500|1500|11 749 500|4500|
|3|500|1000|1500|11 749 500|4500|
|4|1000|500|1500|11 749 500|4500|
|5|500|1000|1500|11 749 500|4500|

Miesięczne okno od 23 X do 21 XI 2026. Trzy kopie katalogu danych przy zatrzymanym serwerze. Każdy powrót zastępuje katalog roboczy. Aktualny świadek One pozostaje obok. Brakujące wpisy ręczne odtwarza tester z wzorca. Bez tego najstarsza kopia daje 6000 km. Nie badano utraty świadka, oficjalnego narzędzia przywracania ani obciążenia równoległego.

Po wykonaniu kopii 100 osób cofa zgody, 100 zmienia trenera i udziela nowych zgód, pozostałe 300 dostaje dodatkowy plan na 20 XI. W każdej rundzie 200 odmów dla wcześniejszych odbiorców, 100 poprawnych odczytów nowego trenera, 300 widocznych planów u zawodników i 300 dostępów aktualnego trenera. Badany zakres to tydzienPlanu. 

W każdej rundzie ponowne przesłanie FIT do planu 1 daje 300 odpowiedzi 200 z powtórzeniem, 100 odpowiedzi 403 i 100 odpowiedzi 404. Osobno 500 ponowień zatwierdzenia już zarejestrowanej partii, na zmianę z nowym i pierwotnym kluczem, zwraca zatwierdzona. Nie powstaje dodatkowy wpis. Nie liczymy odmów jako udanych importów. Pierwsze małe próby wymagały ponownego logowania w testerze po zmianie relacji.

## XXXIX-01 — dwa razy 02:10

25 X 2026 w Warszawie godziny 00:10 UTC oraz 01:10 UTC są pokazywane jako 02:10. Kontrola zakłada jeden bieg zapisany z jednogodzinną różnicą. Dwa rzeczywiste wysiłki także są możliwe. Dwa syntetyczne zestawy okrążeń FIT po 12 km, osobne pozycje planu. Bez łatki obydwa zatwierdzenia przechodzą i dziennik ma 24 km. 

Osobna kopia tego samego SHA z łatką 03 Cloud II z 802c4da9aadb45baa4d3115af1077995fde1a441. Drugie zatwierdzenie zwraca 409, dziennik ma 12 km. Po decyzji „duplikat” pozostaje 12 km, po „osobny” jest 24 km. Pięć ponowień każdej decyzji zachowuje wynik. Interfejs telefonu poza próbą. Rekomendacja dla integratora — przyjąć kierunek łatki i powtórzyć na zintegrowanym SHA.

Dodatkowo po 500 par na wariant reguły porownaj. Przesunięcia 1, 2 i 3 h oraz 1 h + 120 s przechodzą z inny na moze. Przy 1 h + 121 s, czterech godzinach i dwóch zapisach telefonu pozostaje inny. Identyczny start pozostaje ten sam. Łatka badana tylko w clock.mjs. Nie powtarzano całego miesiąca z łatką.

## Kontrola po RC XXXVIII

Osobne dwa konta, Wiesław wyłączony. Po kopii jedna osoba zgłasza alarm 112, druga świadomie zamyka wcześniej otwartą sprawę przez ochronaWyjasnij. Po powrotach w dobach 1, 10, 20, 29 aktualna blokada trwa, zamknięta nie wraca. Po 30 dobach obie są nieaktywne mimo braku wyjaśnienia pierwszej. Do decyzji pozostaje reguła wygaśnięcia. Sprawdzono stan API, bez wnioskowania o eksporcie, rozpoznawaniu objawów ani jakości medycznej.

## Odtworzenie

Z pełnej kopii repozytorium na gałęzi wicedyrektor/rc39. ZIP zawiera wyłącznie ten katalog. Wymagany obiekt Git Cloud II z gałęzi claude-cloud/science-of-running. Polecenia w katalogu rc39. Wariant SMALL=1 służy wyłącznie do próby na pięciu kontach. verify.mjs porównuje obserwacje z raportem, w tym potwierdzone ryzyka.

```bash
set -e
sha256sum -c SHA256SUMS
unset SMALL
node --no-warnings loop.mjs > month.log
node --no-warnings safety.mjs > safety.log
node --no-warnings clock.mjs > clock-before.log
tmp=$(mktemp -d)
git worktree add --detach "$tmp/after" HEAD
git show 802c4da9aadb45baa4d3115af1077995fde1a441:one/sport-science/dostawa-odznaki/03-przestawiony-zegar.patch > "$tmp/03.patch"
git -C "$tmp/after" apply "$tmp/03.patch"
node --no-warnings "$tmp/after/laboratorium/wicedyrektor/rc39/clock.mjs" > clock-after.log
node verify.mjs
```
