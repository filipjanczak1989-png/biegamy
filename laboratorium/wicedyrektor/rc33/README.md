# RC XXXIII • Wojna trenerów

Robocze One 1.4.6, 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Wyniki z lokalnego serwera HTTP, Genesis i tymczasowych baz, poniedziałek 6 lipca 2026. Wyłącznie konta syntetyczne. Bez zmian produktu, urządzeń fizycznych i AI.

**Wniosek.** W badanych konfliktach tej samej wersji zapis został ochroniony. Trener i zawodnik mogą jednak stworzyć sprzeczny dzień. Zalecam wstrzymać odbiór spójności dnia do rozstrzygnięcia XXXIII-01. To ocena tego zakresu, nie werdykt całego wydania.

## 500 zawodników, 10 trenerów

[500 wyników](war.csv) · [Przebieg](war.log) · [Szczegóły przypadków](cases.json) · [Próby ponowień](edge.log)

Po 50 osób u każdego trenera, po 10 na scenariusz. Dla każdej osoby osobna próba, wywołania w konflikcie wysyłane równolegle. Nie był to test 500 równoczesnych połączeń. Dla wszystkich sprawdzono stan przed i po ponownym otwarciu serwera na tych samych bazach w jednym procesie.

| Scenariusz | Wynik w 100 próbach |
|---|---|
| Trzy sesje jednego trenera dodają różne biegi na wersji 0 | Jeden zapis, dwie odmowy HTTP 409, zgodność z przyjętym wpisem |
| Trzy kolejne zapisy trenera i jeden własny | Cztery jednostki, łącznie 32 km na osobę |
| Dzień wolny od trenera równolegle z własnym biegiem | Oba zapisy przyjęte, odpoczynek oraz zaplanowane 5 km |
| Silny ból i interwały | W obu operacjach HTTP 200, zachowane zgłoszenie oraz plan 8 km |
| Dwie edycje tej samej jednostki i ponowienie zwycięskiej | Jeden zapis i jeden konflikt, ponowienie rozpoznane bez dodatkowego wpisu |

Kolumna coachPlan obejmuje plan trenerski z historiaBiegow. Widok tygodnia trenera może także zawierać własne jednostki zawodnika. Porównano część trenerską, datę, rodzaj i metry, a po restarcie także stany po stronie zawodnika.

## XXXIII-01 • dzień wolny i bieg

W [minimalnych próbach](cases.mjs) dzień wolny oraz bieg u tego samego autora dają 200 i 409. Przy różnych autorach obie kolejności dają 200 i 200. Widok tygodnia obu osób zawiera oba wpisy, a mojKalendarz zwraca pustą listę kolizji. Kalendarz wykrywa głównie kolizje godzinowe. Badane biegi nie miały godzin. W terminy.mjs reguła kolizjaDnia zakłada osobny dzień odpoczynku w obrębie planu jednego autora. Nie przesądzamy, czy zawodnik ma prawo świadomie odstąpić od planu.

Zalecenie dla integratora i UX — połączyć perspektywę obu planów przy sprawdzaniu dnia, sygnalizować sprzeczność obu osobom w ramach zgód i umożliwić wyjaśnienie bez automatycznego kasowania wpisów. Nie zakazywać wszystkich dni z kilkoma jednostkami. Przy tej samej dacie, rodzaju i dystansie warto zapytać o powtórzenie.

## XXXIII-02 • sygnał bólu przy zapisie planu

50 razy serwer potwierdził zgłoszenie przed wysłaniem planu, 50 razy żądania wysłano równolegle. Dodatkowo odwrócono kolejność. Interwały pozostają zaplanowane. Sprawdzono odczyt zgłoszenia przez trenera, nie jego reakcję ani kompletność ostrzeżeń w interfejsie. Zgłoszenie bólu w dzienniku i alarm rozmowy Wiesława to osobne mechanizmy. Zalecam sprawdzić, czy tuż przed zatwierdzeniem trener widzi aktualny sygnał i zmianę od otwarcia formularza.

## Zastępstwo i odporność na błędy

- Genesis odrzuca drugiego aktywnego trenera w tej organizacji. Zastępstwo zasymulowano przez zmianę trenera i powrót z ponownymi zgodami. Poprzednie sesje dostały 401, a zapis bez zgody 403. Po powrocie aktywny był pierwotny plan 8 km, zastępcze 9 km przeszło do historii.
- Cofnięcie zgody między pobraniem rewizji a wysłaniem zapisu dało 401. Po restarcie brak nowego wpisu. Cofnięcie uprawnień nie kasuje wcześniej opublikowanego planu.
- Lokalny pośrednik zerwał odpowiedź po skutecznym zapisie. Po restarcie ponowienie pozostawiło jedną jednostkę.
- Dwie identyczne jednostki po 5 km od różnych autorów mogą współistnieć. Jeden faktyczny wpis zaliczył jedną z nich. Próba ponownego przypisania do drugiej dała 409.

## Powtórzenie

W czystej kopii gałęzi wicedyrektor/rc33 przejdź do tego katalogu. Node 24.12.0 i Python 3. Uruchomienie odświeża dowody. Samo python verify.py sprawdza istniejący zestaw. Weryfikator utrwala również niepożądane zachowania, więc po poprawce należy przejrzeć różnice.

```sh
set -e
node --no-warnings war.mjs > war.log
node --no-warnings cases.mjs > cases.log
node --no-warnings edge.mjs > edge.log
python verify.py
```
