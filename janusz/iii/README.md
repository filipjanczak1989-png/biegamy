# Janusz III • odbiór One

Uruchamiaj na kopiach lokalnych, z danymi syntetycznymi. Wymagane są Git, Node 24, Python 3.12, Playwright i Chromium. Weź kod Janusza z gałęzi codex/janusz-iii. Katalog roboczy poleceń poniżej to janusz. Wskaż osobny czysty katalog integratora jako REG, a zamrożony checkout jako ONE. Nie podawaj ścieżek do baz użytkowników. Plik rejestru jest wersjonowany. Przed każdym nowym odbiorem odśwież jego checkout i odczytaj pole kandydat.

~~~bash
git fetch origin codex/claudius-master-integration
git worktree add --detach /tmp/REG FETCH_HEAD
REG=/tmp/REG
SHA=$(node -p "require('/tmp/REG/one/koordynacja/REJESTR-WYDAN.json').kandydat")
test "$SHA" != null || exit 3
git worktree add --detach /tmp/ONE "$SHA"
ONE=/tmp/ONE
(cd "$ONE" && node one/instaluj.mjs)
python -m pip install playwright
python -m playwright install chromium
export JANUSZ_SEED=$(mktemp -d)
(cd "$ONE" && BM_DIRECTOR_HOME="$JANUSZ_SEED/$SHA" node one/product-first/director.mjs --przygotuj)
python iii/test_janusz.py
python iii/janusz.py EXPRESS "$ONE" "$REG" /tmp/wyniki/odbior
~~~

Podaj pełną ścieżkę BM_CHROMIUM, jeśli korzystasz z gotowego Chromium. Katalog nasion zawiera tylko studio testowe. Nie kopiuj go do archiwum. Bez JANUSZ_SEED studio testów mobilnych może budować się od początku, a restart i cykl wymagają przygotowanej bazy.

| Tryb | Zakres |
|---|---|
| EXPRESS | 42 osobne pary i 10 kontroli neutralnych |
| DAILY | EXPRESS, PA3-01, zapis po 310 s, cofnięcie zgody w innej karcie |
| FULL | Rozmowy, tydzień, CHAOS, profile |
| CHAOS | Formularz, prywatność, notatka, restart i opcjonalny cykl wersji |
| NIGHT | Rozmowy, CHAOS i egzamin mutacyjny |
| RELEASE | Tylko nominacja zgodna z rejestrem, FULL i egzamin |

Każdy tryb zapisuje run.json, status.json i decision.json. Numer wyjścia 2 oznacza BLOCK, 3 oznacza brak podstaw do dopuszczenia. Nie zamieniaj zakończenia procesu na zgodę. Awaria procesu lub brak raportu to INCOMPLETE. Brak sprzętu to NOT TESTED. Nie ma automatycznego PASS całego produktu. Odbiór wymaga osobnego sprawdzenia wykonania, dowodów, otwartych problemów i wymagań konkretnego wydania.

Wznawiaj identyczną komendą. Blokada SQLite w katalogu nadrzędnym chroni przed równoległą pracą runnera w tej samej lokalizacji. Sprawdzane są SHA, wolna pamięć i miejsce przed etapem. Po błędzie przerwany etap rusza od początku w nowym podkatalogu. Wcześniejsze dowody pozostają. Gotowe etapy są sprawdzane sumami. Zmiana trybu, numeru Git lub rejestru wymaga nowego katalogu. Zakończenie skryptu z nierozstrzygniętymi przypadkami pozostawia je do osobnej powtórki. Używaj jednego katalogu nadrzędnego na maszynę. Przy pracy na Intel UHD 605 zacznij od EXPRESS. Nie uruchamiaj obok innych przeglądarek testowych. Próg 1400 MiB to wstępna kontrola, bez gwarancji szczytowego zużycia.

## Odtworzenie tej kontroli

Do powtórki historycznej pobierz REG na 38a73f4add902dbc14927662e5277ba5acc07dc5, a ONE na ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Zachowaj poprzednie wyniki w osobnym katalogu. W katalogu janusz wykonaj poniższe polecenia z nowymi nazwami wyjściowymi.

~~~bash
TEST=$PWD/iii
(cd "$ONE" && node "$TEST/rozmowy.mjs" /tmp/alarm.jsonl)
python iii/ocena.py /tmp/alarm.jsonl
python iii/chaos.py "$ONE" /tmp/dwie-karty 21 27
python iii/chaos.py "$ONE" /tmp/powrot 10 11 12 7 22 23
python iii/egzamin.py "$ONE" /tmp/mutacje
python iii/restart.py "$ONE" /tmp/restart
~~~

Do historycznego cyklu przygotuj trzy odrębne katalogi Git na SHA z tabeli PA3-10 i wykonaj w każdym node one/instaluj.mjs. Ponadto przygotuj jak powyżej syntetyczne nasiono dla 435b9ed0ec85294e34c8fb07e8a5224a76eb23fc. Wskaż JANUSZ_ABC jako trzy pełne ścieżki A, B i C oddzielone separatorem ścieżek systemu. Bez tej zmiennej cykl nie jest wykonywany automatycznie. Osobne wywołanie to python iii/wersje.py KATALOG_WYNIKU A B C ONE. Potrzebny jest wolny lokalny port 8191. Skrypt tworzy jednorazową bazę, sekret i dwa profile przeglądarki. Próba powrotu przez start-git służy wyłącznie badaniu historycznych wersji syntetycznych.

Cofnięcie integracji polega na odłączeniu wywołania runnera i przywróceniu poprzedniej ścieżki Janusza. One pozostaje nietknięte. Nie przenoś wcześniejszego odbioru na inne SHA.
