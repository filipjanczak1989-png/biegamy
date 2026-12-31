# NEVER LOSE A RUN XI · THE LAST MILE

**Gotowe do jednego AFTER. Wstrzymać dopuszczenie automatycznych rekordów dla F16 i F20.** Występuje też ryzyko podwójnego wpisu po przestawieniu zegarka na bazie bez łatki 03. Nie wydajemy decyzji wydaniowej dla roboczej gałęzi.

[Droga i ostatnia wersja biegu](PATH.md) · [Klaudiusz I i Cloud III](AFTER.md) · [Odbiór fizyczny](LOCAL.md) · [Macierz FIT](FIT.csv)

| Źródło | Odczytany SHA |
|---|---|
| One robocze, baza RC XXXIX | 37a8c607edd7fa7e181346180ee07abf129f47ae |
| Wicedyrektor RC XXXIX | d22b940cba0f575e39f5580842fa62ce21ddaa62 |
| Cloud II, 03 i Fair Play | 802c4da9aadb45baa4d3115af1077995fde1a441 |
| Cloud III po aktualizacji w trakcie prac | af9e65ebfc2c65457ee1aaa52bb37e366478ca26 |
| Alive VII Astry II | 19cf55e4c40194fb0d2b53ef02099c2de3899b62 |
| Rdzeń przypięty przez to Alive | 2c5dc664e187fc168dc44f53ad2b4cbfaf757658 |

Wyłącznie syntetyczne konta, lokalne HTTP, SQLite i atrapy. Nie uruchomiono usług producentów, mikrofonu, płatnego AI ani produkcji. Nie zmieniono wspólnego produktu. Skrypty używają też wcześniejszych testerów z katalogów sąsiednich. Wyniki IX i X pozostają w historii.

## 1. Od pomiaru do odnalezienia biegu

[Podsumowanie Native Run przez HTTP](logs/journey.log) po utracie odpowiedzi, powtórzeniu, dwóch sesjach, korekcie, wycofaniu i przywróceniu oraz otwarciu zimnej kopii dało jeden bieg 9901 m. Obce konto zero. [31/31 testów istniejących modułów](logs/mobile.log) obejmuje także zgody, szyfrowane szkice, plan, brak miejsca, interwały, wpis ręczny i telefon. Testy PWA wykonano w Node, bez potwierdzania fizycznego działania w tle.

**J17-02** [4/4 na bazie roboczej](logs/j17.log). Po blokadzie SQLite, restarcie i nowej sesji nadal obowiązywał alarm 112, brak nowego eksportu. W [IX](../ix/logs/j17.log) obie awarie skutkowały powrotem planu. Kopia wysłana przed alarmem wciąż istnieje u pośrednika. Nie przedstawiać jej jako odwołanej w zegarku.

## 2. Kontrola potwierdzeń

[Wysyłka 10](logs/outbound.log), [pobieranie 19](logs/inbound.log), [porównania kalendarzy 11](logs/calendar.log). Dla ostatnich jedenastu sprawdzono końcowe stany poza samym kodem wyjścia testera. [Zmiana trenera podczas przerwy](logs/coach.log) zakończyła się pustym lokalnym planem i pustym kalendarzem pośrednika. Przewidziane stany odczytu są interpretacją laboratoryjną, nie deklaracją wyglądu komunikatów.

| Zdarzenie | Ostatni dowód | Decyzja |
|---|---|---|
| Brak sieci, 429, token nieważny | brak potwierdzenia, dwa plany po naprawie | oczekiwanie, odnowić dostęp bez zmiany właściciela |
| 200 bez zapisu, zapis częściowy | 0/2 i 1/2 zgodnych, po ponowieniu 2/2 | uznać wyłącznie zgodne wpisy |
| Opóźniona widoczność, utracona odpowiedź | 2 w atrapie i 0 potwierdzonych, następnie 2/2 | niepewność do ponownego odczytu |
| Równoczesna edycja | 6 km lokalnie i 19 km zdalnie, licznik zgodnych 0 | konflikt, zachować oba stany |
| Usunięcie zdalne, inna strefa, dzień lub godzina | odrębne kalendarze i ostrzeżenie | konflikt, nie wymuszać ponownej wysyłki |
| Ręczna korekta i ponowne pobranie | 7411 m, zachowana uwaga o korekcie | potwierdzony wpis w One, różnica źródła nadal jawna |
| Utrata sesji | stare żądanie 401 | wymagane nowe logowanie i sprawdzenie zakresu |

Przy eksporcie dwa plany mogły mieć tylko jedno potwierdzenie. Licznik grupy nie potwierdza konkretnego treningu. W próbach z obcym wpisem pozostał on nienaruszony.

## 3. RC XXXIX

[BEFORE](logs/qa.log) i [izolowana kopia z 03](logs/after.log). Po 55 par sprawdzonych w obu kierunkach i cztery przepływy FIT przez serwer. Źródła FIT/FIT, FIT/Intervals, Intervals/telefon, dwa zapisy zegarka i kontrola telefon/telefon. Identyczny start rozpoznany jako ten sam. Dla par objętych 03 różnice 1–3 h i 1 h ±120 s wywołują pytanie, ±121 s i 4 h pozostają osobne. Warszawa jesienią 02:10 dwa razy, wiosną 01:30 → 03:30, przejście do następnego dnia 23:40 → 00:40. Dwa podobne rzeczywiste biegi mogą pozostać osobne decyzją użytkownika.

Przed łatką w dzienniku były dwa biegi po 12 km. Po łatce konflikt 409 i tylko 12 km do decyzji. Pięć powtórek każdego rozstrzygnięcia FIT zachowało wynik 12 lub 24 km. Druga droga przez [Intervals bez łatki](logs/choice-qa.log) i [z łatką](logs/choice-after.log) sprawdza realne funkcje budujące komunikaty i dane przed i po restarcie, bez fotografii ekranu. Po decyzji zostaje jeden lub dwa wpisy, zero oczekujących. Tutaj odpowiedzi to 200, 409, 409. Nie utożsamiać 409 z sukcesem bez ponownego odczytu. Przy różnicy 62 minut tekst mówi „równo 1 godz.”. [Oddzielna propozycja](wording.patch) zmienia wyłącznie opis na przybliżony. Nie wdrożono jej do badanego źródła.

## 4. FIT

[Wszystkie 21 plików](logs/fit.log) przez samodzielny widok w Chromium z lokalnym mostem do One. Historyczny tester 19/21, dwie czerwone asercje oczekują całkowitej odmowy F16 i F20. Według aktualnego kontraktu zachowanie licznika w dzienniku jest poprawne. Nie zmieniono starych asercji.

| Grupa | Import i dalsza kwalifikacja |
|---|---|
| F00, F17 | kontrola i autopauza. Zachowane 3000 m, 1020 s łącznie, 900 s ruchu |
| F01–06, F08–11, F13–14, F19 | brak propozycji zapisu i brak wpisu. Okrążenia, nagłówek, suma kontrolna, niepełna końcówka lub sprzeczne sumy |
| F07, F12, F18 | 3000 m z podsumowania z ostrzeżeniem. Nie wyprowadzać tempa z niepewnego fragmentu |
| F15 | ostrzeżenie o 496 krokach/min, bez przyjęcia tej wartości do wpisu |
| F16, F20 | 3000 m z licznika. Sprzeczność ze śladem 0 lub 6000 m pokazana przed zapisem |

[8/8 korekt i powtórek](logs/replay.log). Każdy przyjęty przypadek po korekcie miał jeden wpis 3041 m po dwóch restartach, zgodny tydzień i miesiąc. Własny generator poprawiono o brakującą funkcję autopauzy. [Dodatkowe próby 5 km](logs/impact.log) obejmują też F21 bez GPS.

**Blokada sportowa.** W próbach 5 km F16 i F20 w One dostały po jednym wyniku w rekordach 5 km oraz po 5000 m w analizie tygodniowej i celu miesięcznym. W bazie odznak były pierwsza_5tka, pierwszy_krok i zimowy_wojownik. Osobny kalkulator testowy akcji zwrócił 5000 m dla projekcji wpisu jako sprzęt. Nie potwierdzono publikacji w rzeczywistej akcji ani PDF. Sama obecność w dzienniku, celach i odznakach nie dowodzi naruszenia zasad rekordów. [Wzorzec Cloud II, 15 kombinacji](logs/fair.log) wymaga „do wyjaśnienia” dla rekordu i klasyfikacji przy pojedynczym sprzecznym śladzie. Drugi zgodny pomiar 5100 m wystarcza, 5101 m nie. Zgoda osoby dotyczy rekordu, zgoda organizatora klasyfikacji. Brak GPS jest innym stanem.

## 5. Głos

**Poprawka obecna w rdzeniu. Brak oficjalnej zgodnej pary Alive i rdzenia XI.** Widok real-vii załadowano bez zmiany plików przez lokalny tester z nowym sterownikiem i portem Sports Brain III. To laboratoryjne połączenie modułów. Nie oznacza odbioru zbudowanego wydania ani pełnej konfiguracji inteligencji. Po zmianie głowy Cloud III powtórzono próby głosu. [Wcześniejszy stan](logs/1693) dotyczy 1693fa0b688fea8cdfb0dabd7bfaf4dfb6ba9d9a.

- [40/40 testów dostawcy](logs/sen.log) oraz [40 niezależnych sekwencji](logs/late.jsonl) obejmujących spóźnione słowo, odpowiedź, podwójny koniec lektora, STOP i sygnał przerwania. Przesunięcia 90 s, 90 s + 1 ms, 15 min i 8 h przez północ, z zegarem monotonicznym pracującym lub stojącym. We wszystkich końcowy stan wstrzymany. Przy 90 s do czasu od poprzedniego impulsu dochodzi wcześniejszy odstęp. Nie dowodzi to zmiany operatora progu.
- [Sieć i zegary](logs/wake.jsonl), [profil i zdarzenia cyklu życia](logs/lifecycle.jsonl), [STOP, pięć kontekstów, rezerwacja](logs/extra.jsonl). Zero starych odczytów i aktywnego mikrofonu po anulowaniu. Sygnały freeze/resume były syntetyczne.
- [Powtórka X bez freeze](logs/posthistory.jsonl). Po skoku o 8 h i pauzie timerów w obu fazach teraz cisza, brak automatycznego wejścia. Wewnętrzna historia przejściowo zawierała znacznik, adapter zdążył zostać wywołany. [Druga karta](logs/memory.jsonl) nie zwróciła znacznika przez listę pamięci ani widok. Po sondzie brak znacznika w historii i kontekście. Pauza timerów nie wstrzymuje całego JavaScript. To ryzyko trwającej tury bez jawnego STOP. Nie potwierdzono ujawnienia innemu użytkownikowi.
- Po zabiciu procesu z rozpoczętym adapterem pozostaje 0,007912 USD rezerwy symulowanej. Brak podstaw do automatycznego zwolnienia albo uznania za faktyczny koszt. Nie wykazano rozliczenia niepewnej rezerwy po restarcie. Rzeczywiste Haiku, mikrofon, hibernacja, M12 i zegarki NOT TESTED.

[Instrukcja odbioru](AFTER.md) opisuje sposób uruchomienia testerów. verify.py zwraca kod 1 dla tej dostawy z powodu wykrytych ryzyk. Nie zastępuje nominacji ani decyzji integratora.

ASTRA CLOUD III · VOICE, MOBILE & DATA RELIABILITY
