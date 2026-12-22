# Android • decyzja i odtwarzanie

**P0 • wydania wstrzymane.** Instalator Samsunga z Androidem 13 ponownie nie zakończył instalacji 0.11. [Diagnostyka przed następną próbą](ANDROID_P0.md) ma pierwszeństwo przed wcześniejszymi instrukcjami.


[Android 0.11-local • procedura odbioru i wynik statyczny](ANDROID_RC_11.md). Kod 8365ede9. Otwarta próba na Samsungu i osobne podłączenie po wskazaniu RC1.


## Wynik budowy debug po instalacji SDK

Android • źródła 0f2ab10e73508713db63a63e4104d9501fb17dc1, Windows, JDK 17, Command-line Tools 24.0, Platform 35 r2, Build Tools 35.0.0. Debug 35 zadań w 8 min 54 s. Początkowa powtórka offline zatrzymała się na odmowie zapisu R.jar. Ponowienie poza piaskownicą z --offline --rerun-tasks zakończyło 35 zadań w 1 min 20 s. Oba pliki 4 056 149 B, identyczna lokalna suma SHA-256 przy tym samym lokalnym certyfikacie debug. SprawdzApk.java potwierdził podpis v2, wyrównanie ZIP, uprawnienia, aktywność startową, DEX i 16/16 zasobów. Odrzucił rozbieżność jednego bajtu w kopii index.html. Nie uruchomiono Androida.

W PowerShell z katalogu repozytorium po przygotowaniu składników One i wskazaniu JAVA_HOME na JDK 17 użyj poniższych poleceń. Ta konfiguracja zakłada już zainstalowany oficjalny SDK w katalogu projektu. Ustawienia dotyczą bieżącego procesu.

```powershell
$root = Join-Path $PWD 'one/android/.cache'
$env:ANDROID_HOME = Join-Path $root 'sdk'
$env:ANDROID_USER_HOME = Join-Path $root 'android'
$env:GRADLE_USER_HOME = Join-Path $root 'gradle'
$env:JAVA_TOOL_OPTIONS = "-Duser.home=$root -Djava.io.tmpdir=$root -XX:ActiveProcessorCount=2 -XX:+UseSerialGC"
node one/android/build.mjs
if ($LASTEXITCODE) { throw 'Budowa nie powiodła się' }
& "$env:JAVA_HOME/bin/java.exe" '-Dfile.encoding=UTF-8' one/android/SprawdzApk.java
if ($LASTEXITCODE) { throw 'Kontrola APK nie powiodła się' }
```

Dla powtórki po pierwszej udanej budowie, bez zmian źródeł i bez pobierania zależności, uruchom z one/android polecenie `java -classpath gradle/wrapper/gradle-wrapper.jar org.gradle.wrapper.GradleWrapperMain --offline --no-daemon --rerun-tasks :app:assembleDebug` z JDK 17 na PATH. Następnie wróć do katalogu repozytorium i ponów kontrolę. Inny certyfikat debug zmieni sumę. Nie przenoś klucza. SDK, cache i APK nie trafiają do Git. Pełną regresję z testem 420 wykonuj w odrębnym, czystym klonie bez binarnych plików roboczych.

Gradle ostrzegł o odczycie metadanych SDK XML v4 przez komponent obsługujący do v3 i braku Platform-Tools. Oba przebiegi zakończyły się poprawnie. Nie sprawdzono działania WebView. Po dopuszczeniu osobnego emulatora z API 35 sprawdzić instalację na wybranym urządzeniu wirtualnym, start bez sieci, potwierdzenie pierwszego kroku mobilności, ponowne otwarcie po zatrzymaniu procesu, odzyskanie 1/16, obrót i dokończenie sesji. Bez serwera, kont rzeczywistych i dostępu do urządzeń fizycznych.

## Przygotowanie zasobów


Z katalogu repozytorium wykonaj `node one/instaluj.mjs`, potem `node one/android/pakiet.mjs`. Powstaje 16 zasobów pod one/android/.cache/pakiet. Zmiana zawartości Next lub logo względem sum oraz obcy plik zatrzymują pakowanie. Domyślna konfiguracja SERWER=false wczytuje stronę ze spakowanych zasobów. Bez adb reverse, bez kont klubowych. Poniższe opisy serwera dotyczą poprzedniego wariantu.

Wskaż JAVA_HOME na JDK 17 oraz ANDROID_HOME na SDK z platforms/android-35 i build-tools/35.0.0 po [akceptacji licencji przez właściciela](https://developer.android.com/tools/sdkmanager#accept-licenses). Uruchom `node one/android/build.mjs --sprawdz`, a po kodzie 0 uruchom `node one/android/build.mjs`. Pierwsza kompilacja pobiera zależności. Oczekiwany plik to one/android/app/build/outputs/apk/debug/app-debug.apk. Host jest przeznaczony wyłącznie do prób syntetycznych.

Zweryfikowano przenośny Temurin 17.0.21.1+2 w katalogu tymczasowym. Przed instalacją SDK kontrola zwracała kod 2. Aktualny wynik jest powyżej. Chrome z przechwyceniem żądań wczytał ten pakiet i politykę CSP hosta. We wtorkowej mobilności po pierwszym potwierdzeniu i przeładowaniu widać 1/16. IndexedDB przechowuje tylko próbne kroki jednego profilu, rozdzielone tygodniem. Czyszczenie danych aplikacji usuwa postęp. Brak synchronizacji i dostępu do danych klubu. Po kompilacji powtórzyć bez sieci, po zabiciu procesu i po zmianie tygodnia.

## Wcześniejsze decyzje i próby

W 08ee2340 są manifesty web i service worker. Nie znaleziono modułu Gradle w tym drzewie. Osobny projekt pomiarowy w 1b1c0a40 ma identyfikator testowy. Nie wolno użyć go jako dowodu zachowania identyfikatora wersji sklepowej. Nie sprawdzano podpisu ani kluczy.

Wybór docelowy to pojedynczy host Kotlin z natywnymi usługami pomiarowymi, lokalną obsługą uprawnień, sesji oraz kolejki i wspólnym kodem web do widoków. Czysty Kotlin wymagałby przepisania wielu widoków i utrzymania dwóch ścieżek obliczeń. [Capacitor](https://capacitorjs.com/docs/android) pozostaje alternatywą, ale usługi pomiaru i odzyskiwania nadal wymagałyby kodu platformy. Wersja wyłącznie PWA nie jest dowodem ciągłości pomiaru z wygaszonym ekranem.

Dla lokalnych zasobów rozważyć [WebViewAssetLoader](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content). [Zagrożenia mostka](https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges) wymagają rozdzielenia zaufanych zasobów od treści zewnętrznych. Jawna lista źródeł, typów i schematów zdarzeń, numer sesji, kolejność i potwierdzenie. Bez ogólnego wykonania skryptu, tokenów w URL i zdalnego sterowania. Zasoby World i Vision ładować osobno po sprawdzeniu wersji i integralności. Nie pakować testowego logowania.

## Odtworzenie eksperymentu Next w jego worktree

W katalogu czeslaw-next/android na 1b1c0a40 zgodnie z README projektu przygotować JDK 17, Gradle 8.9, SDK 35, Node i esbuild 0.25.12 na PATH. Polecenia planowane do sprawdzenia lokalnego:

```text
node buduj.cjs
gradle --no-daemon :app:assembleDebug
gradle --no-daemon :app:bundleRelease
```

Ostatnie polecenie dotyczy lokalnej próby AAB bez dodawania konfiguracji podpisu i bez publikacji. Nie jest to build One. W tym środowisku nie znaleziono java, gradle i adb na PATH ani SDK w sprawdzonym katalogu domyślnym. Nie powstał APK ani AAB. Przed produkcyjną ścieżką ustalić źródło istniejącego APK, applicationId, zgodność wersji, zasady aktualizacji, dostęp do testowego urządzenia i zgodę. Sprawdzić powrót po awarii, pobór energii, brak zezwoleń i cofnięcie w trakcie treningu.

## Integracje wymagające ponownej kwalifikacji

- [Strava](https://developers.strava.com/docs/rate-limits/) stosuje limity aplikacji w oknach 15 minut oraz doby. Baza ma test wycofanej ścieżki 627a. Nie reaktywować jej ani nie zakładać posiadania limitu.
- [Intervals.icu OAuth](https://forum.intervals.icu/t/intervals-icu-oauth-support/2759) porównać z functions/intervals-* i 627b. Nie wracać do kopiowania kluczy użytkownika. Zweryfikować zakres i ważność konkretnej aplikacji oddzielnie.
- [Garmin](https://developer.garmin.com/gc-developer-program/overview/) wymaga ustalenia uprawnienia dla konkretnego zastosowania. Etykieta urządzenia w danych importowanych nie potwierdza bezpośredniego dostępu.
- [Health Connect](https://developer.android.com/health-and-fitness/health-connect/get-started) wymaga oddzielnej obsługi dostępności i uprawnień do poszczególnych danych. GPX, FIT, HR, FTMS, moc i kadencja wymagają prób zgodności próbek i duplikatów. Brak podłączenia sprzętu.

Ponowny przegląd przy 197741fb. Brak java, javac, gradle, adb i sdkmanager na PATH, brak domyślnego SDK oraz JBR Android Studio. Brak plików Gradle, APK i AAB w bazowym drzewie One. Nie zbudowano APK. Kroki wyżej dotyczą modułu Next. Wspólny build wymaga jeszcze źródła właściwego pakietu oraz zastąpienia lokalnego serwera testowego zatwierdzonym adapterem.

Maraton II. W katalogu głównym uruchom node one/android-lab.mjs. Sprawdza obecność JDK, SDK z android.jar i aapt2 oraz konwencjonalnego projektu app. Nie czyta podpisu. Na Windows wszystkie trzy kontrole zwróciły brak. W pamięci Gradle znaleziono dystrybucję 8.11.1. Próba --version zakończona błędem braku JAVA_HOME i java w PATH. Do dalszej próby przygotować źródła wspólnego hosta z właściwym identyfikatorem i wrapperem, JDK zgodne z projektem oraz SDK wybrane w projekcie. Po kontroli konfiguracji debug bez kluczy produkcji uruchomić w jego katalogu gradlew.bat :app:assembleDebug, następnie zweryfikować zawartość app/build/outputs/apk/debug. Nie wygenerowano APK ani AAB.

## One • Android, runda III

Projekt w one/android jest hostem testowym Kotlin/WebView. Otwiera dokładnie ten sam panel One co Chrome, z lokalnym serwerem i syntetycznym logowaniem. Bez serwera nie uruchomi treningu. Nie zawiera kopii kont, usług GPS, BLE ani aktywnej kamery. Odrębny identyfikator run.biegamy.one.lab służy wyłącznie próbom. Wariant release jest wyłączony.

### Budowa na komputerze

1. Przygotuj Node 24, JDK 17 i zatwierdzone środowisko Android SDK z platformą 35 oraz Build Tools 35.0.0. JAVA_HOME wskazuje katalog JDK, ANDROID_HOME katalog SDK. Nie używaj produkcyjnego magazynu kluczy.
2. Z katalogu głównego uruchom `node one/android/build.mjs --sprawdz`, następnie `node one/android/build.mjs`. Windows może też użyć `one\android\gradlew.bat :app:assembleDebug`. Na Linux można użyć `sh one/android/gradlew :app:assembleDebug`.
3. Pierwsze budowanie potrzebuje dostępu do GitHub, services.gradle.org i repozytoriów Gradle, Google oraz Maven Central. Skrypt sprawdza sumę JAR, wrapper sprawdza archiwum. Lokalne pliki Gradle i Android trafiają do ignorowanego .cache. Nie zatwierdzamy licencji SDK automatycznie.
4. Spodziewany wynik po udanej kompilacji to one/android/app/build/outputs/apk/debug/app-debug.apk i jego suma kontrolna. Nie potwierdzono powtarzalności bajtowej ani kompilacji w bieżącym środowisku.

### Późniejszy odbiór w emulatorze

Przygotuj zależności zgodnie z INTEGRATION_MAP.md, uruchom `node one/wznow.mjs --port-8191`. Wyłącznie dla własnego emulatora testowego, z uruchomionym jednym emulatorem, ustaw `adb -e reverse tcp:8191 tcp:8191`. Zainstaluj debug w emulatorze i porównaj te same kroki z przeglądarką. Po próbie użyj `adb -e reverse --remove tcp:8191`. Nie wystawiaj portu w sieci. Nie podawaj prawdziwych danych. Kanał loopback wymaga zaufanego środowiska testowego. Sprawdź odmowę obcych adresów, zatrzymanie serwera, ponowienie, cofnięcie zgody, obrót, przejście w tło, powrót i logowanie po restarcie.

Wersje i procedura oparte na [tabeli zgodności AGP](https://developer.android.com/build/releases/agp-8-9-0-release-notes), [sumach Gradle](https://gradle.org/release-checksums/) i [połączeniu lokalnym dla WebView](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server).

Runda IV. Sprawdzenie obejmuje także javac 17. Po onPause widok jest zasłaniany, a po onStop powrót tworzy nowe okno do logowania. To nie unieważnia biletu sesji na serwerze. W emulatorze sprawdzić prywatność, obrót i ponowne logowanie po utracie procesu. Do niezależnej wersji potrzebne są podpisana paczka widoków z manifestem zasobów, osobny magazyn SQLite w piaskownicy aplikacji i natywny adapter operacji v1 z kontrolą tożsamości na każdym żądaniu. Debug rundy IV wymagał serwera i adb reverse.

## Odbiór zachowanego pliku

Zobacz [instalację i próby na telefonie](TELEFON.md). Właściciel zachowuje APK i raport sumy wyłącznie lokalnie. Przy ustawionym środowisku jak wyżej wykonaj polecenia z katalogu repozytorium.

    java one/android/SprawdzApk.java --test
    java one/android/SprawdzApk.java --kopia

Druga komenda wymaga zachowanej kopii z 0f2ab10e i zgodnych lokalnych artefaktów pierwotnego builda. Porównuje bajty kopii z wynikiem budowy. Bez argumentów narzędzie sprawdza aktualny wynik budowy. Zestawienie certyfikatu wykonano osobno poleceniem Gradle :app:signingReport w trybie offline i [apksigner verify --print-certs](https://developer.android.com/tools/apksigner). Porównuj odcisk SHA-256 certyfikatu debug, nie samą nazwę wystawcy. Nie przesyłaj plików kluczy.

Skan obejmuje treść rozpakowanych wpisów, w tym DEX, manifest i zasoby. Rozpoznaje wybrane jawne klucze, tokeny, poświadczenia w adresach, domenę produkcyjną i hosty Supabase. Nie wykryje każdego możliwego formatu, zaszyfrowanej wartości ani danych tworzonych dynamicznie. Nie jest testem ruchu sieciowego na urządzeniu. Wersja z 0f2ab10e zachowuje uprawnienie INTERNET, blokuje połączenia strony przez CSP i lokalne przechwytywanie żądań. Nie zawiera danych prawdziwego konta w badanym profilu.

0.2-local • versionCode 2. Zasoby nowego wariantu powstają w .cache/pakiet-v2. Kompilacja uruchamia Znak.java, który optymalizuje wyłącznie kopię logo dla maski nagłówka i zachowuje wszystkie piksele maski z zapasem. Nie używać tej kopii do innych kadrów. Narzędzie SprawdzApk.java sprawdza aktualny wariant. Opcja --kopia sprawdza oryginalną wersję 0.1 z pierwszym pakietem i kopią w wersje/0.1-local. W 0.2 dołączono importy wymagane przez silnik sesji Next, w tym zależności definicji pozy i oddechu. Nie ma wag, detektora ani dostępu do kamery. World i usługi sieciowe nie są częścią wydania mobilnego.

## Sprawdzenie zgłoszenia o instalatorze, 0.3-local

Próba debug z versionCode 3, katalog .cache/pakiet-v3, bez zmian danych i uprawnień. Zachowano 0.1 oraz 0.2. Po odmowie zapisu R.jar w piaskownicy build offline ukończono w 98 s. Ostrzeżenia o XML SDK v4 i braku Platform-Tools. Bez dodatkowych instalacji. JDK 17 i SDK 35 jak wyżej. Z katalogu repozytorium wykonaj po kompilacji `java -Dfile.encoding=UTF-8 one/android/SprawdzApk.java` (w PowerShell ujmij argument -D w cudzysłów). Opcje --kopia i --v2 dotyczą zachowanych na komputerze budowania wersji i odpowiadających im katalogów zasobów.

* Wszystkie trzy mają minSdk 28, targetSdk 35, identyfikator run.biegamy.one.lab, Panel z MAIN i LAUNCHER oraz wyłącznie INTERNET. aapt potwierdził uruchamialną aktywność. W 0.3 xmltree potwierdza exported, ikonę i allowBackup=false. API 33 spełnia warunek wersji.
* Jeden zgodny lokalny certyfikat debug v2, zipalign 4, apksigner verify również z --min-sdk-version 33 --max-sdk-version 33. Porównano lokalne sumy SHA-256. Brak plików lib i .so. APK nie wymaga osobnego wariantu ARM64 ani ARMv7. Nie badano obsługi WebView przez urządzenie.
* CRC, długości, rozpakowanie i filtr znanych sekretów przeszły dla 31, 38 i 39 wpisów. AAPT2 odczytał zasoby. Bezpośrednie dexdump -c na ZIP 0.3 zwróciło błąd mapowania pamięci w Windows. Po rozpakowaniu do nowego katalogu dexdump -c zaliczyło 9/9 DEX. Weryfikator osobno sprawdził nagłówki, Adler-32 i SHA-1 [formatu DEX](https://source.android.com/docs/core/runtime/dex-format).
* Wersje ważą 4 056 149, 2 808 743 i 2 826 542 B. 0.3 zachowuje optymalizację 0.2, ma 23/23 zgodne pliki assets oraz oryginalny znak 192 × 192 sprawdzony piksel po pikselu. Bez dodatkowych zestawów ikon, modeli i gry. Sam brak ikony w poprzednim wydaniu nie dowodzi przyczyny zawieszenia.

Instrukcja testu i ograniczenia w TELEFON.md. Podpis jest sprawdzany [oficjalnym narzędziem Android](https://developer.android.com/tools/apksigner).

0.4-local • versionCode 4. Dla tej wersji w Alpha X użyj SprawdzApk.java --v4, dla wcześniejszych kolejno --kopia, --v2, --v3. 24 zasoby z .cache/pakiet-v4. W Chrome zmienna BM_ZASOBY_APK wskazuje na pełną ścieżkę do folderu assets po wypakowaniu zweryfikowanego APK do pustego katalogu. Przy jej użyciu proba.mjs porównuje z bieżącymi źródłami wszystko poza optymalizowanym logo, które sprawdzają Znak.java i SprawdzApk.java. Polecenia diagnostyczne dla właściciela w [ADB.md](ADB.md).

Zachowana wersja 0.4 pochodzi z 8c59f7f001f638dc5296fb81624d139525d8766f. Do porównania zasobów ustaw tę rewizję w oddzielnej kopii. Nie uruchamiaj ponownego przygotowania w katalogu zachowanych artefaktów. Wersja serwerowa z wizytami ma dodatkowy kod w panel.mjs i nie jest źródłem tego APK.

## Alpha X • 0.5-local

Kod wersji 5. Katalog pakiet-v5 zastępuje pakiet-v4 przy budowaniu bieżących źródeł. Kontrola archiwalnego APK 0.4 wymaga opcji --v4. Nowy pakiet ma 25 zasobów, w tym odczucia.mjs. Po odmowie zapisu R.jar kompilacja offline w izolowanym katalogu zakończyła się w 48 s. Suma w lokalnym pliku app-debug.apk.sha256. Zachowano poprzednie wersje oraz wspólny podpis debug.

Źródła APK 0.5 w 28fc2249. Zweryfikowany plik ma 2 831 946 bajtów. W kolejnych iteracjach zmiany dotyczą interfejsu serwera. Mobilny tryb offline nie zawiera rezerwacji i widoku trenera. Próba Chrome z BM_ZASOBY_APK weryfikuje zasoby pakietu względem bieżących plików, z oddzielną kontrolą logo w Javie.

## Alpha XI • 0.6-local

Katalog pakiet-v6, versionCode 6. Wspólny raport 7 dni działa lokalnie przez IndexedDB. Brak kont sieciowych oraz panelu trenera w APK. Po kompilacji sprawdź z katalogu repozytorium poleceniem java one/android/SprawdzApk.java, wersję archiwalną 0.5 przez --v5. Potrzebne lokalne archiwa, katalogi pakietów i właściwy JDK w PATH. Do odtworzenia kompilacji offline ustaw ONE_OFFLINE=1 przy wcześniej pobranych zależnościach Gradle. Nowy komputer z innym podpisem debug nie zapewni zgodnej aktualizacji. Nie kopiuj kluczy do repozytorium.

Pierwsza próba przerwana odmową dostępu do R.jar. Ponowienie offline po zatwierdzeniu wykonania poza piaskownicą trwało 58 s, 35 zadań, w tym 7 wykonanych. Ostrzeżenia o wersji XML SDK i nieobecnych Platform-Tools. Bez dodatkowych instalacji. APK ma 2 832 930 B, SHA-256 769c9288d4a47445d21d8f76a36aec10360351b2e1c5d678c24ddb78df7f472b. Weryfikacja statyczna podpisu debug v2, API 33, manifestu, wyrównania, trzech DEX i 25 zasobów przeszła. Ten sam certyfikat w 0.1 do 0.6. Skan 41 wpisów nie gwarantuje braku każdego rodzaju wrażliwych danych.

Alpha XII • versionCode 7, 0.7-local, katalog pakiet-v7. Offline 3 min 23 s, 35 zadań, 14 wykonanych. Ostrzeżenia XML SDK i brak Platform-Tools. Plik 2 837 825 B, SHA-256 d54766ea67f6b0aee7713eb376314c637c54ab5961b1458b67756cd58c8e71fe. SprawdzApk.java bez opcji sprawdza aktualny pakiet, --v6 poprzedni. Debug v2 zgodny z wersjami 0.1 do 0.6. Skan 42 wpisów, 3 DEX, 26 zasobów, manifest, uprawnienia i wyrównanie. Brak testu na telefonie.

Alpha XVI • pakiet-v8, versionCode 8, 0.8-local, kompilacja offline w 3 min 27 s. 35 zadań, 14 wykonanych. Ostrzeżenia XML SDK i nieobecny pakiet Platform-Tools. 2 839 477 B, SHA-256 6baae281e03d63460966b24583fd90bcf8f4fbb8a65e2771071f271befc360b1. SprawdzApk.java bez opcji sprawdza aktualny plik. --v7 weryfikuje zachowany poprzedni pakiet. 42 wpisy, 3 DEX, 26 zasobów, debug v2, certyfikat zgodny z 0.7. Bez emulatora i publikacji.

## 0.9-local • historia energii
Źródła 59a42ab1dc677853ea913cdeba3920d7c3bdd430. Wariant debug run.biegamy.one.lab, versionCode 9, minSdk 28, targetSdk 35. Katalog pakiet-v9. Zbudowano lokalnie przy ONE_OFFLINE=1, Windows, JDK 17 i SDK 35. 3 min 59 s, 14 zadań wykonanych, 21 aktualnych. Pozostały ostrzeżenia XML SDK i braku Platform-Tools. Oryginał ikony sprawdzony przy budowie. SprawdzApk.java dla bieżącego debug APK potwierdził v2, wyrównanie ZIP, manifest, uprawnienia, 3 DEX i 26 zasobów. Skan 42 wpisów. Porównanie apksigner verify --print-certs dla tego pliku i zachowanego 0.8 potwierdziło ten sam certyfikat. Lokalnie 2 840 765 B, SHA-256 f6192c2e384047d94c70f53b54e5a9c93dec9be3284d64eab28e798f82aad041. Archiwum one/android/.cache/wersje/0.9-local/app-debug.apk i app-debug.apk.sha256. Zachowano wcześniejsze wersje. Opcja --v8 sprawdza poprzedni plik z jego katalogiem zasobów. Przed budową na innym komputerze potwierdź odrębnie zgodność certyfikatu.

Test przejścia w Chrome wymaga rozpakowania assets obu pakietów do osobnych katalogów. Ustaw BM_POPRZEDNIE_APK na bezwzględną ścieżkę katalogu assets 0.8, BM_ZASOBY_APK na katalog assets 0.9, BM_PROBA_LOKALNA=1 i BM_CHROMIUM na plik Chrome. Z katalogu repozytorium wykonaj node one/proba.mjs --telefon. Sprawdza każdą ścieżkę aktualnego pakietu względem kodu poza ikoną weryfikowaną osobno w Javie. Wspólny profil przeglądarkowy utrzymuje IndexedDB. Nie wykonuje instalacji, testu Android WebView ani przywracania po zatrzymaniu procesu na telefonie.

0.10-local • 2b31f415b4083822b80dcc42cd131b59c2000c68 • run.biegamy.one.lab, kod 10, API 28–35 (min i target), 2 842 089 B, SHA-256 bd5d0ff04e8768eaec6e46a4dbf5a9a435d16e92b39e95d0d147054f03d74c50. JDK 17.0.21, ONE_OFFLINE=1, Gradle debug 2 min 39 s. Ostrzeżenia XML SDK 4/3 i brak Platform-Tools. Kopia w one/android/.cache/wersje/0.10-local z COMMIT.txt i sumą obok APK. Podpis debug zgodny z 0.9. Odbiór fizyczny otwarty.

Trust Chain • WWW wymaga sesji i usługi SQLite. Adapter lokalnie.mjs nie oferuje sygnaly ani otworzUwage. Sprawdzono COMMIT.txt i SHA-256 istniejącego APK 0.10 z 2b31f415. Nie zawiera korekty dat z 0ed58e5f ani skrzynki. Przed następnym pakietem wymagane wiązanie z sesją i obsługa jej utraty. Instalacja na Samsungu otwarta.

## Christmas Legacy • porównanie WWW z zachowanym 0.10-local

Sprawdzono ZIP w android/.cache/wersje/0.10-local/app-debug.apk. SHA-256 bd5d0ff04e8768eaec6e46a4dbf5a9a435d16e92b39e95d0d147054f03d74c50. To porównanie zasobów z logiką telefon.mjs i pakiet.mjs. Odbiór fizyczny pozostaje otwarty.

|Zakres|Granica|
|---|---|
|Offline w pakiecie|Próbne Dzień, Plan, Jedzenie, Historia, sesja mobilności i lokalna ocena. Dane na tym urządzeniu.|
|Po połączeniu|Samo włączenie sieci nie dodaje synchronizacji z WWW.|
|Wymaga lokalnej usługi WWW|Zgoda trenerska, datowane plany i ich wersje, skrzynka odpowiedzi, analiza CP-04.|
|Niezaimplementowane w 0.10|W ZIP brak lapy.mjs, widok-fit.mjs i widok-pomiaru.mjs. Brak przenoszenia lokalnych ocen do skrzynki.|
|Wymaga urządzenia|Samsung Android 13, instalacja, aktualizacja w miejscu, powrót z tła i trwałość po zatrzymaniu. Procedura w TELEFON.md.|

Kolejny pakiet wymaga zatwierdzonego sposobu przekazania wybranego pliku do WebView, powiązania z autoryzowanym planem oraz prób aktualizacji. Nie wystarczy skopiować modułów do assets.

Kontrola lokalnej 0.10 w trakcie Christmas Legacy. Porównano SHA-256 pakietu w katalogu wersji z wynikiem kompilacji, wykonano SprawdzApk.java na JDK 17 oraz apksigner verify --min-sdk-version 33 --max-sdk-version 33 --print-certs dla 0.9 i 0.10. Zgodny certyfikat, podpis v2, wyrównanie ZIP, manifest, uprawnienia, DEX 039 × 3, 42 wpisy, 26 zasobów. Bez próby instalacji. Weryfikacja statyczna dotyczy starego pakietu, bez zmian WWW.


## Osobny kanał odbiorowy

[Testy wewnętrzne Google Play i procedura AAB](PLAY_INTERNAL.md). Wydania wstrzymane.
