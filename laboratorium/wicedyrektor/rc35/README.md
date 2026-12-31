# RC XXXV · Trener idzie na urlop

**BLOCK dla ciągłości planu po przekazaniu grupy.** Robocze One 1.4.6 `9ccb2a7ab692e52afa8e980d9f2ef21ce854beb3`. Rejestr w STAN.md wskazuje 1.4.5. To ocena scenariusza zastępstwa, bez werdyktu całego wydania.

## XXXV-01 · P1 · Dzień wolny zmienia się w interwały

1. Piotr zapisuje interwały 8 km. Organizacja przekazuje zawodniczkę Toli, zawodniczka udziela zgody.
2. Tola wpisuje dzień wolny. Kalendarz pokazuje wolne, Wiesław odpowiada „Dziś nie masz treningu w planie.”
3. Organizacja przywraca Piotra, zawodniczka ponownie udziela zgody. Bez kolejnego zapisu planu kalendarz pokazuje interwały 8 km. Wiesław potwierdza 8 km. Dzień wolny trafia do dawnych wpisów. Restart zachowuje ten wynik.
4. W wariancie bez pierwotnego planu Piotra po jego powrocie aktywny kalendarz jest pusty. Wpis Toli pozostaje w historii.

[Ślady czterech krótkich prób](konflikt.jsonl) obejmują również aktywny alarm i kontrolę konfliktu wersji. Krótkie próby izolują zmianę relacji w tym samym dniu.

## XXXV-02 · P1 · Stara wersja formularza nadal działa

Dla jednego trenera zmiana 8 na 9 km i ponowne użycie wersji 1 daje HTTP 409. Po przejściu Piotr → Tola → Piotr powraca wersja 1 planu Piotra. W 450/450 przypadków, w których obowiązywało 9 km Toli, aktywne znów staje się 8 km Piotra, a następnie przechodzi zapis 12 km na podstawie starego id i wersji. Po powrocie użyto nowej sesji i nowej zgody. Nie wykazano dostępu starej sesji ani fizycznego usunięcia planu Toli.

**Do integratora** — rozróżnić zmianę stałą i zastępstwo. Przed przywróceniem dawnych jednostek pokazać konflikt właścicielowi i wymagać wyboru. Uwzględnić okres współpracy w warunku zapisu. Sprawdzić również nieaktualne tworzenie, edycję i odwołanie oraz eksport po powrocie. Nie ujawniać prywatnych powodów ochrony.

## Pełna próba od 6 do 27 lipca 2026

500 syntetycznych osób, jeden trener i jedna zastępczyni. Urlop modelowany przez dwie zmiany trenera w Genesis i odrębne zgody. Wirtualny czas, lokalne HTTP i SQLite, sekwencyjne operacje na wybranych dniach. Restart serwera i baz w procesie w dniach 14 i 21. Przed wyjazdem plan 8 km na dzień powrotu.

| Sprawdzenie | Wynik |
|---|---|
| Odczyty po odejściu lub przed zgodą w obu kierunkach | 2000/2000 HTTP 403 |
| Zapis zastępcy w dniu 0 | 500/500 HTTP 200 |
| Dni 7, 14 i 20 po cofnięciu zgody na plan przez 50 osób | 150 odmów odczytu i 150 odmów zapisu |
| Pozostałe 450 osób w tych trzech falach | 1350 zapisów HTTP 200 |
| Przed powrotem, po restarcie | 450 × 9 km i 50 bez aktywnego planu na ten dzień |
| Po powrocie i zgodach dla Piotra | 500 × 8 km, 450 × 9 km w dawnych |
| Próba wpisania 12 km ze starej wersji | 500 × HTTP 200 i 500 × 12 km w kalendarzu |
| Alarm po urazie zgłoszony w dniu 14 | 50/50 nadal aktywnych po powrocie |

[Macierz](pelne.csv) — old i sub to odczyty po odejściu, before i back przed zgodą. inherited liczy aktywne jednostki u zastępcy przed pierwszym zapisem. sun i sunPast to dystans aktywny i liczba dawnych wpisów tuż przed powrotem. active, current i past oznaczają plan, wersję i dawny dystans po powrocie. stale to HTTP po próbie zapisu, calendar podaje końcowy dystans w metrach. Kontrole przed zgodą wykonano zbiorczo przed jej udzieleniem, aby odróżnić 403 od wygaśnięcia sesji 401 obserwowanego w próbie wstępnej.

## Czerwone flagi

[Powtórka eksportu RC XXXIV](eksport.jsonl) na tym samym SHA — oba nowe plany przy alarmie 112 trafiły do lokalnego symulatora Intervals. To osobne próby. Nie badano fizycznego zegarka ani eksportu całej grupy. Wymaga decyzji o wstrzymaniu wysyłki i postępowaniu z już wysłanym wpisem. Testy produktu coach-pro i convergence-okres przeszły 10/10.

## Odtworzenie

Node 24.12.0, ten katalog w osobnej kopii gałęzi. Polecenia zastępują lokalne pliki wynikowe. Sukces sondy oznacza wykonanie próby. Ocenę ryzyka daje ostatnie polecenie, obecnie kod 1.

```bash
set -eo pipefail
node --no-warnings urlop.mjs
node --no-warnings konflikt.mjs | grep '^{' > konflikt.jsonl
node --no-warnings zegarek.mjs | grep '^{' > eksport.jsonl
node ocen.mjs
```

Bez zmian produktu, realnych osób, urządzeń, Haiku, mikrofonu i produkcji. Nie oceniano ekranów ani automatycznego wznowienia starej sesji na laptopie.
