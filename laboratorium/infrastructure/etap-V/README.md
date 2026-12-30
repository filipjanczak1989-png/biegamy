# Etap V • decyzja infrastrukturalna M3 | 30.12.2026

**NO GO na instalację.** Brak kompletu pomiarów i potwierdzonych odtworzeń obu działających usług. Priorytet zachowują wyniki i radio. Dopuszczone są prace laboratoryjne poza M3. Koszt dodatkowy w tym etapie 0 zł. Bez powtórnego SSH, zmian usług i płatnego AI.

## Dowody i braki

| Obszar | Stan | Znaczenie |
|---|---|---|
| Migawka Astry Lokalnej | 10,67 GiB dostępnej pamięci, 41,61 GiB wolnego dysku, CPU 5,89%, iowait 0% | Po odjęciu limitów One arytmetycznie 7,67 i 29,61 GiB. Bez informacji o właściwym urządzeniu, inodach i równoczesnej pracy kopii to nie jest potwierdzona rezerwa. |
| Panel Oracle, poprzednie siedem dni opisane przez Dyrektora | Typowe CPU 0,35–0,45%, widoczna najwyższa średnia ok. 1,3%, RAM ok. 8,2%, load ok. 0,10, mały ruch | Inna rozdzielczość niż próbka lokalna. Żadna z tych średnich nie określa dobowego p95, minimów MemAvailable ani ryzyka opóźnień przy kopii. Niskie obciążenie nie wyklucza odzyskania A1 przez Oracle. |
| [Zgłoszenie #13](https://github.com/filipjanczak1989-png/biegamy/issues/13) | Niepełna historia sysstat, brak uzupełniających komentarzy przy odczycie | Brak podstaw do wyliczenia najgorszej doby. Potrzebne także czasy operacji aplikacji. Braku telemetrii nie zastępować zerami. |
| Współdzielenie | Wspólne jądro, CPU, fizyczne I/O i łącze. Kopia wyników może konkurować z szyfrowaniem i wysyłką One. Radio i pobieranie APK konkurują o pasmo. | Nie planować wysyłki dużych paczek w szczycie. Priorytet usunięć zachować. Gdy nie da się oddzielić obciążeń, TEST pozostaje wyłączony. Kontener nie chroni przed utratą całego hosta. |
| Odzyskanie | Wymagane dwa oddzielne aktualne dowody dla wyników i radia. Mechanizm zapasowy odtwarzacza nie potwierdza kompletności kopii. | Najpierw wyniki i radio. Udany test odtworzenia One nie kwalifikuje żadnej z tych usług. |

### Co zamyka decyzję

1. [Astra Lokalna](ASTRA-LOKALNA.md) uzupełnia tylko brakujące agregaty. [Pusty CSV](pomiary.csv) i [lokalny kalkulator](okno.py) nie wymagają instalacji ani transmisji.
2. Filip potwierdza aktualność kopii i niezależne odtworzenie wyników. Proponowany właściciel radia to Filip do czasu wskazania operatora. Potrzebny oddzielny dowód.
3. Na niezależnym ARM64 potwierdzić izolację, zapas w szczycie i możliwość wyłączenia One bez skutków dla obu usług. Potwierdzić również zerowy przyrost kosztów. Niespełniony lub nieznany warunek pozostawia NO GO.
4. [Nominacja, uruchomienie i powrót](WDROZENIE.md) wymagają osobnego odbioru produktu i zgody Dyrektora. [Haiku i RC XXII](HAIKU.md) mają osobną decyzję. Usterka eksperymentalnego głosu nie jest samodzielną blokadą podstawowego 1.4.6.

### Próby laboratoryjne

- [Robocza rewizja integratora b548f048](https://github.com/filipjanczak1989-png/biegamy/commit/b548f048cb93ce0ce4ce1e57b4134fc227068ff2), syntetyczne dane, Linux x86-64, Node 24.12.0. Instalacja offline 42/42, one/hosting/proba.mjs 13/13, testowy Caddy ograniczony do loopback. Kopia age i rsync do odrębnego lokalnego katalogu, atrapa świadka. Odtworzenie po utracie baz, kontrola odmowy przy niespójnym rejestrze i potwierdzenie, że usunięte konto nie wraca. one/hosting/proba-wydan.mjs względem 9ed3b0cb przeszła pięć etapów wraz z powrotem kodu i ponowną aktualizacją. Wynik nie przechodzi na późniejsze SHA.
- Stan sprawdzony przy przygotowaniu pakietu — główny rejestr 422f8df8 wskazuje 1.4.5, brak opublikowanej gałęzi wydania 1.4.6. Na gałęzi roboczej istnieje instrukcja sekwencji 23. Nie wolno zastąpić nominacji numerem z gałęzi roboczej.
- `python3 -I -B test.py` uruchamia 12 lokalnych prób kalkulatora, nominacji oraz cyklu żądań. RC XXII powtórzono na dwóch numerach, oddzielnie od tych prób. Nie potwierdzono działającej konfiguracji M3 ani rzeczywistego odtworzenia produkcji.
