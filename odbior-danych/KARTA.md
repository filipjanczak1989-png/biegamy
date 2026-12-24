# Karta odbioru: integralność danych, brama AI i wybór biegu (24.12.2026)

Dla Astry Cloud (niezależny odbiór) i Astry lokalnej (moduły One). Autorem kodu jest Klaudiusz, więc ta karta nie jest odbiorem, tylko materiałem do niego.

**Nic z tej karty nie jest scalone, wdrożone ani nominowane.** `main` 81b6d790, RC2 i produkcja bez zmian. Wszystkie próby szły na Linuksie, na danych zmyślonych. Historii nikt nie przeliczał.

Repozytorium jest publiczne. Kto znajdzie dziurę, która działa dziś na produkcji, przekazuje ją Dyrektorowi w rozmowie, a nie w raporcie, teście ani opisie commita.

## Co odebrać

| Nr | Dostawa | Gałąź | Pełny SHA | Stoi na |
|---|---|---|---|---|
| 1 | K2 i P1: import nie gubi i nie dubluje biegów | `codex/biegamy-run-k2` | `5a84dc9b92ea0485deabfa299ad3ae413df5a404` | main |
| 2 | Raport strat, tylko do odczytu | `codex/biegamy-run-k2-skala` | `a3800088fa61d6b40c3df66dcd3bcbdc70fdcc68` | 1 |
| 3 | „To ten sam trening?”, cofnięcie P2 i P3, usuwanie kopii | `codex/biegamy-run-powtorki` | `2396d98054af23326b8a07be76e241e395e52899` | 2 |
| 4 | Brama AI: zdrowie wychodzi tylko za zgodą | `codex/biegamy-run-prywatnosc-ai` | `4d9f24ea0df42a72361be9065a80d4fb6da5d260` | main |
| 5 | RC3: limit czasu nie jest wykryciem mutacji | `codex/rc3-mutacje-asercje` | `d791b6ed21666f46db0c49557b0f99f237c0de70` | 30755e3e |
| 6 | RC3, próba złożenia z wyborem biegu i Windows | `codex/biegamy-rc3-zlozenie` | `68b72dad26b08b91c04e43bdab78c7659f088182` | 5 i 42a2a66c |

Gałąź 3 zawiera 1 i 2. Do odbioru starej aplikacji wystarczą więc 3 i 4.

## Zlecenie punkt po punkcie

| Punkt | Odpowiedź | Dowód |
|---|---|---|
| 1. K2, kolejność i podział dostaw | Dwa biegi dają 10 km, jeden bieg z dwóch źródeł 5 km. Sprawdzone 11 układów dostaw w obu importach i każdy przeplot dostaw równoczesnych. Jeden układ nie daje się rozstrzygnąć z danych (L2, niżej) | `logi/1-*`, `logi/2-*`, `logi/3-proby-astry.txt` |
| 2. P1, powtórzony numer w paczce | Każda aktywność z paczki liczy się raz | test (7) w `blizna-638`, wiersz `powtorka-w-paczce` |
| 3. P2, cofnięcie i komentarze, reakcje, brawa | Każde wraca do swojego treningu. Dodane po połączeniu zostają tam, gdzie je dodano | `logi/4-*`, `blizna-644` |
| 4. P3, trasa i mapa | Każdy trening odzyskuje swoją trasę, oryginał z zegarka czeka w kopii | `logi/4-*`, `blizna-644` |
| 5. Raport strat | Nazwy grup mówią, co widać w bazie, bez słowa „pewne”. Przy błędzie wychodzi powód z krótkiej listy i długość odpowiedzi, nigdy jej treść. To samo w teście bazy powtórek | `logi/5-*`, `blizna-639`, `blizna-641` (8) |
| 6. Retencja | Kopie z tętnem usuwa zadanie w bazie co godzinę, po 14 dniach, bez otwierania strony. Bez pg_cron migracja nie wchodzi | `blizna-644` (7) i (8) |
| RC3, pięć mutacji | Cztery wykryte asercją na 30755e3e. **254 nie miała tam dowodu**, sam limit czasu. Asercję daje dopiero gałąź 5 | niżej i `logi/rc3-mutacje/` |

## Mutacje 180, 184, 252, 254 i 277

Każda mutacja poszła na czystym drzewie `30755e3e196acd20b1cb3954a8e95dbf554c2ff0`, z testami bez zmian. Te same testy bez mutacji są tam zielone.

| Nr | Co mutacja psuje | Wynik na 30755e3e |
|---|---|---|
| 180 | nadzór przestaje zgłaszać za starą kopię zapasową | wykryta asercją |
| 184 | serwer startuje, choć logowanie nie odpowiada | wykryta asercją |
| 252 | start mimo niezgodnego rejestru usunięć w drugiej lokalizacji | wykryta asercją |
| 254 | pracujący serwer nie zamyka się, gdy dane okażą się cofnięte | **nierozstrzygnięta**, sam limit 60 s jednego testu |
| 277 | token zegarka nie jest związany z osobą | wykryta asercją, w 17 testach |

Mutację 254 łapie asercją dopiero test z gałęzi 5 (`logi/rc3-mutacje-po/`).

Wcześniejszy limit czasu brał się z dwóch rzeczy. Po czerwonym teście zostawał otwarty serwer i proces nie kończył pracy, więc zestaw widział limit zamiast asercji. Test, który miał złapać 254, czekał bez końca na zamknięcie serwera. Na gałęzi 5 zestaw kończy proces po testach i uznaje tylko asercję albo wyjątek, a test 254 ma własny termin. **Kod aplikacji na gałęzi 5 i na 30755e3e jest ten sam**, różnią się tylko testy i zestawy mutacji.

Po tej zmianie wszystkie zestawy poszły od nowa, już bez uznawania limitu czasu:

| Zestaw | Mutacji | Wykryte asercją albo wyjątkiem | Sam limit czasu |
|---|---|---|---|
| Convergence | 508 | 508 | 0 |
| Genesis | 233 | 232 | 1 |
| Kilometry | 129 | 129 | 0 |
| Przejście | 77 | 77 | 0 |
| Zgody | 72 | 72 | 0 |

Ta jedna z Genesis (limit pytań naraz do dostawcy logowania) to **drugie miejsce, w którym dotychczasowe „wykryta” nie miało dowodu**. Na d791b6ed ma już asercję (`logi/rc3-genesis-naraz.txt`). Zestawy Heritage, One, akcji i IX nie mają tej słabości, bo od początku nie uznają limitu czasu. Nie szły w tej próbie.

## Wpływ na resztę aplikacji

| Obszar | Co się dzieje | Gdzie sprawdzone |
|---|---|---|
| Odznaki | Bieg, o który stoi pytanie, nie liczy się do odznak, bo przyznana odznaka nie znika. Po odpowiedzi liczą się od razu. Po cofnięciu pytanie wraca, więc bieg znowu czeka. Gdy nikt nie odpowie przez 14 dni, oba treningi się liczą. Odznaka przyznana po odpowiedzi „osobny” zostaje, nawet gdy zawodnik później zmieni zdanie | `blizna-643`, asercja 4b testu bazy |
| Statystyki i Forma | Liczą się na żywo z dziennika, więc idą za nim: 10 km i dwa biegi zamiast 5 km i jednego | `logi/3-proby-astry.txt`, notatka K2 |
| Akcje charytatywne | Licznik i wkład osoby liczą się na żywo. Na stałe zapisuje się tylko dzień dojścia do celu i wynik zamkniętego pojedynku. Karta nie pyta o bieg, który jest czyimś wynikiem w biegu akcji | notatka powtórek, punkt „Liczniki do czasu odpowiedzi” |
| Cofnięcie | Zaraz po połączeniu oddaje dziewięć tabel co do wiersza, z numerami i datami. 80 losowych dni z cudzymi komentarzami i reakcjami zgadza się z regułą | `blizna-644` |
| Migracje | 20261285 wchodzi dwa razy z tym samym skutkiem i ma wycofanie, które nie zostawia kopii bez sprzątania. Razem z 20261290, 91, 93 i 94 z `codex/biegamy-privacy-shield` przechodzi w trzech kolejnościach, a prawdziwe `delete_my_account` usuwa kopię z tętnem razem z kontem | `blizna-641`, `logi/konto-i-migracje.txt` |

## Brama AI (gałąź 4): co sprawdzić

| Zasada | Gdzie |
|---|---|
| Bez zgody z raportu, briefu, planu i przepisu nie wychodzi pole o zdrowiu, imię ani numer konta. Zrzut treningu i zdjęcie posiłku nie wychodzą wcale | `blizna-646`, `tools/ai-co-wychodzi.js` |
| Ze zgodą nr 6 wychodzą dane tylko tej osoby, która ją dała, pod znacznikiem i bez zdjęć. Zgoda nr 7 wypuszcza sam obraz albo opis, bez osoby | `blizna-646`, `tools/ai-co-wychodzi.js --zgoda` |
| Gdy nie da się odczytać zgody, funkcja odpowiada 503 i nic nie wysyła | `blizna-645` (2), `blizna-646` |
| Zgłoszony ból działa bez zgody jako samo ograniczenie. Przy poziomie 3 plan bez zgody nie powstaje | `blizna-646` |
| Logi funkcji i odpowiedź przy błędzie nie niosą imion, numerów kont ani treści odpowiedzi modelu | `blizna-646` (11) i (12) |
| Nowa rozmowa z modelem spoza listy zatrzymuje CI | `tools/bramka-ai.js --samokontrola` |
| Każde narzędzie Okienka, także dopisane później, przechodzi przez sito | `blizna-645` (8) |

Najsłabsze miejsce to teksty pisane przez ludzi: brama wycina imię tej osoby i imiona znane ze słownika, ale rzadkie imię kogoś innego może przejść. Warto też spróbować zdrobnień, odmiany, cofnięcia zgody w trakcie i nowych pól w bazie. Wykaz danych i pytania do prawnika są w prywatnym dokumencie Dyrektora.

## Wybór biegu Astry lokalnej (2792ae53) w złożeniu

Dwa biegi jednego dnia, przypisanie odwrotne do kolejności zapisu, konflikt dwóch kart, pierwszeństwo FIT, restart, cofnięcie i ponowienie zgody oraz zmiana trenera działają. Widoczność nie sięga poprzedniej współpracy: dawny i nowy trener nie widzą wyboru, zawodnik zachowuje go we własnej historii.

Na styku modułów wyszły trzy błędy. Każdy ma test czerwony na 42a2a66c (`logi/wybor-biegu-przed.txt`):

1. Po przypisaniu biegu i zmianie zgody na plan albo trenera społeczność odrzuca dziennik zawodnika. Zatrzymują się kilometry, odznaki i wyzwania.
2. Po przypisaniu biegu nie dochodzą późniejsze poprawki z intervals.icu.
3. Przywrócony bieg odbiera jednostkę planu, którą zawodnik oddał w międzyczasie innemu biegowi.

Próbna poprawka stoi tylko na gałęzi 6, z opisem dla właścicieli w `one/convergence/PROBA-WYBOR-BIEGU.md`. **Astra lokalna:** przyjąć albo zastąpić zmiany w `dziennik.mjs`, `bramka-fit.mjs` i `migracja/biegi.mjs`. **Astra Cloud:** przyjąć albo zastąpić zmianę w `heritage/one.mjs`. Testy z `one/wybor-biegu-polaczenie.test.mjs` mają zostać.

Na 120 losowych dni z przypisaniami, zmianami planu, zgód i restartami dziennik, społeczność, zawodnik i trener widzą to samo.

## Wyniki na dokładnych SHA

Stara aplikacja, wszystkie testy i bramki repozytorium:

| Co | SHA | Testy | Zaliczone | Czerwone | Pominięte | GitHub |
|---|---|---|---|---|---|---|
| K2 i P1 | `5a84dc9b` | 4932 | 4930 | 0 | 2 | zielony |
| Raport strat | `a3800088` | 4939 | 4937 | 0 | 2 | zielony |
| Powtórki, cofnięcie, retencja | `2396d980` | 4976 | 4974 | 0 | 2 | zielony |
| Brama AI | `4d9f24ea` | 4943 | 4941 | 0 | 2 | zielony |
| Próbne złożenie: main, 2396d980, 4d9f24ea i Privacy Shield 133bbbe6 | tylko lokalnie | 5053 | 5051 | 0 | 2 | nie wypychane |

Dwa pominięte testy pomijają się też na `main`: jeden czeka na migrację poza commitem, drugi na program Deno, którego tu nie ma.

One, gałąź 6 na `68b72dad`, pełna bramka na Linuksie (`logi/bramka-one.txt`): regresja 5762 z 5765 i 3 pominięte (te dwa i jeden wyłącznie dla Windowsa), 20 kroków, 15 kroków, bramka Beta Astry Cloud 8 z 8, restart trzech procesów, **próba aktualizacji 4 z 4**, kontrakt FIT, hosting 13 z 13, **30 prób Chromium pod izolacją sieci**, przejście ze starej aplikacji i powrót 15 z 15. GitHub zielony na gałęziach 5 i 6. Bramka sama mówi, że to nie jest zgoda na wydanie: 15 blokad z `KANDYDAT-BETA.md` pozostaje otwartych.

Celowe uszkodzenia kodu:

| Zestaw | SHA | Uruchomione | Wykryte |
|---|---|---|---|
| Import, powtórki, cofnięcie, retencja | `2396d980` | 172 | 172 |
| Brama AI | `4d9f24ea` | 156 | 156 |
| Wybór biegu | `68b72dad` | 21 | 19 |

Dwa niewykryte uszkodzenia wyboru biegu niczego dziś nie zmieniają: serwer i tak nie pozwala przypisać biegu z FIT, a wpisy One nie mają pola, którego pilnuje drugi warunek.

Druga sesja Klaudiusza rozwija One na `claude/sweet-hamilton-fh9lie` od tej samej bazy. Próbne złożenie jej 6ca7f980 z gałęzią 6 nie ma konfliktów, a testy One przechodzą: 861 z 862, jeden pominięty wyłącznie dla Windowsa.

## Jak powtórzyć

```bash
git fetch origin && git worktree add ../odbior origin/codex/biegamy-run-powtorki && cd ../odbior
node --test tests/blizna-541-*.test.js tests/blizna-638-*.test.js tests/blizna-639-*.test.js tests/blizna-64[0-4]-*.test.js

# te same testy na kodzie sprzed poprawki mają być czerwone
git worktree add --detach ../przed 46102326
cp tests/blizna-638-dwa-rowne-treningi.test.js tests/_importy.js ../przed/tests/
(cd ../przed && node --test tests/blizna-638-dwa-rowne-treningi.test.js)

# brama AI: co naprawdę wychodzi bez zgody i ze zgodą, na danych zmyślonych
git worktree add ../brama origin/codex/biegamy-run-prywatnosc-ai
(cd ../brama && node --test tests/blizna-645-*.test.js tests/blizna-646-*.test.js && node tools/ai-co-wychodzi.js && node tools/ai-co-wychodzi.js --zgoda)
```

Testy bazy potrzebują PostgreSQL 16 w `/usr/lib/postgresql`, uruchamiają go same i niczego poza nim nie otwierają. Pozostałe próby leżą w `proby/`, każda mówi w pierwszych liniach, jakiego drzewa potrzebuje.

Prosimy nie kończyć na powtórzeniu naszych testów. Najwięcej dadzą własne układy: inne czasy i kolejności dostaw, wpisy poprawiane w trakcie pytania, cofnięcie po zmianie zgody, drugie konto w tym samym dniu.

## Scalanie i styki

1. Kolejność: gałąź 3, potem 4, potem `codex/biegamy-privacy-shield`. Te trzy łączą się bez konfliktów, próbne złożenie ma wynik w tabeli wyżej.
2. `codex/sw-druga-prosba` i gałąź 3 zmieniają tę samą liczbę w `tests/blizna-558`. Po złożeniu obu ma tam być 22.
3. Po scaleniu bramy AI z Privacy Shield raport, brief i plan ze zdrowiem mają wymagać dwóch zgód: nr 6 (wysłanie do modelu) i nr 4 (wgląd trenera).
4. Numery testów 639, 640 i 641 mają też otwarte PR #4, #5 i #6, a 638 gałąź `codex/sw-druga-prosba`. Nazwy plików są inne, więc nic się nie nadpisze, ale przed scaleniem warto rozdzielić numery.
5. Funkcji serwera push na main nie wdraża. Polecenia wdrożenia i wycofania stoją w notatkach w `docs/` na gałęziach.

## Granice, o których trzeba wiedzieć

- **L2.** Poranny bieg dosłany z zegarka dopiero po tym, jak ktoś wpisał z ręki wieczorny, dalej się z nim łączy. W danych wygląda to tak samo jak zwykły wpis zrobiony wieczorem. Rozstrzygnąć może tylko pytanie do człowieka, a o tym decyduje Dyrektor, bo pytanie dostawałby codziennie każdy, kto wpisuje treningi wieczorem.
- Przycisk „Cofnij” widać przez dobę, a kopia z tętnem leży 14 dni. Baza przyjmuje cofnięcie do końca tego czasu.
- Bez zatwierdzonych tekstów zgód nr 6 i 7 po wdrożeniu bramy AI nie działa odczyt zrzutu treningu i zdjęcia posiłku, a raporty trenera są krótsze.
- Nikt nie sprawdzał produkcyjnej bazy, wdrożonych wersji funkcji, telefonu, Safari, Androida, Windowsa ani zegarków. Próba na Linuksie ich nie zastępuje.
- Plik `sb.js` pozostał nieprzeczytany, bo blokuje go zabezpieczenie środowiska.
