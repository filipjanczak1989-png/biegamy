# BiegaMy One • próba na telefonie bez serwera

**Tylko do testu właściciela.** Pakiet z 0f2ab10e ma nazwę BiegaMy One • Próba, identyfikator `run.biegamy.one.lab` i wersję 0.1-local. Wymaga Androida 9 lub nowszego i aktualnego Android System WebView. Zawiera jeden profil próbny, tygodniowy plan i ręczną mobilność. Korzystaj z jednego telefonu i jednego profilu systemowego. Nie wpisuj danych osobowych.

## Przygotowanie i instalacja

1. Na komputerze znajdź folder `one\android\.cache` w kopii integracyjnej. Pliki `BiegaMy-One-0f2ab10e-debug.apk` i `BiegaMy-One-0f2ab10e-debug.apk.sha256` są lokalne. Nie pobieraj zamienników z internetu. W folderze z nimi otwórz PowerShell i sprawdź sumę.

   ```powershell
   $apk = 'BiegaMy-One-0f2ab10e-debug.apk'
   $wzorzec = (Get-Content -LiteralPath "$apk.sha256" -Raw).Split(' ')[0]
   if ((Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash -ne $wzorzec) { throw 'Nie instaluj' }
   Write-Output 'Suma zgodna'
   ```

   Brak pliku, błąd lub niezgodność oznacza przerwanie próby. Suma wykrywa zmianę względem zachowanej kopii. Weryfikacja podpisu jest opisana w [instrukcji budowy](ANDROID_BUILD.md).
2. Użyj własnego telefonu testowego. Połącz go przewodem USB w trybie przesyłania plików. Skopiuj tylko APK do Pobranych. Odłącz przewód. Nie włączaj debugowania USB. Serwer One na komputerze ma pozostać wyłączony.
3. W aplikacji Pliki otwórz APK. Jeśli system tego wymaga i polityka telefonu na to pozwala, udziel na czas tej instalacji uprawnienia do instalacji z tego źródła tylko aplikacji Pliki. Po instalacji cofnij to uprawnienie w ustawieniach specjalnego dostępu aplikacji. Nie wyłączaj Play Protect i nie obchodź blokad systemowych. Zobacz [zalecenia Google](https://support.google.com/android/answer/9457058?hl=pl).
4. Jeśli widzisz konflikt podpisu, żądanie odinstalowania dotychczasowej aplikacji, nieoczekiwaną aktualizację albo ostrzeżenie bezpieczeństwa, przerwij próbę. Nie usuwaj istniejących danych. Po poprawnej instalacji wybierz Gotowe. Nie otwieraj jeszcze programu.

## Karta odbioru • do wykonania na telefonie

Włącz tryb samolotowy, wyłącz Wi-Fi i pozostaw komputer odłączony. Wykonaj test w jednym tygodniu według czasu polskiego. Przy każdej próbie zanotuj wersję Androida, WebView, numer kroku, oczekiwaną i widoczną wartość. Nie zapisuj danych osobowych ani identyfikatorów telefonu. Okno jest chronione przed zrzutami ekranu.

| Próba | Czynność | Warunek zaliczenia |
|---|---|---|
| 1. Pierwsze otwarcie | Otwórz BiegaMy One • Próba. | Widać „Plan próbny · bez sieci”, „Mój tydzień” i „Ćwicz · Wt · 0/16”. Brak logowania i pytań o kamerę lub lokalizację. Jeżeli jest poprzedni postęp, nie resetuj go. Odnotuj stan i kontynuuj od niego. |
| 2. Zapis | Wybierz wtorkową mobilność. Po pokazie potwierdź jedno próbne powtórzenie i poczekaj na 1/8. Naciśnij Pauza, potem Wznów i Zakończ. | Na liście „Wznów · Wt · 1/16”. Pauza nie dodaje powtórzeń. |
| 3. Zatrzymanie procesu | W ustawieniach telefonu otwórz Aplikacje, wybierz wyłącznie BiegaMy One • Próba i wymuś zatrzymanie. Otwórz aplikację ponownie. | Bez serwera widzisz 1/16. Po wznowieniu licznik pierwszej serii pokazuje 1/8. |
| 4. Przerwa | Potwierdź pozostałe siedem kroków po jednym. Po rozpoczęciu przerwy wróć do tygodnia, obróć ekran i otwórz sesję. | 8/16. Po przerwie i pokazie druga seria rozpoczyna się od 0/8. Czas pokazu lub przerwy może zacząć się od początku. |
| 5. Restart telefonu | Po pierwszym potwierdzeniu drugiej serii wróć do tygodnia. Uruchom telefon ponownie. Sprawdź, czy sieć nadal jest wyłączona. | 9/16 i po wznowieniu 1/8 w drugiej serii. |
| 6. Ukończenie | Potwierdź pozostałe siedem kroków, wróć do tygodnia i otwórz ponownie po zamknięciu. | „Podsumowanie · Wt · 16/16”, brak możliwości dopisania siedemnastego kroku. W tym APK tekst o widoczności dla trenera jest mylący. Nie ma wysyłki do klubu. |
| 7. Odzyskanie po przerwaniu | W kolejnym tygodniu po potwierdzeniu jednego kroku zamknij aplikację podczas następnego zapisu. Wróć do planu. | Widać ostatni zatwierdzony stan 1/16 albo 2/16, zależnie od momentu zatwierdzenia transakcji. Nigdy 0/16 lub 3/16. Najpierw sprawdź licznik, nie ponawiaj w ciemno. |

**Granice odzyskiwania.** Stan jest przechowywany lokalnie w IndexedDB dla danego tygodnia. Po zmianie tygodnia nowy licznik zaczyna się od zera. Ten APK nie ma importu kopii, odtwarzania z chmury ani ekranu dawnych tygodni. Nie czyść pamięci aplikacji i nie odinstalowuj jej w ramach testu. W razie błędu wybierz „Sprawdź zapis” lub „Odśwież”. Jeżeli stan jest niezgodny, przerwij i zapisz numer kroku. Po próbie przywróć poprzednie ustawienia sieci.

Uwaga o wersjach. W źródłach po d4f01327 zmieniono komunikat podsumowania lokalnego na „Wynik zapisano tylko na tym urządzeniu”. Zachowany APK z 0f2ab10e pozostał bez zmian i nadal ma wcześniejszą treść.
