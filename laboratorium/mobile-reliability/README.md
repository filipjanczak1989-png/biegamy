# Never Lose a Run • raport odbioru

**Wstrzymać odbiór wycofania sesji do rozstrzygnięcia P0.** W lokalnej synchronizacji wynik zgodny z oczekiwanym. Fizycznego telefonu nie testowano. Odczytano artefakty istniejących emulatorów GitHub Actions, w tej sesji nie uruchomiono własnego AVD. Środowisko nie ma /dev/kvm ani emulatora. Nie wykonano instalacji ani podpisu.

## BEFORE / AFTER

| Przebieg i SHA | Pomiar Android 14 | Pierwszy trening między próbkami | Od startu | Najdłuższe zatrzymanie podajnika w drugim treningu |
|---|---:|---:|---:|---:|
| [52664390949](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52664390949) 8a5342b3cf68cd697191dd15c31be3d0682db7b8 | 28/29 | 708 / 724 m | 728 m | 11339 ms |
| [52672790226](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52672790226) be24887920b2e87f0665e32859a284b0012b469f | 28/29, log | 723 / 724 m | 729 m | 1006 ms |
| [52675377254](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52675377254) bcc0c4f8250a179a4d68f66e98bcea5cfaf5be6e | 29/29 | 720 / 721 m | 731 m | 1007 ms |

Baza 4 to run.biegamy.bieg.lab 0.3-lab, kod 3. Z trzech ZIP odczytano ten sam SHA-256 niepodpisanego APK `abc101fa458b69c7560c3bf880ba22dabf406659e5a869ae48079efaae1109ba`. W obrębie native-run/android zmieniły się wyłącznie trzy skrypty emulatora. Rejestr Klaudiusza ma SHA 4dea0ed230938147176578fcf273f727da0b9b53.

Wcześniejszy podajnik czekał na synchroniczne polecenia adb w tej samej pętli. W be248879 pozycje wysyła osobny proces. Próg 2% zachowano. Błąd na zaokrąglonych danych pierwszego treningu spadł z 2,21% do 0,14%. Dane o 11,339 s pochodzą z drugiego treningu. Wspierają wyjaśnienie przestoju, ale nie pozwalają przypisać mu każdego z 16 m pierwszej próby. W bcc0c4f8 usunięto z kontroli logów prefiks czasu mogący wyglądać jak współrzędna. Wynik względem pełnej drogi od startu nadal ma niedobór 11 m. To zmiana wiarygodności stanowiska pomiarowego.

CI po korektach potwierdza 3 min przy wyłączonym ekranie, tryb samolotowy i wymuszone deep idle. 172 odczyty, maksymalna luka GPS 1917 ms, dziennik 1336 ms. Przy zabiciu procesu raportowano 300 ms straty i jawną przerwę 41501 ms. Druga sesja z pauzą i wznowieniem 674 / 679 m. Pomiar baterii 100 → 100 i pięć komunikatów przy zerze wypowiedzianych nie dają wyniku sprzętowego.

Android 13 w CI 19/19 dla aktualizacji, odmowy obcego podpisu, kopii, hasła, reinstalacji, przywrócenia oraz podsumowania bez śladu. Skrypt przed aktualizacją wykonuje kill -9 i force-stop. **Blokada aktualizacji podczas aktywnego pomiaru pozostaje niezweryfikowana.** Nie wymuszać instalacji podczas pracy. Zegar po restarcie i zanik sygnału sprawdzono syntetycznie w JVM, bez restartu Androida.

## Dziennik i synchronizacja

- 12/12 samokontroli JVM i 16/16 zapisu, kopii i kolejki. Dodatkowo 12 niezależnych JVM zatrzymanych przez halt po kolejnych dopisaniach. Zero utraconych zaakceptowanych zdarzeń w tych próbach. Zakończenie z cofniętym UTC zachowało porządek zdarzeń. 32 ucięte ogony rozpoznane bez pozornego zakończenia. To nie jest przerwa zasilania ani przerwanie fizycznego fsync. Nazwa testu produktu „w każdym bajcie” jest szersza od próby szyfrowanej, która idzie co 7 bajtów.
- Ograniczenie pliku 8192 B przerwało zapis z błędem bez sukcesu. To wymuszony limit długości pliku, nie rzeczywiste ENOSPC telefonu. Test postoju 30 punktów dał 0 m, zanik i powrót po 21 s dały po jednym zdarzeniu. Pięć kolejnych przywróceń pozostawiło jedną sesję. Błędne hasło, obcy klucz i uszkodzenia są objęte samokontrolą. Sejf JVM jest testowy. Android w tej wersji ma jednego lokalnego właściciela, nie ma przełączania kont One.
- One 1.4.2 z gałęzi wydania 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7, w Git opisany jako kandydat. Prawdziwa kolejka z bazy 4 i lokalny serwer One, syntetyczne konta w izolowanym środowisku testowym. 6/6 przebiegów, 196 żądań, 28 zerwań przed obsługą, 36 po obsłudze, 14 powtórnych dostarczeń, 35 przerwanych procesów i 12 restartów. Z 84 sesji 18 bez zgody, 17 wycofanych i 49 w One o łącznym dystansie 48935 m. W finalnym porównaniu 0 utraconych i 0 nadmiarowych wpisów. 12/12 dodatkowych testów portu One obejmuje powtórzenie z drugiego telefonu, zmianę konta, korektę, odrzucenie trasy i niedostępny ruch. Brak wykrytego naruszenia izolacji w tych testach.
- Podsumowanie v1 przesyła metry i sekundy całkowite, ruch może być null. Kotlin zaokrągla osobno część zmierzoną i szacowaną oraz czas do sekund. Brak tętna i kadencji nie blokuje przesłania, te pola i trasa są poza listą. Kopia hasłowa zawiera trasę i wymaga ochrony. Nie wysyłano danych do internetowego One ani Intervals.

## P0 / P1 dla Klaudiusza I

**P0 proponowany — wycofana sesja może wejść do nowej kopii.** Crash.kt tworzy stan dysku po utworzeniu znacznika .wycofana przed skasowaniem .zapis. Otworzyć magazyn ponownie, wywołać usunPuste, lista i doKopii. Wynik wycofana=true, lista=1, doKopii=true. To kontrolowane odtworzenie granicy operacji, nie zaobserwowany spontaniczny zgon Androida. Magazyn.wycofaj nie sprawdza wyniku delete. Sesje.wszystkie korzysta z lista, Pliki przekazuje zawartość do Kopia.zapisz. Nie stwierdzono transmisji sieciowej. Propozycja dla integratora — znacznik ma pierwszeństwo przy odczycie, liście, wznowieniu i kopii. Przy starcie ponowić sprzątanie i jawnie zgłaszać błąd usunięcia. Kryterium ponownego odbioru to brak sesji na liście i w kopii także przy obu plikach.

**P1 — starsza kopia po utracie całego katalogu.** Kiedy znacznik istnieje, przywrócenie zwraca usuniety. Czysty magazyn z nowym sejfem przyjmuje tę samą starszą kopię jako nowy. Dotyczy lokalnej historii po świadomym wpisaniu hasła. Potrzebna decyzja o przenoszeniu rejestru wycofań i ostrzeżeniu przed importem starej kopii. Nie wysyłać automatycznie przywróconych pozycji.

**P1 — jakość importów.** Powtórzone okrążenia, sprzeczne czasy Intervals, postój GPX i nieuwzględnione tętno w OCR opisano w IMPORTY.md z minimalnymi reprodukcjami. Nie zmieniano czytnika ani reguł wyników.

**P1 — głos i aktualizacja.** Kontrakt 5707a30dd4249753a1f60b72d7aa5884a372df53 przeszedł 35 prób tekstu i wyboru źródła. W voice.sh atrapa braku miejsca rzucająca przy zapisie cache po syntezie powoduje odrzucenie operacji po jednym wywołaniu mowy. Obsłużyć błąd cache oddzielnie i nie ponawiać wypowiedzianego zdania. To wynik adaptera JS. W natywnym Glos.kt są lokalny PL, TTL 8 s, strażnik 15 s, audio focus, przerwanie po zmianie wyjścia i kontrola trybu rozmowy. Brak pełnego odtwarzacza paczki i cache, brak osobnej obsługi LOSS_TRANSIENT_CAN_DUCK. Przed akceptacją wykonać kartę M12, w tym alarm i odmowę aktualizacji. Nie ma wyniku odsłuchu.

## Uruchomienie

Pracować w czystym checkout gałęzi narzędzi. Wymagane obiekty Git z wydanie/native-run-baza-4, claude-cloud/maps-and-sports-intelligence i claude-cloud/wieslaw-intelligence. Linux, JDK 21, Kotlin compiler embeddable 2.1.21 i zależności w KOTLIN_LIB z kotlin-stdlib.jar, Node 24, Python 3, patch, ImageMagick convert i DejaVu Sans. OCR_MODULES wskazuje absolutną ścieżkę do node_modules z zależnościami one/skan/package-lock.json przygotowanymi poza produktem. Brak dostępu do telefonów i prawdziwych kont.

```bash
cd laboratorium/mobile-reliability
bash jvm.sh
bash node.sh
bash voice.sh
node imports.mjs >wyniki/import.log
node ocr.mjs >wyniki/ocr.log
python3 matrix.py
```

Skrypty odświeżają lokalne wyniki. Opcjonalnie przed matrix.py uruchomić `python3 artifacts.py KATALOG` na rozpakowanych artefaktach w podkatalogach nazwanych ich numerami z wyniki/actions.txt. Do ponownego odbioru porównać MACIERZ.md i źródłowe logi, również obserwacje niepowodzeń. W zestawie nie ma APK, kluczy ani prywatnych danych.

Narzędzia i dowody 7909b8a14f0685cd5c4747f21bbaba03da4edeb9. Profil i procedura w M12.md i m12.json.

ASTRA CLOUD III — OPERATION NEVER LOSE A RUN
