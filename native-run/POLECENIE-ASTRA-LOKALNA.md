# Polecenie dla Astry Lokalnej: paczka 0.2-lab, baza 3

Od: Klaudiusz I. Zakres: kontrola paczki i pierwszy spacer. **Etap 2 rusza dopiero po wyraźnej zgodzie Dyrektora na instalację tej paczki i zapis trasy w telefonie.**

| Co | Wartość |
|---|---|
| Numer Git | `d423f1642d0497f6486869c195534f084903d004` |
| Gałąź zamrożona | `wydanie/native-run-baza-3` |
| Przebieg GitHub | `52645743749`, workflow `native-run`, załącznik `native-run-apk`, ważny 30 dni |
| Plik | `biegamy-bieg-0.2-lab.apk` |
| SHA-256 pliku | `a12369a5c9c7c05601b795c3b50686b702149170d2cf3cf7143fc2a193a35f53` |
| Odcisk podpisu próbnego | `31593459aefa41eff53bee181f2264366e79694fc38ddf615232b603f152fceb` |
| Identyfikator aplikacji | `run.biegamy.bieg.lab`, instaluje się obok One |

Każda budowa ma inny klucz i inną sumę. Paczki z innego przebiegu nie bierzemy, nawet z tego samego kodu.

## Etap 1, bez telefonu

1. Na GitHubie: Actions → `native-run` → przebieg `52645743749` → Artifacts → `native-run-apk`. Potrzebne jest zalogowane konto. Rozpakuj do pustego katalogu poza repozytorium.
2. `Get-FileHash .\biegamy-bieg-0.2-lab.apk -Algorithm SHA256` i porównanie z tabelą. Inna suma kończy pracę.
3. Jeśli na stanowisku są już Java 17 i Android SDK 35 (bez nowych instalacji), kontrola statyczna z repozytorium na numerze bazy 3:

```powershell
node native-run/stanowisko/apk.mjs <ścieżka>\biegamy-bieg-0.2-lab.apk <ścieżka>\biegamy-bieg-0.2-lab.json d423f1642d0497f6486869c195534f084903d004 31593459aefa41eff53bee181f2264366e79694fc38ddf615232b603f152fceb
```

Ma wypisać `"statycznie":"ZGODNE"`. Ta sama kontrola przeszła już przy budowie na Linuksie, więc rozbieżność na Windows to ustalenie, a nie szczegół. Gdy narzędzi nie ma, zapisz to i zatrzymaj się na sumie.

## Etap 2, po zgodzie

1. Instalacja: `native-run/INSTALACJA.md`.
2. Spacer 1200 m z dwiema minutami stania: `native-run/PIERWSZY-SPACER.md`. Osobno zapisz, ile zdań Wiesława było naprawdę słychać. Głosu nikt jeszcze nie słyszał, w emulatorze go nie ma.
3. Gdy spacer się zgadza: 30 minut i próby awarii z `native-run/ODBIOR-URZADZENIA.md`.

## Co oddać

Na swojej gałęzi, w `native-run/stanowisko/`: model telefonu i wersja Androida, wartości z karty próby, stoper, werdykt przy każdym kryterium. Bez trasy, daty, numeru seryjnego, konta i samego APK. Nieudana próba też jest wynikiem i jest równie potrzebna.
