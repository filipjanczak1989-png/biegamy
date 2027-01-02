# P0 • Samsung Android 13 • wydania wstrzymane

**22.12.2026 • P0 otwarte.** [Wynik z telefonu](SAMSUNG_WERYFIKACJA.md) • Google Play VerifyApps REJECT, Android −22. Przyczyna decyzji nieustalona. Nie ponawiać instalacji ani nie obchodzić odmowy. Poniższe procedury i informacje o braku wyniku są historyczne.


## Wi-Fi • Samsung bez kabla

1. Telefon i komputer w jednej zaufanej sieci Wi-Fi. Na Samsungu w Opcjach programisty wybierz Debugowanie bezprzewodowe, następnie Sparuj urządzenie za pomocą kodu parowania. Nie używaj debugowania USB.
2. Na pulpicie uruchom DIAGNOZA-BIEGAMY-WIFI.cmd, jeśli okno nie jest już otwarte. Wpisz lokalnie adres IPv4 z portem parowania (razem z dwukropkiem), Enter i sześć cyfr, Enter. Pozostaw okno kodu na telefonie do sparowania. Nigdy nie przesyłaj kodu w rozmowie. Nie trafia do raportu ani argumentów procesu.
3. Program korzysta z lokalnego ADB i autoryzacji TLS. Po parowaniu wybiera połączenie z tym samym identyfikatorem. Bez mDNS może być potrzebny drugi port z głównego ekranu Debugowanie bezprzewodowe. Bez potwierdzenia tożsamości albo producenta odczyt zostaje zatrzymany. Obsługiwane są prywatne adresy IPv4 (10/8, 172.16/12, 192.168/16).
4. Na pulpicie pojawia się BiegaMy-Diagnoza-*.txt. Odczyt historii i około dwóch minut obserwacji odbywają się jak w wariancie USB. Raport nie zawiera surowych logów ani identyfikatora urządzenia. Jeśli poprzednie zdarzenie nie jest już dostępne, nie ustalimy przyczyny z samej ciszy. Bez automatycznej instalacji APK, czyszczenia danych i zmiany zabezpieczeń.
5. Po próbie wyłącz debugowanie bezprzewodowe. Samo zamknięcie okna nie usuwa parowania. W ustawieniach debugowania możesz wybrać ten komputer i opcję Zapomnij. Nie zmieniaj Play Protect.

[Opis Google](https://developer.android.com/tools/adb#wireless) · [Odkrywanie połączeń TLS](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/dev/adb_wifi.md)


## Aktualizacja • odczyt USB jednym kliknięciem

Oficjalne Platform-Tools 37.0.3 (ADB 1.0.41) zainstalowano wyłącznie w one/android/.cache/sdk/platform-tools. Nie zmieniono systemowego PATH. Na komputerze Filipa korzystaj z pliku DIAGNOZA-BIEGAMY.cmd na pulpicie. Starsze informacje o braku ADB dotyczą wcześniejszego odbioru.

1. Podłącz odblokowanego Samsunga kablem danych. Włącz debugowanie USB tylko na czas próby.
2. Uruchom DIAGNOZA-BIEGAMY.cmd na pulpicie i zaakceptuj na telefonie połączenie z własnym komputerem. Program czeka na zgodę około 90 sekund.
3. Pierwszy odczyt obejmuje ostatnie 2000 wierszy logcat z buforów main i system. Następnie program obserwuje nowe wpisy przez 2 minuty. Enter kończy odczyt wcześniej. Nie rozpoczyna instalacji. Jeśli poprzednia próba nadal trwa, nie otwieraj następnej. Bez ponownej próby w tym czasie w logach może nie być już odpowiedniego zdarzenia.
4. Przekaż raport BiegaMy-Diagnoza-*.txt z pulpitu i treść komunikatu telefonu. NIEPRZYPISANY nie wskazuje pewnej przyczyny. Po odłączeniu wyłącz debugowanie USB. Nie wyłączaj Play Protect.

Dostęp do ADB tylko przez przypięty lokalny plik. Testy syntetyczne przez node --test one/android*.test.mjs obejmują autoryzację, wybór transportu, odrzucenie innego producenta i filtr. Bez próby sprzętowej. Ręczne polecenia adb w dalszej części wymagają wskazania pełnej ścieżki do adb.exe. Wydania pozostają wstrzymane.


Filip zgłosił powtórne oczekiwanie bez zakończenia instalacji 0.11. Poprzednio wystąpił podobny objaw. Do czasu diagnostyki nie budować kolejnego wydania. Nie zakładać wspólnej przyczyny. Brak wyniku instalatora, potwierdzenia kopii na urządzeniu, danych o poprzedniej instalacji i wersji One UI.

## Najkrótsza próba dla Filipa

1. Jeśli instalator nadal czeka, nie otwieraj następnej kopii. Zanotuj godzinę telefonu, dokładny napis, etap, czas oczekiwania, Android i One UI. Sprawdź wolne miejsce w pamięci wewnętrznej i w Ustawienia → Aplikacje, czy „BiegaMy One • Próba” ma już numer wersji. Nie usuwaj danych. Jeśli jest 0.11, sprawdź otwarcie z listy aplikacji przed kolejną próbą instalacji.
2. Jeśli masz kopię APK na telefonie, skopiuj ją z powrotem do nowego folderu na PC i porównaj Get-FileHash -Algorithm SHA256 z wynikiem poniżej. Przy rozbieżności lub blokadzie zabezpieczeń przerwij. Bez dostępnego ADB przekaż te obserwacje. Nie włączaj debugowania na potrzeby tej instrukcji. Nie zmieniaj Play Protect, polityk profilu ani ustawień zabezpieczeń.
3. **Tylko gdy masz już ADB i jeden własny, autoryzowany telefon**, w PowerShell uruchom poniższe polecenia pojedynczo. Brak adb.exe, inny stan niż device lub więcej niż jedno urządzenie oznacza stop. Nie wysyłaj numeru seryjnego ani pełnego logu.

```powershell
Set-Location -LiteralPath 'C:\Users\ja\biegamy\.one'
Get-Command adb.exe
adb get-state
adb shell getprop ro.build.version.sdk
adb shell df -h /data
adb shell pm path run.biegamy.one.lab
adb shell dumpsys package run.biegamy.one.lab | Select-String 'versionCode=|versionName=|targetSdk=|minSdk='
adb logcat -b main -b system -v threadtime -d -t 2000 | node one/android/logcat.mjs
```

Ostatnie polecenie sprawdza niedawne wpisy bez czyszczenia bufora. Jeżeli nie ma wyniku, zacznij podgląd na żywo przed jedną próbą w Moich plikach, tylko gdy poprzednia instalacja jest już zakończona i telefon nie zgłasza blokady.

```powershell
adb logcat -b main -b system -v threadtime -T 1 | node one/android/logcat.mjs
```

Zanotuj godzinę rozpoczęcia. Po wyniku lub około dwóch minutach zakończ odczyt Ctrl+C. To nie anuluje instalacji. Filtr wypisuje tylko czas, oznaczenie i wybrane kody. ONE oznacza nazwę pakietu w tym samym wierszu. NIEPRZYPISANY może dotyczyć innej aplikacji. Pierwszy wiersz może poprzedzać próbę. Brak wpisu oznacza brak rozstrzygnięcia. Filtr nie uruchamia ADB i nie zapisuje logów.

## Opcjonalnie • bezpośrednia odpowiedź Package Managera

Tylko z decyzji Filipa. To rzeczywista próba instalacji lub aktualizacji, która może się udać. Nie wykonuj, gdy poprzednia sesja nadal trwa, działa profil zarządzany, jest nowsza wersja, system ostrzega o ryzyku, nie potwierdzono pochodzenia aplikacji lub istnieje blokada polityki. Nie używaj jako obejścia odmowy. Gdy na telefonie są inne profile z tym pakietem, najpierw ustal ich stan. W drugim oknie PowerShell, po uruchomieniu podglądu, wykonaj raz:

```powershell
$apk = 'C:\Users\ja\Desktop\BiegaMy-One-0.11.apk'
if ((Get-FileHash -LiteralPath $apk).Hash -ne 'b88ca735f284b5c19ae687e9d874eb2a37966aa970fa0c0f936b1def9e1dc55a') {throw 'Inna kopia'}
$profil = adb shell am get-current-user
if ($LASTEXITCODE -ne 0 -or $profil -notmatch '^[0-9]+$') {throw 'Nieustalony profil'}
adb install --no-streaming --user $profil -r $apk
```

-r zachowuje dane przy aktualizacji. Nie stosuj opcji obniżenia wersji, automatycznego przyznania uprawnień ani wyłączenia weryfikacji. Jeśli klient ADB nie obsługuje opcji, zanotuj wersję klienta i przerwij. Przekaż sam kod Failure [INSTALL_…], Success lub ostatni widoczny etap i czas oczekiwania. Usuń ścieżki i identyfikatory z treści błędu. Success wymaga ponownego odczytu versionCode=11. Nie dowodzi poprawności ścieżki Moje pliki ani uruchomienia WebView. Po udanej instalacji użyj testów offline z [instrukcji 0.11](ANDROID_RC_11.md).

| Sygnał | Następna kontrola |
|---|---|
| UPDATE_INCOMPATIBLE lub CONFLICT | Podpis faktycznie zainstalowanego pakietu i profil. Zachowaj poprzednią aplikację. |
| VERSION_DOWNGRADE | Porównaj zainstalowany versionCode z 11. Nie wymuszaj cofnięcia. |
| INSUFFICIENT_STORAGE | Wolne miejsce na /data. Nie usuwaj danych aplikacji. |
| PARSE_FAILED, INVALID_APK | Porównaj kopię na urządzeniu, dokładny kod i numer wersji. |
| BLOCKED, VERIFICATION_FAILURE, USER_RESTRICTED | Zanotuj komunikat i zakończ próbę bez obchodzenia ochrony. |
| PENDING_USER_ACTION | Sprawdź oczekujące okno systemowe. Nie oznacza końcowej odmowy. |
| Cisza lub timeout | Zachowaj czas, widoczny etap i stan pakietu po próbie. Nie przypisuj przyczyny bez dodatkowych danych. |

## Kontrola statyczna lokalnego APK

Kod 8365ede9fb97c5b86a22bf6793e05306f425bba1. Analiza na b34f769dbee0fd9461a78cec2ffb73e04b674f4a, bez przebudowy. Windows, Build Tools 35.0.0, JDK 17. Brak adb.exe w PATH, projektowym SDK i domyślnym SDK użytkownika. Nie uruchomiono telefonu ani instalatora.

- Pulpit i archiwum 0.11 mają 2 845 565 B i SHA-256 b88ca735f284b5c19ae687e9d874eb2a37966aa970fa0c0f936b1def9e1dc55a. Nie potwierdzono bajtów na Samsungu.
- aapt i aapt2 potwierdzają run.biegamy.one.lab, kod 11, min 28, target i compile 35. API 33 spełnia minimum. Pojedyncza aktywność Panel, exported, MAIN i LAUNCHER. Brak testOnly, sharedUserId, wymaganych splitów, komponentów provider i deklarowanych wymagań sprzętowych. Debuggable, allowBackup=false. Jedyna deklaracja uprawnienia INTERNET. Konfiguracja sieci dopuszcza zwykły HTTP wyłącznie na 127.0.0.1. Host w tym wariancie otwiera zasoby lokalne. WebView jest osobnym etapem po instalacji.
- apksigner verify --min-sdk-version 33 --max-sdk-version 33 --verbose --print-certs dla 0.1, 0.10 i 0.11. Ten sam pakiet, kody 1, 10, 11, jeden certyfikat debug v2, SHA-256 fa80268e8d156ca0ef57cb0f6fbb0c59ab36727b21b50039dc037d6016784951. Dla 0.11 brak v1/v3/v4, weryfikacja API 33 przeszła. Certyfikat od 19.12.2026 22:59:51 UTC do 11.12.2056 22:59:51 UTC odczytany z APK. Oddzielny debug-public.cer w cache ma 0 bajtów i nie był źródłem wyniku. Nie znamy certyfikatu z telefonu.
- ZIP ma 42 wpisy, 36 deflate i 6 bez kompresji. CRC, lokalne nagłówki i katalog centralny zgodne, bez duplikatów, nakładania i szyfrowania. Blok podpisu od 2838360, katalog od 2842456, EOCD od 2845543. zipalign -c -v 4 przeszedł. resources.arsc bez kompresji, wyrównany, ikona i konfiguracja sieci rozpoznane. 26 sum zasobów zgodnych. Brak .so i lib/, bez wymogu konkretnego ABI.
- dexdump na całym APK zwrócił błąd anonymous mmap w Windows. Po rozpakowaniu trzech DEX do TEMP dexdump -f -h oraz -c przeszły dla każdego. Format 039, odpowiednio 1062, 3 i 5 definicji klas. Panel w classes3.dex. Nagłówki, Adler-32 i skróty DEX zgodne. Brak podstaw, by utożsamiać błąd narzędzia z objawem telefonu.
- Ponowienie kontroli ZIP bez instalacji na tym komputerze z katalogu One: `python -B one/android/sprawdz-zip-011.py "$HOME\Desktop\BiegaMy-One-0.11.apk" one/android/.cache/wersje/0.11-local/assets.sha256`. Test filtra: `node --test one/android-logcat.test.mjs`. Filtr sprawdzony syntetycznie. Nie uzyskano rzeczywistego kodu instalacji.

[ADB](https://developer.android.com/tools/adb) · [opcje klienta](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/user/adb.1.md) · [Logcat](https://developer.android.com/tools/logcat) · [stany instalatora](https://developer.android.com/reference/android/content/pm/PackageInstaller)
