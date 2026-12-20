# Odbiór Alpha w Windows

Na tym komputerze otwórz folder wybranej wersji w one/.odbior i kliknij dwukrotnie one/START-BIEGAMY.cmd. Na nowym komputerze potrzebne są Git, Node.js 24.12.0 z npm i Chrome. Z katalogu głównego czystej gałęzi integracyjnej wykonaj raz `node one/instaluj.mjs`, potem `node one/zamroz.mjs`. Drugie polecenie wypisze ścieżkę startu. Nie przenoś samych plików CMD.

1. Pozostaw otwarte okno startowe. Serwer sprawdza składniki i nasłuchuje wyłącznie na 127.0.0.1. System sam przydziela wolny port. Chrome otwiera się po udanym starcie. Awaryjnie otwórz dokładny adres z terminala. Po restarcie adres będzie inny. Użyj osobnych kopii dla równoległych odbiorów, aby każda miała własne pliki SQLite.
2. Wybierz konto, wpisz jego symbol w czarnym oknie i naciśnij Enter. Przepisz kod do Chrome i zatwierdź w ciągu dwóch minut. Używaj wyłącznie próbnych danych.
3. Centrum odbioru na stronie logowania pokazuje wersję, galerię oraz stan wymagań. Formularz pobiera plik tekstowy. Nikt nie odbiera go automatycznie.
4. Przed zmianą wersji wyloguj się, zamknij karty i zatrzymaj poprzedni serwer przez Ctrl+C. Włącz skrypt w innym katalogu. Kopie mają osobne bazy SQLite. Dane przeglądarki tego samego adresu mogą być wspólne, dlatego przy porównaniach użyj różnych profili Chrome. Nie kopiuj baz między wersjami.
5. Pakiety debug są wyłącznie na komputerze budowania. PAKIETY-APK.cmd otwiera lokalny katalog. Przed instalacją przeczytaj TELEFON.md. To odrębna próba bez połączenia z serwerem.

Nie umieszczaj zawartości .odbior ani plików zgłoszeń w repozytorium. Nowy katalog jest oznaczony skrótem commitu dopiero po weryfikacji. Nie uruchamiaj nieukończonych katalogów przygotowanie-*.

## Próba 355c8e34

W osobnej kopii wybierz w terminalu demo. Po zalogowaniu przełącz kontekst na właściciela, pierwszemu klientowi zarezerwuj Mobilność, potwierdź wejście, rozpocznij i zakończ wizytę. Po przełączeniu na zawodnika wybierz Moje wizyty. Po ponownym uruchomieniu tej samej kopii spodziewaj się salda 3 i raportu wizyty. W tej wersji nie ma jeszcze funkcji cofania wejścia. Do ponownego odbioru od zera użyj nowej kopii z osobną bazą. Nie otwieraj jej bazy starszą wersją. Wersja Android 0.4 działa lokalnie i nie odczytuje tego raportu.

W 2cb6d01e przed potwierdzeniem wejścia można rozwinąć Odwołaj rezerwację. Sprawdź klienta, godzinę i rodzaj zajęć, następnie wybierz Zwolnij miejsce. Saldo pozostaje bez zmian. Wykorzystanego wejścia nie cofa się w ten sposób.

W koncie b2 otwórz Moje wizyty i zarezerwuj dostępny termin. Jako recepcja potwierdź wejście tej osoby, rozpocznij i zakończ sesję. Po powrocie do b2 sprawdź saldo i raport. Dla drugiego wolnego terminu sprawdź zwolnienie miejsca przed wejściem. Próby wymagają syntetycznego konta z wolnym miejscem i saldem.
