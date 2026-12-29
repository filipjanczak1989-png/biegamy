# Instalacja i wycofanie aplikacji próbnej

Aplikacja nazywa się „BiegaMy Bieg • Próba”, identyfikator `run.biegamy.bieg.lab`. Instaluje się obok BiegaMy One i niczego w niej nie zmienia. Nie ma dostępu do internetu, mikrofonu ani lokalizacji w tle. To wersja testowa z podpisem deweloperskim, nie do codziennego biegania.

Instalacja na telefonie wymaga zgody Dyrektora. Robi to Astra Lokalna albo właściciel telefonu.

## Skąd wziąć plik

Każdy przebieg `native-run` na GitHubie ma załącznik `native-run-apk` ważny 14 dni. W logu kroku „Budowa” stoi suma SHA-256. Porównaj ją z pobranym plikiem:

```powershell
Get-FileHash .\biegamy-bieg-0.1-lab.apk -Algorithm SHA256
```

Każda budowa podpisuje plik innym kluczem próbnym. Nowsza wersja nie zainstaluje się na starszej: najpierw odinstaluj poprzednią, a to usuwa zapisane w niej treningi.

Budowa u siebie: Java 17, Android SDK 35 z Build Tools 35.0.0, potem `node native-run/android/buduj.mjs`. Samo sprawdzenie, czy jest czym budować: `node native-run/android/buduj.mjs --sprawdz`.

## Instalacja

1. W telefonie włącz opcje programisty i debugowanie USB. Podłącz telefon i zaakceptuj pytanie o komputer.
2. `adb install biegamy-bieg-0.1-lab.apk`
3. Otwórz aplikację, wybierz „Rozpocznij spacer”, przeczytaj pytanie i dotknij „Rozpocznij”.
4. Zezwól na **dokładną** lokalizację podczas używania aplikacji i na powiadomienia.

## Wycofanie

1. Zakończ trwający pomiar w aplikacji albo w powiadomieniu.
2. `adb uninstall run.biegamy.bieg.lab` albo zwykłe odinstalowanie w telefonie. Znika aplikacja i wszystkie zapisane w niej trasy.
3. Wyłącz debugowanie USB.

BiegaMy One, jego konto i dane zostają bez zmian, bo aplikacja próbna nie ma z nimi połączenia.

## Wydobycie zapisu do badania

Tylko za zgodą osoby, która biegła, bo dziennik zawiera trasę.

```bash
adb exec-out run-as run.biegamy.bieg.lab ls files/sesje
adb exec-out run-as run.biegamy.bieg.lab cat files/sesje/<numer>.dziennik > sesja.dziennik
java -cp "native-run/android/odtworz/build/install/odtworz/lib/*" OdtworzKt < sesja.dziennik
```

Pliku z trasą nie wolno dodać do repozytorium, które jest publiczne.
