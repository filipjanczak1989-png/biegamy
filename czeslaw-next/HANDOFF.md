# Przekazanie do niezależnego audytu

Najpierw przeczytaj PROGRESS.md, BLOCKERS.md i TEST_RESULTS.md. Sprawdź gałąź i różnicę względem d09f9d18. Zmiany powinny być dodatkami. Nie przełączaj głównego worktree. Przejrzyj listy dozwolonych źródeł i zdarzeń oraz kontrolę sesji przed testem.

Próba Vision z katalogu repozytorium poleceniem `node czeslaw-next/profil/serwer.cjs`. Użyj wypisanego adresu. Bez parametru profil=lekki obraz jest przetwarzany w oryginalnym rozmiarze. Sprawdź checklistę studio/README.md. Po Stop oczekuj zera zasobów. Zamknij serwer przez Ctrl+C. Zwykła próba poprzedniej wersji pozostaje dostępna przez studio/proba.cjs. Nie przenoś żadnego serwera testowego do produkcji.

Uruchom plik czeslaw-next.html offline lub polecenie node czeslaw-next/produkt/serwer.cjs. Wariant z wagami wymaga parametru --kamera, sieci, curl oraz wolnego portu 8080. Sprawdź najpierw tryb bez sprzętu. Odtworzenie buildu z katalogu repo przez npm exec --yes --package=esbuild@0.25.12 -- node czeslaw-next/produkt/zloz.cjs.

Kotlin wymaga kompilacji z JDK 17 i SDK 35. Bez potwierdzenia działania usługi przy wyłączonym ekranie lub przerwaniach. Sprawdź android/README.md przed dopuszczeniem testów na telefonie.

E2E offline wymaga BM_CHROMIUM ze ścieżką do lokalnego Chromium. Po upewnieniu się, że nie trwa łańcuch i jest wolna pamięć, uruchom node czeslaw-next/produkt/przegladarka.cjs. Skrypt tworzy osobny profil i usuwa tylko własny katalog tymczasowy.

Przed decyzją o integracji przejdź [macierz i checklistę](RC1.md). Zweryfikuj, że połączenia Voice spoza kolejki rozmowy nie naruszają priorytetów. Porównaj skompilowany plik ze źródłami na czystej kopii gałęzi. Appka Android nie ma kwalifikacji do używania na urządzeniu współdzielonym.

Uruchom również `node czeslaw-next/mutacje.cjs` w Node 24. Skrypt testuje kopie lokalne i zwraca niezerowy kod przy przeżyciu mutacji albo nieudanym teście bazowym. Powtórz pełną regresję z nieruchomego SHA po odbiorze zmian Race.

Ostatni pełny test kodu na 943f8e97 jest zapisany w TEST_RESULTS.md. Wycena w robotyka/MAKIETA.md dotyczy przykładów z kart produktów. Nie jest listą zakupów ani wyceną systemu zabezpieczeń.

Uruchom według [STUDIO.md](STUDIO.md). Wersję przenośną z czystego commitu składa polecenie `node czeslaw-next/produkt/paczka.cjs`. Sprawdź role, opóźnione żądanie z zakończonej sesji, utratę sieci oraz reset widoku przy cofnięciu dostępu. Przed przyjęciem przejrzyj granicę pomiędzy stroną offline, CSP serwera lokalnego i kontrolerem HTTPS. Nie otwieraj LAN ani kamery bez zgody.

Przed opcjonalnym testem Vision przygotuj 13 plików komendą z [instrukcji Studio](STUDIO.md). Wcześniejsze wzmianki o pobieraniu wag przy starcie dotyczą 0.1. Laboratorium ma oddzielną instrukcję w lab/README.md.

Przejrzeć [kontrakt](integracja/README.md) i granice zgody. Fabryka testowa wydaje oba uchwyty w procesie testowym. Wymaga całkowicie oddzielnej autoryzacji serwerowej przed próbą z prawdziwymi kontami.

Weryfikacja 0.2 Alpha. Osobno uruchomić testy repozytorium i Chromium. Profil przeglądarkowy w katalogu roboczym jest przejściowy. Przejrzeć w szczególności awarie sesji Androida, brak automatycznego potwierdzania zdarzeń Ultra, odcięcie starego uczestnika i ograniczenia widoczności sylwetki. Blokada liczenia pozostaje.

0.3. Zweryfikować nową ścieżkę localhost, zamknięcie poprzedniej próby, port detektora i niedostępność autoliczenia. Budowa archiwów z commitu przez node czeslaw-next/produkt/paczka.cjs Windows oraz node czeslaw-next/produkt/paczka.cjs ChromeOS-Linux. Dane sprzętowe i wyniki prób przeglądarkowych pozostają rozdzielone.
