# NR-04 • Keep Running

Izolowany prototyp. Wyłącznie lokalny profil syntetyczny, bez WebView i kont produkcyjnych. Baza kontraktu 120ad29b9c47fd25321615bd99beb8a53b7baf93. Silnik i teksty z roboczego cbf6d694f8508f364ca43a990e13297a39c1d37b są kompilowane bez zmian, sprawdzane przez engine.sha256. Nie jest to nominacja bazy 2. Integrator decyduje o połączeniu po NR-02. Patrz PROPOZYCJE.md.

## Odtworzenie

Linux lub WSL2, Git, Bash, JDK 21, Node 24, Python 3, curl, tar, zip, sha256sum. Wymagane Android SDK Platform 35 oraz Build Tools 35.0.0 dla Linuksa. Uruchomić w katalogu tego README. W pełnym repozytorium trzeba mieć obiekt Git wskazany w engine.sh. W pakiecie ZIP użyć załączonej kopii źródeł silnika i ustawić ENGINE_DIR. Archiwum zawiera też minimalne pliki kontraktu i One do prób odczytu.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export KOTLIN_LIB="$PWD/deps/jars" R8_JAR="$PWD/deps/r8.jar"
export OUT="$HOME/nr04-lab-build"
if test -d ../../../../engine; then export ENGINE_DIR="$(realpath ../../../../engine)"; fi
python3 prepare.py
sha256sum -c tools.sha256
node --test tests/update.test.mjs
bash test.sh
bash build.sh
```

Skrypt tworzy lokalny, oddzielny klucz debug w OUT. Nie dystrybuować go. Nowy klucz nie podpisze aktualizacji wcześniej zainstalowanego APK. Laboratorium nie ma uprawnień do aktualizacji One. Do prób własnego buildu użyć osobnego profilu testowego. APK ma wyłączone debugowanie i backup aplikacji.

## Przepływ i granice

Lab → RunService → pojedynczy HandlerThread → Journal → Projection → Silnik → Speaker. Usługa location startuje z aktywnego ekranu po naciśnięciu przycisku. Powiadomienie jest prywatne, pozwala zakończyć lub otworzyć sterowanie. Pomiar korzysta z GPS_PROVIDER co około sekundę i elapsedRealtimeNanos. Czas odbioru i UTC próbki przechowywane oddzielnie. Pomijane są próbki pozorowane, starsze niż 10 s, sprzed startu, poza kolejnością lub z niepewnością powyżej 30 m. Android może opóźniać dostawy. Zegar co 2 s wykrywa zanik sygnału, bez dopisywania metrów. Po wyłączeniu dostawcy luka oznaczana od razu. Statystyka odstępu liczy maksymalny czas między dwoma zaakceptowanymi punktami tej samej ciągłej części treningu. Nie obejmuje oczekiwania na pierwszy punkt, pauzy ani końcowej ciszy. Raportować je osobno.

SQLite w prywatnym katalogu. Zdarzenie i stan w jednej transakcji. UUID, numer sekwencyjny, znacznik wycofania i pseudonim HMAC pozostają metadanymi. Treść chroni AES-GCM z Android Keystore, z powiązaniem z właścicielem i sesją. Brak klucza przy istniejących danych zatrzymuje odczyt. Po zabiciu procesu START_NOT_STICKY. Użytkownik może odzyskać sesję do pauzy, zakończyć albo usunąć. Wznowienie zeruje kotwicę pomiarową. Nie odtwarzać komunikatów z historii. Po awarii projekcji priorytet ma zapis próbek, znak zapytania oznacza brak wyniku. Nie sumować metrów szacowanych ze zmierzonymi.

Wymagane FOREGROUND_SERVICE, FOREGROUND_SERVICE_LOCATION, WAKE_LOCK oraz żądane wspólnie COARSE i FINE. Laboratorium wymaga dokładnej lokalizacji i POST_NOTIFICATIONS dla widoczności. Blokada CPU ma limit 10 minut, odnowienie co 5 podczas biegu, zwolnienie przy pauzie i zakończeniu. Bez INTERNET, ACCESS_BACKGROUND_LOCATION, mikrofonu, Bluetooth i wyjątków optymalizacji baterii. Zewnętrzny silnik systemowy TTS musi mieć zainstalowany lokalny głos PL. Głos domyślnie wyłączony. Wymagana potwierdzona trasa słuchawkowa, chwilowy fokus z możliwością ściszenia muzyki, kolejka z TTL 5 s i priorytetami. Utrata fokusu lub odłączenie wycisza do ręcznego włączenia. Wyścig przy zmianie trasy audio i działanie silnika OEM wymagają próby fizycznej. Brak rozmowy i skanowania BLE. W etapie D można wykorzystać sam dekoder 0x2A37.

## Odzysk historyczny

Sprawdzono 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c. README opisuje ograniczenia prototypu. Pomiar.kt uruchamiał usługę i przekazywał GPS do prywatnego WebView przez evaluateJavascript. Agregaty w SharedPreferences co około 10 s nie zapewniały trwałości każdej próbki. Ekran.kt oddzielał widok od usługi. most.mjs i telefon.mjs ograniczały typ oraz źródło wiadomości. wznowienie.mjs zachowywał okrojony stan bez śladu i ostatniego pulsu. Pas.kt używał sparowanego pasa GATT 180D, 2A37 i CCCD 2902 z ponawianiem po utracie. Zachowano zasadę niezależności GPS od pasa.

Aktualny host One ma osobny pakiet i ograniczenia dystrybucji opisane w ANDROID_BUILD.md. Nie użyto go jako instalatora. Wykryte ograniczenia pakiet.mjs i Panel.kt oraz kontrolę pracy w alpha/mobile opisuje PROPOZYCJE.md. Webowe rozpoznawanie processLocally z mowa.mjs pozostaje oddzielne od natywnego TTS.

## Źródła Android Developers

- [Typ location i wymagania](https://developer.android.com/develop/background-work/services/fgs/service-types)
- [Ograniczenia startu z tła](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)
- [Lokalizacja](https://developer.android.com/develop/sensors-and-location/location/permissions) i [powiadomienia](https://developer.android.com/develop/ui/views/notifications/notification-permission)
- [Zegar pomiaru](https://developer.android.com/reference/android/location/Location) i [Keystore](https://developer.android.com/privacy-and-security/keystore)
- [Fokus audio](https://developer.android.com/media/optimize/audio-focus), [AudioManager](https://developer.android.com/reference/android/media/AudioManager) i [Voice](https://developer.android.com/reference/android/speech/tts/Voice)

ASTRA CLOUD III — ANDROID, GPS & BACKGROUND RELIABILITY
