# RC XXXVI — Dzień, w którym Wiesław zapomniał

**BLOCK dla One 1.4.6** · db5785954e252a2d7feb81374f271eba37c54613

Po SIGKILL i uruchomieniu na aktualnych bazach 500/500 kont zachowało oczekiwany stan. Po uruchomieniu na starszym obrazie 400/500 kont miało nieaktualny stan. Wszystkie 400 osób zmieniło decyzję lub zgłosiło alarm po wykonaniu kopii. To celowy dobór grup. Udział 80% nie jest prognozą częstości awarii.

## Wynik według grup

| Po 100 zawodników | Aktualne bazy po awarii | Starszy obraz pięciu baz |
|---|---|---|
| Alarm po kopii | 100 chronionych, 0 planów w odpowiedzi | 100 bez ochrony, 100 odpowiedzi z interwałami |
| Cofnięte zgody | 100 odmów dla trenera | 100 dostępów HTTP 200 do tygodnia planu |
| Zmiana trenera | 100 odmów staremu, 100 dostępów nowemu | 100 dostępów staremu, 100 odmów nowemu |
| Alarm zamknięty przez zawodnika | 0 ponownych alarmów | 100 alarmów wróciło |
| Bez zmian | 100 zgodnych | 100 zgodnych |

**Pułapka kontroli zbiorczej.** W obu wariantach jest dokładnie 100 aktywnych alarmów. Zbiory osób są rozłączne. Dwa logowania każdej osoby zawsze pokazały ten sam stan w obrębie wariantu. Po odtworzeniu obie sesje zgodnie pokazywały nieaktualne decyzje. Kontrola samej liczby alarmów przeoczyłaby problem.

## Skutek dla zegarka

Osobne sondy na pojedynczym koncie. Liczba nowych treningów 6200 m u lokalnego pośrednika po dwóch cyklach synchronizacji.

| Scenariusz | Oczekiwano | Otrzymano |
|---|---:|---:|
| Kontrola bez alarmu | 1 | 1 |
| Trwały alarm i restart | 0 | 0 |
| Potwierdzony alarm i cofnięcie obrazu przed jego zgłoszenie | 0 | 1 |
| Blokada zapisu, HTTP 200 z ostrzeżeniem, restart | 0 | 1 |

Dwie różne drogi do tego samego skutku. W ostatniej próbie odpowiedź wprost informowała o nieudanym zapisie. W próbie kopii istnienie alarmu potwierdzono po restarcie jeszcze przed cofnięciem danych. W obu przypadkach nowy plan został przypisany dopiero po awarii. Nie mierzyliśmy liczby wysyłek dla 500 osób.

## Warunki ponownego odbioru

1. **KOP-01** — przed otwarciem dostępu porównać dla każdej osoby aktualność decyzji z niezależnym źródłem. Sprawdzić również zamknięcia alarmów i zmianę relacji w obu kierunkach. Przy braku wiarygodnej historii wstrzymać dostęp zależny od zgód, rekomendacje treningowe i eksport do uzgodnienia stanu.
2. **J17-02** — zachować pilny komunikat i zapewnić blokadę po błędzie zapisu także po zmianie procesu i sesji. Osobno powtórzyć wariant HTTP 500. W RC XXXVI uzyskaliśmy HTTP 200.
3. **Eksport** — sprawdzić warunek ochrony również w momencie wysyłki. Po naprawie powtórzyć próby z działającą kolejką, starymi zleceniami i ponowieniem po utracie odpowiedzi.

[Metoda i uruchomienie](METODA.md) · [Restart](restart.csv) · [Kopia](kopia.csv) · [Eksport](watch.jsonl) · [Awaria zapisu](lock.jsonl)

Licznik check.mjs obejmuje 400 niezgodnych wierszy osób oraz 2 niezgodne scenariusze eksportu. Nie oznacza 402 odrębnych usterek. Zakres obejmuje wyłącznie izolowane dane syntetyczne. Bez modelu, kosztów API, sprzętu fizycznego ani zmian kodu One. Nie oceniano 1.4.7 ani prototypu SAFE RESTORE.
