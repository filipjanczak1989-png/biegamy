# Instalacja TEST i dowody prób

**BLOCK na uruchomienie.** Poniższe czynności serwerowe dotyczą przyszłego etapu po zgodzie. Instalacja zmienia zaporę, Caddy, użytkowników, journald, aktualizacje systemu i możliwość automatycznego restartu o 04:30. Wyłącznie czysty, wydzielony host. Nigdy serwer wyników. Odczytać najpierw [AUDYT](AUDYT.md), [DNS](DNS.md) i [zasady bezpieczeństwa](BEZPIECZENSTWO.md).

## Powtórzenie bez wdrożenia

Linux x86-64, Node 24.12.0, Git, npm, Python 3.11+ z Pillow, curl, Caddy 2.11.9, age, rsync, tar. W katalogu pakietu `python3 test.py` sprawdza pakiet niezależnie od One. Dla całego laboratorium utworzyć dwa nowe czyste klony w prywatnym katalogu. Zmienna PAKIET musi zawierać pełną ścieżkę do katalogu tych skryptów.

```bash
set -eu
repo=https://github.com/filipjanczak1989-png/biegamy.git
git clone --no-checkout "$repo" w144
git clone --no-checkout "$repo" w145
git -C w144 checkout --detach e770292384c13fb8a69a72b2d4702ec649bf8480
git -C w145 checkout --detach 720dde0df83a1b2f1a6e801fcd4dc4860571f931
(cd w144 && node one/instaluj.mjs)
(cd w145 && node one/instaluj.mjs)
bash "$PAKIET/lab.sh" w144 w145
```

Instalacja zależności potrzebuje sieci. Próby na syntetycznych danych lokalnych. Skrypt zatrzyma się na innym SHA. Dla nowego wydania przygotować odrębny zapis odbioru.

|Status|Zakres 30.12.2026|
|---|---|
|PASS|720dde0d, 42/42 one/hosting-*.test.mjs, w tym wadliwa zmiana schematu, rollback, przerwana i uszkodzona kopia oraz opóźnienie lustra. 22/22 testy telefonu, logowania i sesji wraz z niedostępnością wydawcy. Pierwsze uruchomienie bez age nie przeszło, po dołożeniu age i rsync powtórzono pełny zestaw.|
|PASS|one/hosting/proba.mjs 13/13 na oryginalnym proxy One, lokalny TLS, próbny Auth i Intervals, szyfrowane lustro i świadek na tym samym komputerze, odzyskanie bez przywrócenia usuniętego konta.|
|PASS|one/hosting/proba-wydan.mjs, procesy e7702923 → 720dde0d → e7702923 i ponowna aktualizacja, zachowany trening i ponownie widoczne zajęcia.|
|PASS|proba-niezawodnosci.mjs, dwie próby 236 i 244 czynności, w każdej 4 nagłe zakończenia procesu, 1 zwykły restart i 53 urwane połączenia. Bez utraty i duplikacji potwierdzonych zapisów. Kopia zgodna.|
|PASS|test.py, osobny Caddy z konfiguracją pakietu i lokalnym certyfikatem, zmienionym adresem dozwolonym i atrapą upstream. Odmowa obcemu IP mimo X-Forwarded-For, Origin, CSP, telefon, APK i HTTP 502. Weryfikacja kryptograficzna APK zastąpiona atrapą. SQLITE_FULL przez limit stron i przerwanie transakcji na osobnej bazie. Sprawdzono składnię Bash i check dla 1.4.4.|
|INCOMPLETE|Caddy pakietu i pełny gospodarz sprawdzeni osobno. Potrzeba próby łącznej na docelowym serwerze i odbioru 1.4.5 przez zespół.|
|NOT TESTED|ARM64, instalacja jako root, UFW i WireGuard na hoście, prawdziwy reboot, fizyczne zapełnienie dysku, publiczny ACME i jego odnowienie, DNS, sprzęt, podpisany APK, odrębny fizyczny cel i realne usługi zewnętrzne.|

## Pierwsze wdrożenie po uzyskaniu zgody

1. Zweryfikować nowy rejestr oraz niezależny werdykt dla **tego samego pełnego SHA** i różnice względem audytu. W systemie administratora ustawić SHA i GALAZ (np. wydanie/one-1.4.5 dopiero po publikacji). `bash deploy.sh check "$SHA" "$GALAZ"` porównuje HEAD z pełnym SHA. Na hoście root zapisuje zatwierdzony numer przez `printf '%s\n' "$SHA" > /etc/ruszamy-approved`. Sprawdzenie SHA nie ocenia jakości kodu.
2. Przygotować odrębne przechowywanie i świadka według [BACKUP-RESTORE](BACKUP-RESTORE.md). Dopiero po zgodzie na **nowy pusty** projekt Auth nazwać go np. biegamy-one-test. Na prywatnym stanowisku poza katalogiem Git wykonać `node "$KOD/one/supabase-test/uruchom.mjs" "$ID_TEST" --strona https://one.ruszamy.fun` z zatwierdzonego checkoutu. Program zmienia Auth i blokuje dostęp do tabel. Nie podawać ID starego projektu. Sprawdzić odbior-supabase.json i odwołać tymczasowy token. Przenieść tylko logowanie-test.json do /root. Wymagany sb_publishable_.
3. Na świeżym Debianie 12/13 lub Ubuntu 24.04 z konsoli dostawcy jako root przygotować git, python3, ca-certificates i aktualizacje systemowe. Sprawdzić zegar, dysk, łączność i zaporę operatora. Skrypty uruchamiać z zaufanego katalogu root. Ustawić ADMIN_IP na IPv4 zarządcy, P1 i P2 na publiczne klucze urządzeń. `bash vpn.sh "$ADMIN_IP" "$P1" "$P2"` przyjmuje od dwóch do czterech urządzeń, przypisując kolejno .2–.5. Wymaga nieaktywnego UFW bez własnych reguł. Nie resetować cudzych reguł. Sprawdzić dostęp SSH z drugiego okna, `ufw status verbose` i handshake wg0. Wypełnić client.example.conf na urządzeniach. Skonfigurować DNS wg DNS.md.
4. Ustawić EMAIL na kontakt administratora certyfikatów. `bash deploy.sh install "$SHA" "$GALAZ" "$EMAIL" /root/logowanie-test.json`. Instalator One pobiera zatwierdzony kod, wybiera ARM64 lub x64, generuje klucz kopii i instaluje systemd. Wrapper zastępuje domyślne proxy wersją prywatną. Nie uruchamiać ponownie bazowego instalatora poza wrapperem. Przy awarii na nowej maszynie zamiast install wybrać `bash deploy.sh recover "$SHA" "$GALAZ" "$EMAIL" /root/logowanie-test.json /root/klucz-kopii`, następnie procedurę odzyskiwania. Jeśli stary SHA nie jest już dostępny jako HEAD, wymaga to ponownego potwierdzenia przez integratora.
5. Przy pierwszej instalacji wykonać `biegamy-one druga-lokalizacja test`. Zweryfikować host SSH innym kanałem, zachować klucz age, wykonać próbę odzyskania. Sprawdzić `biegamy-one stan`, `systemctl list-timers 'biegamy-one*'`, `curl -fsS http://127.0.0.1:8292/zdrowie`. Włączyć na niezależnym komputerze testera w VPN `* * * * * /opt/ruszamy/monitor.sh` po instalacji skryptu pod tym adresem. Skierować niezerowy kod wyjścia do lokalnego systemu alertów, sprawdzić dostarczenie i brak zgłoszeń przez 3 min. Monitor zgłasza też mniej niż 14 dni ważności certyfikatu. Nie wystawiać endpointu na świat.
6. Po spełnieniu zabezpieczeń operator Auth tworzy dwa konta TEST. `biegamy-one zapros test 2` wypisuje dwa jednorazowe linki na 14 dni. Przekazać osobno bez logowania. Po utworzeniu pierwszego profilu `biegamy-one operator test "$KONTO_OPERATORA"` tylko dla właściciela. Ustawić TOTP. `biegamy-one gotowosc test` sprawdza również publiczny DNS względem lokalnych adresów. Przy NAT ocenić rozbieżność ręcznie, udokumentować test osiągalności z VPN i odmowy spoza VPN. Nie oznaczać niezgodności jako PASS. Wykonać checklistę Astry Lokalnej.

## Aktualizacja

Wstrzymać dostęp testerom, zachować poprzednie SHA i konfigurację, potwierdzić miejsce na wydanie i pełną kopię. Powtórzyć krok 1 dla nowej gałęzi. Sprawdzić zgodność skryptów hostingu, portów i Caddy. Przy zmianach jednostek lub procedury instalacji zatrzymać automatyczną aktualizację do przeglądu. `bash deploy.sh update "$SHA" "$GALAZ"` wykonuje kopię, wysyłkę, wydaj test i kontrolę HTTP. Zweryfikować `readlink -f /opt/biegamy-one/test/biezace`, monitoring i logowanie. Błąd kontroli po wdrożeniu wymaga oceny stanu i w razie potrzeby ręcznego cofnij z BACKUP-RESTORE. Nie uruchamiać dwóch wersji na wspólnych aktywnych bazach.
