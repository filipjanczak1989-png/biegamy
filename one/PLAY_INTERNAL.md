# BiegaMy One • RC1 w testach wewnętrznych Google Play

Dyrektywa NEW YEAR • wstrzymanie do wspólnego RC2 i osobnej zgody. Nie używać nazwy RC1 jako wydania wspólnego. Po zamrożeniu RC2 ponownie zweryfikować generator, zakres offline, etykiety, manifest, sumy zasobów oraz akceptację nowego ID. [Stan bramki](ONE_FINAL_GATE.md).


Stan 22.12.2026. Przygotowanie techniczne, wydania wstrzymane. [Diagnoza Samsunga](SAMSUNG_WERYFIKACJA.md). Test wewnętrzny nadal podlega zasadom Google. Ostrzeżenie wymaga oceny przed dystrybucją. Nie zmieniaj identyfikatora w reakcji na odmowę i nie próbuj kolejnych pakietów w celu ominięcia ochrony.

## Pierwszy odbiór i aktualizacje Filipa

Po zatwierdzeniu oraz udostępnieniu pierwszego wydania administrator przekazuje prywatnie adres dołączenia skopiowany z konsoli. Na telefonie wybierz w Sklepie Play konto z listy testerów. Otwórz link na tym samym koncie, dołącz do testu, przejdź do sklepu i wybierz **Zainstaluj**. Pierwsze udostępnienie może potrwać kilka godzin. Nie wymagamy ADB, ręcznego pobierania APK ani zmian ochrony. Przy ostrzeżeniu zatrzymaj próbę, zapisz godzinę, dokładny tekst i nazwę pakietu, usuń z obrazu dane osobowe.

Zachowaj link do karty aplikacji. Kolejne wydania pobierzesz przyciskiem **Aktualizuj**. Opcjonalnie na karcie aplikacji w menu ⋮ włącz [automatyczne aktualizacje](https://support.google.com/googleplay/answer/113412?hl=pl). Sklep ustala czas dostawy. Pierwsze dołączenie wymaga kilku czynności. Bez aktywnej ścieżki nie ma działającego zaproszenia.

## Granice i decyzje przed startem

1. Zweryfikuj konto deweloperskie organizacji i uprawnienia do testów. Właściciel zatwierdza nazwę, odrębną pozycję w konsoli i proponowane **run.biegamy.one.internal** po sprawdzeniu dostępności. [Nazwa pakietu jest trwała](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en). Nie otwieraj istniejącego rekordu BiegaMy.run do edycji. Odrębny pakiet izoluje dane testowe. Nie aktualizuje lokalnego run.biegamy.one.lab, nie przenosi jego danych, nie wymaga usuwania żadnej aplikacji. namespace Kotlin pozostaje bez zmian dla Panel i BuildConfig. Testy osobnego ID nie potwierdzą przyszłej aktualizacji produkcji.
2. Dla nowego wydania telefonicznego od 31.08.2026 [Google wymaga target API 36 lub nowszego](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-UM). To wymóg przesłania do Play. Nie wyjaśnia lokalnego −22. RC używa compile/target 36, min 28, [AGP 8.9.2](https://developer.android.com/build/releases/about-agp), JDK 17 i Build Tools 35.0.0. Brak Android SDK Platform 36. Dopiero po osobnej zgodzie przygotować oficjalne platforms;android-36 w izolowanym SDK. Przy brakach pamięci podręcznej zatrzymać proces i uzgodnić zależności. Nie pobierać automatycznie.
3. [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en) wyłącznie dla nowej aplikacji po zgodzie. Oddzielny klucz podpisu aplikacji zarządzany przez Google oraz niezależny klucz przesyłania testów w sejfie właściciela. Nie pożyczaj kluczy BiegaMy.run ani debug. Zapisz osobno odciski SHA-256 obu certyfikatów i procedurę odzyskania. Ten dokument nie generuje kluczy.
4. Sprawdź polityki, deklaracje konta i zawartości aplikacji, prywatność, licencje i zgodność WebView przed przesłaniem. Wyjątek [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) dotyczy aplikacji wyłącznie na ścieżce wewnętrznej. Przygotuj [deklarację funkcji zdrowotnych i fitness](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en) przed szerszym testem. [Wymóg zamkniętego testu dla nowych kont osobistych](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) dotyczy dostępu do produkcji. Nie zakładaj zgody Google na podstawie testu wewnętrznego.

## Przygotowanie w PowerShell

Katalog główny czystej kopii One, wcześniej przygotowane zależności lokalne według ANDROID_BUILD.md. Poniższe SHA i numery są przykładem dla pustego kanału. Zastąp SHA sprawdzonym kodem RC1 po jego akceptacji. Wpisz najwyższy versionCode użyty dla tego ID we wszystkich ścieżkach i przesłanych paczkach. Zero wyłącznie przy pierwszym przesłaniu. Generator ufa tej wartości. Nie łączy się z konsolą.

```powershell
$ErrorActionPreference='Stop'
$sha='7c11b52e71394790bdf1aa056a1e99ca6735127d'
$ostatni=0
$nr=$ostatni+1
$cache=Join-Path $PWD 'one/android/.cache'
$env:JAVA_HOME=Join-Path $cache 'java/jdk-17.0.21.1+2'
$env:ANDROID_HOME=Join-Path $cache 'sdk'
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:GRADLE_USER_HOME=Join-Path $cache 'gradle'
$env:ANDROID_USER_HOME=Join-Path $cache 'play-user'
node --test --test-concurrency=1 one/android*.test.mjs
if($LASTEXITCODE){throw 'Testy Android'}
node one/android/play-internal.mjs --sprawdz
if($LASTEXITCODE){throw 'Brak wymaganej platformy lub niespójny projekt'}
$wynik=@(node one/android/play-internal.mjs --przygotuj $sha $nr $ostatni)
if($LASTEXITCODE){throw 'Przygotowanie przerwane'}
$dir=$wynik[1]
if((Get-Content -LiteralPath "$dir/COMMIT.txt") -ne $sha){throw 'Niezgodny commit'}
$dir
```

Skontroluj wygenerowane app/build.gradle.kts, manifest, zasoby, assets.sha256 i kod hosta. Oczekujemy RC1.<nr>, SERWER=false, wyłączonego debug, allowBackup=false, tylko INTERNET i odrębnego applicationId. Jest to zakres istniejącego hosta offline One. Włączenie Convergence wymaga odrębnego przeglądu. Konfiguracja odmawia pracy po zmianie oczekiwanych fragmentów Gradle. Nie omijaj kontroli.

## Budowanie i podpis dopiero po odblokowaniu wydań

Sprawdź lokalną obecność Gradle 8.11.1 w cache wrappera przed startem. Sam parametr offline nie blokuje pobierania przez wrapper. Buduj w środowisku bez dostępu do sieci. Zatrzymaj się przy każdej niezgodności.

```powershell
Push-Location -LiteralPath $dir
try {
  & "$env:JAVA_HOME/bin/java.exe" -classpath gradle/wrapper/gradle-wrapper.jar org.gradle.wrapper.GradleWrapperMain --offline --no-daemon :app:bundleRelease
  if($LASTEXITCODE){throw 'Budowanie przerwane'}
} finally { Pop-Location }
$unsigned=(Resolve-Path "$dir/app/build/outputs/bundle/release/app-release.aab").Path
$signed="$dir/One-RC1-$nr.aab"
if(Test-Path -LiteralPath $signed){throw 'Zachowaj poprzedni pakiet'}
$magazyn=Read-Host 'Ścieżka zatwierdzonego magazynu upload TEST poza repozytorium'
$aliasTestu=Read-Host 'Alias upload TEST'
& "$env:JAVA_HOME/bin/jarsigner.exe" -keystore $magazyn -signedjar $signed $unsigned $aliasTestu
if($LASTEXITCODE){throw 'Brak podpisu'}
& "$env:JAVA_HOME/bin/jarsigner.exe" -verify -verbose -certs $signed
if($LASTEXITCODE){throw 'Weryfikacja podpisu'}
& "$env:JAVA_HOME/bin/keytool.exe" -printcert -jarfile $signed
if($LASTEXITCODE){throw 'Weryfikacja certyfikatu'}
Get-FileHash -Algorithm SHA256 -LiteralPath $signed
```

[Podpis AAB przez jarsigner](https://developer.android.com/build/building-cmdline). Hasła wpisuje tylko właściciel w interaktywnym monicie JDK. Przed przesłaniem wymagaj potwierdzenia jar verified, braku niepodpisanych treści, wyjaśnienia wszystkich ostrzeżeń i zgodności jedynego podpisującego z odciskiem upload TEST. Sam kod wyjścia nie wystarcza. Zachowaj sumę AAB, SHA kodu, numer, rozmiar i sumy zasobów bez danych poufnych.

```powershell
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($signed)
$hash=[Security.Cryptography.SHA256]::Create()
try {
  $lista=@(Get-Content -LiteralPath "$dir/assets.sha256")
  $wpisy=@($zip.Entries | Where-Object { $_.FullName -clike 'base/assets/*' -and $_.Name })
  if(!$lista.Count -or $lista.Count -ne $wpisy.Count){throw 'Liczba zasobów'}
  foreach($linia in $lista){
    $suma,$nazwa=$linia -split '  ',2
    $wpis=@($wpisy | Where-Object { $_.FullName -ceq $nazwa })
    if($wpis.Count -ne 1){throw $nazwa}
    $strumien=$wpis[0].Open()
    try { $hex=[BitConverter]::ToString($hash.ComputeHash($strumien)).Replace('-','').ToLowerInvariant() }
    finally { $strumien.Dispose() }
    if($hex -cne $suma){throw $nazwa}
  }
} finally { $zip.Dispose(); $hash.Dispose() }
```

Przed dopuszczeniem wymagaj niezależnej kontroli manifestu końcowego i struktury AAB przez zatwierdzony [bundletool](https://developer.android.com/tools/bundletool) (validate i dump manifest dla modułu base). Jeśli niedostępny, pozostaw kontrolę otwartą. Porównaj z powyższymi parametrami i sprawdź brak dodatkowych modułów, bibliotek natywnych lub plików prywatnych. Sprawdź działanie przy target 36, w tym wcięcia ekranu, Wstecz, klawiaturę i dostępność na API 33.

## Oddzielna zgoda na wysłanie i udostępnienie

W [Testach wewnętrznych](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en) wybierz nową aplikację, sprawdź ID i utwórz listę z samym kontem Google Filipa (limit 100). Bez publicznego linku, Internal App Sharing lub automatycznej promocji. Po zgodzie na przesłanie dodaj podpisany AAB do wersji roboczej wyłącznie tej ścieżki. Zweryfikuj komunikaty, podpis Google, urządzenia, wersję, listę testerów i opis ograniczeń. Każda blokada wstrzymuje wydanie. Dopiero po zgodzie na dystrybucję uruchom test wewnętrzny i przekaż adres dołączenia z konsoli.

Na Samsungu z aktywnym Play Protect potwierdź instalację ze sklepu, ikonę RC, pierwsze uruchomienie, zapis syntetycznego treningu offline i odczyt po restarcie. Po kolejnej zatwierdzonej wersji sprawdź aktualizację w miejscu, zachowanie danych i osobne działanie BiegaMy.run. Przy awarii zatrzymaj dystrybucję. Wznowienie przez sprawdzoną poprawkę z wyższym kodem i zgodnym formatem danych. Bez odinstalowania i resetowania danych.
