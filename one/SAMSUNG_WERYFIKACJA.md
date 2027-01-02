# P0 • Samsung Android 13 • wynik weryfikacji APK 0.11

22.12.2026, czas telefonu CET. Kod źródłowy APK 8365ede9fb97c5b86a22bf6793e05306f425bba1. Analiza na 981383bd4d857f697f9c3cf62e7f3ec2bd31243c. Wstrzymanie wydań pozostaje w mocy.

## Potwierdzony wynik

Google Play (Finsky, VerifyApps) zwrócił REJECT dla dwóch ostatnich prób. Android zapisał INSTALL_FAILED_VERIFICATION_FAILURE (−22), Install not allowed. To odmowa weryfikacji przed startem aplikacji. Android odróżnia ten wynik od VERIFICATION_TIMEOUT (−21). Nie ustalono reguły, która wywołała ostrzeżenie. Dalszy odczyt doprecyzował jedną z prób, patrz uzupełnienie poniżej.

## Dowody z telefonu

Najnowszy raport z pulpitu BiegaMy-Diagnoza-2026-12-22T00-51-05-756Z.txt potwierdził SHA kopii PC i parowanie, po czym zakończył się przed odczytem. Skrypt nie potwierdził GUID. Diagnostyka po zgłoszeniu przez właściciela aktywnego połączenia obejmowała odczyt przez jedyny aktywny transport ADB, Samsung API 33. Właściwości GUID i port TLS nie były dostępne do potwierdzenia tożsamości przez skrypt. Nie zmieniano jego warunku odmowy.

Filtrowanie dumpsys package installs według dokładnego appPackageName=run.biegamy.one.lab, rozmiaru i numeru sesji. Odwołanie do nazwy pakietu w innym polu nie stanowi dowodu jego instalacji. Wszystkie pięć sesji o rozmiarze 2 845 565 B z 22 grudnia zakończyło się kodem −22. Rozmiar odpowiada 0.11, nie zastępuje sumy kopii na urządzeniu. Dwie sesje z 20 grudnia po 4 056 149 B też mają −22.

| Sesja | Zapis odmowy w logcat CET | Wynik |
|---|---|---|
| 1045713740 | 01:02:05.599 | −22 |
| 667163643 | 01:36:17.535 | −22 |
| 1306992982 | 01:37:44.973 | −22 |
| 1075936958 | 01:42:20.482 | −22 |
| 1962510463 | 01:44:57.755 | −22 |

- 01:42:20.474 • VerifyApps id=163, result=REJECT. Po 8 ms odmowa sesji 1075936958.
- 01:42:40.997 • żądanie weryfikacji id=164 dla One. Wstępny etap ADV zwrócił VERIFICATION_ALLOW. Następnie rozpoczęła się osobna weryfikacja antymalware. Wpis APK is not malformed nie jest ostatecznym wynikiem.
- 01:42:41.558–679 • anulowanie zadania analizy lokalnej. O 01:42:41.647 PlayProtectDialogsActivity zgłasza brak czytelnych parametrów i zamyka się. Możliwe wyjaśnienie niewidocznego dialogu, bez dowodu jego roli w decyzji.
- 01:43:42.409 • VerifyApps odnotował upływ czasu oczekiwania na instalację. O 01:44:57.752 końcowy wynik id=164 to REJECT. Po 3 ms odmowa sesji 1962510463, około 137 s po rozpoczęciu.
- Przy odczycie pm i dumpsys nie znaleziono zainstalowanego pakietu One. Wolne miejsce na /data około 5 GiB. Sklep Google Play versionCode 85511130. Brak kodu konfliktu podpisu, obniżenia wersji lub braku miejsca w tych sesjach.

## Co dalej

Nie ponawiać instalacji przez ADB w celu obejścia odmowy. Zachować APK, Play Protect i dane. Sprawdzić dostępność oficjalnej aktualizacji Sklepu Play i usług systemowych, a przed kolejną kontrolowaną próbą uzgodnić ją z właścicielem. Jeśli pojawi się ostrzeżenie, zachować dokładną treść i godzinę, bez danych osobowych. Nie wysyłać APK do usług zewnętrznych bez zgody. Pozostaje automatyzacja odczytu sesji instalatora po dokładnym polu appPackageName. Rozpoznawanie REJECT według ID dodano w 7c11b52e.

Nie instalowano ani nie usuwano aplikacji, nie zmieniano zabezpieczeń, nie utrwalano pełnych logów. [Kody Androida 13](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android13-release/core/java/android/content/pm/PackageManager.java#1899).


## Uzupełnienie • zapis VerifyApps z 22.12.2026

Odczyt bez instalacji. Powiązanie przez żądanie dla dokładnego pakietu run.biegamy.one.lab, proces Finsky i PackageManager id. Numer weryfikacji różni się od identyfikatora sesji instalacji.

* Próba 163, sesja 1075936958. O 01:42:20.457 klient zapisał „User selected REJECT for id=163”, o 01:42:20.474 zwrócił REJECT, o 01:42:20.482 system odnotował −22. Znamy kwalifikację po stronie klienta. Nie znamy treści dialogu, gestu ani intencji osoby.
* Próba 164, sesja 1962510463. O 01:42:41.647 wystartował PlayProtectDialogsActivity. O 01:44:57.752 klient zwrócił REJECT. Brak analogicznego wpisu o wyborze. Nie przypisujemy przyczyny z próby 163. Nie interpretujemy wewnętrznych numerów odpowiedzi jako klasyfikacji zagrożenia.

Ostatnie 4000 linii nie zawierało obu sekwencji. Odczyt bufora main i system filtrowany tagiem Finsky i przepuszczony przez one/android/logcat.mjs odtworzył trzy wpisy. Bufor jest ulotny. Brak wpisu nie świadczy o powodzeniu. Nie zapisano surowego logu. W razie dostępności potrzebny dokładny komunikat ostrzeżenia, czas i suma badanego pliku. Zestawić z [wytycznymi Google Play Protect](https://developers.google.com/android/play-protect/warning-dev-guidance). Ewentualne odwołanie i przekazanie pliku wymagają osobnej zgody. [Procedura RC](PLAY_INTERNAL.md).
