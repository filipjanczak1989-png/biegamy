# B • instrukcja dla Filipa i Astry Lokalnej

**Tylko oddzielna, jednorazowa maszyna wirtualna z lokalnym ekranem, na innym sprzęcie niż M3.** Bez instalacji na serwerze. Nie udostępniać przez tunel. Jeżeli brak odpowiedniej VM na posiadanym sprzęcie, B pozostaje wstrzymany. Przygotowany wariant korzysta z istniejącej paczki ARM64.

### B1 • decyzja Filipa

Zgoda na próbę syntetyczną **1.4.5** na SHA 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. W chwili kontroli brak gałęzi wydania 1.4.6. Jeżeli test ma dotyczyć wyłącznie 1.4.6, poczekać na nominację, przygotować paczkę z tego SHA i powtórzyć próby. Nie zmieniać etykiety archiwum.

### B2 • izolacja potwierdzona przez Astrę Lokalną

Linux ARM64 z systemd, cgroup v2, działającym loopback i przeglądarką. Bez kart sieciowych poza lo, udostępnionych folderów, schowka hosta, sekretów, synchronizacji, rejestrowania konsoli ani połączeń z produkcją. Zarezerwować stały pułap całej VM np. 2 vCPU, 4 GiB i ograniczony dysk z co najmniej 2 GiB wolnego miejsca. Zapisać czysty punkt powrotu. Dwa nowe profile przeglądarki bez rozszerzeń. Kod przenieść z zaufanego nośnika offline. Nie podłączać VM do sieci nawet po zakończeniu.

W nowej VM, w katalogu zawierającym oba skrypty i archiwum z IV, wykonać w Bash. Przerwać przy każdym błędzie.

```bash
set -e
echo 'bb4718f7308b15e031a202613a32978141bd4c0a7ef5dc9206610a512cbb3f14  One-1.4.5-ARM64.tar.gz' | sha256sum -c -
sudo mkdir -m 755 /opt/one-vi
sudo tar --no-same-owner -xzf One-1.4.5-ARM64.tar.gz -C /opt/one-vi
sudo install -m 644 pilot.sh pilot.mjs /opt/one-vi/
sudo bash /opt/one-vi/pilot.sh proba
```

### B3 • próba zabezpieczeń przed wpuszczeniem testerów

W drugiej konsoli VM podczas próby sprawdzić `systemctl show one-vi.service -p RuntimeMaxUSec -p TimeoutStopUSec -p KillMode -p Restart -p MemoryMax -p CPUQuotaPerSecUSec -p TasksMax -p ControlGroup` oraz `ss -lnt`. Porównać z nasłuchami sprzed próby. Tylko nowe lokalne gniazda 127.0.0.1. Skrypt przed otwarciem portów sprawdza UID, interfejsy, pułap 0,5 rdzenia (25% dwóch rdzeni), 1 GiB RAM, swap 0, 64 zadania, tmpfs do 256 MiB i 8192 inodów. System plików aplikacji tylko do odczytu. Bazy, diagnostyka i kopie w ulotnym tmpfs wliczanym do RAM. Dziennik aplikacji wyciszony. Przeglądarka korzysta z budżetu całej VM.

Wymagane PASS obu kont, odrzucenie trzeciego, po 25 s zakończenie przez systemd i zniknięcie gniazd oraz procesów w kolejne 5 s. Przy wymuszonym limicie systemd może zgłosić wynik timeout i niezerowy kod. Tylko potwierdzony timeout po PASS z pełnym sprzątnięciem jest prawidłowy. Brak limitu, wcześniejszy błąd, OOM, zawieszenie lub brak dowodu oznacza BLOCK. Nie uruchamiać ręcznie z pominięciem kontroli.

### Sesja i wycofanie

1. Po B1–B3 w lokalnej konsoli VM uruchomić `sudo bash /opt/one-vi/pilot.sh pilot`. Dwa losowe hasła jednorazowej sesji i adres wyświetlą się na terminalu. Nie kopiować ich poza VM. Otworzyć podany adres w każdym profilu i zalogować się oddzielnie. Sprawdzić rozdzielenie profili, zmianę danych syntetycznych i wylogowanie. Przerwać przy dostępie do drugiego konta. Bez Haiku, głosu, integracji, APK, danych ludzi czy publicznego DNS.
2. Automatyczny STOP aplikacji po ok. 14 min 50 s od kontroli kont. Niezależny limit systemd 15 min od startu plus do 5 s na ubicie grupy. Bez restartu. Wcześniejszy STOP z drugiej konsoli przez `sudo systemctl stop one-vi.service`. Przy awarii nadzorcy wyłączyć całą jednorazową VM.
3. Potwierdzić brak aktywnej jednostki przez `systemctl is-active one-vi.service` (inactive lub unknown), porównać `ss -lnt` ze stanem początkowym. Zamknąć profile i odrzucić całą warstwę zapisu VM wraz z pamięcią przeglądarki. Zachować tylko czasy, wynik i wartości limitów. Nie ma trwałych danych One do odzyskiwania. Żadna czynność powrotu nie dotyka M3.

### Wynik laboratorium

**PASS** na Linux x86-64, Node 24.12.0, świeżo rozpakowana paczka 1.4.5 z lokalnym Node tej samej wersji. Autotest programowy bez wymuszenia cgroups sprawdził stronę HTTP, rejestrację dwóch różnych identyfikatorów i logowanie przez API One, odmowę trzeciego loginu i blokadę zapisów u lokalnego wystawcy. Skrócony timer 1,5 s zakończył proces i usunął dane. Sprawdzono składnię Bash i odmowę trybu chronionego bez terminala.

**NOT TESTED** na docelowej VM pozostają ARM64, egzekwowanie pełnej jednostki systemowej, jej timeout, limity przy przeciążeniu i interakcja przez dwa profile przeglądarki. Laboratorium nie ma aktywnego systemd jako PID 1, a próba kontenerowa pokazała limity otoczenia zamiast zadanych. Nie uznano jej za dowód izolacji.
