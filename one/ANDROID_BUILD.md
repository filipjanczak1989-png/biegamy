# Android • decyzja i odtwarzanie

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
