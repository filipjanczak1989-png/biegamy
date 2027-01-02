# BiegaMy LIVE · przekazanie Astrze Lokalnej
**Pierwsza instalacja na Oracle.** Zacznij od [host/README.md](host/README.md), aby dołączyć kontrolę manifestów i odraczanie aktualizacji podczas edycji.

**Aktualizacja instrukcji.** [Kanał podpisany jest dostępny. W kroku 7 użyj procedury KANAL.md, a do publikacji wydaj.py](KANAL.md).

**Stan przed instalacją.** Pakiet startowy dla One 1.4.11, sekwencja 28, c93432821928fc604b80aa902c8b082ca67629ef. Osobna adaptacja trybu domowego. Puste konta po utworzeniu. Opcjonalny Wiesław sportowy włączany w aplikacji. Brama przekazuje logowanie przez tę samą domenę. Dwa konta mają własne hasła. Start ma służyć odbiorowi na docelowej maszynie. Prawdziwe dane wymagają sprawdzenia prywatności, odtworzenia kopii oraz decyzji właściciela.

## Astra Lokalna · pierwszy start

1. Użyj własnego skonfigurowanego SSH do wskazanej, wydzielonej instancji Oracle. Zweryfikuj nazwę i odcisk hosta. Bez stworzenia płatnych zasobów, bez zmian DNS, reguł publicznych, radia i wyników. Nie instaluj na współdzielonym hoście. Jeżeli brakuje dedykowanej maszyny, uprawnień lub zgody na VPN, zgłoś konkretny brak.
2. Przyjęty wariant zakłada Linux z systemd, Python ≥3.10, /usr/bin/node 24, OpenSSH z weryfikacją podpisów oraz uzgodnioną sieć prywatną Tailscale z Serve HTTPS na serwerze i aplikacją na telefonach. Bez Funnel. Ogranicz dostęp do HTTPS w ACL tylko do wskazanych dwóch osób. Użyj neutralnej nazwy hosta, nazwa certyfikatu może być publiczna. Serwer ufa tożsamości przekazanej przez lokalny Serve. Wymaga zaufanych użytkowników i usług lokalnych. Nie udostępniaj portów One poza loopback.
3. Porównaj SHA-256 otrzymanego archiwum z oddzielną sumą od Wicedyrektora. Prześlij przez SCP i rozpakuj do nowego prywatnego katalogu. Z katalogu Live411-Wieslaw wykonaj poniższą kontrolę. Przerwij po każdym błędzie. Nie zamykaj innych usług.

```bash
sha256sum -c SHA256SUMS
sudo bash install.sh check
```

4. Operator wydań przygotowuje dedykowany klucz Ed25519 do podpisywania, np. ssh-keygen -t ed25519 -f ~/.ssh/biegamy-wydania na swoim stanowisku, z hasłem. Na serwer przenosi tylko część publiczną jako wydanie.pub obok install.sh. Porównaj odcisk z operatorem. Nie używaj klucza SSH serwera do podpisywania. Plik /etc/biegamy-live.conf należy do root, prawa 0600. Dwie linie, bez cudzysłowów, rzeczywiste wartości wyłącznie na hoście. ONE_HOST musi odpowiadać Self.DNSName bez końcowej kropki.

```
ONE_HOST=host.przyklad.ts.net
ONE_USERS=login1,login2
```

5. Do uruchomienia użyj zweryfikowanego katalogu dostępnego do zapisu wyłącznie administratorowi. Instalacja odmawia nadpisania istniejących ścieżek. Przy częściowym wykonaniu sprawdź stan zamiast ponawiać w ciemno.

```bash
sudo bash install.sh install
sudo systemctl status biegamy-live
sudo tailscale serve status
```

6. Tylko przy pustej konfiguracji Serve i potwierdzonych ACL uruchom poniższe polecenie. Przekaż Filipowi zwrócony prywatny adres. Potwierdź odmowę poza listą. Na telefonie sprawdź /wersja-live, logowanie i import. Potwierdź izolację dwóch kont, restart, odzyskanie kopii oraz działanie na danych próbnych. Konta testowe zajmują dwa miejsca, dlatego do odbioru użyj oddzielnego stanu i przed przejściem na stan docelowy odłóż go w całości przy zatrzymanej usłudze. Nie kasuj historii. Trasy przeglądarkowe pozostają na urządzeniu.

```bash
sudo tailscale serve --bg http://127.0.0.1:47313
```

7. Po odbiorze uruchom autostart usługi. Timer włącz dopiero gdy podpisany kanał już istnieje i jest dostępny z instancji. Przed pierwszą aktualizacją sprawdź wolne miejsce, kopię poza maszyną i test powrotu.

```bash
sudo systemctl enable biegamy-live.service
sudo systemctl enable --now biegamy-update.timer
sudo systemctl list-timers biegamy-update.timer
sudo journalctl -u biegamy-update.service -n 25
```

## Architekt · następne wydania

Zbuduj prywatny ZIP ze sprawdzonego SHA skryptem one/prywatne/zbuduj-paczke.py. Wskaż wyłącznie czysty katalog wersje/NUMER z rozpakowanego wydania. pack.py sprawdza pliki względem sumy.json, dostosowuje logowanie i dodaje wejścia do rozmowy przez adapter.py. Potwierdź pochodzenie paczki niezależnie, sprawdź zgodność bazy i działanie na kopii. Nigdy nie publikuj plików stanu, kluczy ani konfiguracji. Przed publikacją przejrzyj zawartość gotowej paczki pod kątem dopuszczenia do publicznego repozytorium. Do próby bez publikowania służy python3 pack.py KATALOG /tmp/proba.tgz.

Dopiero po zatwierdzeniu wydania do wdrożenia i jego publicznej dystrybucji operator wykonuje na własnym stanowisku z Git i OpenSSH poniższe polecenie. Powstają release.tgz i podpis na dedykowanej gałęzi wydanie/oracle-live. Nie korzysta z main. Jeśli repozytorium lub kanał jest prywatny, ten wariant pobierania nie zadziała. Nie otwieraj repozytorium w celu obejścia problemu.

```bash
bash publish.sh KATALOG_WERSJI SCIEZKA_KLUCZA_WYDAN PELNY_SHA
```

Serwer co około minutę pobiera podpis z GitHub Raw i archiwum przy zmianie podpisu. Cache GitHuba może opóźniać publikację. Wymaga poprawnego podpisu, rosnącej sekwencji i zgodnej deklaracji bazy bez migracji. Zatrzymuje usługę na czas kopii, próby na osobnym stanie i przełączenia. Przez ten czas zapis jest niedostępny. Brama ustawia no-store. Otwarta karta wymaga odświeżenia po zapisaniu formularzy, sesja może wymagać ponownego logowania. Porównaj /wersja-live z zatwierdzonym SHA. Nie ma wymuszonego odświeżania w czasie wpisywania.

## Awaria i odzyskanie

Przy błędzie próby uruchomienia skrypt próbuje uruchomić poprzedni kod i zakłada blokadę hold. Ręczne cofnięcie po udanej aktualizacji również zakłada hold. Wykonuj z konta administratora, gdy obecna wersja odpowiada.

```bash
sudo systemctl stop biegamy-update.timer
sudo systemd-run --wait --pipe -p EnvironmentFile=/etc/biegamy-live.conf /usr/bin/python3 /opt/biegamy-live/live.py rollback
```

Przed wznowieniem wyjaśnij błąd, sprawdź wersję i zachowaj hold pod nazwą archiwalną. Wznów timer dopiero dla poprawionej sekwencji. Przy utracie zasilania w trakcie przełączenia sprawdź current, previous, dziennik i integralność danych ręcznie. Odłączenie usługi przez systemctl disable --now biegamy-update.timer biegamy-live.service. Na wydzielonej maszynie wyłącz tylko ten wpis Serve przez tailscale serve --https=443 off.

Powrót zmienia kod, zachowuje /var/lib/biegamy-live. Kopie przed zmianami w /var/backups/biegamy-live są lokalne, nieszyfrowane, bez automatycznego kasowania. Monitoruj miejsce. Potrzebne osobne zaszyfrowane kopie na drugim nośniku i próba ich odtworzenia. Nie otwieraj starszego stanu bez uzgodnienia bieżących cofnięć zgód, alarmów i brakujących treningów.

## Zakres prób

Linux, Node 24, Chromium 390 px, lokalny symulator HTTPS i bramy. Dwa konta, wpis 5 km, izolacja drugiego dziennika, restart i ponowne logowanie. python3 proba.py start.tgz sprawdza prawdziwe podpisy jednorazowym kluczem, dwie symulowane sekwencje na tym samym kodzie, odrzucenie uszkodzenia i cofnięcia, nieudany start, blokadę ponowień i powrót kodu. Zastępuje sieć lokalnym katalogiem i systemd procesami Node. Sprawdza zachowanie pliku kontrolnego. Dwie publikacje wykonano wyłącznie do lokalnego repozytorium testowego. Sprawdzenie składni jednostek w trybie użytkownika z podstawioną dostępną ścieżką Node. Nie potwierdzono Oracle, uprawnień usługi, ACL, rzeczywistych telefonów, kanału GitHub ani instalacji systemowej. Środowisko testowe nie ma uruchomionego systemd.

## Opcjonalny Wiesław sportowy

Po zalogowaniu w roli zawodnika wybierz **Wiesław → Włącz Wiesława** w dolnej nawigacji. Można także otworzyć zapisany bieg w historii lub kartę po zapisie FIT i wybrać **Zapytaj Wiesława o ten bieg**. Po włączeniu asystent od razu podsumuje ten wpis. Kliknij Wyłącz, zamknij okno lub wpisz „wyłącz się”, aby zakończyć rozmowę. Włączenie dotyczy tylko otwartej rozmowy. Druga osoba włącza własną rozmowę oddzielnie.

Wiesław używa lokalnych modułów tempo, okresy, jezyk i lokalne z One oraz Sports Brain. Pytania wpisuje się swobodnie po polsku, rozpoznawanie obejmuje wybrane tematy sportowe. Tylko odczyty własnego dziennika, planu i raportów na aktualnej sesji. Pytania i historia pozostają w pamięci okna. Bez zewnętrznego AI, syntezy, mikrofonu, porad treningowych, oceny zdrowia i zapisywania alarmów. Nie zastępuje Pomocy ani kontaktu z lekarzem. Wpis ręczny nie pozwala odtworzyć kilometrów z trasy. W przypadku FIT otwórz kartę z wczytanym śladem. Niektóre odpowiedzi mają przyciski przejścia do wykresu, mapy lub powtórki.

Dla operatora. Ten pakiet zastępuje wcześniejszy pakiet startowy przed pierwszą instalacją. /wersja-live zwraca wieslaw=true dla dostępnego modułu. Pełny serwer rozmów i rekomendacji pozostaje wyłączony. Jeśli poprzednią paczkę już uruchomiono, nie uruchamiaj install.sh ponownie. Mechanizm aktualizacji wymaga nowej sekwencji przy zachowaniu tego samego katalogu danych. Wydanie tej samej sekwencji 28 nie zastąpi automatycznie poprzedniej wersji. Do osobnej budowy bez modułu użyj python3 pack.py KATALOG_WERSJI NOWY_PLIK.tgz --bez-wieslawa. Do kolejnych wydań korzystaj z kompletu nowych skryptów.

Weryfikacja laboratoryjna obejmowała ręczny bieg 5 km w 30 minut, tygodnie, drugi pusty dziennik oraz syntetyczny FIT 5,759 km z pytaniem o najszybszy kilometr i przejściem do wykresu. Próby aktualizacji wykonano niezależnie z nowym archiwum. Brak odbioru na docelowym serwerze i fizycznym telefonie.
