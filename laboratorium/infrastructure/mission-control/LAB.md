# II–III • laboratorium i odzyskanie

## Izolacja

Tylko poza M3. Na Linux x86-64 z dostępnymi Bash, QEMU, statycznym BusyBox, GCC, statycznym SQLite, cpio i gzip wykonać `KERNEL=/ścieżka/do/bzImage bash vm.sh`. Wymagany Linux z wbudowanym tmpfs, cgroup v2, CPU, memory, pids, IPv4 i konsolą ttyS0. Próba w QEMU TCG z Debian Linux 6.12.117, 256 MiB, 1 vCPU, bez NIC, udostępnionych wolumenów i dysku. Pliki init.vm i probe.c służą wyłącznie temu gościowi. Zatrzymanie po próbie albo po 90 s. [Zapis wyników](vm-result.txt).

| Próba | Wynik w gościu |
|---|---|
| CPU 25 ms/100 ms, aktywna pętla | PASS, dodatni nr_throttled |
| RAM 16 MiB, próba 32 MiB bez swap | PASS, oom_kill=1 w testowej grupie, nadzorca działa |
| Cztery procesy w grupie | PASS, następny fork zwraca EAGAIN |
| Zakaz zapisu do chronionego pliku i pułap 8192 B na plik | PASS, EACCES i EFBIG |
| Oddzielne tmpfs logów 64 KiB, danych 2 MiB i 256 inodów | PASS, ENOSPC, baza działa po pełnych logach, odzyskano poprzednią wartość po braku miejsca |
| Zajęty port | PASS, EADDRINUSE, pierwotny socket nadal słucha |
| Błędna migracja, SIGKILL przed COMMIT, ponowne otwarcie SQLite | PASS, tabela i wartość 42 zachowane |

**Zakres PASS jest ograniczony.** Małe limity celowo testują mechanizmy jądra. Sonda SQLite nie odwzorowuje migratora One. Nie potwierdzono trwałości pod awarią sprzętu, limitów przepustowości urządzenia ani pełnych usług systemd ARM64.

### Pozostały odbiór wyłącznie na jednorazowym klonie ARM64

1. Bez dostępu do produkcji odtworzyć typ systemu plików i wolumen testowy, osobne przestrzenie sieci i trzy UID według szablonów IV. Sprawdzić `systemd-analyze verify`, rzeczywiste cpu.max, memory.high/max, memory.swap.max, pids.max, io.max oraz dziedziczenie web, app i mirror w m3one.slice. Sprawdzić oddzielny limit pamięci aplikacji i brak dostępu do atrap wyników, radia i ich socketów.
2. Przygotować identyczny syntetyczny przebieg publikacji, odsłuchu i kopii. Zebrać bazę bez One. Powtórzyć pod pełnym limitem grupy One 75% jednego rdzenia, 3 GiB, swap 0, 192 zadania. Tylko w klonie dla każdego zasobu uruchomić oddzielną jednostkę próbną z `Slice=m3one.slice`, `RuntimeMaxSec=30`, `KillMode=control-group`, bez restartu. Zbliżyć się do limitów małymi krokami. Sprawdzić przyrost cpu.stat, memory.events i pids.events, utrzymanie działania atrap i brak wpływu poza grupą.
3. Na osobnym pustym katalogu objętym quota sprawdzić 12 GiB i 100 tys. inodów albo równoważny pomniejszony limit. Nigdy nie zapełniać całego systemu plików. W jednostce próbnej sprawdzić zapis sekwencyjny przez 20 s `fio --name=seq --filename=/srv/m3one/scratch/io.test --size=128M --direct=1 --rw=write --bs=1M --runtime=20 --time_based`, potem z bs=4k. Odczytać io.stat dla właściwego major:minor. Po rozruchu średnio do 4 MiB/s i 100 zapisów/s, potwierdzić też odczyt 8 MiB/s i 200 IOPS. Zweryfikować rozliczenie buforowanego SQLite. Brak skutecznego limitu na rzeczywistym urządzeniu blokuje. Rozgraniczyć quota, RLIMIT_FSIZE i ograniczenie IOPS.
4. W klonie wysyłać sztuczne logi przez 30 s, potwierdzić filtr, rotację i limit przestrzeni journald oraz diagnostyki. Zająć testowy port, sprawdzić odmowę bez zabijania właściciela. Zabić tylko testowy proces aplikacji, sprawdzić ograniczenie restartów, stan baz i brak automatycznego startu po STOP. Urwać migrację po zapisie i przed zatwierdzeniem, potwierdzić blokadę ruchu do weryfikacji starego i nowego schematu.
5. Niezależny nadzorca poza slice musi na utratę telemetrii, błąd lub przerwę obu chronionych usług zamknąć dostęp One, wyłączyć AI i zatrzymać cały target. Wstrzyknąć oddzielnie każdy sygnał, sprawdzić brak procesów i timerów, czasy reakcji i brak samoczynnego wznowienia. To warunek niedostarczonego jeszcze środowiska docelowego. Przekazać wyłącznie wyniki, czasy, odchylenia i wersje.

## Kopie i powrót

**Przed zmianą** potwierdzić właściciela, tolerowaną utratę danych i czas odtworzenia dla każdej usługi. Propozycja dla One to RPO 8 h i RTO 2 h, do przećwiczenia. Wyniki i radio zachowują własne bardziej rygorystyczne wymagania ciągłości. Kopia sama nie zapewnia natychmiastowego przejęcia ruchu.

- **One.** Zestaw pięciu baz przez narzędzie One co 6 h oraz przed migracją. Nie kopiować otwartych SQLite przez zwykły cp. Podpisany manifest z SHA i sumami, szyfrowanie age, lustro co godzinę plus do 5 min, osobny cel poza hostem, niezależny świadek usunięć i natychmiastowa synchronizacja rejestru. Klucz prywatny age i odzyskanie klucza podpisu poza M3. Zweryfikować również przywracalność Auth TEST, konfiguracji i polityk. Propozycja 28 ostatnich zestawów poza hostem po sprawdzeniu miejsca i zgodności z polityką usuwania. Najpierw potwierdzić nową kopię, potem rotować stare. Alarm po błędzie, braku potwierdzenia świadka albo wieku >8 h. Zamknąć TEST przy niepewności.
- **Wyniki.** Sprawdzić istniejące potwierdzenia obu lokalizacji i niezależnej próby odtworzenia bieżącego cyklu. Spójny eksport bazy, wersja importera, kolejka i punkty wznowienia, obowiązujące usunięcia. Na pustym klonie bez zewnętrznej publikacji porównać integralność, liczności po usunięciach, ostatni wynik i renderowanie. Powtórzyć import bez duplikatów. Nie uruchamiać kolektora na produkcji.
- **Radio.** Oddzielny spis plików audio, okładek, playlist, kolejności, konfiguracji i uprawnień, sumy oraz wersje. Potwierdzić kopię poza hostem po zmianach. Odtworzyć do pustego katalogu bez fallbacku. Sprawdzić zgodność metadanych i odnośników, poprawność dekodowania, odczyt zakresowy, przewijanie i kolejne utwory. Powtórzyć po każdej zmianie procedury i okresowo, proponuję co miesiąc dla wszystkich trzech usług.

### Zakaz odtwarzania usuniętych informacji

1. Odciąć ruch, kolejki, powiadomienia i AI. Źródło pozostawić nienaruszone. Zweryfikować poza kopią najnowszy podpisany rejestr usunięć, cofnięć zgód i usuniętych fragmentów wraz z numerem świadka. Brak, konflikt, nieaktualność lub niemożność potwierdzenia kompletności = kwarantanna. Zakaz użycia bez-swiadka.
2. Na odłączonym czystym środowisku sprawdzić manifest, podpis, integralność archiwum, zgodność SHA i schematu. Odszyfrowywać w kwarantannie. Do nowego stanu dopuścić tylko rekordy po zastosowaniu aktualnych wykluczeń. Jeżeli narzędzie obsługuje tylko usunięcia kont, wymagany osobny filtr obiektów, wspomnień i zgód. W razie braku filtra zatrzymać odzyskanie. Nie importować dawnej kolejki AI ani automatycznie wznawiać sesji.
3. Dla One użyć właściwej wersji narzędzia z chronionym kluczem podpisu przekazanym lokalnie przez operatora. W izolacji uruchomić `node one/hosting/polecenie.mjs sprawdz "$KOPIA"` i po spełnieniu powyższych warunków `node one/hosting/polecenie.mjs odtworz "$KOPIA" "$PUSTE_BAZY" "$REJESTR" "$KOPIE_SERWERA" "$SWIADEK"`. Sprawdzić integrity_check i foreign_key_check każdej bazy, brak skasowanych identyfikatorów, plików, indeksów i cache oraz role obu kont. Ponownie porównać świadka tuż przed udostępnieniem. Wykonać nową kopię, potwierdzić rozruch na drugim celu i zapisać zmierzone RPO/RTO. Bez pozytywnej kontroli pozostawić kwarantannę. Po odbiorze zniszczyć roboczą warstwę zgodnie z polityką retencji.
4. **Próby wykonane.** Czyste rozpakowanie archiwum 1.4.5 na x86-64 z Node 24.12.0, Caddy, age i rsync. `node one/hosting/proba.mjs` dało 13/13, łącznie z utratą serwera, starym zestawem, świadkiem i odmową otwarcia. Drugi katalog i świadek były lokalne. `python3 -IB recovery.py` osobno dla wyników i radia tworzy świeże katalogi, sprawdza poprawny powrót bez konta i usuniętego obiektu oraz cztery odmowy na usługę. **Są to modele syntetyczne.** Brak dowodu odtworzenia prawdziwych baz wyników i plików radia, odtwarzania audio i niezależności lokalizacji.
