# Instalacja 0.6-local • Samsung z Androidem 13

[P0 • diagnostyka USB](ANDROID_P0.md). Platform-Tools 37.0.3 już dostępne lokalnie. Oczekujemy raportu z telefonu.


**P0 • wydania wstrzymane.** Instalator Samsunga z Androidem 13 ponownie nie zakończył instalacji 0.11. [Diagnostyka przed następną próbą](ANDROID_P0.md) ma pierwszeństwo przed wcześniejszymi instrukcjami.


Próba właściciela wcześniejszego APK zatrzymała się na rozpoznaniu nazwy. Brakuje statusu instalatora i potwierdzenia wersji pliku na telefonie. WebView jest potrzebny po instalacji. Nie wyjaśnia samego oczekiwania w instalatorze. APK 0.4 sprawdza dostępność dostawcy przed tworzeniem WebView i zachowuje komunikat HTML przy braku uruchomienia modułów. Nie potwierdzono zachowania na fizycznym telefonie.

## Bez ADB

W folderze 0.6-local w PowerShell sprawdź plik przed transferem.

```powershell
$plik = Get-Item -LiteralPath .\app-debug.apk
$plik.Length
$oczekiwana = (Get-Content .\app-debug.apk.sha256 -Raw).Split(' ')[0]
(Get-FileHash $plik -Algorithm SHA256).Hash -eq $oczekiwana
```

Wymagany wynik True. Przenieś kopię pod jednoznaczną nazwą BiegaMy-06.apk. Odczytaj ją z telefonu z powrotem do nowego folderu i porównaj sumę z oryginałem. Osobno potwierdź wolne miejsce w telefonie. Wykonaj jedną próbę według [instrukcji](TELEFON.md), podstawiając nową wersję i rozmiar. Nie kasuj danych. Nie obniżaj wersji. Nie wyłączaj zabezpieczeń. Przerwij przy komunikacie o konflikcie czy blokadzie.

## Opcjonalny odczyt przez właściciela

Wyłącznie jeśli już dysponujesz autoryzowanym ADB i zaufanym połączeniem z jednym własnym urządzeniem. W przeciwnym razie pomiń tę część. Nie instalujemy narzędzi ani nie zmieniamy konfiguracji USB. Żadne z tych poleceń nie jest wykonywane przez One.

```powershell
adb get-state
adb shell getprop ro.build.version.sdk
adb shell df -h /data
adb shell pm path run.biegamy.one.lab
adb shell dumpsys package run.biegamy.one.lab | Select-String 'versionCode=|versionName=|targetSdk=|minSdk='
adb shell dumpsys webviewupdate | Select-String 'Current WebView package|WebView package dirty'
```

Przy braku stanu device przerwij. Dla Androida 13 oczekiwane API 33. Brak ścieżki pakietu wymaga potwierdzenia w ustawieniach bieżącego profilu. Po instalacji oczekiwane versionCode 6, minSdk 28 i targetSdk 35. Jeśli plik leży dokładnie w Download, opcjonalnie porównaj jego sumę.

```powershell
adb shell sha256sum /sdcard/Download/BiegaMy-06.apk
```

Jeżeli po próbie przez Moje pliki instalator nadal czeka, odczytaj tylko nazwy kodów wyniku z bieżącego bufora. Nie publikuj surowego dziennika. Brak wpisu nie jest potwierdzeniem sukcesu.

```powershell
adb logcat -d -t 500 | Select-String 'run\.biegamy\.one\.lab' | ForEach-Object {
  [regex]::Matches($_.Line,'INSTALL_(FAILED|PARSE_FAILED)_[A-Z0-9_]+') | ForEach-Object { $_.Value }
} | Sort-Object -Unique
```

UPDATE_INCOMPATIBLE wymaga sprawdzenia podpisu poprzedniej instalacji. VERSION_DOWNGRADE oznacza próbę cofnięcia. INSUFFICIENT_STORAGE wskazuje na pamięć. Dla błędu parsowania ponów kontrolę kopii. W przypadku blokady zapisz sam kod i etap, nie próbuj jej obchodzić. Potwierdzenie zgodności lokalnych podpisów nie rozstrzyga, co zainstalowano wcześniej na telefonie.

Źródła do weryfikacji procedury [ADB](https://developer.android.com/tools/adb), [stany instalacji](https://developer.android.com/reference/android/content/pm/PackageInstaller), [dostawca WebView](https://developer.android.com/reference/android/webkit/WebView#getCurrentWebViewPackage()).

Do próby Alpha XII użyj 0.7-local, versionCode 7, 2 837 825 B, SHA-256 d54766ea67f6b0aee7713eb376314c637c54ab5961b1458b67756cd58c8e71fe. Poprzednie numery i rozmiary dotyczą wcześniejszych prób.
