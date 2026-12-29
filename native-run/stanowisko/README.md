# NR-06 • BiegaMy Native Run — laboratorium

Baza 1 • 120ad29b9c47fd25321615bd99beb8a53b7baf93 • kontrakt native-run-v1. Tylko stanowisko. Instalacja zablokowana do odrębnej nominacji, niezależnej kontroli i decyzji właściciela. Nominacja webowego One 1.4.0 nie obejmuje APK.

## Stanowisko integratora

Operator przygotowuje poza kontrolą wersji katalogi wejscie, wyniki, praca, gradle i android. Nie kopiować prywatnych kluczy ani profili. Nie commitować APK, szczegółowych logów, numerów seryjnych, tras ani dzienników. Do odtworzenia wystarczy odtworzyć te katalogi i wskazać JDK 17 i Android SDK 35 wyłącznie w procesie zadania. Nie uruchamiać instalatora ze starszego One.

1. Klaudiusz przekazuje przez uzgodniony kanał pełny SHA zamrożonej bazy, źródło artefaktu i referencję do przebiegu budowy. Astra III przekazuje APK i manifest JSON z polami sha, sha256 (pełne małe litery hex), pakiet (applicationId laboratorium), kod (liczbowy versionCode), wersja (versionName), kontrakt równy native-run-v1, etap równy A. Odcisk SHA-256 certyfikatu uzyskać niezależnie od paczki. Sprawdzić przypisanie artefaktu do przebiegu i rewizji. Sama zgodność sumy, obecność pliku w Git lub prawidłowy podpis tego nie dowodzą.
2. Ustawić JAVA_HOME na projektowy JDK, ANDROID_HOME na projektowy sdk w procesie Centrum. Poniższe polecenia są dla technika. Użytkownik nie korzysta z konsoli.

```
node --test --test-concurrency=1 native-run/kontrakt/kontrakt.test.mjs native-run/stanowisko/apk.test.mjs native-run/stanowisko/pomiar.test.mjs
node native-run/stanowisko/apk.mjs <plik.apk> <manifest.json> <SHA-z-nominacji> <odcisk-zaufanego-podpisujacego>
node native-run/stanowisko/pomiar.mjs
node native-run/stanowisko/pomiar.mjs <karta.json>
```

3. APK kontroluje się lokalnie i bez uruchamiania. Brak zgodności, nieznane uprawnienia, brak oczekiwanej usługi, inny podpis lub nieznany format aapt zatrzymuje próbę do przeglądu. Konserwatywny parser tekstowy Build Tools 35 może wymagać dostosowania po dostawie, np. przy dodatkowym uprawnieniu biblioteki. Nie jest audytem kodu. Sprawdzić też ręcznie manifest, eksportowane komponenty, poziom API, kopie, zachowanie po śmierci procesu, zgodność dziennika i brak danych osobowych w logach. Kod 0 narzędzia potwierdza jedynie zakres kontroli statycznej. Przed instalacją ponownie sprawdzić sumę i decyzję. W etapie B potrzebna będzie osobna kwalifikacja dostępu do sieci.
4. Pierwsze wywołanie pomiar.mjs bez parametrów daje pustą kartę. Wypełnia ją operator na podstawie obserwacji. Czas w ms, dystans w metrach, bateria w procentach. Brak próby pozostaje null. Nie wstawiać trasy, dat, identyfikatorów ani opisów. Drugie wywołanie z plikiem oblicza odchylenia i wykrywa powtórny wpis. Nie wydaje werdyktu Janusza. Wynik pozostaje lokalny do przeglądu.

## Propozycja dla istniejącego Centrum

Zaawansowane → BiegaMy Native Run — laboratorium. Kolejno „Sprawdź paczkę”, „Sprawdź urządzenie”, „Zainstaluj po potwierdzeniu”, „Rozpocznij próbę”, „Stan usługi”, „Pomiary”, „Eksport liczników”, „Aktualizacja próbna”, „Wycofaj”. Pierwsza kontrola może działać bez telefonu. Pozostałe pozostają zablokowane do otrzymania właściwego kontraktu i zgód. Nie uruchamiać GPS przy otwarciu panelu. Brak aktualnego potwierdzenia oznaczać jako nieznany. Nie zmieniać głównego przycisku One.

Wycofanie NR-06 na komputerze polega na odłączeniu narzędzi stanowiska od procesu. Zmiany tylko w native-run/stanowisko. Zachować dane i dowody. Brak nowych usług systemowych.

ASTRA LOKALNA • REAL DEVICE LAB • NR-06
