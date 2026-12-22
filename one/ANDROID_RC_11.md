# Android • odbiór lokalny 0.11 na Samsungu Filipa

**P0 • wydania wstrzymane.** Instalator Samsunga z Androidem 13 ponownie nie zakończył instalacji 0.11. [Diagnostyka przed następną próbą](ANDROID_P0.md) ma pierwszeństwo przed wcześniejszymi instrukcjami.


Status **do próby na telefonie**. To kandydat debug do sprawdzenia instalacji i aktualizacji. Bez Convergence RC1, logowania klubowego, synchronizacji, internetowej bramki FIT i kwalifikacji Bety.

## Plik do skopiowania

Otwórz one/PAKIETY-APK.cmd i wejdź do **0.11-local**. W tym katalogu są app-debug.apk, app-debug.apk.sha256, COMMIT.txt, assets.sha256 i ta instrukcja. Tylko APK przenosisz na telefon. W PowerShell w tym folderze oba wyniki muszą być True.

```powershell
(Get-Item -LiteralPath .\app-debug.apk).Length -eq 2845565
(Get-FileHash -LiteralPath .\app-debug.apk -Algorithm SHA256).Hash -eq 'b88ca735f284b5c19ae687e9d874eb2a37966aa970fa0c0f936b1def9e1dc55a'
```

## Filip • próba bez ADB

1. Zapisz model Samsunga, wersję Androida i One UI, wolne miejsce w pamięci wewnętrznej, godzinę i wersję dotychczasowej aplikacji „BiegaMy One • Próba”. Użyj tego samego profilu telefonu. Nie usuwaj aplikacji ani danych. Jeśli masz nowszą wersję, przerwij próbę.
2. Jeśli masz działające 0.10, zanotuj widoczne wpisy. Przy pustej historii, wyłącznie w profilu próbnym, dodaj testowy posiłek i potwierdź jedno powtórzenie mobilności. Sprawdź stan po ponownym otwarciu przed aktualizacją. Przy pierwszej instalacji oznacz zachowanie starszych danych jako niesprawdzone.
3. Skopiuj APK przez USB do nowego folderu w Pobranych, pod nazwą BiegaMy-011.apk. Poczekaj na zakończenie kopiowania. Skopiuj z telefonu z powrotem do innego pustego katalogu na komputerze i powtórz powyższe kontrole dla tej kopii pod zmienioną nazwą. Różnica sum oznacza przerwanie odbioru przed instalacją.
4. W aplikacji Moje pliki otwórz lokalną kopię jeden raz. Zapisz czas i etap. Sprawdź nazwę oraz czy Android proponuje instalację czy aktualizację. Jeżeli spodziewasz się aktualizacji, a widzisz nową instalację, przerwij i sprawdź profil i identyfikator. Przy blokadzie, konflikcie lub żądaniu usunięcia poprzedniej wersji przerwij. Pozostaw Play Protect i polityki urządzenia bez zmian.
5. Przy oczekiwaniu zanotuj stan po 30 s i 2 min, bez ponawiania. To punkty obserwacji, nie limity instalatora. Zanotuj czy jest jeszcze sprawdzanie pliku, ekran zgody, skan Play Protect, „Instalowanie” czy już „Otwórz”. Użyj Anuluj, jeśli jest dostępne i chcesz przerwać. Sprawdź wersję w Ustawienia → Aplikacje przed następną próbą. Nie zatrzymuj usług systemowych. Pusty ekran po otwarciu jest osobnym problemem startu WebView.
6. Po sukcesie sprawdź **0.11-local** w informacjach aplikacji. Odłącz telefon od komputera. Wyłącz dostęp do sieci na czas testu. Otwórz aplikację bez serwera. Oczekuj „Mój dzień”, Plan, Jedzenie i Historia. Przy aktualizacji porównaj wcześniejsze wpisy, daty i liczniki. Nie wykonuj nowych zapisów, jeśli brakuje wcześniejszych danych.
7. W Historii rozwiń „Sprawdź zapis na telefonie”. Sprawdź wersję i wybierz „Zapisz nowy kod”. Zanotuj osiem znaków. To lokalny znacznik w tej samej bazie IndexedDB, bez danych sportowych. Sam kod nie potwierdza poprawności historii.
8. W Jedzeniu dodaj jeden próbny posiłek, sprawdź zmianę sumy. W Dniu rozpocznij mobilność, potwierdź jedno powtórzenie i poczekaj na aktualizację licznika. Sprawdź pauzę, wznowienie, klawiaturę i systemowy Wstecz. Jeżeli Wstecz zamknie widok, otwórz aplikację ponownie. Nie myl zamknięcia ekranu z zakończeniem treningu.
9. Po potwierdzonym zapisie przejdź do ekranu głównego, wróć, a następnie zatrzymaj wyłącznie aplikację próbną z jej informacji w Ustawieniach. Bez czyszczenia danych. Otwórz ponownie. Porównaj kod **bez naciskania przycisku nowego zapisu**, licznik, historię i posiłek. Powtórz po restarcie telefonu. Wznów trening i sprawdź, czy kolejny krok zwiększa licznik tylko raz. Przy zmianie tygodnia sprawdź poprzedni wpis w Historii według daty polskiej. Nie zmieniaj zegara systemowego.
10. Przy problemie zachowaj dane i poprzednie APK. Nie instaluj starszej wersji na nowszej. Do raportu wystarczą wersje przed i po, etap, czas, wynik kontroli kopii, komunikat instalatora, start offline, zgodność wpisów, zgodność kodu i zachowanie po restarcie. Bez prywatnych notatek i surowych logów.

### Opcjonalna diagnostyka

Tylko przy już autoryzowanym ADB właściciela, na jednym zaufanym telefonie. W przeciwnym razie pomiń. Nie uruchamialiśmy ADB. Użyj odczytów z [ADB.md](ADB.md) z nazwą BiegaMy-011.apk, kodem 11 i ścieżką wybranego folderu. Szukaj kodu instalatora powiązanego z run.biegamy.one.lab i dokładnym czasem próby. Brak kodu nie rozstrzyga przyczyny. Oddziel brak miejsca, niezgodność pakietu, blokadę polityki i błąd pliku od problemu uruchomienia. [Stany instalatora](https://developer.android.com/reference/android/content/pm/PackageInstaller) i [Play Protect](https://support.google.com/googleplay/answer/2812853?hl=pl).

## Dowód inżynieryjny

- Zamrożony kod 8365ede9fb97c5b86a22bf6793e05306f425bba1. Windows, JDK 17, SDK 35, Build Tools 35.0.0. Dwie kompilacje offline, druga z --rerun-tasks, odpowiednio 8 min 45 s i 4 min 29 s. Identyczny SHA-256 APK podany wyżej. Weryfikacja statyczna dotyczy lokalnej kopii, nie instalatora Samsunga.
- run.biegamy.one.lab, Panel, versionCode 11, minSdk 28, target i compile 35. API 33 w zakresie. Jedno uprawnienie INTERNET w manifeście, SERWER=false, lokalne zasoby, bez zgody na kamerę, lokalizację, BLE lub mikrofon. Brak natywnych bibliotek ABI. Podpis debug v2, jeden podpisujący, [apksigner](https://developer.android.com/tools/apksigner) także dla API 33, zgodność z lokalnym 0.10. SHA-256 certyfikatu fa80268e8d156ca0ef57cb0f6fbb0c59ab36727b21b50039dc037d6016784951. Podpis zainstalowanej kopii nieznany.
- zipalign, aapt, aapt2, trzy DEX 039, kontrola ikony i skan znanych wzorców sekretów bez alarmów. 26/26 assets porównano bajtowo z ponownie wygenerowanym pakietem przy czystym Git. assets.sha256 zweryfikowano też po ekstrakcji. Względem 0.10 zmieniło się siedem zasobów — index.html, lokalnie.mjs, odczucia.mjs, panel.mjs, posilki.mjs, styl.css, telefon.mjs.
- 8/8 testów Android. Chrome --telefon na wypakowanych assets obu wersji, jeden profil i wspólny origin. Przerwanie transakcji, mobilność, zmiana tygodnia, historia, posiłki, ocena i odczyt kodu po przeładowaniu przeszły. Brak fizycznej próby instalacji, procesu Androida i działania WebView. Pełna regresja FIT dotyczy wcześniejszego SHA.

## Powtórzenie budowy

Tylko w czystej, oddzielnej kopii zamrożonego SHA z przygotowanymi zależnościami One, obecnym lokalnym cache Gradle, wrapperem, zatwierdzonym SDK, poprzednim debug.keystore i archiwum 0.10. Ustaw zmienne środowiska z ANDROID_BUILD.md, wskaż JAVA_HOME JDK 17. Nie kopiuj klucza do repozytorium i nie twórz innego podpisu dla aktualizacji. Skrypt odmawia nadpisania archiwum 0.11. Jeśli istnieje, do ponownej kontroli użyj SprawdzApk.java dla wyniku kompilacji i porównaj sumę archiwum.

```powershell
$env:ONE_OFFLINE = '1'
node one/android/build.mjs --sprawdz
node --test --test-concurrency=1 one/android*.test.mjs
node one/android/odbior-11.mjs 8365ede9fb97c5b86a22bf6793e05306f425bba1
```

Po wskazaniu RC1 przez Klaudiusza użyj oddzielnego checkoutu tego SHA. Sprawdź różnice w hoście, dostawcach danych, punktach wejścia i pakowaniu. Nie włączaj produkcyjnego backendu. Najpierw porównaj zasoby i testy zgodności offline. W razie zgodności zbuduj odrębny debug z wyższym kodem i zweryfikuj podpis względem 0.11. Wymagany osobny test telefonu. Nie zmieniaj aktywnej gałęzi Convergence.
