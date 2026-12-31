# BiegaMy · Wiesław Alive VII
**Wersja laboratoryjna dla Astry Lokalnej.** Tylko fikcyjne dane. Wyłącznie lokalny symulator. Nie proś o uprawnienia do mikrofonu. Animacja sygnalizuje działanie atrapy, w głośnikach będzie cisza.

## Windows x64
1. Rozpakuj cały ZIP do osobnego folderu. Otwórz Wieslaw i kliknij dwukrotnie Start.cmd. Dołączono Node.js 24.12.0 x64 wraz z licencją. Nie potrzeba npm, instalacji One ani klucza. Plik uruchamia lokalny serwer na losowym porcie i otwiera domyślną przeglądarkę. Jeśli to konieczne, przepisz adres 127.0.0.1 z okna do Chrome. Ostrzeżenie Node o eksperymentalnym SQLite nie wymaga działania.
2. Zostaw otwarte okno serwera. Korzystaj z jednego profilu na próbę. Rozmowa odbywa się na syntetycznych kontach Kasi i Filipa. Wybierz „Porozmawiaj z Wiesławem”, następnie symulowaną wypowiedź „Żart”. Przerwij w trakcie odpowiedzi. Porównaj mimikę pełną i Lite. Przy ograniczonym ruchu systemowym portret jest statyczny.
3. W „Głos i tempo” wybierz „Piszę, Wiesław odpowiada głosem”, Paulinę i tempo. Wpisz „Ile przebiegłem w zeszłym tygodniu?”. Po odczycie rozwiń „Źródło, czas i koszt”. Oczekiwane źródło danych to Sports Brain III. „Piszę i czytam” pomija lektora. Na słabszym komputerze wybierz Lite lub dodaj #lite do adresu przy otwieraniu.
4. W „Pamięć” sprawdź osobno zapis, dostęp modelu do wspomnień i do sportu. Dla próby włącz zgody na profilu syntetycznym i osobno symulator w ustawieniach rozmowy. Wpisz „Mój pies wabi się Korek.” Sprawdź wspomnienie, popraw, usuń i przywróć. „Usuń rozmowę” nie usuwa osobnych wspomnień ani ochrony. Historia pokazuje do 30 wymian bieżącego widoku. Ukrycie karty, zmiana profilu, STOP i zmiana pamięci mogą ją wyczyścić.
5. Sprawdź STOP podczas odczytu i w widoku pamięci. Ma przerwać animację bez zapewnienia, że urządzenie zatrzymało trening. Po próbie alarmu sprawdź F5. Nie używaj prawdziwych informacji zdrowotnych. Do sprawdzenia awarii otwórz adres z końcówką /#lektor=blad w nowej karcie i wpisz pytanie z odczytem.
6. Zakończ próbę przez Ctrl+C w oknie serwera i zamknij kartę. Wpisy w bazie pamięciowej znikają przy wyłączeniu procesu. Preferencje interfejsu mogą pozostać w przeglądarce. Nie wystawiaj serwera poza komputer.

## Bez mikrofonu i bez modelu
To domyślny start i jedyna konfiguracja pakietu. Pole zgody na symulator pozostaw wyłączone, żeby używać wyłącznie reguł lokalnych i danych syntetycznych. Włączenie pola testuje kontrakt modelu przez atrapę. Nie uruchamia żadnego modelu. Żaden tryb nie korzysta z urządzeń audio. „Przerwij odpowiedź” ucisza odczyt, „Zakończ rozmowę” kończy sesję, a czerwony STOP działa niezależnie od obu. Komunikat o wyjaśnieniu ochrony nie potwierdza wznowienia treningu.

## Próba dwóch kart
W tej samej przeglądarce otwórz dwie karty z identycznym adresem i tym samym kontem syntetycznym. Sprawdź cofnięcie zgody w ustawieniach drugiej karty podczas odpowiedzi w pierwszej. Oczekuj ciszy i usunięcia poprzedniej odpowiedzi z widoku. W Pamięci są osobne działania usuwania rozmowy i całej pamięci. Usunięcie całej pamięci wymaga potwierdzenia, usuwa wpisy oraz kosz i nie wyłącza alarmu. Testuj tylko fikcyjne dane. Zmiana stylu rozmowy nie zmienia ochrony.

## Źródła i odtworzenie
Warstwa postaci z Alive VI 7dbd90f7a44ff567b44f9306533364ab5366d11e. Rdzeń Wiesław VI Cloud III 2c5dc664e187fc168dc44f53ad2b4cbfaf757658 i kontrakt 6.0 z wieslaw-lab/kontrakt-alive-vi. Późniejszy 2ef5434a zamraża regułę i bank próby fałszywych alarmów. Pozostawiono wskazane SHA. Wariant dluga, zestaw 760 dni, most3.mjs i Sports Brain III 91455b156ee0e2fb6029fda60059252e6fc18d10. Odczyt komunikatOchrony wykorzystuje istniejące testLektora sterownika, z atrapą zamiast sprzętu. Użyto tego samego portu animacji co w Alive VI. Wymiana sygnału unieważnienia między kartami działa przez BroadcastChannel dla tego samego źródła. Nie przesyła treści rozmów. Obsługa zgód i pamięci pozostaje w Cloud III.

Uruchomienie ze źródeł na Node 24.12.0 wymaga czystego checkoutu Cloud III na podanym SHA. W katalogu real-vii uruchom `node build.mjs /ścieżka/do/checkoutu /nowy/folder/Wieslaw`. Do testu użyj `node server.mjs` w nowym folderze. Pakiet dla Windows dodatkowo zawiera win-x64/node.exe i licencję. Próby Python uruchamia się z Playwright, /usr/bin/chromium i LAB=http://127.0.0.1:PORT w osobnym katalogu dowodów. Kolejność to memory_test.py, scenarios.py i privacy.py. Dla long.py uruchom świeżą instancję serwera. Wyniki znajdują się w Wyniki.md oraz plikach log.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
