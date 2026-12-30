# NEVER REGRESS III · odbiór 1.4.6

[Aktualne rozszerzenie po RC XXII · 332 pozycje](persistent/README.md)

**BEFORE 1.4.5 — BLOCK. AFTER 1.4.6 — NOT TESTED.** [Uzupełnienie RC XIX i RC XXI](xix/README.md) · [322 pozycje CSV](xix/macierz.csv) · [HTML offline](xix/index.html). Poniżej historyczny przebieg 32 bramek. Uzupełnienie ma osobne dowody.

[Macierz 315 CSV](before/macierz.csv) · [Widok HTML offline](before/index.html) · [Pierwszy przebieg](before/results.json) · [Poprzednie 290](../nr145/after/macierz.csv) · [Kontrola macierzy](check.txt)

## Zakres i pochodzenie

BEFORE przeprowadzono na odłączonej kopii 9ed3b0cbcf952614b4c6026b0c611b89d56666ab z narzędziami 75c974bf1878546d13208f3f6f78a6d43e8b912d. Pierwsze wykonanie nowego profilu 32 bramek dało 27 PASS i 5 BLOCK, bez pominiętych grup. Numery dla wcześniejszego odbioru 1.4.5 pozostają w [oryginalnym raporcie](../nr145/after/README.md). Nie łączyć obu przebiegów. Produkt bez zmian.

Nowy CSV zachowuje 290 poprzednich wierszy i wszystkie 17 pól w identycznej kolejności. Ich historyczne linki względne liczone są od nr145/after. Dodano 17 kontroli z wykonanymi grupami i 8 pozycji otwartych z [KNOWN-ISSUES](https://github.com/filipjanczak1989-png/biegamy/blob/422f8df87290f3bdb258cf93d67a8966fa6dc8e3/one/koordynacja/KNOWN-ISSUES.md). Kolumny NR III rozróżniają BEFORE/AFTER. Bieżące linki liczone są od katalogu wyników. 45 pozycji wskazuje wykonane grupy (34 przy PASS i 11 przy BLOCK). 270 nie otrzymało nowego wyniku. Nie oznacza to 315 niezależnych testów. Wiersze RC15-02–05 to sprawy Wicedyrektora, odrębne od numeracji integratora. K1-XV-05 dotyczy tylko dużej listy. WIE-19, WIE-20, WIE-21 i LICZ-02 pozostają do osobnego rozstrzygnięcia.

## Dowody

| Zakres | Wynik i ograniczenia |
|---|---|
| [Alarmy i dostęp](before/alarm.txt) | 9/9. Ochrona po usunięciu rozmowy, restart między wiadomościami, równoległość, spóźniona decyzja, spóźniony zapis przed i po restarcie, blokada SQLite, izolacja, kontrola eksportu i kasowania konta. |
| [Nowe kontrole HTTP](before/privacy.txt) | 3/3 w [privacy.mjs](privacy.mjs). Ta sama osoba w dwóch klubach, dwie sesje, inna osoba i trener. Usunięcie preferencji w jednym klubie zachowuje drugi. Po usunięciu rozmowy i restarcie brak historii w API i eksporcie, preferencja i alarm pozostają. Po usunięciu preferencji brak znacznika w kopii i pozostaje ochrona. Usunięcie konta blokuje obie sesje, nie usuwa cudzej preferencji. |
| [Pamięć](before/memory.txt) i [ochrona](before/safety.txt) | Istniejące testy produktu, pamięć 12/12, cztery wybrane testy bezpieczeństwa 4/4. W tym blokada propozycji powstałej przed alarmem i rozdzielenie spraw. Nie jest to egzamin językowy. |
| [Trener XIV](before/coach14.txt), [XV](before/coach15.txt) | Istniejące zestawy 10/10 i 7/7. Brak planu a brak zgody, kontrola kontekstu i cofnięcia uprawnień. Nie rozstrzygają otwartych RC15-02–05. |
| [Kolejność](before/team.txt) | Użyto poprzedniej kontrpróby HTTP, 50/50 i 125/125 osób bez pominięć po zmianie kolejności. |
| [Cele](before/rc14/goals14.txt), [ból](before/rc14/live14.txt) | 5/5 oraz 1/1. Aktualizacja z 1.4.0, odtworzenie, eksport i aktywna karta Chromium. |
| [Sport](before/sport.txt), [porównanie](before/trust/compare8.log) | XVII-03–05, przeliczenie wyniku i kontrola dnia, tygodnia i rekordu. |
| [Ulica Fabianka](before/trust/deletion4.log) | 8/8 wariantów. Wynik nie przechodzi na historyczną akcję. |

## Nadal otwarte w BEFORE

- P0 [undo](before/trust/undo.log) · Jeden bieg 4257 m z trzech źródeł daje w Dla Fabianka 12 771 m. Po wykluczeniu kopii i zmianie decyzji na trzy biegi różnica zmienia się z +8514 na −8514 m. Wymaga rozliczenia decyzji lub jawnego wyjątku archiwalnego.
- P1 [edit](before/trust/edit.log) · Po wycofaniu pozostaje 5020 m. Po przywróceniu 5020 zamiast 5021 m.
- P1 [date](before/trust/date.log) · 8/11 stanów z różnicą rozkładu mimo identycznego salda.
- P1 [remove](before/trust/remove.log) · Po usunięciu u źródła i ponowieniu One 4257 m, akcja 0. Nie kasować automatycznie.
- P1 [order](before/order.txt) · W 4/6 dogrywek inne źródło reprezentuje ten sam bieg. To ryzyko późniejszych korekt. Nie jest równoznaczne z utratą kilometrów.

## Instrukcja jednorazowa

Od uzupełnienia wymagane są obiekty źródłowe Wicedyrektora w repozytorium narzędzi. Pobierz przed przebiegiem. Brak przypiętego ZIP daje INCOMPLETE. Polecenia nie przełączają gałęzi.

```bash
git -C "$D" fetch origin wicedyrektor/rc19:refs/remotes/origin/wicedyrektor/rc19 wicedyrektor/rc21:refs/remotes/origin/wicedyrektor/rc21 wicedyrektor/rc22:refs/remotes/origin/wicedyrektor/rc22
python3 -B "$D/nr146/rc21.py"
```

Czyste kopie produktu, narzędzi i poprzedniej bazy 67ac501016b0b6adc14a75a888d15707eaa6a471. Linux, Node 24.12.0, PostgreSQL 17, Playwright, Chromium. Przygotować jak w [NR II](../nr145/README.md). Z katalogu głównego produktu. D to absolutna ścieżka .github/doctor z dostawy. Ustawić BM_PG_BIN i BM_CHROMIUM. Wskazać nowy katalog poza repozytorium.

```bash
R=$(mktemp -d)
python3 -B "$D/nr146/run.py" before 9ed3b0cbcf952614b4c6026b0c611b89d56666ab /clean/1.4.0 "$R/before"
```

Dopiero po nominacji, w odłączonej kopii jej dokładnego SHA:

```bash
git fetch origin codex/claudius-master-integration
R=$(mktemp -d)
python3 -B "$D/nr146/run.py" after "$(git rev-parse HEAD)" /clean/1.4.0 "$R/after"
```

Nie ma harmonogramu. Skrypt wymaga jednego kandydata 1.4.6 Klaudiusza I w rejestrze na rzeczywistym czubku integratora. [Próba odmowy](non-nomination.txt) dla starego SHA zatrzymała się przed startem testów. Nie stanowi AFTER. Kod 0 PASS zestawu, 1 BLOCK, 2 INCOMPLETE. Brak końcowego raportu oznacza INCOMPLETE. Zmiana liczebności zestawów repozytorium wymaga przeglądu. Po wykonaniu zachować cały katalog. Silnik i próba dużej listy są wspólne z NR II. Dodano profil oraz parametr SHA bez zmiany domyślnego sposobu wykonania starych prób.

Po przebiegu wygenerowano macierz z zachowanych logów. Pierwsza generacja odrzuciła stary prefiks first/ jako brakujący plik. Poprawiono rozwiązywanie ścieżek i włączono obowiązkową generację w run.py. Ponowne sprawdzenie danych i filtrów Chromium przez python3 -B nr146/check.py. Testy obejmują warunki laboratoryjne, bez prywatnych danych i sprzętu. W pierwotnych 32 bramkach nie uruchomiono testerów Wicedyrektora, Janusza ani Astry III.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
