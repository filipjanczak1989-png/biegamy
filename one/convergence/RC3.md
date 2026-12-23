# RC3: jeden produkt, jeszcze bez nominacji

Gałąź `codex/biegamy-rc3-convergence`. **RC3 nie jest nominowany.** Czeka na rozliczenie zmian lokalnej Astry i na niezależny odbiór całego złożenia. Nominowany RC2 to nadal `a6ebcaa7`. Wyniki prób dla dokładnego SHA podaje raport, bo żaden commit nie może zawierać wyniku własnego odbioru.

## Skład

| Składnik | Gałąź | Commit | Stan |
|---|---|---|---|
| RC2 | codex/biegamy-convergence-lab | `a6ebcaa7` | nominowany, bez zmian |
| Poprawki po audycie RC2 | codex/biegamy-rc2-poprawki | `686d5060` | odebrane zakresowo przez Astrę Cloud |
| Przejście z BiegaMy.run | codex/biegamy-migration-ready | `10d65d1d` | odebrane zakresowo przez Astrę Cloud |
| Real Athlete II | codex/real-athlete-ii | `f25ef11e` | |
| Heritage Complete | codex/heritage-complete | `cdb18c33` | |
| Real Athlete III | codex/real-athlete-iii | `f9314960` | stan opublikowany 23.12.2026 o 10:50, praca może trwać |

Poza RC3 zostają dwie gotowe gałęzie Astry Cloud, których nikt nie zlecił do tego złożenia: `codex/rc2-signature-ui` (`bb0d0302`, wspólna nawigacja i wygląd) i `codex/world-2` (`c00d8326`, World 2.0). Obie wejdą po rozstrzygnięciu czterech lub pięciu konfliktów, głównie w stylach. Decyzja należy do Filipa. Centrum uruchamiania na Windows (`codex/delivery-*`) jest osobnym programem i niczego tu nie zmienia.

## Konflikty plik po pliku

### Real Athlete II z poprawkami RC2 i przejściem

Wspólna baza `a6ebcaa7`. Zmienione po obu stronach: pięć plików, konflikt w jednym.

| Plik | Rozstrzygnięcie |
|---|---|
| `one/serwer.mjs` | **konflikt.** Lista stron z obu stron, w tym `/mfa.mjs` i `/historia.mjs`. Od Real Athlete II: czuwanie na kartę przeglądarki, najwyżej cztery na sesję, i zakresy trenera przekazywane do One |
| `one/klub.mjs` | bez konfliktu: moduł historii i potwierdzenia odczytu |
| `one/heritage/wspolny.mjs` | bez konfliktu: zmniejszanie zdjęć i powód braku publikacji |
| `one/styl.css` | bez konfliktu: pokaz studia i menu na telefonie |
| `one/convergence/mutacje.mjs` | bez konfliktu: obie listy |

`genesis.przytnijOdpowiedz` zniknęło. Zakresy zgód pilnuje teraz samo One (`zakresyRaportu`, `prawa`), czyli zadania A4 i A23 są zamknięte.

### Heritage Complete

Wyrasta z `10d65d1d`, konfliktów nie było. Zmienione po obu stronach i sprawdzone ręcznie:

| Plik | Co się spotkało |
|---|---|
| `one/migracja/przeklad.mjs`, `rozliczenie.mjs` | nieznany wynik pojedynku zostaje nieznany, a trening znany z One nie wchodzi drugi raz |
| `one/migracja/wczytaj.mjs` | wczytanie zdjęć po społeczności, przed księgą rekordów |
| `one/convergence/dawne.mjs` | historia akcji dla jednej osoby i żywy licznik trwającej akcji |
| `one/heritage/wspolny.mjs`, `one/styl.css` | awatary i zmniejszanie zdjęć na urządzeniu |

### Real Athlete III

Wyrasta z `f25ef11e` i zawiera ręczną kopię plików z `10d65d1d`. Konflikty: siedem, wszystkie z powodu tej kopii.

| Plik | Rozstrzygnięcie |
|---|---|
| `one/convergence/centrum.mjs`, `centrum.css`, `dawne.mjs`, `widok-historii.mjs` | kopia bez zmian, więc zostaje wersja z historii razem z tym, co doszło później |
| `one/convergence/mapa-danych.mjs` | wersja 5 lokalnej Astry: treść i wątek rozmowy |
| `one/heritage/wspolny.mjs` | napisy dla awatara z Heritage Complete, a obok powód braku publikacji z Real Athlete III |
| `one/styl.css` | obie zmiany |

Zamek przejścia (`one/genesis/migracja.mjs`) zostaje w wersji z `10d65d1d`.

## Co jest nowe dla ludzi

| Kto | Co |
|---|---|
| Zawodnik | Zapisuje bieg z pliku GPX bez planu, pisze do trenera własnymi słowami, układa plan w generatorze, wstawia dawny posiłek jeszcze raz, zaznacza ulubione przepisy |
| Zawodnik | Kalendarz pokazuje dystans, czas i tempo zadanego treningu |
| Każdy | Awatar po ocenie moderatora. Zdjęcia i awatary ze starej aplikacji da się przenieść |
| Każdy | Historia akcji, odznak i pojedynków. Przy trwającej akcji jest odnośnik do żywego licznika |
| Tester | Przed wejściem widzi regulamin i politykę prywatności i przyjmuje regulamin. Bez tego nie powstaje profil i nie otwiera się One. Kopia danych i usunięcie konta działają zawsze |
| Filip | `biegamy-one gotowosc beta` wypisuje, czego brakuje przed zaproszeniem ludzi. Kolejność: `one/hosting/BETA.md` |

## Licznik „Dla Fabianka”

Licznik jest jeden, w starej bazie, i liczy go jej własna funkcja. Zegarek połączony w starej aplikacji zasila go bez otwierania strony, bo trening zgłasza serwer intervals.icu. One nie prowadzi drugiego licznika.

- `biegamy-one przejscie beta licznik` dopisuje do starej bazy tylko biegi i marsze, które zna samo One: z telefonu, z pliku GPX, z zegarka połączonego wyłącznie w One. Historii nie zmienia i niczego nie kasuje.
- Trening z obu aplikacji liczy się raz. Łączy go numer, a bez numeru ta sama zasada, którą stara aplikacja łączy zegarek z ręcznym wpisem. Podobne, lecz niepewne, trafiają na listę do decyzji i licznika nie ruszają.
- Poprawka dystansu w One idzie do licznika. Limit 100 km na osobę i dobę pilnuje stara baza.
- Dowód na jednej osobie przez wszystkie moduły: `one/rc3-wspolne.test.mjs`. Pełne przypadki: `one/migracja-licznik.test.mjs`.

## Błędy znalezione przy składaniu

| Błąd | Skutek dla ludzi | Gdzie był |
|---|---|---|
| Bieg zapisany w One, a osobno dostarczony do starej bazy z zegarka, wracał przy dogrywce jako drugi trening | podwójne kilometry w dzienniku i w społeczności | przejście, także `10d65d1d` |
| W kopii danych własne wiadomości zawodnika były podpisane jako słowa trenera, a trener nie dostawał swoich | nieprawdziwa i niepełna kopia danych | One i Convergence, także RC2 |
| Trwająca akcja miała w One liczbę z dnia przejścia podpisaną jak wynik organizatora | dwie różne liczby dla tej samej akcji | Heritage Complete w złożeniu |
| Zdjęć i awatarów nie dało się przenieść poleceniem przejścia, tylko z kodu | w dniu przejścia zniknęłyby zdjęcia | styk Heritage Complete i przejścia |
| Tester nigdzie nie widział regulaminu ani polityki prywatności | wejście bez informacji o danych | wejście do One, także RC2 |
| Serwer Bety zainstalowany przed zgodą nie przechodził na wydanie ze zgodą, a odrzucona aktualizacja nie mówiła dlaczego | w dniu otwarcia Filip stałby przed niejasnym komunikatem | instalator, także `10d65d1d` |

## Miejsca styku dla dalszych prac

- **Ręczny wpis biegu.** One go nie ma: jest zegarek, plik i telefon. Nowy wpis ma iść przez `one/bramka-fit.mjs`, tak jak `gpx`, z własnym `dostawca` i zmianą nazwy tylko w `ZEWNETRZNE` i liście w `popraw`. Licznik, powrót i dogrywka przyjmują każdego dostawcę bez zmian. Podobny bieg tego samego dnia ma czekać na decyzję osoby.
- **Kopia plików zamiast scalenia.** Real Athlete III ma w gałęzi ręczne kopie plików Convergence. Następna praca lokalnej Astry powinna wyrastać z tej gałęzi. Wtedy konfliktów nie będzie.
- **Nowa kolumna lub tabela** wymaga wpisu w `one/convergence/mapa-danych.mjs` i podniesienia `WERSJA_MAPY`. Pilnuje tego `convergence-usuwanie.test.mjs`.
- **Zdjęcia do przejścia.** Pobiera je człowiek, wybiera `one/migracja/obrazy.mjs`, wczytuje `one/heritage/import-obrazow.mjs`.

## Zmiany w plikach innych właścicieli, do przyjęcia

| Plik | Zmiana | Kto |
|---|---|---|
| `one/heritage/wspolny.mjs` | trwająca akcja: odnośnik do żywego licznika, a liczba podpisana dniem przejścia | Astra Cloud |
| `one/styl.css` | kolor odnośników w treści | lokalna Astra |

## Jak odebrać

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs --mutacje --logi /katalog/poza/repo
node --test one/rc3-wspolne.test.mjs one/migracja-licznik.test.mjs one/migracja-obrazy.test.mjs one/convergence-regulamin.test.mjs one/hosting-gotowosc.test.mjs
node one/hosting/vps/proba-instalatora.mjs
```

## Czego to nie dowodzi

Działania na prawdziwym serwerze, z prawdziwym Supabase i intervals.icu, na prawdziwym telefonie i zegarku. Zgodności z prawem. Zachowania na danych rzeczywistych. Zamki Bety, przejścia i biegów z pliku są zamknięte.
