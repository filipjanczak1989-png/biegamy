# Ten sam bieg policzony dwa razy (24.12.2026)

Gałąź `codex/biegamy-run-powtorki`, na poprawce K2 i zapytaniu o skalę. Nie scalona, nie wdrożona, migracji nikt nie uruchomił na produkcji.
Testy: `tests/blizna-640` (import), `641` (baza), `642` (karta na Dziś), `643` (odznaki), `644` (cofnięcie i usuwanie kopii). Poprawione po audycie Astry (gałąź `codex/audyt-k2-46102326`).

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
| Jeden bieg, wpis zrobiony z góry, przed biegiem | 5 km | 10 km | 5 km |
| Jeden bieg przez północ, wpis pod dniem mety | 10 km | 10 km | 5 km |
| Jeden bieg, wpis zaokrąglony (5 km i 30 minut, zegarek 5,05 km albo 26:59) | 10 km | 10 km | 5 km |

Tak samo liczyły się tydzień w Formie i licznik Dla Fabianka. Ręczne usunięcie nadmiaru nie pomagało: następna synchronizacja wczytywała ten bieg ponownie.

## Rozwiązanie

**1. Import łączy tylko wtedy, gdy zostaje jedna możliwość** (`_shared/kolizja-importu.mjs`). Wpis zapisany przed końcem biegu zwykle opisuje coś innego, więc import go nie łączy,
nie liczy go do dopasowania i nie uznaje za „starą parę”. O wpis zrobiony z góry pyta potem karta. W dniu z kilkoma równymi biegami łączymy tylko wtedy, gdy zostaje dokładnie jeden wpis i powstał najwyżej 2 godziny po biegu.
Synchronizacja rozdziela biegi od najpóźniejszego, bo ostatni bieg mógł opisać tylko wpis zrobiony po nim.

**2. O resztę pyta zawodnika** karta „To ten sam trening?” nad ekranem Dziś (`js/powtorki.mjs`, migracja `20261285`).

- Pyta szerzej, niż import łączy, bo pytanie samo niczego nie zmienia: dystans różny do 0,3 km albo 5 %, czas do 5 minut albo 20 %, dzień startu albo mety.
  Przy wpisie sprzed końca biegu dystans i czas muszą się zgadzać tak jak w imporcie. Kto biega dwa razy dziennie to samo i raz bez zegarka, odpowie więc raz „To osobny trening”.
- Dopóki nie odpowie, zostają wszystkie treningi. Po 14 dniach znika pytanie, a treningi zostają.
- „To ten sam trening”: zostaje jego wpis i dostaje dane z zegarka. Dystans, czas, typ i samopoczucie się nie zmieniają. Notatka, zdjęcie, komentarze, reakcje, brawa i trasa
  przechodzą z biegu z zegarka do wpisu. Bieg nie wraca przy następnej synchronizacji.
- „To osobny trening”: zostają oba, pytanie nie wraca.
- Przycisk „Cofnij” stoi na karcie przez dobę i przywraca oba treningi co do pola, razem ze wszystkim, co na nich wisi (tabela niżej). Baza przyjmuje cofnięcie przez 14 dni,
  na wypadek zgłoszenia błędu później.
- Odpowiada tylko zawodnik. Trener widzi treningi jak dotąd, pytań nie.

**3. Odznaki czekają na odpowiedź.** Odznaka raz przyznana już nie znika, więc bieg, o który stoi pytanie, nie liczy się do odznak z historii ani do odznak akcji
(`powtorki_sporne` w migracji). Po odpowiedzi odznaki przeliczają się od razu. Bez migracji wszystko działa jak dotąd.

**Historia zostaje.** Pytania dotyczą tylko importów po wdrożeniu i treningów z ostatnich 14 dni. Datę startu trzyma `powtorki_ustawienia.od`; cofnięcie jej to osobna decyzja.

**Dane.** Żeby dało się cofnąć, baza trzyma kopię usuniętego wiersza (z tętnem) przez 14 dni. Usuwa ją zadanie w bazie `powtorki-kopie-14d`, co godzinę, bez udziału strony.
Bez pg_cron migracja w ogóle nie wchodzi. Kopia znika też razem z wpisem albo kontem. Tabel nie widać z przeglądarki.

## Co oddaje cofnięcie (blizna 644)

Do poprawki cofnięcie oddawało dwa wiersze dziennika, a resztę zostawiało przy wpisie albo gubiło. Dziewięć testów odtwarzało to przed poprawką, wszystkie były czerwone na `2e3ced62`.

| Co wisi na treningu | Przy połączeniu | Po cofnięciu |
|---|---|---|
| Komentarze | przechodzą do wpisu | te z biegu z zegarka wracają do niego, dodane po połączeniu zostają przy wpisie |
| Reakcje i brawa | przechodzą; dane przez tę samą osobę przy obu liczą się raz | wracają, także te podwójne; wycofane w międzyczasie nie wracają |
| Powiadomienie o brawach | idzie za brawami | wraca, bez drugiego sygnału w telefonie |
| Trasa i linia mapy | własna trasa wpisu zostaje, trasa z zegarka czeka w kopii; gdy wpis nie ma własnej, dostaje tę z zegarka | każdy trening ma swoją, nawet jeśli dociąganie po drodze zastąpiło trasę wpisu |
| Podgląd z zegarka, znacznik „zmieniony po końcu biegu wirtualnego” | podgląd przechodzi, znacznik czeka w kopii | wracają do biegu z zegarka |

- Zasada jest jedna: co wpis miał przed połączeniem, zostaje jego. Co ludzie dodali po połączeniu, też zostaje przy wpisie. Reszta wraca do biegu z zegarka.
- Kopia nie trzyma identyfikatorów innych osób ani treści ich komentarzy, tylko numery wierszy.
- Kto cofnie zgodę na mapę albo ukryje profil, temu linia mapy znika od razu także z kopii i po cofnięciu nie wraca.
- Link, tło karty i „start treningowy”, ustawione przy biegu z zegarka, też przechodzą do wpisu.

## Co zostaje

0. **Liczniki do czasu odpowiedzi.** Dziennik, tydzień i licznik Dla Fabianka pokazują oba treningi, dopóki zawodnik nie odpowie. Licznik liczy się na żywo z dziennika, więc po odpowiedzi
   sam się poprawia. Dwa miejsca zapisują wynik na stałe: koniec akcji w dniu, w którym suma dojdzie do celu, i wynik pojedynku w chwili jego zamknięcia.
1. **Bieg dopisany do cudzego wpisu.** Jedyny wpis dnia nadal wchłania równy bieg z zegarka dosłany później, nawet wiele godzin po nim (przypadek 2 z notatki K2). Karta mogłaby
   pytać także tam, ale kto wpisuje treningi wieczorem i późno synchronizuje zegarek, dostawałby pytanie codziennie. Warto zdecydować po wyniku `tools/k2-skala.sh`.
2. **Trzy równe biegi jednego dnia**, z których trzeci jest tylko w zegarku, a ktoś w ciągu 2 godzin po nim wpisze z ręki wcześniejszy. Ten sam skutek, dużo rzadszy.
3. **Wynik w biegu akcji.** Biegu z zegarka, który jest czyimś wynikiem, karta nie rusza i o niego nie pyta. Nadmiarowy wpis z ręki można usunąć.
4. **Zadanie z planu**, które domknął nadmiarowy bieg, zostaje wykonane, tak jak dziś po ręcznym usunięciu wpisu.
5. **Dawna historia** wczytana przy pierwszym podłączeniu zegarka nie zadaje pytań i może mieć duble jak dotąd.

## Sprawdzone

- **Prawdziwy kod importów** na lokalnym Postgresie: 19 układów dnia (w tym wszystkie z tabeli) i 9 z notatki K2.
- **Niezmieniona próba Astry** (30 przypadków w obu importach): naprawione wszystkie układy kolejności i powtórka w paczce. Z 11 przypadków, które nadal odbiegają od prawdy zaraz po imporcie,
  w 6 zawodnik dostaje pytanie (wpis z góry, północ, 5,05 km, 26:59, wpis tuż przed metą, wpis bez czasu), w 1 pytanie zadaje formularz przy zapisie (zegarek przed wpisem), w 1 dystans
  różni się o 12 % i pytania nie ma. Trzy ostatnie to bieg dopisany do cudzego wpisu (punkt 1 wyżej), brak chwili zapisu i historia sprzed poprawki, której nie ruszamy.
- **300 losowych dni** z celowo dużymi opóźnieniami zegarka i wpisów. Po samym imporcie nadmiar był w 58, każdy miał pytanie i po prawdziwych odpowiedziach zniknął.
  W 8 dniach bieg trafił do cudzego wpisu, w 2 z nich brakuje przez to treningu (punkty 1 i 2 wyżej). Sama poprawka K2 daje tu tyle samo, a `main` 15.
- **Cofnięcie**: 80 losowych dni z komentarzami, reakcjami i brawami sześciu osób, z kasowaniem, wycofywaniem i dodawaniem po połączeniu. Stan każdej osoby zgadza się z regułą.
  Cofnięcie zaraz po połączeniu oddaje dziewięć tabel co do wiersza, z numerami i datami.
- **Dostawy w tej samej chwili**: webhook i synchronizacja naraz, wszystkie przeploty poleceń (notatka K2). Zły wynik w 0 z 5976.
- **Karta w Chrome** na prawdziwym `zawodnik.html`, z atrapą serwera i prawdziwymi funkcjami migracji, w nowym i starym Dziś. Bez migracji się nie pokazuje.
- 172 celowe uszkodzenia kodu, każde wykryte przez testy. Pytanie na bazie z 90 000 treningów trwa do 60 ms, a z indeksem, który baza ma w migracjach, kilka.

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

Pierwszy i trzeci krok działają w transakcji, która zawsze się wycofuje. Czerwony wynik podaje numer asercji, bez treści z bazy. Kolejność reszty jest dowolna: bez migracji karta się nie pokazuje, a funkcje jej nie potrzebują.

Wycofanie: `supabase/migrations/20261285_WYCOFANIE_powtorki_treningow.sql` wyłącza pytania. Gdy są kopie do cofnięcia, zostawia je razem
z zadaniem, które usunie je po 14 dniach; drugie uruchomienie po tym czasie usuwa resztę. Funkcje wracają tymi samymi dwiema komendami
z katalogu z wcześniejszą wersją: `git worktree add ../biegamy-przed-powtorkami 5a84dc9b` (z poprawką K2) albo `81b6d790` (bez niej). Połączonych treningów to nie rozdziela.
