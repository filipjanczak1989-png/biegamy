# Wspólne środowisko dla Claude Code i Codex

Sprawdzone w dokumentacji 28.12.2026. Nic nie zostało zainstalowane, włączone ani kupione.

## Co naprawdę potrafią narzędzia

| Narzędzie | Fakty | Wniosek dla nas |
|---|---|---|
| Claude Code CLI | Minimum to 4 GB RAM i Windows 10 1809. Na zwykłym Windows nie ma izolacji poleceń, jest w WSL 2. Czyta `CLAUDE.md` | Na komputerze Dyrektora najwyżej jedna sesja, bez Chrome i One obok |
| Codex CLI i aplikacja | W planach ChatGPT. Windows 11 zalecany, Windows 10 „najlepszym staraniem”. Czyta `AGENTS.md`, a nie `CLAUDE.md` | Astry nie dostawały dotąd żadnych zasad z repozytorium. `one/AGENTS.md` już jest, Codex otwarty w folderze `one` czyta go sam |
| Codex w chmurze | Każde zadanie ma własną maszynę u dostawcy i kończy się propozycją zmian | Tu powinny pracować Astry chmurowe |
| Sesje Claude w chmurze | Jak wyżej. Sesje Claude mogą pisać do siebie, także między komputerami i chmurą | Ułatwia pracę Klaudiuszom. Z Codexem nie rozmawiają |
| Zespoły agentów w Claude Code | Eksperyment, domyślnie wyłączony. Jedna sesja, bez wznawiania pomocników, zużycie rośnie z liczbą członków | Nie nadaje się na nasz stały zespół |
| Git worktree | Osobny katalog na gałąź, wspólna historia | Tak, w chmurze. Lokalnie najwyżej dwa: bieżące i poprzednie |
| GitHub Actions | Zwykłe maszyny są bezpłatne w publicznym repozytorium, do 20 zadań naraz w darmowym planie | Pełne próby robimy tam, a nie na komputerze Dyrektora |
| GitHub Issues i Projects | Dobre jako tablica, ale w publicznym repozytorium widzi je każdy | Dopiero po decyzji o widoczności |
| Sekret z subskrypcją w Actions | `claude setup-token` daje żeton związany z kontem osoby, która go utworzyła | Nie teraz. Publiczne repozytorium i osobisty żeton to zły układ |

Źródła: code.claude.com/docs (setup, agent-teams, cross-session-messaging, github-actions), developers.openai.com/codex (windows, cli, cloud), docs.github.com (billing, limits).

## Wariant 1: od jutra, 0 zł

Repozytorium jest jedynym miejscem wymiany. `STAN.md`, `TASKS.md`, `REJESTR-WYDAN.json` i `KNOWN-ISSUES.md` leżą na mojej gałęzi. Dyrektor wkleja agentowi jedno stałe zdanie:

> Pobierz `codex/claudius-master-integration`, przeczytaj `one/AGENTS.md` i wykonaj swoje zadanie z `one/koordynacja/TASKS.md`. Wynik zapisz na własnej gałęzi i podaj mi jej nazwę oraz pełny numer.

- Rozwiązuje: noszenie dokumentacji, sprzeczne wersje, brak wiedzy o stanie.
- Nie rozwiązuje: ktoś musi agenta obudzić.
- Ryzyko: ja jestem wąskim gardłem. Zastępstwo: Astra Cloud I według `ZASADY.md`.

## Wariant 2: docelowy dla obecnej ekipy, 0 zł ponad subskrypcje

Do wariantu 1 dochodzi tablica GitHub Projects z zadaniami jako Issues i jeden workflow, który po każdym pushu na gałąź zadania uruchamia właściwe testy i wpisuje wynik przy zadaniu. Agenci w chmurze biorą zadania z tablicy i oddają propozycje zmian.

- Wymaga decyzji: publiczne Issues albo repozytorium prywatne. Prywatne ma limit bezpłatnych minut i osobne zasady publikacji strony, więc nie zmieniałbym tego przy okazji.
- Warunek: dwa tygodnie wariantu 1 bez złamania zasad. Tablica nie naprawi zespołu, który nie trzyma się rejestru.

## Wariant 3: firma

Prywatne repozytorium produktu oddzielone od publicznej strony, ochrona gałęzi z wymaganym odbiorem drugiej osoby, środowisko próbne na serwerze zakładane z każdego kandydata, budżet na interfejsy programistyczne zamiast osobistych subskrypcji, dziennik kto co zatwierdził.

- Koszt: zależy od zużycia. Bez pomiaru nie podaję kwoty.
- Kiedy: przed wejściem pierwszego obcego klubu, nie wcześniej.

## Czego nie budujemy

Własnego koordynatora agentów. Dziś psuje nas brak jednego rejestru i zbyt wiele równoległych gałęzi, a nie brak programu. Wrócę do tego, gdy wariant 2 przestanie wystarczać.

## Komputer z 4 GB pamięci

Jednocześnie działa jedna z trzech rzeczy: One z Chrome, jedna sesja agenta albo próby Janusza. Pełne próby biegną na GitHubie, wyłącznie wynik wraca do Centrum. Komputer Dyrektora nie jest serwerem dla telefonów.
