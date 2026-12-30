# Ruszamy.fun • etap IV | 30.12.2026

**GO do laboratorium. NO GO na M3 i płatne AI.** [Brakujące pomiary i kwalifikacja](MASZYNA3.md) · [Hostinger](HOSTINGER.md) · [Haiku](AI.md). Bez ponownego audytu SSH. Nie uruchamiać globalnych instalatorów z wcześniejszych etapów ani z one/hosting/vps.

## Wybór wersji

| Plik dostarczony obok ZIP | SHA Git i status |
|---|---|
| One-1.4.5-ARM64.tar.gz | `9ed3b0cbcf952614b4c6026b0c611b89d56666ab` oficjalny numer, kandydat w odbiorze. Katalog szablony jest przypięty do tego SHA. |
| One-1.4.6-LAB-56fd47a-ARM64.tar.gz | `56fd47a8e9d2b53022286a90691a44d778aea425` roboczy stan integratora, bez nominacji. Osobny profil LAB z blokadą startu jednostek na M3. |

Archiwa zawierają źródła z Git, zależności, lokalny Next i Node 24.12.0 Linux ARM64. Trzymać poza webroot. Nie zawierają gotowego systemu operacyjnego, certyfikatów, prawdziwego Auth, sekretów wdrożeniowych ani podpisanego APK.

**Próba 1.4.6 na kopii lokalnej** w katalogu ZIP, obok obu archiwów. Linux, Bash, Python 3.9+, Node 24.12.0 dla gospodarza próby, Caddy 2.11.9, systemd-analyze, OpenSSL, GNU tar. Lokalny test używa tylko loopback i tymczasowych danych. Nie uruchamiać testów obciążenia na M3.

```bash
sha256sum -c SHA256SUMS
python3 -I -B lab146.py profil146
sha256sum -c profil146/ARM64.sha256
bash profil146/sprawdz.sh "$PWD/One-1.4.6-LAB-56fd47a-ARM64.tar.gz"
```

Dla 1.4.5 użyć `sha256sum -c ARM64.sha256`, potem `bash sprawdz.sh "$PWD/One-1.4.5-ARM64.tar.gz"`. Przerwać przy każdym błędzie. Nie zamieniać nazw ani mieszać katalogów. Na odizolowanym ARM64 po rozpakowaniu można dodatkowo uruchomić z katalogu SHA `.node/bin/node --no-warnings /pełna/ścieżka/do/właściwego/smoke-arm.mjs`.

**Po nominacji** przygotować w laboratorium repo z aktualnymi zdalnymi referencjami origin/wydanie/one-1.4.6 oraz origin/codex/claudius-stabilizacja-133 i obiektem 1.4.5. Umieścić obok skryptu [archiwum Node](https://nodejs.org/dist/v24.12.0/node-v24.12.0-linux-arm64.tar.xz). `python3 -I -B wersja146.py /repo PEŁNY_SHA /nowy-katalog` porówna SHA z gałęzią i rejestrem, zatrzyma nieprzejrzane zmiany kluczowych modułów, zbuduje odrębny pakiet i powtórzy próbę lokalną. Pobieranie zależności tylko na stanowisku budowy. Przed dopuszczeniem powtórzyć testy wersji, rollback, odtworzenie i izolację ARM64. Nie przenosić wyniku z rewizji roboczej.

## Po kwalifikacji i odrębnej zgodzie Dyrektora

1. **Izolacja.** Przyjąć zweryfikowane środowisko z etapu III. Osobne konta bez logowania m3one-app, m3one-web i m3one-mirror, bez sudo i Docker. Pod /srv/m3one osobne minimalne root-app, root-web, root-mirror z bibliotekami ARM64, CA, czasem i DNS. Aplikacja potrzebuje Python/Pillow, web Caddy, mirror age, tar, rsync i OpenSSH. Bez podpinania /run hosta, baz i katalogów produkcji. Quota 12 GiB i 100 tys. inodów, diagnostyka maks. 64 MiB. Namespace /run/netns/m3one z lo, własnym VPN i adresacją 10.77.0.1 dla HTTPS, .2 i .3 dla klientów bez NAT. Brama dopuszcza tylko 443 do TEST i do 2 Mb/s. Blokada dostępu do M3, sieci produkcji, metadanych i pozostałych adresów. Wyjście wg konta tylko do prywatnego DNS, Auth TEST, własnych kopii i świadka. AI OFF. Bez modyfikacji istniejących listenerów, zapory i Caddy hosta.
2. **Kod.** Po sprawdzeniu SHA256 uruchomić rozpakuj.py właściwej wersji z archiwum i nowym katalogiem na kopii. Przenieść zweryfikowane drzewo jako root-owned /srv/m3one/release. Skrypt nie podmienia istniejącego katalogu. Jednostki wskazują bezpośrednio wydania/<SHA>, więc samo przestawienie biezace nie aktualizuje procesu. Zachować poprzednią wersję oraz odpowiadające jej jednostki. Sprawdzić bezpieczeństwo przypiętego runtime przed dopuszczeniem.
3. **Stan.** Pod /srv/m3one utworzyć data z podkatalogami bazy, kopie i diagnostyka dla app 0700, katalog state dla mirror z grupą app 2750 i apk tylko do odczytu przez web. W root-app/etc/biegamy-one/test umieścić init.mjs i konfiguracja.json z szablonu, uzupełnić logowanie pełnym obiektem testowego wydawcy. W root-mirror/etc/biegamy-one/test ustawić lustro.json z odrębnym pustym celem, publicznym odbiorcą age i obowiązkowym świadkiem HTTPS. W obu środowiskach ten sam chroniony klucz-kopii. Dostęp SSH kopii tylko w root-mirror/etc/mirror, przypięty known_hosts. Prywatny klucz odszyfrowania age poza hostem.
4. **Domeny i APK.** Caddyfile do root-web/etc/caddy, certyfikaty zgodnie z HOSTINGER.md. Zacząć z samym index.html. Po otrzymaniu podpisanego APK poza maszyną uruchomić `python3 -I -B apk.py podpisany.apk zatwierdzony.json nowy-katalog` z aapt i apksigner. Manifest z niezależnie zatwierdzonymi sumami według apk.example.json. Skrypt wymaga run.biegamy.bieg.lab, API 28, zgodnego podpisu i wersji bez debug. Po zmianie identyfikatora STOP. Udostępnić tylko wygenerowane dwa pliki, bez symlinków. Po wymianie katalogu odświeżyć wyłącznie m3one-web ze względu na bind mount.
5. **Start ręczny.** Najpierw w izolowanym laboratorium zweryfikować systemd-analyze verify na docelowych jednostkach, realny loopback, DNS, certyfikaty i limity. Dopiero po zgodzie umieścić zatwierdzone m3one.* i m3one-* w /etc/systemd/system oraz journald@m3one.conf w /etc/systemd. Przeładować definicje systemd, bez restartu innych usług. Plik APPROVED w /srv/m3one tworzy wyłącznie operator po zgodzie. Tylko przy pierwszym pustym TEST dodać chwilowo FRESH, uruchomić kolejno m3one-init.service i m3one-seed.service, po sukcesie usunąć FRESH. Nigdy nie wykonywać tych kroków na istniejącym stanie lub przy odzyskiwaniu. Przy błędzie przerwać. Start ręczny `systemctl start m3one.target`. Sprawdzić w VPN obie domeny, logowanie, brak dostępu spoza VPN, wiek kopii, stan świadka i wskaźniki M3. Bez autostartu i bez publicznego portu.
6. **Kopie.** SQLite wbudowane w One co 6 h. Zaszyfrowane lustro poza M3 co godzinę z opóźnieniem do 5 min, rejestr usunięć również przez path. Alarm przy błędzie lub kopii starszej niż 8 h. Zachować osobno SHA, ustawienia, dostęp do Auth, klucz podpisu i możliwość odzyskania. Na czystym hoście przywrócić zweryfikowany zestaw z drugiej lokalizacji do pustego katalogu przez procedurę one/hosting/POWROT.md i polecenie odtworz, z aktualnym rejestrem oraz dowodem od niezależnego świadka. Nie używać obejścia bez-swiadka. Sprawdzić pięć baz, brak usuniętych danych, pamięć rozmów, logowanie i kopię po odzyskaniu. Nie kopiować otwartych SQLite.
7. **Wycofanie.** `systemctl stop m3one.target`, potwierdzić zatrzymanie timera, path, kopii, aplikacji i web oraz pusty slice. Wycofać tylko trasy i prywatne odpowiedzi DNS TEST. Zachować dane. Przed aktualizacją wymusić i potwierdzić kopię, wstrzymać zapisy, sprawdzić stare i nowe wydanie na klonie. Przy zgodnym schemacie przywrócić poprzednie jednostki i kod z zachowaniem baz. Przy niezgodności zatrzymać proces i uzyskać decyzję w sprawie utraty późniejszych zapisów. Zero automatycznego cofania baz.

Szablony nie tworzą kont, rootfs, bramy VPN, DNS, kwot ani magazynu kopii. Brak któregokolwiek warunku to NO GO. Próby i ograniczenia opisuje [wynik laboratorium](PROBY.md).
