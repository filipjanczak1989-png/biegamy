# BiegaMy Centrum

Na komputerze Filipa otwórz **BiegaMy Centrum** na pulpicie. Serwery startują przy wyborze aplikacji. „Uśpiony” oznacza, że dany serwer jeszcze nie działa lub zakończył pracę po bezczynności. Serwer wydania wygasa po trzech minutach bez żądań. Centrum wygasa po dziesięciu minutach bez żądań. Widoczny panel odświeża stan co minutę. Po dłuższej przerwie ponownie użyj skrótu.

## Odbiór

1. **Uruchom BiegaMy One** otwiera Mój dzień w wybranym wydaniu. **Czesław Live** i **World** otwierają osobne okna Live.
2. **Sprawdź aktualizacje** odczytuje identyfikatory pięciu gałęzi z GitHuba. Na początku widać lokalne referencje, które mogą być starsze. Wskaż skrót SHA kursorem, aby zobaczyć pełny identyfikator. Checkpoint dokumentacji może być nowszy niż kod paczki.
3. **Pobierz wersję testową** przygotowuje kopię dopuszczonego Live w %LOCALAPPDATA%/BiegaMy-Delivery/wydania pod pełnym SHA. Obecnym źródłem jest lokalna biblioteka zatwierdzonych paczek. Operacja nie pobiera gałęzi GitHub ani RC2. Po pobraniu wybierz **Otwórz kopię testową**. Sprawdź dziennik i wróć do centrum.
4. **Ustaw po odbiorze** wymaga ręcznego potwierdzenia. Od tej chwili główny przycisk otwiera dziennik Live. **Przywróć One Demo** zmienia wybór z powrotem. Własne skróty obu wydań zostają bez zmian. Otwarte okna zachowują swoje wydanie.
5. **Wykonaj diagnostykę** sprawdza pakiety i porty. Przy konflikcie portu nie kończ innych procesów. Poczekaj na zwolnienie adresu. W razie uszkodzenia pliku wróć do zweryfikowanej kopii, zachowaj dane i zgłoś błąd zespołowi.

One Demo i Live mają osobne adresy i pamięć przeglądarki. Kopia Live używa tej samej pamięci co dotychczasowe Live w tym samym profilu. Zmiana wydania zachowuje oba dzienniki. Brak kopiowania, synchronizacji i cofania samych danych. Wersja lokalna korzysta z istniejących portów obu skrótów. Używaj danych testowych.

## Granice integracji

- Wydania testowe są przypięte w wydania.mjs do pełnego SHA kodu i SHA-256 sw.js. Przygotowanie sprawdza obecność commitów. Uruchomienie wymaga zgodności manifestu, wszystkich wymienionych zasobów i skrótu lokalnie.mjs. Ta kontrola dotyczy konkretnego formatu dziennika. Nie dowodzi zgodności przyszłych migracji RC2. Daty w panelu pochodzą z lokalnych plików i zapisów decyzji. Wyniki 10/10 i 40/40 pochodzą z wcześniejszych odbiorów wskazanych paczek.
- Centrum nasłuchuje na 127.0.0.1. Sprawdza Host, Origin i losowy token procesu. Serwuje ustalony zestaw plików. Nie przyjmuje poleceń, ścieżek ani adresów do uruchomienia z klienta. Model zakłada zaufane lokalne konto Windows i katalog programu.
- Zatwierdzanie i powrót zapisują kolejne rewizje przez wyłączne dowiązanie pliku na lokalnym NTFS. Przerwane kopie part-* nie stają się aktywne. Niedopuszczony albo uszkodzony pakiet nie zastępuje poprzedniego. Równoległe okno ze starą rewizją otrzymuje konflikt.
- Telefon wymaga zatwierdzonego korzenia HTTPS. Po jego wpisaniu w hosting i wydaniu nowej kopii centrum porówna index.html, manifest i sw.js z Live. Kod QR powstaje lokalnie przez qrcode-terminal dostarczone z istniejącym npm. Przy pobieraniu pełnej paczki HTTPS obowiązują rozmiary i sumy lokalnego wzorca, bez przekierowań. Aktualnie brak hostingu. Testowano transfer przez podstawiony transport. Nie kwalifikowano telefonu ani skanowania QR.
- Brak zatwierdzonego adresu prototypu graficznego. Po odbiorze zespołu wpisz jego osobny URL HTTPS w prototyp. Do tego czasu przycisk jest ukryty. Gałąź Cloud 7c65c761 zawiera odbiór RC2. Nie uruchamiamy kodu z jej HEAD.
- Centrum zarządza dwoma konkretnymi wydaniami demonstracyjnymi. Nowe wydanie wymaga przeglądu kontraktu danych, artefaktu i jawnego przypięcia w katalogu. Brak automatycznej akceptacji zdalnych zmian.

## Odtworzenie przez inżyniera

Kod 1ef0d28e6b9117416996c4eae847318a9b09c36c. Windows, Node 24.12.0, Git, Chrome 159.0.8154.112. Przygotuj źródła i zależności zgodnie z [Live](../pwa/CZESLAW_LIVE.md). W katalogu głównym repozytorium wykonaj kolejno

    node --test --test-concurrency=1 one/delivery/centrum.test.mjs one/pwa/pwa.test.mjs one/pwa/live.test.mjs one/world/test.mjs one/glos.test.mjs
    node one/delivery/chrome.mjs
    node one/delivery/przygotuj.mjs

35/35 testów celowanych, w tym 4 centrum. Sprawdzono zmianę pliku i manifestu, ponowienie, niepełny transfer, konflikt dwóch decyzji, odtworzenie wyboru przez nową instancję magazynu, odrzucenie obcego źródła i tokenu oraz rezerwację portów. Brak pełnej regresji całego One.

Przygotowanie tworzy nowy katalog one/.odbior/centrum-<12 znaków SHA> i odmawia nadpisania istniejącego. Skrót wskazuje na systemowy wscript.exe i plik „one/delivery/BiegaMy Centrum.vbs” wewnątrz tej kopii. W próbie kopii 1ef0d28e6b91 skopiowano tam również sam test chrome.mjs i wykonano go z tego katalogu. Chrome w odrębnym profilu sprawdził przyciski, odczyt pięciu checkpointów, wybór, odświeżenie i powrót, szerokość 360 px oraz załadowanie dziennika, postaci i ekranu World pod adresami zwróconymi przez centrum. Test kieruje adresy do kart sterowanych przez CDP. Skrót uruchomiono osobno, bez modyfikowania wyboru Filipa.

[Panel](start.png) · [Wybór i powrót](wybor.png) · [Wąski ekran](mobile.png)
