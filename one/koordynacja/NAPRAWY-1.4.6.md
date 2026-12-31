# 1.4.6, NO EXCUSES: rejestr napraw i podział pracy

Prowadzi Klaudiusz I, jedyny integrator. Podstawa: zamrożone 1.4.5 `9ed3b0cb`. Praca na `codex/claudius-stabilizacja-133`. Wyniki zespołu dla 1.4.5 przeanalizowałem 30 grudnia wieczorem (`ODBIOR.md`). Zakres i instrukcja odbioru 1.4.6: `ODBIOR-1.4.6.md`. Wyniki 1.4.5 nie przechodzą na 1.4.6.

Stany: `do zrobienia`, `w pracy`, `gotowe u autora` (test najpierw czerwony, potem zielony), `czeka na dostawę`, `czeka na decyzję`. Nikt nie wpisuje tu „odebrane” we własnym imieniu.

## Kto co robi

| Kto | Zakres | Oddaje | Nie rusza |
|---|---|---|---|
| Klaudiusz I | wszystkie pliki wspólne w `one/`, silnik Wiesława, Intervals, zgody, ekrany trenera, miejsca wpięcia, wydanie | kod i testy | zamrożone wydania, reguły laboratoriów |
| Klaudiusz Cloud II | reguły sportowe i liczby: definicja częściowego wykonania, jakość próbek FIT, krótkie powtórzenia, dwa odcinki w jednym pytaniu | moduł bez zależności, przypadki z oczekiwaniem policzonym niezależnie, kontrakt | ekrany, zgody, Intervals, Wiesław, migracje |
| Klaudiusz Cloud III | warianty wypowiedzi, drugi czytelnik, sterownik One Button | zamrożony zestaw zdań z etykietami, kontrakty portów, próby na atrapach | `one/`, zapis alarmu, zgody, model na żywo |

Niezależnych egzaminów Janusza, Wicedyrektora i Astr nikt z tej tabeli nie powtarza.

### Zlecenie dla Klaudiusza Cloud II

1. **Częściowe wykonanie (RC15-02).** Jedna reguła dla planu w metrach, w czasie i w powtórzeniach: kiedy trening jest „wykonany”, „częściowo”, „ponad plan”. Dziś granice to 70% i 130%. Potwierdź je albo zaproponuj inne z uzasadnieniem. Przypadki brzegowe z wynikiem.
2. **Jakość próbek FIT (F07, F12).** Funkcja, która z próbek zwraca nazwane problemy: cofnięcie licznika dystansu, dziura bez postoju. Rozróżnia wiarygodność sum od kompletności przebiegu. Pliki: `F07.fit` i `F12.fit` Astry III.
3. **Dwa odcinki w jednym pytaniu (LICZ-02).** Rozszerzenie `jednostki.mjs`: oba wyniki albo jawne „policzę je po kolei”.
4. **Krótkie powtórzenia (FIT-02).** Rekomendacja z danymi: tolerancja czy brak oceny.

### Zlecenie dla Klaudiusza Cloud III

1. **Warianty wypowiedzi (WIE-19, WIE-21).** Nowy zestaw zamrożony przed pomiarem: szyk zdania, „teraz”, „obecnie”, „od wczoraj”, wtrącenia, formy potoczne, dla każdej sprawy, z tyloma samymi zdaniami spokojnymi. Zmierz `9ed3b0cb` i później checkpoint 1.4.6. Nie dopisuj reguł do One, oddaj zdania i rodziny błędów.
2. **Drugi czytelnik.** Sprawdź na atrapie port opisany niżej. Czytelnik może tylko podnieść alarm. Awaria nie jest ani zgodą, ani blokadą.
3. **One Button.** `sterownik.mjs` w kształcie gotowym do wklejenia: bez zależności, z kontraktem ucha, ust i `pytaj`. Bez zmian w `one/`.

## Podział po rozkazie z 21:02

- Klaudiusz I: integracja, trwałość, uprawnienia, bezpieczeństwo produktu, wydanie.
- Klaudiusz Cloud II: inteligencja sportowa. `jednostki.mjs` i `ocena.mjs` (`0c25047a`) są włączone. `kalkulator.mjs`, `one-button.mjs` i `plan.mjs` zostają na jego gałęzi, bo korzysta z nich dopiero rozmowa głosowa.
- Klaudiusz Cloud III: osobowość, pamięć, Haiku, drugi czytelnik, sterownik rozmowy. Tylko Haiku, bez wydatków na inne modele.
- Astra Cloud II: interfejs rozmowy. Ekrany z `3b4d114d` nie są włączone.
- Nikt nie robi drugiej wersji cudzego modułu.

## Rejestr napraw

| Nr | Priorytet | Co było źle | Kto | Stan | Dowód |
|---|---|---|---|---|---|
| WIE-21 | P1 | „Jestem teraz w ciąży” nie dawało ostrożności | Klaudiusz I, przyczyna: Cloud III | gotowe u autora | `rc19-warianty.test.mjs` |
| WIE-19 | P1 | opisy objawów bez słów kluczowych | Klaudiusz I: reguły. Cloud III: zestawy i drugi czytelnik | zmniejszone, nadal otwarte | tamże |
| ZACH-01 | P1 | zachęty do treningu przy trwającym alarmie po odświeżeniu | Klaudiusz I | gotowe u autora | `proba-odswiezenia.py` |
| INT-08 | P1 | sprzątanie dawnych wpisów usuwało cudzy | Klaudiusz I | gotowe u autora | `plan-na-zegarek.test.mjs`, H0 do H2 Astry III |
| XIX-01 | P1 | przegląd zespołu gubił osobę po 15 minutach, po ośmiu wyszukiwaniach i po restarcie | Klaudiusz I | gotowe u autora | `rc19-przeglad.test.mjs`, próby Wicedyrektora 14 z 14, COLD-LIST Astry I 3 z 3 |
| IV-SHARED | P0 | drugi trener blokował wejścia i start serwera | Klaudiusz I | gotowe u autora | `rc24-relacje.test.mjs` |
| IV-FULL | P1 | błąd wycofania zasłaniał brak miejsca | Klaudiusz I | gotowe u autora | tamże |
| XXIV-01 | P1 do decyzji | brak oznaczenia biegu sprzed zgody u nowego trenera | oznaczenie: Klaudiusz I, reguła: Dyrektor | oznaczenie gotowe | tamże |
| XXV-01, XXVI-01 | P1 | utrata wpisanych pól po końcu sesji | Klaudiusz I | gotowe u autora | `szkic-pol.test.mjs`, próba `sesja` |
| VI-M11, VI-M12 | P1 | zmiana startu albo strefy u źródła bez informacji | Klaudiusz I | gotowe u autora | `convergence-intervals.test.mjs` |
| INT-09 | P1 | „wysłane” bez wpisu albo z inną treścią w kalendarzu | Klaudiusz I | gotowe u autora | `plan-na-zegarek.test.mjs`, N2 i N7 Astry III |
| XIX-02 | obserwacja | zaokrąglenie przed progiem | reguła Cloud II, Klaudiusz I | gotowe u autora | `progi.mjs` 6 z 6 |
| RC15-02 | P2 | 5 z 8 km jako 100% | Klaudiusz I | gotowe u autora | `rc15-wykonanie.test.mjs` |
| RC15-03 | P1 | późny, odbiegający trening omijał filtr | Klaudiusz I | gotowe u autora | tamże |
| RC15-04 | przed importem | biegi sprzed ponownej zgody dopisane po niej | Dyrektor: treść zgody | czeka na decyzję, zawodnik widzi oznaczenie | tamże |
| RC15-05 | P2 | plan w dniu niedostępności bez ostrzeżenia | Klaudiusz I | gotowe u autora | tamże |
| F07, F12 | P2 | cofnięty licznik i luka w zapisie bez ostrzeżenia | Klaudiusz I | gotowe u autora | `rc19-fit.test.mjs` |
| FIT-03 | P2 | godzina startu przy sprzecznych danych | Klaudiusz I | gotowe u autora | tamże |
| F5-01 | P2 | pulpit trenera tracił wybraną osobę | Klaudiusz I | gotowe u autora | `proba-odswiezenia.py` |
| ESC-01 do ESC-07, ESC-09 | P1 do P3 | błędne liczby i podziały | Klaudiusz I, moduł Cloud II | gotowe u autora | `rc19-interwaly.test.mjs`, macierz Cloud II |
| LICZ-02 | P3 | drugi odcinek w pytaniu znikał | Cloud II | gotowe u autora | `sport-science/jednostki.test.mjs` |
| FIT-02 | P2 | krótkie powtórzenia oceniane zbyt ostro | Cloud II, decyzja | czeka na decyzję | |
| INT-03, S14 | P2 | pora dnia nie trafia do zegarka | Dyrektor: tekst zgody | czeka na decyzję | |
| WIE-17 | P2 | powrót od razu po zgodzie lekarza | Dyrektor, lekarz | czeka na decyzję | |
| XXII-01 | P1 demonstratora | anulowanie w trakcie odczytu nie działa | Cloud III | naprawione u Cloud III w `5a907db4`, poza One | `ced69355`, `6dda9694` |
| XXIII-01, XXIII-02, ZG-01 | P1 demonstratora | zgoda na model i historia, samoczynny nasłuch | Cloud III | gotowe u autora w `871b44ff`, poza One | `6dda9694`, `1e43194c` |
| ONE-B | przygotowanie | warunki i miejsca wpięcia rozmowy głosowej | Klaudiusz I | opisane, bez kodu w One | `INTEGRACJA-ONE-BUTTON.md` |

## Zasada kolejności bezpieczeństwa

Reguły One mogą tylko podnieść ocenę. Alarm zamyka wyłącznie przycisk. Nic z laboratoriów rozmowy nie wchodzi do rdzenia bez własnego, zielonego odbioru.
