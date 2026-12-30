> [Nowsza weryfikacja obejmuje historyczne wpisy, wybór FIT i ocenę jakości próbek](followup/README.md). Poniżej pierwszy przebieg.

# One 1.4.5 · odbiór NEVER LOSE A RUN II

**Odbiór częściowy.** W pięciu próbach kolizji usunięto tylko własny trening. S14 nadal odrzuca godzinę, a S13 odróżnia treningi numerem, bez przekazania pory. Przed zamknięciem integralności importu rozstrzygnąć ostrzeżenia F07 i F12. Nie rozszerzać wyników lokalnego symulatora na producenta ani zegarek.

| Podstawa | SHA |
|---|---|
| BEFORE 1.4.4 | e770292384c13fb8a69a72b2d4702ec649bf8480 |
| AFTER 1.4.5, sekwencja 22 | 9ed3b0cbcf952614b4c6026b0c611b89d56666ab |
| Rejestr Klaudiusza I | e97de19d53e1b7da8f5f6f94bdee45a150fedd3f |
| Laboratorium BEFORE | e1cad9bfb01fdccac9ee79e50ec352900ae81a0d |

Wynik probe na codex/claudius-master-integration był zgodny z wydanie/one-1.4.5. W one/koordynacja/REJESTR-WYDAN.json widnieje stan kandydat i brak odbioru. Starszy rejestr native-run-integration wskazywał 1.4.0. Użyto Node 24.12.0, lokalnego HTTP i syntetycznych kont. Kod produktu i asercje pozostały bez zmian.

| Zakres | BEFORE PASS / FAIL / REVIEW | AFTER PASS / FAIL / REVIEW |
|---|---:|---:|
| Synchronizacja | 12 / 12 / 0 | 23 / 1 / 0 |
| FIT | 6 / 7 / 2 | 13 / 0 / 2 |
| Razem | 18 / 19 / 2 | 36 / 1 / 2 |

18 przypadków przeszło z FAIL do PASS. Brak przejść PASS do FAIL. W samym Node 15/15 asercji FIT spełniono, dwie wymagają osobnej oceny jakości. Kod 1 pochodzi z asercji S14. [Macierz porównawcza](results/after.md) · [Obserwacje](results/after-matrix.json) · [BEFORE](results/before.md).

## Synchronizacja i kryteria dla Klaudiusza I

- S01–S06. Do własnego zdarzenia 1001 dodano obce 1002, w pięciu wariantach z tym samym external_id. Anulowanie, cofnięcie zgody także przy braku właściciela drugiego wpisu, koniec współpracy i ponowienie pozostawiły niezmienione 1002 po restarcie. Utrata obcych zdarzeń spadła z 5/5 do 0/5 kolizji.
- S07–S11 i S24. Zduplikowane id, błędny klient, zero, obcy klucz i błędny dzień nie potwierdziły wysłania. Po prawidłowej próbie były dwa odrębne wpisy. W S24 cudzy wpis nie zastąpił własnego, po ponowieniu jeden własny obok obcego.
- **P1 INT-03 / S13–S14.** Zlecić przez zlecBieg dwie piątki na jeden dzień z porami rano i wieczorem. Widać „1 z 2” oraz „2 z 2”, obie daty kończą się T00:00:00. S12 potwierdza niezależne anulowanie. W osobnym żądaniu dodać godzina równe 06:15 według sync.test.mjs wiersz 105. HTTP 400, kalendarz pusty. To odmowa wejścia, bez dowodu utraty już zapisanej godziny. Uzgodnić pole czasu i strefę. Wymagać zachowania jawnej pory bez zgadywania godziny oraz 06:15 po ponowieniu i restarcie dla obsługiwanego czasu dokładnego.
- S15. W 3 km przy 5:00/km i Z3 przywrócono w opisie 174 kroków/min. Pole target nadal PACE. Do potwierdzenia celu maszynowego potrzeba odczytu struktury u producenta i próby sprzętowej.
- S16–S23. Trzy utracone odpowiedzi, cztery obserwacje id 1001, jeden wpis i zero duplikatów. Przy opóźnionej odpowiedzi po cofnięciu zgody, anulowaniu lub ponowieniu końcowe liczniki odpowiednio 0, 0 i 1. Dwa HTTP 200 bez usunięcia pozostawiły ostrzeżenie i licznik 1, po restarcie i kolejnej próbie oba liczniki 0. Cofnięcie zgody przed zakończeniem zapisu również zakończyło się zerem po obu stronach.
- **Ryzyko poza macierzą, do sprawdzenia przed migracją.** one/convergence/plan-zegarka.mjs wiersze 188–200 wybierają dawne wpisy po external_id i obecności id. W tej ścieżce nie widać filtra klienta OAuth. Przygotować dawne powiązanie i drugi wpis innego klienta o tym samym kluczu. Kryterium to zachowanie obcego wpisu, przy nieustalonej własności wstrzymanie usuwania. To obserwacja kodu, nie potwierdzona utrata.

## FIT i kryteria

Samodzielny widok importu w Chromium offline, laboratoryjny most do One, rzeczywisty odczyt dziennika. Zweryfikowano skróty wszystkich 15 plików. F00 po ponowieniu zapisu po restarcie nadal jeden wpis 3000 m. F04, F09–F11 i F13 bez zapisu.

F01–F03, F05, F06, F08 i F14 zamiast zwykłego zatwierdzenia wymagają wyboru. Przy brakującym środkowym LAP F02 pokazuje 3 km lub 2 km w 17 minut. W F01 nagłówek oparty o okrążenia nadal pokazuje 06:21 zamiast startu sesji 06:15. Zamrożony test klika jedynie zwykłe potwierdzenie. Potwierdzono brak zapisu bez decyzji. Nie potwierdzono wyniku kliknięcia nowych opcji. Dla każdej opcji sprawdzić godzinę, ruch, dystans i ślad rozbieżności po restarcie.

**F07 i F12 · REVIEW.** Zaimportować fixtures/F07.fit z cofnięciem licznika dystansu oraz F12.fit z brakującym środkiem próbek (604 wobec 903). Oba dają 3000 m po zwykłym potwierdzeniu. Komunikat o 120 s między segmentami występuje też w kontroli. Nie identyfikuje tych anomalii. Kryterium to osobna informacja o jakości RECORD i rozdzielenie wiarygodności sum od kompletności przebiegu. Nie wykazano błędnego dystansu końcowego.

[Log synchronizacji](results/after-sync.log) · [Log FIT](results/after-fit.log)

## Aktualizacja i granice potwierdzeń

[Log PWA](results/after-pwa.log). Dwa trwałe profile Chromium, 1.4.4 (21) → 1.4.5 (22) → 1.4.4 (23, laboratoryjny znacznik rollback). 4/4 przejścia przy ponownym logowaniu, bez pytań o aktualizację. Po pierwszym ponownym otwarciu w obie strony jeden aktywny service worker i jedna pamięć strony offline. Po trzy kontrolne wpisy na profil, zero brakujących, powtórzonych i obcych w badanym zakresie. Nie sprawdzano aktualizacji podczas aktywnej pracy ani telefonu.

| Warstwa | Dowód |
|---|---|
| One | Kod z nominowanego SHA, syntetyczne konta i restart serwera. |
| Intervals.icu | Wyłącznie lokalny symulator HTTP z niezależnym odczytem kalendarza. |
| Producent | Brak potwierdzenia. Nie badano API producenta. |
| Zegarek | Brak potwierdzenia. Zero prób fizycznych. |

Polecenie jednorazowej próby w katalogu check145 z ustawieniami z README to `python3 audit.py after 9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Do analizy bez ponawiania testów wystarczą pliki w results. W logu sync usunięto spacje na pustych wierszach.

ASTRA CLOUD III — NEVER LOSE A RUN II
