# Tryb zawodów · M3

**Status serwera nieznany. Nie zainstalowano na Oracle.** Mechanizm dla operatora jednego prywatnego kontenera. Brak upoważnienia do zmiany radia, wyników, publicznych portów, M3 poza wydzielonym zakresem albo planu rozliczeniowego. [Wynik próby obciążeniowej i kryteria](../README.md).

| Tryb | Zachowanie |
|---|---|
| OPEN | Automat uruchamia przypięte One, jeżeli usługa jest nieaktywna. Zezwala na zaplanowane zadania. |
| PREP od 60 minut przed startem | Bez nowych kopii, aktualizacji i zimnego startu. Działające One pozostaje dostępne. |
| RACE od 30 minut przed startem | Zleca zatrzymanie One i obu zadań. Osobna usługa sprawdza kontener po zatrzymaniu, również po restarcie hosta. |
| HOLD | To samo zatrzymanie przy braku wiarygodnego stanu, ręcznym STOP lub wyłączonym kalendarzu. |

Po zawodach operator wpisuje faktyczny koniec w finished_at z offsetem czasowym. Automat wznowi One najwcześniej 30 minut po późniejszym z planowanego i rzeczywistego końca, po zamknięciu wszystkich kolidujących okien i poza PREP. Nie wpisywać potwierdzenia na zapas. Impreza widziana w RACE zostaje zapamiętana w /var/lib/biegamy-m3-calendar/pending.json. Nie zmieniać jej ID ani usuwać przed wznowieniem. Omyłkowo usunięty wpis przywrócić z tym samym ID. Nie usuwać dziennika. Dane o przyszłych imprezach pochodzą z lokalnego zatwierdzonego kalendarza. Nie ma połączenia z systemem zapisów. Brak zgłoszonej imprezy jest ryzykiem operatora.

## Przekazanie Astrze Lokalnej

1. Najpierw ocenić istniejące pomiary i przywracanie usług zgodnie z ../README.md. Jeśli brakuje dowodów, przygotować pliki poza M3. Nie instalować Dockera, zmieniać systemowej sieci ani aktywować usługi bez odrębnej autoryzacji potrzebnych zmian. Najpierw odtworzyć pełną procedurę na odizolowanym ARM64 z systemowym systemd i Docker Engine. Sprawdzić prawdziwe cgroup i niezależną kopię. Pliki przygotowano dla systemowego managera, bez montowania gniazda Docker w kontenerze.
2. Użyć sprawdzonego eksportu obrazu z ../evidence/image.sha256. Po docker load sprawdzić pełny identyfikator obrazu z ../README.md. Kompilacja z gałęzi może dać inne ID. Wymaga wtedy niezależnego odbioru i jawnej zmiany IMAGE w container.py. Nie wyłączać kontroli ID. Nie pomylić identyfikatora obrazu z ID kontenera.
3. Przygotować dedykowane, ograniczone kwotą katalogi, prywatny proxy, listę dostępu i lokalny plik zmiennych według ../compose.yaml. Wyłącznie w zatwierdzonym miejscu użyć docker compose create one bez startu, bez nadpisywania zasobów. Sprawdzić źródła obu montowań, uprawnienia, brak kolizji z innymi usługami, adres proxy i jego zaufaną tożsamość. Plik /etc/biegamy-m3/container.id ma zawierać wyłącznie pełne 64 znaki ID tego kontenera. Nie edytować ID, kiedy usługa działa. Nie używać compose up ani niezależnego restartu.
4. Administrator przygotowuje /etc/biegamy-m3 (0700), /opt/biegamy-m3 (0755), oba root, skrypty guard.py i container.py w /opt/biegamy-m3 (0644). Najpierw utworzyć /etc/biegamy-m3/STOP. Jednostki biegamy-m3-* umieścić w /etc/systemd/system. Zweryfikować systemd-analyze verify na docelowym systemie, następnie systemctl daemon-reload. Tylko biegamy-m3-guard.timer ma zostać włączony przez systemctl enable --now. Nie włączać ręcznie pozostałych jednostek.
5. Plik calendar.example.json jest wyłączonym wzorem. /etc/biegamy-m3/calendar.json (0600 root) wymaga poprawnych dat ISO z sekundami i rzeczywistym offsetem dla Polski (+01:00 albo +02:00). Ważność maksymalnie 31 dni, ostatnie 15 minut zablokowane. Wymaga enabled=true, listy events (pusta tylko po potwierdzeniu braku imprez) i synchronizacji NTP według timedatectl. Zmiany publikować atomowo przez podmianę pliku na tym samym systemie plików. Podgląd bez sterowania usługami działa na kopii katalogu bez STOP, np. python3 guard.py preview /tmp/kopia-kalendarza 2027-01-10T09:30:00+01:00. Podgląd nie uwzględnia trwałego dziennika.
6. Ręczne odblokowanie polega na usunięciu wyłącznie pliku STOP przez operatora po odbiorze. Jeśli wystąpiła awaria, najpierw sprawdzić dane i przyczynę, następnie systemctl reset-failed biegamy-m3-one.service. Obsługę kalendarza sprawdzać przez python3 -I -B /opt/biegamy-m3/guard.py status (aktualizuje dziennik), systemctl list-timers biegamy-m3-guard.timer i journalctl -u biegamy-m3-guard.service. Timer kontroluje stan co około 15 s po poprzednim przebiegu. Odczyt trybu to zamiar. Sprawdzić niezależnie stan kontenera oraz widok w telefonie. Nie ma gwarancji zatrzymania przy awarii systemd, Dockera, braku miejsca lub zegara. Gdy sterownik nie działa, nie dopuszczać współdzielenia.
7. Natychmiastowe wyłączenie i wycofanie poniżej. Najpierw zachować STOP, potwierdzić zatrzymanie dokładnie wskazanego kontenera przez docker inspect, dopiero potem wyłączyć timer. Zachować dane. Przy nieskutecznym zatrzymaniu alarm do operatora, bez restartu hosta czy całego Dockera.

```bash
touch /etc/biegamy-m3/STOP
systemctl stop biegamy-m3-one.service biegamy-m3-update.service biegamy-m3-backup.service
python3 -I -B /opt/biegamy-m3/container.py ensure-stopped
```

## Kopie i aktualizacje

Jednostki backup i update są bramkami dla oddzielnie dostarczonych programów. Nie instalują kopii ani kanału aktualizacji. Bez programów nie planować tych usług. Administrator przygotowuje dedykowane konto biegamy-m3 bez dostępu do Dockera i zapisywalny dla niego katalog /var/lib/biegamy-m3 na blokadę flock. Programy /opt/biegamy-m3/backup oraz /opt/biegamy-m3/update muszą działać na pierwszym planie, bez odłączonych procesów, z obsługą przerwania i bez podmiany działającej bazy. Limit 10 minut. Aktualizacja może przygotować zweryfikowaną paczkę. Przełączenie obrazu wymaga zatrzymania, odbioru, nowego przypięcia i planu powrotu. Harmonogramy zewnętrzne omijające jednostki nie są chronione. Nie modyfikować harmonogramów innych usług.

## Powtórzenie prób

Z katalogu zawody uruchomić python3 -B -m unittest -v. Z katalogu nadrzędnego EMU=/ścieżka/do/qemu-aarch64-static bash zawody/stop-lab.sh. Ten skrypt tworzy tylko nowy kontener testowy z tmpfs i usuwa go po próbie. W laboratorium sprawdzono prawdziwe zatrzymanie z kodem 0, drugi odczyt stanu, odmowę startu profilu testowego bez limitów i osobno inspekcję utworzonego kontenera Compose bez jego włączenia. Weryfikacja jednostek dostępna tutaj tylko przez systemd-analyze --user verify. Pełny przebieg systemowego systemd, sieci, aktualizacji, kopii, telefonu i M3 pozostaje otwarty.
