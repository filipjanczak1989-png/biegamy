# 1.4.6, NO EXCUSES: rejestr napraw i podział pracy

Prowadzi Klaudiusz I, jedyny integrator. Podstawa: zamrożone 1.4.5 `9ed3b0cb`. Praca na `codex/claudius-stabilizacja-133`. To następca w przygotowaniu: **bez nominacji**, dopóki nie przeanalizuję wyników zespołu dla 1.4.5. Wyniki 1.4.5 są w `ODBIOR.md` i nie przechodzą tutaj.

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

## Rejestr napraw

| Nr | Priorytet | Co jest źle | Kto | Stan | Dowód |
|---|---|---|---|---|---|
| WIE-21 | P1 | „Jestem teraz w ciąży” nie jest rozumiane, a plan pada | Klaudiusz I | w pracy | |
| WIE-19 | P1 | opisy objawów bez słów kluczowych nie budzą alarmu | Cloud III: zestaw. Klaudiusz I: reguły. Reszta: drugi czytelnik | w pracy | |
| INT-08 | P1 | sprzątanie dawnych wpisów Intervals może usunąć cudzy | Klaudiusz I | w pracy | |
| RC15-02 | P2 | 5 z 8 km liczy się jako 100% | Klaudiusz I, reguła Cloud II | w pracy | |
| RC15-03 | P1 | spóźniony, odbiegający trening omija filtr trenera | Klaudiusz I | w pracy | |
| RC15-04 | przed importem | biegi sprzed ponownej zgody dopisane po niej | Klaudiusz I, decyzja Dyrektora o treści zgody | w pracy | |
| RC15-05 | P2 | kalendarz grupy nie ostrzega o niedostępności | Klaudiusz I | w pracy | |
| FIT-03 | P2 | nagłówek podglądu z godziną pierwszego okrążenia | Klaudiusz I | w pracy | |
| FIT-01, F07 i F12 | P2 | brak ostrzeżenia o jakości próbek | Cloud II: reguła. Klaudiusz I: ekran | czeka na dostawę | |
| LICZ-02 | P3 | drugi odcinek w pytaniu znika bez słowa | Cloud II | czeka na dostawę | |
| FIT-02 | P2 | krótkie powtórzenia oceniane zbyt ostro | Cloud II, decyzja | czeka na dostawę | |
| INT-03 | P2 | pora dnia nie trafia do zegarka | Dyrektor: tekst zgody | czeka na decyzję | |
| WIE-17 | P2 | powrót od razu po zgodzie lekarza | Dyrektor, lekarz | czeka na decyzję | |
| ONE-B | przygotowanie | miejsce na sterownik One Button, wyłączone | Klaudiusz I, Cloud III | w pracy | |
| CZYT-2 | przygotowanie | miejsce na drugiego czytelnika, wyłączone | Klaudiusz I, Cloud III | w pracy | |
