# Odbiór końcowy przed Nowym Rokiem

Operacja NEW YEAR, FINAL TWELVE. Kod `76ff891ab6490edb4848d8ff09f1374c88e66ee7` na gałęzi `codex/biegamy-convergence-lab`, Genesis `67c159acb65672be0cecb2bf6923610f675b8130` na `codex/biegamy-genesis-foundation`. Wszystkie bramki i zestaw Astry Cloud biegły dokładnie na tym commicie. Commit z raportem zmienia wyłącznie ten plik i pliki wyników.

Raport pisze autor Genesis, Convergence i hostingu, więc nie jest to audyt. Raport RC1 jest w commicie `07570dd`.

## Wynik

- **Kandydat do odbioru: tak.** 11 bramek i 6 zestawów mutacji przeszło na czystej kopii.
- **RC2: jeszcze nie.** Astra Cloud oddała swoje poprawki i są włączone. Brakuje zmian lokalnej Astry. Lista jest w `KANDYDAT-BETA.md`.
- **Wydanie Bety: nie.** Otwartych jest 15 blokad. Trzy z nich to rzeczy, które dopiero ta runda ujawniła albo nazwała: pojemność One, brakujące polecenia i historia po zmianie trenera.

## Punkty zadania

| Zadanie | Ocena | Dowód i zastrzeżenia |
|---|---|---|
| Końcowy odbiór PR #10 | zaliczony | `ODBIOR-PR10.md`. Zmiana poprawna, czeka na osobną zgodę |
| Czy scalenie PR #10 uruchomi wdrożenie | sprawdzone | Tak, uruchomi. Treść strony się nie zmieni, zmieni się tylko numer wersji. Metoda: squash |
| B3, adapter rzeczywistego logowania | zaliczony w laboratorium | Próbny wydawca na tym samym komputerze, 47 podrobionych lub niepasujących żetonów odrzuconych. Bez kontaktu z prawdziwym Supabase |
| Istniejące konta bez ponownej rejestracji | da się | `KONTA-BIEGAMY.md`. Ten sam e-mail i hasło. Potrzebne sprawdzenie klucza podpisu w panelu Supabase |
| B10, kopia danych | zaliczony | Zgodna co do rekordu z faktami zapisanymi przed jej wykonaniem |
| B10, usunięcie konta | zaliczony | Pięć baz, kopie zapasowe i druga lokalizacja. Wznowienie po awarii. Okres przechowywania dowodów zgód czeka na prawnika |
| Hosting, HTTPS, kopie, monitorowanie, wycofywanie | zaliczony na komputerze próbnym | `one/hosting/HOSTING.md`. Bez prawdziwego serwera, domeny i systemd |
| Moderacja przez wyznaczone osoby | zaliczony | Właściciel wyznacza osobę i zakres: tylko zdjęcia albo także zgłoszenia |
| Wcześniejsze zabezpieczenia | zachowane | Bramka FIT One nietknięta, w nowej organizacji nadal 403. Tryb `beta` zamknięty w kodzie |
| RC2 po poprawkach obu Astr | **częściowy** | Heritage RC2 włączony, One czeka |

## Bramki kandydata

Linux, 2 vCPU, 8 GB RAM, Node 24.12.0, strefa Europe/Warsaw, Chrome bez okna. Surowy wynik: `KANDYDAT.json`, ruch sieciowy prób: `SIEC.json`.

| Bramka | Wynik | Czas |
|---|---|---|
| Pełna regresja | 5435/5437, pominięte 2 | 152 s |
| 20 kroków, organizacja syntetyczna | 19 zaliczonych, 1 częściowy | 1 s |
| 15 kroków, dowolna nowa organizacja | 12 zaliczonych, 2 częściowe, 1 niezaliczony (krok 7: bramka FIT zamknięta celowo) | 1 s |
| C1 i C2 | 3/3 | 1 s |
| Heritage z wymaganym zatwierdzeniem FIT | kod 0, 17 kroków | 1 s |
| Bramka Beta Astry Cloud | 8/8 | 23 s |
| Restart trzech procesów | OK | 2 s |
| Aktualizacja z Convergence III i z RC1, powrót | 2/2 | 5 s |
| Docelowy kontrakt FIT w kopii | OK, testy bramki One z łatą 45/45 | 5 s |
| Hosting bez sieci zewnętrznej | 9 z 9 kroków | 7 s |
| Chromium pod izolacją | 14/14, zero nieoczekiwanych hostów | 235 s |
| Mutacje Genesis | 179 na 179 wykryte | 529 s |
| Mutacje Convergence i hostingu | 169 na 169 wykryte, w dwóch częściach (90 i 79) | 1169 s |
| Mutacje Heritage | 25 na 25 wykryte | 13 s |
| Mutacje One | 32 na 32 wykryte | 5 s |
| Mutacje akcji One | 10 na 10 wykryte | 1 s |
| Mutacje IX One | 138 na 138 wykryte | 81 s |

Werdykt zapadł przy drugim podejściu. Bramki przebiegły w pierwszej kopii, ale jej historia git była ucięta i kontrola składu słusznie odmówiła. Wznowienie w kopii z pełną historią przyjęło te same wyniki dopiero po ponownym sprawdzeniu dowodów w logach. Godziny zakończenia każdej bramki są w `KANDYDAT.json`.

**20 kroków było 20 z 20, a jest 19 i jeden częściowy.** Kod się nie pogorszył, tylko ocena stała się uczciwsza. Krok „cel” zaliczałem w RC1 na celu z danych wzorcowych. Nowa osoba już ich nie dostaje, a One nie ma polecenia, żeby ustawić własny.

Dwa pominięte testy są te same co poprzednio: jeden wymaga Deno, drugi pliku migracji spoza tego commitu. W tej samej kopii osobno: Genesis 71/71, Heritage 89/89, Convergence 81/81, hosting 9/9. To podzbiory regresji, nie dodatkowe testy.

## Niezależny zestaw RC2 Astry Cloud

Zestaw `one/qa-rc2` z Cloud Lab `ec70b66c`, jej własnym programem odbiorowym, na czystej kopii tego commita, w trybie kalibracji. RC2 nikt jeszcze nie nominował.

| Część | Bez zmian | Z `zestaw-rc2.patch` | To samo w kopii z otwartą bramką FIT |
|---|---|---|---|
| Kontrakty (7) | 1: świat próby nie powstaje, bo numer konta nadaje teraz serwer | 6. Nie przechodzi FIT w nowej organizacji (B6) | 7 |
| Migracja (1), kopie i akcje (2), odznaki (5) | wszystkie | wszystkie | nie dotyczy |
| B10 (1) | 0: serwer odmawia kodem 400, a zestaw uznaje tylko 401, 403 i 404 | 1 | nie dotyczy |
| Ekrany Chromium | 41 z 41, bez błędów | 41 z 41, bez błędów | nie dotyczy |
| Genesis (6) i tętno (1) | 7 | nie dotyczy | nie dotyczy |
| **Razem** | **niezaliczony** | **niezaliczony, jedna przyczyna: B6** | |

Łata zmienia dwa miejsca w samym zestawie, nie w aplikacji. Czeka na przyjęcie przez autorkę.

## Błędy znalezione w tej rundzie

W moim kodzie, naprawione. Punktów 1 i 3–6 pilnują testy i mutacje, punktu 2 próba hostingu, a punkt 7 sprawdziłem ręcznie:

1. Sesję zawodnika otwartą samym hasłem dało się przełączyć w rolę trenera wewnątrz One, z pominięciem drugiego składnika.
2. Pośrednik HTTPS przepuszczał zapis z obcej strony, choć jego konfiguracja przechodziła walidację.
3. Bez zgody na plan trener widział numery zleceń w raporcie serii (znalazła Astra Cloud) i cel tygodnia w raporcie biegów.
4. Kopia danych trenera zawierała powody wpisane przez zawodnika.
5. Dwie kopie zapasowe z tej samej sekundy układały się losowo, więc „ostatnia” bywała starsza. Wyszło, gdy próba raz przeszła, a raz nie.
6. Nowa osoba dostawała plan, cel i tempo z danych próbnych.
7. Mój program mutacji potrafił zawisnąć i zostawić działające procesy. Teraz ma limit, sprząta po sobie i nie rusza na czerwonym zestawie.

W One, naprawione próbnie na tej gałęzi, do przyjęcia przez lokalną Astrę:

1. **Odejście osoby z rezerwacją, kolejką albo trwającą wizytą zatrzymywało start całego serwera (503).** To najpoważniejszy błąd tej rundy.
2. Typ treningu ginął przy zatwierdzaniu FIT, więc interwały liczyły się do odznak jako spokojne biegi.

Nienaprawione, z zadaniami w `CONVERGENCE.md`: B7, B13, B14, B15.

## Decyzje dla Filipa

1. Scalenie PR #10 (B12).
2. Sprawdzenie w panelu Supabase, jakim kluczem podpisywane są żetony, i zgoda na osobny, pusty projekt próbny (B3).
3. Serwer, subdomena i druga lokalizacja kopii (B4).
4. Pierwszy moderator i krótkie zasady treści (B9).
5. Prawnik: polityka prywatności One i okres przechowywania dowodów zgód (B10).
6. Czy rytmy, podbiegi i fartlek mają liczyć się do odznaki za interwały. Dziś nie liczą się do żadnej odznaki za rodzaj biegu.

## Czego nie sprawdzono

Prawdziwy Supabase, prawdziwy serwer i domena, systemd. Android, Windows, OBS, kamery, zegarki i pliki FIT z prawdziwych urządzeń. Prawdziwe dane. Obciążenie wieloma osobami naraz: One ma dziś limit 99 profili i 100 sesji. Czytnik ekranu i pełna zgodność z WCAG.
