# Android | projekt pomiarowy do przeglądu

Status eksperymentalny. Zbudowano lokalny zasób JS i wykonano próby mostka w Node. Nie skompilowano Kotlin, nie powstał APK. Nie włączaj fizycznych pomiarów bez zgody właściciela i osobnego przeglądu zasad przetwarzania danych.

## Decyzja

[Capacitor z wtyczką Android](https://capacitorjs.com/docs/android/custom-code) ułatwiłby osadzenie całego interfejsu. Nadal wymagałby natywnej obsługi zdarzeń poza aktywnością. Całkowicie natywny silnik wymagałby utrzymania drugiego zestawu obliczeń i testów zgodności.

Wybrana wersja ma natywny ekran i usługę w Kotlinie. Usługa odbiera lokalizację, pomiary GATT i akcje. Prywatny WebView bez dostępu do plików, sieci ani mostka Java wywołuje pakiet Run i Core. Każde wejście ma źródło, kolejny numer i zegar monotoniczny. Interfejs telefonu wystawia na razie bieg spokojny. Inne rodzaje, zatwierdzone etapy i progi są dostępne w JS. Brakuje ich edytora natywnego.

Ryzykiem jest wstrzymanie lub zakończenie renderera WebView w tle. Brak trwałej kolejki potwierdzonych próbek. Przed decyzją o pozostawieniu WebView trzeba zmierzyć luki przy wygaszonym ekranie i po odebraniu pamięci przez system. W razie problemu porównać silnik JS niezależny od renderera z implementacją Kotlin na wspólnych wektorach testowych.

## Budowa lokalna

Wymagany [zestaw dla AGP 8.7](https://developer.android.com/build/releases/past-releases/agp-8-7-0-release-notes), JDK 17, Gradle 8.9, Android SDK 35, Node 24 i npm. Katalog roboczy to czeslaw-next/android. Konfiguracja nie zawiera danych podpisu wydania ani wrappera.

```powershell
npm.cmd exec --yes --package=esbuild@0.25.12 -- node buduj.cjs
npm.cmd exec --yes --package=esbuild@0.25.12 -- gradle --no-daemon :app:assembleDebug
```

Gradle przed budową powtarza generowanie zasobu. Oczekiwany plik po udanej kompilacji to app/build/outputs/apk/debug/app-debug.apk. Nie dodawać go ani plików środowiska do Git. Testy JS z głównego katalogu przez `node --test tests/czeslaw-next-android.test.js`.

## Granice weryfikacji

- [Typy usługi pierwszoplanowej](https://developer.android.com/develop/background-work/services/fgs/service-types) to location oraz opcjonalne connectedDevice. Start z aktywnego ekranu, powiadomienie z akcją Stop. Po udzieleniu uprawnień użytkownik osobno ponawia akcję. Nie ma uprawnienia do internetu.
- [Bluetooth](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions) wyłącznie z urządzeniem wybranym spośród wcześniej sparowanych. [GATT](https://developer.android.com/develop/connectivity/bluetooth/ble/transfer-ble-data) korzysta z Heart Rate Service, próbuje ponowić po zerwaniu. Brak skanu nowych urządzeń, obsługi wszystkich błędów deskryptora i sprzętowych testów. Nie przechowujemy adresu w historii.
- Opcjonalny zapis lokalny zawiera agregaty czasu, dystansu, tętna i okrążeń. Bez surowej trasy. Odtworzenie po awarii wymaga jawnego uruchomienia w pauzie. Brak gwarancji zapisania ostatnich 10 sekund. Historia 30 podsumowań w prywatnym katalogu aplikacji. Brakuje zatwierdzonego okresu retencji i separacji kont na wspólnym telefonie. Nie wdrażać ani nie udostępniać telefonu kolejnym osobom.
- GPX powstaje z oddzielnie dostarczonych punktów. Dane do kodera FIT nie są plikiem FIT. Nie zgadujemy kadencji. Brak weryfikacji sygnału wysokości, dźwięku bluetooth i słuchawek.
- Po zgodzie sprawdzić precyzyjny GPS, odmowę i cofnięcie uprawnień, włączenie trybu samolotowego, sygnał 8 i 16 bitów, rozłączenie i ponowne połączenie pasa, 60 min z wygaszonym ekranem, Stop z powiadomienia i odtworzenie po awarii. Porównać z niezależnym urządzeniem referencyjnym bez dołączania śladów i danych ludzi do raportu.
