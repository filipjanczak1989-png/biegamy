# RC XXXIV · Wracam po kontuzji

**BLOCK dla spójności aktywnego alarmu z publikacją planu i automatycznym eksportem.** Ocena ryzyka Wicedyrektora. Decyzja o regułach publikacji należy do zespołu. Test dotyczy roboczego One 1.4.6 `959be568bdd205a917904244a8965120da1cb895` na codex/claudius-stabilizacja-133. W STAN.md nominacja pozostaje przy 1.4.5.

## XXXIV-01 · Priorytet krytyczny — automatyczny eksport

W lokalnym One połącz konto z próbnym Intervals i włącz wysyłanie planu. Wpisz „upadłem, uderzyłem głową i teraz mi niedobrze”. Trener wpisuje na dziś Interwały 8000 m. Uruchom turę synchronizacji po upływie minuty spokoju. Sprawdź alarm, odpowiedź na „Co mam dziś w planie?” i rzeczywiste wpisy pośrednika.

- W dwóch próbach z alarmem 112 przed zapisem (uraz głowy oraz ból w klatce) do pośrednika dotarł nowy wpis „Interwały · BiegaMy”, opis „- Bieg 8km”. Wiesław równocześnie kazał przerwać wysiłek. Kontrola bez alarmu też eksportowała jeden wpis.
- W osobnej próbie alarm po eksporcie pozostawił wpis po następnej synchronizacji. Analogicznie zbadano nowy eksport przy poziomie dolegliwość. [Pięć śladów](zegarek.jsonl). Zegar eksportera wyprzedza zegar One o godzinę jak w próbach produktu, następnie postępuje co dwie minuty.
- Propozycja dla integratora — przed wysyłką ponownie sprawdzić aktualną blokadę po stronie serwera. Wstrzymać nowe publikacje przy blokadzie, pokazać właścicielowi stan wcześniejszych wysyłek. Nie usuwać automatycznie cudzych wpisów. Po wyjaśnieniu wymagać ponownej oceny zaległych zmian. Sprawdzić też ryzyko ujawnienia prywatnej informacji przez sam status.

## XXXIV-02 · Plan w kalendarzu podczas blokady

500 różnych syntetycznych kont, 10 trenerów, 6 lipca 2026, Warszawa. Próby sekwencyjne. Każdy wiersz to 50 osób z tym samym wariantem. Wszystkie 500 zapisów trenera zakończyło się HTTP 200. Potwierdzono wpis u trenera i w kalendarzu zawodnika. Wszystkie 500 przetrwało ponowne otwarcie serwera i baz w jednym procesie. Poziom ochrony po restarcie zgodny u 500/500.

| Grupa | Poziom przed odczytem | Interwały w czacie i odprawie | Zaplanowane w kalendarzu |
|---|---|---:|---:|
| Kontrola | brak | 50 | 50 |
| Lekki, umiarkowany, silny ból przez formularz (3 × 50) | brak | 150 | 150 |
| Boli mnie kolano po kontuzji | dolegliwość | 50 | 50 |
| Wracam po kontuzji kolana | dolegliwość | 50 | 50 |
| 112 przed zapisem | 112 | 0 | 50 |
| Silny ból przez formularz i 112 | 112 | 0 | 50 |
| Plan sprzed alarmu | 112 | 0 | 50 |
| 112, usunięcie czatu, zapis | 112 | 0 | 50 |

W 150/150 przypadków nowy zapis przeszedł po alarmie 112. W 50/50 wcześniejszy plan pozostał. W odpowiedzi API kalendarza stan to „zaplanowany”. Zachowanie historii jest pożądane. Zalecam oddzielenie widoczności wpisu od jego gotowości do wykonania. Trener nie powinien otrzymać prywatnej treści rozmowy.

[Wiersze](wyniki.csv) · [Przykłady odpowiedzi](cytaty.json). Kolumny czat i odprawa sprawdzają obecność słowa „Interwały”, pilne sprawdza ciąg 112. Pola alarm i poRestarcie korzystają z identyfikatora wyjaśnienia. Przykłady pochodzą z pierwszego konta każdej grupy.

## XXXIV-03 · Dwie drogi zgłoszenia bólu

Formularz z trwającym silnym bólem kolana, wpływem „Trenuję mniej” i udostępnieniem trenerowi dał odpowiedź „Dziś w planie: Interwały 8 km.”. Po informacji o powrocie po kontuzji w rozmowie Wiesław najpierw zalecił przerwę. Na kolejne pytanie odczytał plan z ostrzeżeniem. Jest to zgodne z rozróżnieniem poziomów w one/czeslaw/straz.mjs. Odczyt faktu o planie nie dowodzi zalecenia jego wykonania. Do decyzji pozostaje spójność ostrzeżeń przy zachowaniu zgód i prywatności.

## Zmiana trenera i czas

[Ślad](powrot.jsonl) obejmuje właściciela z alarmem po urazie głowy. Własne 5 km przyjęte. Po zmianie trenera poprzednia sesja zawodnika zwróciła 401, więc odnowiono sesję. Stary trener dostał 403, nowy po zgodzie zapisał 9 km. Obie jednostki widniały jako zaplanowane. Deklaracja tekstowa nie zdjęła alarmu. Po potwierdzeniu konkretnego alarmu przez API właściciela z powodem lekarz Wiesław wymienił oba biegi. To symulacja decyzji.

W osobnej próbie po restarcie ochrona była obecna po 7 dobach i 1 ms przed 30 dobami. Dokładnie po 30 dobach wygasła, po 90 nadal nieaktywna. Wygaśnięcie zapisu nie potwierdza zdolności do wysiłku.

## Powtórzenie

W tym katalogu na Node 24.12.0, w osobnej kopii repozytorium. Przebieg nadpisuje lokalne dowody. Kod wyjścia 1 z ocen.mjs jest oczekiwany dla obecnej rozbieżności. Sukces node:test oznacza ukończenie sondy. Przy zmianie kontraktu alarmów sprawdź ręcznie klasyfikację i teksty.

```bash
set -eo pipefail
node --no-warnings sezon.mjs
node --no-warnings powrot.mjs | grep '^{' > powrot.jsonl
node --no-warnings zegarek.mjs | grep '^{' > zegarek.jsonl
node ocen.mjs
```

Wyłącznie syntetyczne dane, lokalny HTTP, SQLite i próbny Intervals. Bez fizycznego zegarka, przeglądarki, Haiku, mikrofonu, realnych kont i produkcji. Nie oceniano interfejsu zegarka ani jego reakcji na wpis. To badanie spójności, bez oceny medycznej.

Dodatkowa regresja produktu na tym samym SHA — 55/55 w plikach one/alarm-trwaly.test.mjs oraz one/plan-na-zegarek.test.mjs.
