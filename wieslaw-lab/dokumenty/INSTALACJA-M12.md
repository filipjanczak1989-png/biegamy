# Instalacja na Samsungu Galaxy M12: dowody, diagnostyka i zalecenia dla bazy 4

Stan na 30.12.2026. Dotyczy paczki `biegamy-bieg-0.2-lab.apk` z bazy 3 (`wydanie/native-run-baza-3`, `d423f1642d0497f6486869c195534f084903d004`, przebieg `52645743749`).

**Przyczyna nie jest ustalona.** Z tego środowiska nie ma dostępu do telefonu, a pobranie samej paczki zablokowała sieć (magazyn załączników GitHuba jest poza listą dozwolonych hostów).
Poniżej jest to, co wynika ze źródeł bazy 3, czego to nie rozstrzyga i jak to rozstrzygnąć w kilka minut.

APK buduje i wydaje Klaudiusz I. Ten moduł nie zmienia Androida ani budowy: zalecenia z punktu 4 są instrukcją dla niego.

## 1. Co wiadomo ze źródeł bazy 3

| Pytanie | Ustalenie | Dowód | Pewność |
|---|---|---|---|
| Wymagany Android | API 28 (Android 9) | `native-run/android/app/build.gradle.kts`: `minSdk = 28`, `targetSdk = 35` | pewne w źródle |
| Architektura | paczka nie powinna zawierać kodu maszynowego, więc architektura procesora nie ma znaczenia | brak `jniLibs`, NDK i zewnętrznych bibliotek; zależności to wyłącznie moduły Kotlina z repozytorium | pewne w źródle, **niesprawdzone w pliku** |
| Podpis | każda budowa podpisuje innym, jednorazowym kluczem | `buduj.mjs` (komentarz przy kontroli), `INSTALACJA.md`, `POLECENIE-ASTRA-LOKALNA.md`: „Każda budowa ma inny klucz” | pewne |
| Schemat podpisu | v2 albo v3 | kontrola statyczna NR-06 wymaga `Verified using v2/v3 scheme: true` i przeszła przy budowie | pewne dla tej budowy |
| Rodzaj budowy | debug (wariant release wyłączony), jeden podpisujący | `build.gradle.kts`, `buduj.mjs` (`assembleDebug`) | pewne |
| Wywołania spoza API 28 | zabezpieczone | `lintDebug` z `abortOnError = true` przechodzi | pośrednie |
| Czy paczka w ogóle się instaluje | tak, na emulatorze Androida 14 x86_64 | `PRZYDZIALY.md`: emulator 28/28 | pewne, ale emulator to nie Samsung |
| Próby na fizycznym telefonie przed zgłoszeniem | żadnych | `PRZYDZIALY.md`: „Fizyczny telefon: brak prób” | pewne |
| Sposób instalacji w instrukcji | tylko `adb install` przez USB | `native-run/INSTALACJA.md` | pewne |

Czego źródła **nie** mówią: jaką wersję Androida ma ten egzemplarz M12, jaką drogą próbowano instalować, co było na ekranie telefonu, co wypisał komputer, czy w telefonie była wcześniejsza paczka o tym identyfikatorze.

## 2. Możliwe przyczyny i dowód, który każdą potwierdza albo wyklucza

Kolejność nie oznacza prawdopodobieństwa. Żadna nie jest potwierdzona.

| Nr | Hipoteza | Zgodna z opisem „trwa i nie kończy się”? | Jak rozstrzygnąć |
|---|---|---|---|
| H1 | Telefon wyświetla pytanie (zgoda na debugowanie, skanowanie aplikacji przez Google Play Protect) i czeka na dotknięcie. `adb install` czeka razem z nim | tak | odblokowany ekran w czasie instalacji, zapisać dosłowną treść okna; narzędzie z punktu 3 zgłosi przerwanie po 3 minutach |
| H2 | Skanowanie aplikacji nie może się skończyć bez internetu | tak | powtórzyć z włączonym Wi-Fi; wiersze `Finsky`/`VerifyApps` w dzienniku systemu |
| H3 | Telefon jest w stanie `unauthorized` albo `offline`, a program na komputerze czeka na urządzenie | tak | `adb get-state` |
| H4 | Instalacja się udała, ale ikony nie ma na ekranie głównym (trafia do szuflady aplikacji) | częściowo | Ustawienia → Aplikacje → „BiegaMy Bieg • Próba”; `adb shell pm path run.biegamy.bieg.lab` |
| H5 | W telefonie jest wcześniejsza paczka `run.biegamy.bieg.lab` z innym podpisem | słabo: Android zwykle odmawia od razu i wyraźnie | narzędzie porównuje odciski; kod `INSTALL_FAILED_UPDATE_INCOMPATIBLE` |
| H6 | Instalowany plik nie jest paczką (załącznik GitHuba to ZIP, w środku jest `.apk`) albo jest niepełny | częściowo | suma SHA-256 z raportu: `a12369a5…a35f53` |
| H7 | Brak miejsca | słabo: błąd jest wyraźny | narzędzie czyta wolne miejsce |
| H8 | Paczka wymaga nowszego Androida albo innej architektury | nie pasuje do źródeł (punkt 1) | narzędzie czyta API i architektury telefonu oraz zawartość paczki |
| H9 | Blokada producenta (na przykład automatyczna blokada instalacji spoza sklepu w nowszych nakładkach Samsunga) | możliwe | zależy od wersji systemu: zapisać wersję Androida i One UI z „Informacje o telefonie” |

## 3. Diagnostyka

`wieslaw-lab/instalacja/diagnoza.mjs`, Node 22, bez zależności i bez Android SDK. Potrzebuje `adb` tylko do części telefonu.

Sam plik i odczyt telefonu, niczego nie instaluje:

```bash
node wieslaw-lab/instalacja/diagnoza.mjs --apk biegamy-bieg-0.2-lab.apk --min-sdk 28 --suma a12369a5c9c7c05601b795c3b50686b702149170d2cf3cf7143fc2a193a35f53
```

Z próbą instalacji (limit 3 minuty, potem wycinek dziennika systemu):

```bash
node wieslaw-lab/instalacja/diagnoza.mjs --apk biegamy-bieg-0.2-lab.apk --min-sdk 28 --instaluj
```

Co sprawdza: czy plik jest paczką, sumę, schematy podpisu i odcisk certyfikatu, architektury kodu maszynowego w paczce, model, wersję Androida, architektury i wolne miejsce telefonu, stan połączenia, obecność wcześniejszej wersji i zgodność jej podpisu, wynik i czas instalacji, kod błędu z objaśnieniem.
Każde ustalenie ma stan `potwierdzone`, `wykluczone` albo `nieznane`. Brak dowodu daje `nieznane`.

Czego nie robi: nie odinstalowuje, nie wypisuje numeru seryjnego ani listy innych aplikacji, nie czyta wymaganego API z paczki (podaje się je parametrem `--min-sdk` albo zostaje `nieznane`).

**Ograniczenie:** narzędzie przeszło 10 testów na paczkach sztucznych. Nie było uruchomione na prawdziwym APK ani z prawdziwym telefonem. Pierwsze uruchomienie na stanowisku jest jego próbą.

Gdy nie ma kabla, wystarczą cztery obserwacje z telefonu: wersja Androida i One UI, dosłowny tekst ostatniego okna instalatora, czy aplikacja jest w Ustawienia → Aplikacje, czy Wi-Fi było włączone.

## 4. Zalecenia dla bazy 4 (dla Klaudiusza I)

### Stały podpis

Dziś każda budowa ma nowy klucz, więc baza 4 nie zainstaluje się na bazie 3 bez odinstalowania i utraty zapisanych treningów. To jest pewne niezależnie od przyczyny obecnego problemu.

- Jeden klucz laboratoryjny, wygenerowany raz poza repozytorium. Repozytorium jest publiczne: klucza i haseł nie wolno do niego dodać.
- Klucz trafia do budowy jako sekret GitHub Actions. Workflow `native-run` jest dziś celowo „bez sekretów” (`permissions: contents: read`), więc to zmiana zasady i **decyzja Dyrektora**: kto tworzy klucz, kto ma kopię, gdzie leży.
- W `app/build.gradle.kts` konfiguracja podpisu czytana ze zmiennych środowiska. Bez zmiennych budowa lokalna zostaje przy kluczu próbnym i mówi o tym w opisie paczki.
- Odcisk certyfikatu zapisany w repozytorium jako stała. Kontrola NR-06 porównuje z nią każdą paczkę zamiast z odciskiem jednorazowym.
- `versionCode` rośnie z każdą bazą (baza 3 ma 2).
- Nowa próba na emulatorze: instalacja poprzedniej bazy, zapis sesji, instalacja nowej przez `adb install -r`, sesja nadal jest.
- Przejście z bazy 3 na bazę 4 wymaga jednorazowego odinstalowania. Od bazy 4 już nie.

Klucz laboratoryjny wpisany do publicznego repozytorium też dałby stały podpis, ale każdy mógłby podpisać nim podmienioną aktualizację. Nie zalecam.

### Instalacja bez USB

Załącznik przebiegu GitHuba wymaga logowania i jest archiwum ZIP, więc na telefonie jest niewygodny.

- Zalecane: plik `.apk` jako załącznik wydania wstępnego na GitHubie, z sumą SHA-256 i odciskiem w opisie. Telefon pobiera go przeglądarką z jednego adresu. Repozytorium jest publiczne, więc paczka też będzie publiczna: **wymaga zgody Dyrektora**.
- Alternatywa bez publikacji: Dyrektor pobiera plik na komputerze i przekazuje na telefon własną drogą (dysk, komunikator).
- Kroki na telefonie do opisania w `native-run/INSTALACJA.md`: zgoda „Instalowanie nieznanych aplikacji” dla przeglądarki albo aplikacji Moje pliki, otwarcie pobranego pliku, możliwe pytanie o skanowanie (wymaga internetu), ikona w szufladzie aplikacji.
- Dokładne nazwy ekranów trzeba spisać z tego M12. Nie mam ich skąd potwierdzić.

### Zgodność z M12

- Zostawić `minSdk = 28`. Zapisać w protokole odbioru wersję Androida i One UI tego egzemplarza.
- Dopisać do kontroli statycznej NR-06 dwa warunki: brak katalogu `lib/` w paczce (albo obecność `arm64-v8a` i `armeabi-v7a`) oraz brak znacznika `testOnly`.
- Emulator w budowie to Android 14 x86_64. Dodanie drugiego obrazu z API 30 sprawdziłoby najstarszy system, jaki M12 mógł dostać fabrycznie. Wersję do potwierdzenia na telefonie.

### Co zmienia Voice Pack i moduł Wiesława

Nic w instalacji: to teksty i moduły JavaScript bez kodu maszynowego, bez nowych uprawnień i bez sieci.
