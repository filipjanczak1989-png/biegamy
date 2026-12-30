# Mission Control • decyzja właściciela

**NO GO dla M3 i zewnętrznego AI. GO dla dalszych prób poza M3.** Docelowo prywatny, trwały One TEST dla dwóch osób, z indywidualnymi kontami i zatwierdzonymi danymi testowymi. Wariant laboratoryjny z VI usuwa dane, więc nie służy do stałej instalacji. Punkt wyjścia 750bb138. W razie różnic z poprzednimi materiałami stosować tę listę.

| Co odebrano | Stan |
|---|---|
| I • [historia i lista braków](M3.md) | INCOMPLETE. Brak prywatnych serii i potwierdzenia ciągłości. Bez ponawiania audytu ani obowiązkowego tygodnia. |
| II • [izolacja](LAB.md) | PASS mechanizmów w QEMU x86-64. NOT TESTED dla docelowych jednostek, limitów urządzenia i nadzorcy ARM64. |
| III • [odtworzenie](LAB.md) | PASS One 1.4.5 na syntetycznych danych 13/13 i osobnych modeli ochrony. INCOMPLETE dla realnych odtworzeń wyników i radia. |
| IV • [koszt](AI.md) | 2 osoby ok. 0,973 USD/30 dni z drugim czytnikiem według scenariusza. Rzeczywiście 0 USD. Infrastruktura 0 zł pod warunkiem zmieszczenia się w posiadanych zasobach. |
| V • [Wiesław](AI.md) | BLOCK XXIII-01 i XXIII-02. Podstawowe One oceniać oddzielnie przy AI OFF. |
| VI • panel | Tylko prywatny ZIP. Otworzyć panel.html w zaufanej przeglądarce lokalnej. Fikcyjne odczyty, bez połączeń, przyciski ćwiczeniowe. |
| VII • wydanie | BLOCK 1.4.6. Rejestr integratora 422f8df8 wskazuje 1.4.5, brak gałęzi wydania 1.4.6 w chwili kontroli. Nie budować z roboczego SHA. |

**Filip** może zatwierdzić dalszy odbiór laboratoryjny 1.4.5, wskazać operatora radia i potwierdzić istniejące dowody odzyskiwania. Osobną decyzję o M3 podjąć dopiero po zamknięciu braków. Żadne z tych działań nie wymaga przesyłania kluczy. Najwcześniejszy start to pierwsze nadzorowane spokojne okno po przejściu wszystkich wymaganych kontroli. Brak bezpiecznej ścieżki współdzielenia oznacza pozostanie na oddzielnym sprzęcie.

## VII • lista wykonawcza dla Astry Lokalnej

### Teraz, wyłącznie na lokalnej stacji

- [ ] Sprawdzić sumę ZIP z zewnętrznego pliku i rozpakować do nowego prywatnego katalogu. Z jego wnętrza uruchomić poniższe polecenia. Wymagany Python 3.11+. Wyniki lokalnych testów nie kwalifikują automatycznie M3.

```bash
set -euo pipefail
sha256sum -c SHA256SUMS
cd mission-control
python3 -IB test.py
python3 -IB wieslaw.py
python3 -IB recovery.py
(cd ../etap-V && python3 -IB test.py)
python3 -IB koszt.py
```

- [ ] Uzupełnić tabelę z M3.md z posiadanych raportów. Wszelkie dodatkowe odczyty tylko w istniejącym zakresie zgód. Wstrzymać się przy nieznanym stanie radia lub wyników.
- [ ] W oddzielnym laboratorium przejść LAB.md. Powtórzenie RC wymaga obiektów Git wymienionych w rc23.sh. Test panelu w prywatnym pakiecie przez `python3 panel_test.py` wymaga Playwright i Chromium. Przy blokadzie file:// nie zmieniać polityk przeglądarki. Test laboratoryjny wczytuje treść do odizolowanej karty offline.
- [ ] Dla archiwum referencyjnego 1.4.5 korzystać z archiwum dołączonego obok katalogu mission-control. Z wnętrza mission-control wykonać `(cd .. && sha256sum -c etap-IV/ARM64.sha256)`, następnie `python3 -IB ../etap-IV/rozpakuj.py ../One-1.4.5-ARM64.tar.gz ./wydanie-lab`. To lokalna próba rozpakowania. Po nominacji **1.4.6** zastosować [procedurę V](../etap-V/WDROZENIE.md), pobrać świeże referencje na stacji budowy, porównać pełny SHA, sekwencję 23 i rejestr. Wygenerować szablony dla tego SHA. Powtórzyć na czystym ARM64 instalację, aktualizację z 1.4.5, zapis po aktualizacji, rollback, kopię, odbudowę i testy odmowy. Wymagane osobny odbiór produktu i test Janusza.
- [ ] Sprawdzić na klonie obie indywidualne tożsamości, wyłączenie rejestracji otwartej, limit 2, odmowę trzeciej osoby, brak przekazywania danych między kontami, wylogowanie i odebranie urządzenia. Potwierdzić zapis i odczyt po restarcie, komunikację, zgłoszenie bólu, pracę bez AI i brak dostępu spoza sieci prywatnej.
- [ ] Dołączyć odrębne dowody kopii i przywrócenia każdej usługi, testu niezależnego przejęcia ruchu, dostępnego budżetu, planu STOP i osoby dyżurnej. Wymagane wszystkie PASS. Zapisać SHA, czas UTC, dowód, werdykt i zgodę Filipa na konkretne okno. **Tu obowiązuje STOP w bieżącym zleceniu.**

### Dopiero po przyszłej decyzji GO • operator na zatwierdzonym hoście

- [ ] Wybrać okno poza zawodami, intensywnym odsłuchem i zadaniami utrzymania. Potwierdzić działanie obserwacji i niezależnej ochrony. Zapisać stan wyników i radia, bieżące jednostki i konfigurację TEST. Przy aktualizacji zamknąć nowe zapisy TEST, zaczekać na potwierdzoną kopię i świadka, zatrzymać wyłącznie TEST.
- [ ] Przygotować odrębne konta, katalogi, rootfs, quota i namespace według [IV, punkty 1–4](../etap-IV/README.md). Użyć jedynie szablonów dla zatwierdzonego SHA. Bez uprawnień Docker i wspólnych katalogów. Zamontować zweryfikowane wydanie tylko do odczytu. Wypełnić prywatnie konfigurację Auth TEST, lustra i świadka. AI OFF, brak klucza. Stosować wyłącznie zweryfikowaną prywatną trasę VPN i TLS dla one.ruszamy.fun i apk.ruszamy.fun zgodnie z [Hostinger](../etap-IV/HOSTINGER.md). APK tylko podpisane, bez listowania katalogów. Jeśli brakuje wymaganej sieci lub certyfikatu, przerwać. Żadnego zastępczego publicznego portu.
- [ ] Zweryfikować ścieżki, porty, sumy, izolację i limity. Umieścić wyłącznie zatwierdzone definicje m3one w /etc/systemd/system i journald@m3one.conf w /etc/systemd. Wykonać `systemd-analyze verify /etc/systemd/system/m3one*.service /etc/systemd/system/m3one.target /etc/systemd/system/m3one.slice /etc/systemd/system/m3one-backup.{timer,path}`, następnie `systemctl daemon-reload`. Nie restartować innych usług. Operator po zgodzie tworzy chroniony znacznik /srv/m3one/APPROVED.
- [ ] **Tylko pierwsza, całkowicie pusta instalacja i pusty cel kopii.** Utworzyć /srv/m3one/FRESH na czas inicjalizacji. Wykonać kolejno `systemctl start m3one-init.service` i `systemctl start m3one-seed.service`. Usunąć wyłącznie własny znacznik FRESH także po błędzie. Przy błędzie zatrzymać procedurę i nie powtarzać inicjalizacji bez zbadania stanu. Aktualizacja i odzyskanie pomijają cały ten punkt.
- [ ] Wykonać `systemctl start m3one.target`, `systemctl is-active m3one-app.service m3one-web.service m3one-backup.timer m3one-backup.path`, `systemctl status m3one.slice`. Bez automatycznego startu po restarcie hosta do odrębnego odbioru. Sprawdzić prywatny HTTPS i negatywny test spoza VPN. Port zdrowia pozostaje prywatny. Wpuścić najpierw jedno konto, po kontroli drugie. Potwierdzić brak błędów usług chronionych i skuteczność działania kopii po pierwszym pełnym cyklu. Nadzór ciągły, zalecane kontrole po 1, 5, 15 min i 24 h.

### STOP i rollback

- [ ] Alarm wyników lub radia, utrata telemetrii, problem z izolacją, nadmiar zasobów, błąd migracji, brak potwierdzenia kopii lub świadka → zamknąć dostęp TEST i wyłączyć AI. Zatrzymać wyłącznie One. Poniższe czynności należą do przyszłej procedury interwencyjnej.

```bash
systemctl stop m3one.target
systemctl stop m3one-backup.timer m3one-backup.path m3one-backup.service m3one-web.service m3one-app.service
systemctl list-units --all 'm3one*'
systemd-cgls --unit m3one.slice
```

- [ ] Sprawdzić puste lub nieobecne cgroup, gniazda, wyłączenie aktywatorów, brak wznowienia oraz poprawną publikację i odsłuch. Cofnąć znacznik APPROVED dla wycofywanego wydania. Nie restartować maszyny, wyników ani radia. Zachować stan do analizy.
- [ ] Pierwsza instalacja pozostaje wyłączona. Przy aktualizacji sprawdzić poprzedni zatwierdzony kod na klonie bieżących baz, również najnowszy zapis i usunięcia. Przy zgodności przywrócić wersjonowane jednostki, konfigurację i kod z właściwym ExecStart, zweryfikować i przeładować definicje. Nie wystarczy zmiana dowiązania. Przy niezgodności odtworzyć wyłącznie w nowym obszarze według LAB.md po odrębnej decyzji o utracie danych. Brak zgody lub pełnego rejestru wyklucza wznowienie. Wznowienie przez operatora dopiero po ponownej kwalifikacji i decyzji właściciela.
