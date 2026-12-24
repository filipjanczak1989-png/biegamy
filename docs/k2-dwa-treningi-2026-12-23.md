# K2: dwa równe treningi jednego dnia (23.12.2026)

Gałąź `codex/biegamy-run-k2`, podstawa `main` 81b6d790. Nie scalona, nie wdrożona. Test: `tests/blizna-638-dwa-rowne-treningi.test.js`.

## Co się działo

Rano ktoś wpisuje z ręki albo ze zrzutu 5 km w 30:00. Wieczorem biegnie z zegarkiem drugie 5 km w podobnym czasie. Import łączył oba w jeden wiersz: wieczorny bieg
znikał, a poranny wpis dostawał jego tętno i przewyższenie. Winna jest reguła z 8.12 (blizna-541): ten sam dzień, dystans i czas uznawała za ten sam trening.

Odtworzone na prawdziwym kodzie `intervals-webhook` i `intervals-sync` z main, na lokalnym Postgresie z funkcjami bazy z repo i danymi zmyślonymi:

| Gdzie | Było | Ma być i jest po poprawce |
|---|---|---|
| Dziennik | 1 trening, poranny z wieczornym tętnem | 2 treningi, każdy ze swoim |
| Tydzień w Formie (`forma_statystyki`) | 1 bieg, 5 km, 30 min | 2 biegi, 10 km, 60 min |
| Licznik Dla Fabianka (`akcja_licznik`, `akcja_moj_wklad`) | 5 km | 10 km |
| Dwa zadane treningi tego dnia | drugi zostawał otwarty | oba zamknięte |
| Ponowna dostawa z zegarka | odrzucana jako znana, bieg nie wracał | drugi raz się nie dopisuje |

Licznik i kwota od Filipa liczą się na żywo z `training_logs`, więc brakujący bieg zaniżał je tak samo jak dziennik.

## Poprawka

`logged_at` wpisu człowieka to dzień z doklejonym południem, więc o porze nic nie mówi. Mówi o niej `created_at`, czyli chwila zapisu. Trening wpisuje się po nim, dlatego wpis
starszy niż koniec biegu z zegarka opisuje inny trening i bieg wchodzi osobno (`wpis_sprzed_biegu`). Zapas na różnicę zegarów: 2 minuty.

- Warunek jest ostatni i może tylko odmówić scalenia. Tam, gdzie reguła z 8.12 nie łączyła, dalej nie łączy, z jednym wyjątkiem opisanym niżej (K2-A).
- Bez `created_at` (wpisy sprzed 16.08.2026), bez startu ze strefą albo bez czasu nie ma dowodu i wszystko działa jak dotąd.
- Zmienione: `_shared/kolizja-importu.mjs` oraz po kilka miejsc w `intervals-sync` i `intervals-webhook`. Bez migracji, bez zmian w stronach.

## Po audycie Astry (24.12.2026)

Astra zablokowała `46102326` (gałąź `codex/audyt-k2-46102326`). Obie usterki potwierdzone i poprawione, każda z jej niezmienioną próbą:

| Znalezisko | Było na 46102326 | Jest |
|---|---|---|
| **K2-A, regresja z tej poprawki.** Zegarek ma oba biegi, a wieczorny dochodzi przed porannym (opóźniona synchronizacja). Wieczorny stawał obok porannego wpisu jako „stara para” i blokował poranny | 3 treningi, 15 km, więcej w liczniku i za wcześnie odznaka za 50 km | 2 treningi, 10 km, poranny bieg w porannym wpisie |
| **K2-B, stary błąd synchronizacji.** Ta sama aktywność dwa razy w jednej odpowiedzi: raz trafiała do wpisu, raz obok niego | 10 km | 5 km |

Wpis starszy niż koniec biegu, który zegarek dodał osobno, nie jest jego parą. Synchronizacja bierze każdą aktywność z paczki raz. Test (7) w bliźnie 638 puszcza prawdziwy kod
obu importów przez 11 układów dostaw, dwie pory wpisu i cztery układy kanałów. Wynik jest zawsze ten sam.

### Dwie dostawy w tej samej chwili (K2-C, ten sam dzień)

Webhook i synchronizacja działają niezależnie. Zegarek oddaje dwa biegi naraz, przychodzą dwa webhooki, a zawodnik otwiera w tym czasie aplikację i rusza synchronizacja.
Każda dostawa czytała dzień, widziała wolny wpis i dopisywała do niego swój bieg bez sprawdzenia, czy nadal jest wolny. Drugi zapis nadpisywał pierwszy i bieg znikał do następnej
synchronizacji. Zdarzał się też bieg stojący dwa razy, a synchronizacja kończyła się błędem, gdy ten sam bieg zapisał właśnie webhook.

- Wpis dostaje tylko ten, kto zastał go wolnym (`WPIS_NADAL_WOLNY`, warunek w samym poleceniu zapisu). Spóźniony bieg wchodzi osobno, a powtórkę zatrzymuje indeks niepowtarzalności.
- Synchronizacja najpierw łączy, potem wstawia, żeby druga dostawa nie zobaczyła wolnego wpisu obok biegu, który do niego trafi.
- Bieg zapisany w tej chwili przez drugi kanał nie jest już pominięciem ani błędem synchronizacji.

Test (9) w bliźnie 638 puszcza prawdziwy kod obu importów przez **wszystkie** przeploty poleceń: dwie i trzy dostawy naraz, wpis z rana, wpis z wieczora i dzień bez wpisu.

| Kod | Przeplotów | Zły wynik | Synchronizacja zakończona błędem |
|---|---|---|---|
| `main` 81b6d790 | 2455 | 524 | 573 |
| po poprawce | 5942 | 0 | 0 |

Liczby przeplotów są różne, bo po poprawce polecenia idą w innej kolejności. Że drugi zapis czeka na pierwszy i nie zmienia nic, sprawdzone na prawdziwym PostgreSQL w dwóch sesjach.

Pozostałe odchylenia z jej macierzy to znane granice z listy niżej i progi reguły z 8.12 (dystans co do 0,1 km, czas do 2 minut albo 10 %, wpis pod dniem mety po północy).

## Co zostaje

1. **Wpis zrobiony przed biegiem.** Kto wpisze trening z góry, a potem pobiegnie z zegarkiem, zobaczy dwa wiersze. Podwójny wiersz widać i można go usunąć, zniknięcia nie było widać.
2. **Nie do rozróżnienia:** poranny bieg z zegarka dosłany dopiero po tym, jak ktoś wpisał z ręki wieczorny. Dalej się połączą.
3. **Wpisy bez chwili zapisu, sprzed 16.08.2026.** Kto dopiero podłączy zegarek i wczyta starą historię, może zobaczyć tam ten sam błąd. Odmowa scalania bez dowodu podwoiłaby
   za to każdy stary bieg wpisany z ręki.
4. **Odwrotny błąd, poza K2:** dwa wpisy z ręki (rano i wieczorem) i zegarek tylko z wieczoru dają trzy treningi i 15 km zamiast 10. Tak każe decyzja z 8.12 („dwa podobne wpisy,
   importuj osobno”). Chwila zapisu pozwoliłaby wskazać właściwy wpis, ale to osobna decyzja.

## Historia

Niczego nie przeliczono i nie odczytano z produkcji. Poprawka działa tylko dla nowych importów. Sklejony bieg sam nie wróci, bo jego numer siedzi już przy porannym wpisie.

Straty mogły powstać w dwóch okresach:

- **Od 8.12.2026**, odkąd oba importy łączą wpisy z aplikacji. Tylko ten okres mógł zaniżyć licznik Dla Fabianka.
- **Od 18.08 do 8.12.2026** tylko w synchronizacji i tylko na wpisach bez klucza aplikacji, czyli sprzed 16.08. Reguła patrzyła wtedy na sam dystans, z dokładnością do 5 %.

Baza nie pamięta startu wchłoniętego biegu, więc z niej samej widać tylko wpisy człowieka z numerem z intervals, a nie straty. Rozstrzygnięcie, które z nich to K2,
wymaga odczytania tych aktywności z intervals.icu albo pytania do zawodnika. Jedno i drugie dopiero po osobnej zgodzie.

## Skala: zapytanie tylko do odczytu

`tools/k2-skala.sql` liczy wpisy, przy których bieg mógł zniknąć, i biegi stojące obok wpisu, który mógł je opisywać. Nie było uruchomione na produkcji. Uruchamia je Filip: `bash tools/k2-skala.sh`.

- Transakcja `read only`, limit 30 sekund, na końcu `rollback`. W wyniku same liczby: bez kont, nazw, treningów i dat. Na 20 000 zmyślonych wpisów trwa ćwierć sekundy.
- **Raport nie podaje pewnych strat, bo baza nie ma na nie dowodu.** Nazwy grup mówią, co widać: wpis zapisany przed końcem biegu, start nieznany, wpis zapisany po biegu.
- Wpis zapisany przed końcem biegu to przesłanka. Zniknął drugi trening albo ktoś wpisał ten sam bieg z góry.
- Wpis zapisany po biegu najpewniej opisuje ten bieg. Przy dwóch biegach jednego dnia mógł jednak opisywać drugi, więc i tej grupy raport nie nazywa pewną.
- Szacunek bierze się stąd, jak często zegarek zapisuje jednego dnia dwa równe biegi od 2 km. To założenie, a nie pomiar.
- Gdy baza nie odda raportu, skrypt podaje powód z krótkiej listy i długość odpowiedzi. Samej odpowiedzi nie wypisuje, bo może zawierać dane osób (`tools/raport-bazy.cjs`).
- Test: `tests/blizna-639-k2-skala.test.js`, na pustym PostgreSQL uruchomionym lokalnie (`tools/lokalny-postgres.cjs`).

## Wdrożenie i wycofanie (po zgodzie, ręką Filipa)

Push na main nie wdraża funkcji. Po scaleniu, z aktualnego main:

```bash
supabase functions deploy intervals-webhook --project-ref afqojgkaveykxbltxzwm --use-api --no-verify-jwt
supabase functions deploy intervals-sync --project-ref afqojgkaveykxbltxzwm --use-api
```

Wycofanie: te same dwie komendy z katalogu `git worktree add ../biegamy-przed-k2 81b6d790`. Kolejność dowolna, obie funkcje działają też w różnych wersjach.
