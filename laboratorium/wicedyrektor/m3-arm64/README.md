# M3 · BiegaMy z Wiesławem na ARM64

[Finisz · pomiary pod obciążeniem i lokalna analiza biegu](finisz/README.md)

**Laboratorium. Współdzielenie M3 podczas zawodów pozostaje wstrzymane.** Ten katalog nie uruchamia nic na Oracle. Nie używać M3 do pomiarów obciążeniowych. Priorytet mają radio i wyniki.

## Wynik dla organizatora

**Nie uruchamiać razem z zawodami.** W próbie z ciągłym zapisem treningów mediana p95 czasu potwierdzenia wyników wzrosła z 25,44 do 33,66 ms (+32,3%). Próg Astry V wynosi +10%. To sygnał ryzyka. Rozrzut jest duży także bez aplikacji, więc pomiar nie dowodzi, że dokładnie taki koszt powoduje One na Oracle.

| Próba ARM64 | p95 poszczególnych serii w ms | Potwierdzone wyniki | Ramki później niż 250 ms |
| --- | --- | --- | --- |
| Bez One przed startem | 18,25 / 22,05 | 1000/1000 | 0/6400 |
| Start One | 16,14 | 500/500 | 0/3200 |
| Oba konta zapisują treningi | 33,66 / 32,49 / 96,52 | 1500/1500 | 0/9600 |
| Po zatrzymaniu One | 28,82 / 54,46 | 1000/1000 | 0/6400 |

Rozgrzewka osobno. W czasie zapisów największe opóźnienie ramki wyniosło 94,259 ms. One z klientem osiągnęło 124,0 MiB w cgroup. Zero OOM, ograniczenie CPU w 1041 z 1078 okresów. Po próbie obie osoby miały po 31 różnych treningów o właściwym dystansie. Nie ma podstaw do podnoszenia limitu CPU na współdzielonym hoście. Najbezpieczniej wydzielić osobną maszynę. Jeśli M3 ma być dalej rozważana, kolejną próbę wykonać na odrębnym ARM64 z odwzorowaniem rzeczywistego finiszu, w tym synchronizacji dysku, i porównać naprzemienne serie z tym samym obciążeniem.

[Wyniki ciągłych zapisów](evidence/writes.txt) · [Pierwsza seria](evidence/first.txt) · [Błąd testera](evidence/pagination.txt) · [Docker](evidence/container.txt)

W pierwszym przebiegu kontrolnym bez One wystąpiły 32 opóźnione ramki i p95 618,87 ms. Przy krótkiej aktywności aplikacji mediana p95 była o 26,7% niższa od mediany kontroli. Duża zmienność i brak synchronizacji ze ścisłym momentem zapisu ograniczają interpretację. W pierwszej próbie ciągłych zapisów klient błędnie wymagał wszystkich 33 wpisów na stronie z limitem 10. Po zmianie klienta powtórzono próbę na nowym dysku i sprawdzono wszystkie strony. Kod One pozostał ten sam.

## Zawartość obrazu

One 1.4.11, sekwencja 28, `c93432821928fc604b80aa902c8b082ca67629ef`. Dostawa LIVE z gałęzi Wicedyrektora, stan `8b132d237a3f294e7a7b5d1f63c90c7e2a3e3735`. Dwa konta z hasłami. Opcjonalny Wiesław tekstowy liczy lokalnie w przeglądarce. Bez mikrofonu, zewnętrznego AI i płatnych wywołań. To nie jest odbiór porad zdrowotnych.

Dockerfile pobiera przypięty obraz Node 24 dla linux/arm64. Obraz końcowy zawiera runtime, biblioteki i aplikację, bez powłoki i menedżera pakietów. Skrypt sprawdza sumy archiwum i paczki wewnętrznej, rozpakowuje ją przez istniejący mechanizm LIVE. W bramie zmienia nasłuch na gniazdo Unix. Wersja Node w pomiarze 24.24.0, ID obrazu `sha256:aeadd56d66e2955d4216d0caf00ec1c55f5dc5a6683aa186fbfdf70e46ecae5f`. Suma w evidence/image.sha256 dotyczy konkretnego eksportu docker save z gzip. Ponowne zbudowanie może zmienić metadane i sumę.

## Izolacja i warunki uruchomienia

* compose.yaml wymaga osobnego urządzenia dla danych lub poprawnego wskazania urządzenia bazowego wraz z wyodrębnioną kwotą dyskową. Docker nie ogranicza tym plikiem pojemności katalogu. Zarezerwować miejsce i inody dla usług zawodów. Potwierdzić cgroup v2 oraz rzeczywiste cpu.max, memory.max, memory.swap.max, io.max, pids.max dla kontenera. Zatrzymać próbę, gdy którykolwiek limit jest pominięty.
* 0,5 rdzenia, 512 MiB RAM, brak dodatkowego swapu, 64 zadania, 8 MiB/s odczytu i 2 MiB/s zapisu na wskazanym urządzeniu, logi rotowane. Te limity nie gwarantują czasu obsługi dysku ani rezerwacji CPU dla radia.
* UID i GID 1000 w kontenerze, bez capabilities, bez nowych przywilejów, bez sieci zewnętrznej, bez portów hosta, bez gniazda Dockera. Tylko dwa nowe prywatne katalogi 0700 z właścicielem odpowiadającym mapowaniu UID. ONE_STATE na trwałe dane, ONE_SOCKET wyłącznie na gniazdo. Żadnych katalogów innych usług. Osobny użytkownik systemowy i przestrzeń UID na hoście. Po nieczystym zatrzymaniu sprawdzić, czy gniazdo nie ma właściciela przed ponownym startem.
* ONE_HOST to prywatna nazwa ts.net, ONE_USERS to jeden lub dwa dozwolone loginy rozdzielone przecinkiem. Konieczna osobna, zaufana brama z HTTPS, ograniczeniem ruchu i dostępem do gniazda. Musi usuwać nagłówki tożsamości klienta i ustawiać tożsamość z uwierzytelnionej sesji. Posiadacz dostępu do Unix socket może sam przesłać nagłówek. Nie udostępniać gniazda innym kontom. Brama HTTPS, VPN, limity transferu i niezależna kopia nie są częścią tej dostawy.
* Na czas imprezy pozostawić One wyłączone. Wykluczyć też tworzenie obrazów, aktualizacje, importy i kopie One z tego okna. Brak automatycznego restartu. Nie instalować hostowego aktualizatora LIVE na M3. Kolejną wersję przygotować oddzielnie, sprawdzić podpis, zgodność danych, odzyskanie poza hostem oraz powrót na poprzedni obraz. Nie podmieniać plików działającego kontenera.

## Odtworzenie poza M3

Z pełnej kopii gałęzi, z tego katalogu. Potrzebne Docker, Python 3, Bash. Przykład kontroli składni nie startuje usług.

```bash
bash build.sh
ONE_HOST=one.test.ts.net ONE_USERS=test ONE_DEVICE=/dev/vda ONE_STATE=/lab/data ONE_SOCKET=/lab/socket docker compose config -q
```

W próbie Docker na x86-64 potrzebny jest statyczny emulator qemu-aarch64 pod bezwzględną ścieżką EMU. Klient zapisuje losowe dane logowania **tylko na jednorazowym tmpfs**. Nie uruchamiać go na trwałej bazie.

```bash
export EMU=/usr/bin/qemu-aarch64-static
bash lab/smoke.sh
BROWSER=1 bash lab/smoke.sh
```

Druga komenda wymaga Playwright dla Pythona i /usr/bin/chromium. Tymczasowy przekaźnik testowy na 127.0.0.1 wymaga OpenSSL. Kieruje żądania z Chromium przez stdin Dockera do gniazda Unix, ze stałą tożsamością testową. Wyłącznie dla jednorazowej bazy w odizolowanym laboratorium. Nie stosować jako bramy prywatnej.

W pełnej emulacji potrzebne są QEMU system ARM64, Go 1.24, cpio, mke2fs, oraz cztery zmienne ze ścieżkami do plików ARM64. KERNEL to jądro z wbudowanym ext4, MMIO i BLK to pasujące nieskompresowane moduły virtio_mmio.ko i virtio_blk.ko, BUSYBOX to statyczny BusyBox. Użyto Debian cloud arm64 6.12.117, QEMU 10.0.13, BusyBox 1.37. Testy tworzą nowy dysk w katalogu tymczasowym. Skrypt odtwarza kroki laboratorium z narzędziami w PATH.

```bash
MODE=first bash lab/replay.sh
MODE=writes bash lab/replay.sh
python3 lab/check.py evidence/first.txt evidence/writes.txt
```

## Co naprawdę zmierzyłem

1. Docker rootless z emulacją instrukcji ARM64. Przy wymuszonym UID 1000, bez sieci, z systemem plików tylko do odczytu i dwoma katalogami tmpfs klient przetestował rejestrację, zapis sześciu treningów, ponowne logowanie oraz osobne dzienniki. Pobrał sześć modułów Wiesława i uruchomił funkcję tempa z obrazu. Ten Docker nie egzekwował limitów cgroup. Kontrola Compose obejmowała składnię.
2. Osobny Linux ARM64 pod QEMU TCG z dwoma wirtualnymi CPU i 2 GiB RAM. Eksport tego obrazu działał w chroot jako UID 1000. Serwer wraz z klientem w jednej grupie cgroup v2, symulator zawodów poza grupą. Rzeczywiste ograniczenia odczytane w logach. Dane i wyniki na tym samym wirtualnym dysku ext4. To osobna próba limitów, bez pełnego stosu Dockera w gościu.
3. Każda seria trwała nominalnie 10 sekund. Na 500 kolejnych zgłoszeń przez TCP co 20 ms sprawdzano numer, zapis, fsync, sortowanie, potwierdzenie i zgodność całego pliku po ponownym odczycie. Czas od zaplanowanej chwili zgłoszenia do potwierdzenia uwzględnia zaległości. Równolegle 32 odbiorców TCP na loopback, każdy po 100 numerowanych ramek po 1600 bajtów co 100 ms, czyli 128 kb/s na słuchacza. Granicę 250 ms dla spóźnionej ramki przyjąłem jako wskaźnik laboratoryjny. Nie mierzy ona odsłuchu.
4. Pierwszy pomiar obejmuje start, rejestrację i kolejne logowania. Okna zaczynają się z procesem klienta, więc nie muszą pokrywać się z zapisem. Drugi dodaje rozgrzewkę i synchronizację okien z 36-sekundową pętlą równoległych zapisów obu osób. Porównuję medianę p95 serii roboczych z medianą p95 kontroli przed i po zatrzymaniu One. Wynik startu pokazuję osobno.
5. Host emulatora był współdzielony, w części prób trwał również test kontenera. Brak sprzętowego ARM Oracle, rzeczywistego kodu i ruchu radia oraz wyników, kodeka, Internetu, prywatnego proxy i pomiarów z zawodów. Liczb nie przeliczać na przewidywane milisekundy na M3. Brak testu równoczesnej aktualizacji, kopii, awarii nośnika czy dużego importu.

## Przed decyzją o współdzieleniu

[Kryteria Astry V](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/etap-IV/MASZYNA3.md) obejmują wzrost p95 wyników do 10%, zero utraconych zapisów, nowych błędów, przerw i OOM. Do oceny potrzeba historii z 7 pełnych dób z naturalnym szczytem, statystyk usług i potwierdzonego odtworzenia poza hostem. Najgorsza doba powinna spełniać CPU p95 ≤40%, iowait p95 <5%, sieć p95 <60%, MemAvailable minimum ≥5 GiB. Pojedynczy odczyt wolnej pamięci nie rozstrzyga o finiszu.

Dołączona kontrola działa offline na kopii sześciu plików z jednej grupy cgroup v2. Wymaga cpu.max, memory.max, memory.swap.max, memory.events, pids.max oraz io.max. Wywołanie `python3 lab/limits.py KATALOG MAJOR:MINOR` sprawdza zapisane limity dla podanego urządzenia i zdarzenia OOM. Zweryfikowano na ośmiu syntetycznych wariantach, w tym brak limitu i błędne urządzenie. Nie wykrywa sama właściwego dysku, skuteczności limitów ani dostępności usług.

## Chromium i Wiesław

Pierwszy przekaźnik Playwright kierował żądania szeregowo. Długie odpytywanie `obserwuj` wstrzymywało kolejne moduły. Próby z czasem 45 i 150 sekund nie dotarły do strony dnia, a dodatkowy przebieg diagnostyczny zatrzymano. Podczas wejścia zaobserwowano też pojedyncze HTTP 401, po którym kolejne operacje wejścia zwróciły 200. Wersja równoległa lokalnego przekaźnika HTTPS pozwoliła założyć konto, zapisać bieg, włączyć Wiesława i uzyskać 6:00/km, po czym wyłączyć moduł. W pierwszej takiej próbie po zamknięciu Chromium sam tester przekroczył 10 sekund oczekiwania na zakończenie przekaźnika. Dodano zakończenie przekaźnika przy zamknięciu wejścia po teście. To oddzielny scenariusz funkcjonalny z oknem 390 px, bez równoczesnego pomiaru finiszu w tej samej maszynie.

[Powtórka Chromium zakończona poprawnie](evidence/chromium.txt). Po próbie usunięto kontener z tymczasową bazą.

[Automatyczny tryb zawodów, harmonogram i procedura STOP](zawody/README.md)
