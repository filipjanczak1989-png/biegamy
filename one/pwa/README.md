# BiegaMy One Demo • PWA

Osobny skrót **Czesław Live** ma [własną instrukcję i macierz kompatybilności](CZESLAW_LIVE.md).

## Dla Filipa

Na tym komputerze otwórz **BiegaMy One Demo** na pulpicie. Skrót uruchamia lokalną aplikację bez terminala. Jeśli Chrome zaproponuje instalację, wybierz **Zainstaluj** i potwierdź. Po komunikacie **Dostępna offline** możesz zamknąć okno. Skrót na pulpicie uruchamia ponownie serwer, ikona zainstalowanej PWA otwiera też zapis offline.

Na Samsungu pierwsze otwarcie wymaga zatwierdzonego adresu testowego HTTPS. Otwórz go w Chrome, wybierz **Zainstaluj** lub **⋮ → Dodaj do ekranu głównego → Zainstaluj**. Po potwierdzeniu otwórz ikonę. Adres 127.0.0.1 z komputera nie zadziała na telefonie. Nie ma jeszcze opublikowanego adresu ani odbioru na Samsungu.

To lokalny profil próbny. Dostępne są dzień, plan, mobilność z Czesławem, posiłki i historia. Nie ma synchronizacji urządzeń ani kont RC2. Używaj danych testowych. Przeglądarka, jej profil i adres określają miejsce zapisu. Nie czyść danych witryny. Przeglądarka może usunąć dane przy braku miejsca. Nie ma kopii serwerowej.

Wybierz **Historia → Sprawdź zapis na telefonie → Zapisz nowy kod**. Zanotuj kod. Po przejściu offline potwierdź powtórzenie i zakończ ćwiczenie z zachowaniem postępu. Po ponownym otwarciu sprawdź licznik i poprzedni kod bez generowania nowego. Wybierz **Opcje → Sprawdź aktualizacje**. Gdy pojawi się informacja o nowej wersji, zakończ ćwiczenie, zamknij wszystkie okna i karty One, następnie otwórz ponownie. Zweryfikuj dane.

## Odbiór techniczny

Kod adf3915aa0036f853f01f49a1f7d789dcce39aab, pakiet 0fead5ff1896ef32, Windows i Node 24.12.0. Komendy tylko dla zespołu. Z katalogu głównego po przygotowaniu przypiętych źródeł Next według instrukcji One, dla nowego katalogu docelowego

    node one/przygotuj.mjs
    node one/pwa/wydaj.mjs one/.odbior/pwa-adf3915a
    node --test --test-concurrency=1 one/mobilny.test.mjs one/android-pakiet.test.mjs one/port.test.mjs one/pwa/pwa.test.mjs
    node one/pwa/chrome.mjs

Windows korzysta z istniejących WScript, Node w Program Files i Chrome lub Edge. Nie instalujemy zależności. Otwórz BiegaMy One.vbs z wydzielonej kopii. Opcjonalny skrot.ps1 tworzy nowy skrót tam, gdzie zezwala na to polityka Windows. Na komputerze odbiorowym użyto bezpośrednio Windows Script Host COM bez zmiany polityki PowerShell. Port wybiera system, a plik %LOCALAPPDATA%/BiegaMy-One-Demo/port.txt utrzymuje stały adres. Konflikt z inną wersją blokuje uruchomienie, nie przenosi dziennika na nowy adres. Serwer nasłuchuje tylko na pętli lokalnej i kończy pracę po 3 minutach bez żądań. Przy aktualizacji przygotuj osobną kopię. Poczekaj na zwolnienie portu i uruchom nowy skrót na tym samym profilu. Zachowaj poprzednią kopię.

10/10 testów celowanych. Chrome 159.0.8154.112 w osobnym profilu potwierdził manifest bez błędów instalowalności, start po odłączeniu serwera, odczyt kodu IndexedDB, potwierdzenie ruchu, odrzucenie zmienionego CSS, komunikat o aktualizacji i przejście na drugi kontrolny worker po zamknięciu karty. Kod i licznik 1/16 przetrwały. Pierwsze próby wymagały poprawy sterowania CDP, zamykania połączeń i oczekiwania na faktyczną aktywację zamiast 700 ms. Skrót Windows uruchomiono osobno, HTTP 200 i zgodny identyfikator wydania. Nie potwierdzono systemowego dialogu instalacji, usunięcia aplikacji, fizycznego telefonu ani pełnej regresji RC2.

[Telefon w Chrome](odbior/telefon.png) · [Komputer](odbior/komputer.png) · [Aktualizacja](odbior/aktualizacja.png)

## Podłączenie do RC2

Tylko katalog www z wydania, 31 plików. Dedykowany, stabilny origin HTTPS pod ścieżką /, bez innych aplikacji lub istniejącego workera. Nie wdrażać na origin produkcyjny ani obok prywatnej aplikacji RC2. Nie publikować launcherów, repozytorium i baz. Wymagane odpowiednie typy MIME dla mjs, js, webmanifest i png, brak przekierowań, / serwuje index.html, bez przepisywania brakujących zasobów na HTML. Zachować nagłówki jak w serwer.mjs, bez cache pośredniego sw.js i HTML. Zastępować pakiet atomowo. W RC2 można dodać link do tego oddzielnego demo. Podłączenie prawdziwego logowania, synchronizacji i prywatnych danych wymaga odrębnej kwalifikacji.

Worker zapisuje wyłącznie statyczną listę GET pod kontrolą SHA-256. Sumy wykrywają niekompletną aktualizację, nie pełnią roli podpisu wydawcy. Nie kasuje IndexedDB ani obcych cache. Poprzedni worker pozostaje podczas sesji. Cofnięcie wydania przez przywrócenie kompletnego poprzedniego pakietu na tym samym adresie po sprawdzeniu zgodności schematu. Zasady instalacji opisuje [web.dev](https://web.dev/articles/install-criteria), a przełączanie wersji [cykl życia workera](https://web.dev/articles/service-worker-lifecycle).
