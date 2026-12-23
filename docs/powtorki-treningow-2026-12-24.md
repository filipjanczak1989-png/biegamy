# Ten sam bieg policzony dwa razy (24.12.2026)

Gałąź `codex/biegamy-run-powtorki`, na poprawce K2 i zapytaniu o skalę. Nie scalona, nie wdrożona, migracji nikt nie uruchomił na produkcji.
Testy: `tests/blizna-640` (import), `641` (baza), `642` (karta na Dziś).

## Co się działo

Import z zegarka łączy bieg z wpisem człowieka tylko wtedy, gdy pasuje dokładnie jeden wpis. Przy wątpliwości dodaje osobny trening. Kto wpisuje z ręki dwa równe biegi
dnia, dostawał więc trzeci albo czwarty. Odtworzone na prawdziwym kodzie obu importów, na lokalnym Postgresie, z danymi zmyślonymi:

| Dzień (dwa biegi po 5 km, jeśli nie napisano inaczej) | Było | Po poprawce importu | Po odpowiedzi zawodnika |
|---|---|---|---|
| Oba wpisane, zegarek tylko z wieczora | 15 km | 10 km | bez pytania |
| Zwykły dzień: wpis, zaraz potem zegarek, rano i wieczorem | 15 km | 10 km | bez pytania |
| Oba wpisane, potem jedna synchronizacja z oboma biegami | 20 km | 10 km | bez pytania |
| Oba wpisane, potem zegarek po kolei: rano, wieczór | 20 km | 20 km | 10 km, dwa pytania |
| Oba wpisane, zegarek dosłał tylko poranny | 15 km | 15 km | 10 km |
| Oba wpisane dopiero wieczorem | 15 km | 15 km | 10 km |
| Jeden bieg, wpis bez czasu | 10 km | 10 km | 5 km |
| Trzy różne biegi, dwa wpisane, trzeci tylko z zegarka | 15 km | 15 km | 15 km |

Tak samo liczyły się tydzień w Formie i licznik Dla Fabianka. Ręczne usunięcie nadmiaru nie pomagało: następna synchronizacja wczytywała ten bieg ponownie.

## Rozwiązanie

**1. Import sam rozstrzyga to, co ma dowód** (`_shared/kolizja-importu.mjs`). Wpis zapisany przed końcem biegu na pewno go nie opisuje, więc nie konkuruje o dopasowanie
i nie blokuje go jako „stara para”. W dniu z kilkoma równymi biegami łączymy tylko wtedy, gdy zostaje dokładnie jeden wpis i powstał najwyżej 2 godziny po biegu.
Synchronizacja rozdziela biegi od najpóźniejszego, bo ostatni bieg mógł opisać tylko wpis zrobiony po nim.

**2. O resztę pyta zawodnika** karta „To ten sam trening?” nad ekranem Dziś (`js/powtorki.mjs`, migracja `20261285`).

- Dopóki nie odpowie, zostają wszystkie treningi. Po 14 dniach znika pytanie, a treningi zostają.
- „To ten sam trening”: zostaje jego wpis i dostaje dane z zegarka. Dystans, czas, typ i samopoczucie się nie zmieniają. Notatka, zdjęcie, komentarze, reakcje, brawa i trasa
  przechodzą z biegu z zegarka do wpisu. Bieg nie wraca przy następnej synchronizacji.
- „To osobny trening”: zostają oba, pytanie nie wraca.
- Przycisk „Cofnij” stoi na karcie przez dobę i przywraca oba treningi co do pola. Baza przyjmuje cofnięcie przez 14 dni, na wypadek zgłoszenia błędu później.
- Odpowiada tylko zawodnik. Trener widzi treningi jak dotąd, pytań nie.

**Historia zostaje.** Pytania dotyczą tylko importów po wdrożeniu i treningów z ostatnich 14 dni. Datę startu trzyma `powtorki_ustawienia.od`; cofnięcie jej to osobna decyzja.

**Dane.** Żeby dało się cofnąć, baza trzyma kopię usuniętego wiersza (z tętnem) przez 14 dni. Kopia znika też razem z wpisem albo kontem. Tabel nie widać z przeglądarki.

## Co zostaje

1. **Bieg dopisany do cudzego wpisu.** Jedyny wpis dnia nadal wchłania równy bieg z zegarka dosłany później, nawet wiele godzin po nim (przypadek 2 z notatki K2). Karta mogłaby
   pytać także tam, ale kto wpisuje treningi wieczorem i późno synchronizuje zegarek, dostawałby pytanie codziennie. Warto zdecydować po wyniku `tools/k2-skala.sh`.
2. **Trzy równe biegi jednego dnia**, z których trzeci jest tylko w zegarku, a ktoś w ciągu 2 godzin po nim wpisze z ręki wcześniejszy. Ten sam skutek, dużo rzadszy.
3. **Wynik w biegu akcji.** Biegu z zegarka, który jest czyimś wynikiem, karta nie rusza i o niego nie pyta. Nadmiarowy wpis z ręki można usunąć.
4. **Zadanie z planu**, które domknął nadmiarowy bieg, zostaje wykonane, tak jak dziś po ręcznym usunięciu wpisu.
5. **Dawna historia** wczytana przy pierwszym podłączeniu zegarka nie zadaje pytań i może mieć duble jak dotąd.

## Sprawdzone

- **Prawdziwy kod importów** na lokalnym Postgresie: 12 układów dnia (w tym wszystkie z tabeli) i 9 z notatki K2.
- **300 losowych dni** z celowo dużymi opóźnieniami zegarka i wpisów. Po samym imporcie nadmiar był w 59, każdy miał pytanie i po prawdziwych odpowiedziach zniknął.
  W 8 dniach bieg trafił do cudzego wpisu, w 2 z nich brakuje przez to treningu (punkty 1 i 2 wyżej). Sama poprawka K2 daje tu tyle samo, a `main` 15.
- **Karta w Chrome** na prawdziwym `zawodnik.html`, z atrapą serwera i prawdziwymi funkcjami migracji, w nowym i starym Dziś. Bez migracji się nie pokazuje.
- 81 celowych uszkodzeń kodu, każde wykryte przez testy. Pytanie na bazie z 90 000 treningów trwa kilkanaście milisekund.

Wszystko na Linuksie i danych zmyślonych. Telefonu, Safari i produkcji nikt nie sprawdzał.

## Wdrożenie i wycofanie (po odbiorze i zgodzie, ręką Filipa)

Z katalogu repozytorium, na aktualnym main po scaleniu:

```bash
POWTORKI_Z_MIGRACJA=1 bash tools/powtorki-test.sh
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261285_powtorki_treningow.sql"
bash tools/powtorki-test.sh
supabase functions deploy intervals-webhook --project-ref afqojgkaveykxbltxzwm --use-api --no-verify-jwt
supabase functions deploy intervals-sync --project-ref afqojgkaveykxbltxzwm --use-api
```

Pierwszy i trzeci krok działają w transakcji, która zawsze się wycofuje. Kolejność reszty jest dowolna: bez migracji karta się nie pokazuje, a funkcje jej nie potrzebują.

Wycofanie: `supabase/migrations/20261285_WYCOFANIE_powtorki_treningow.sql` wyłącza pytania i zostawia kopie do cofnięcia. Funkcje wracają tymi samymi dwiema komendami
z katalogu z wcześniejszą wersją: `git worktree add ../biegamy-przed-powtorkami 46102326` (z poprawką K2) albo `81b6d790` (bez niej). Połączonych treningów to nie rozdziela.
