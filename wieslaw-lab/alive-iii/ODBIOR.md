# Odbiór Alive III • laboratorium

Baza wizualna a188b5075aa394c312710960a816939629d35649. Baza mechanizmu rozmowy 5a907db40aaf6aa55e4ce9df214033a46cc40292. Zweryfikowano zgodność bajtową 78 plików core z czystym checkoutem. Zmiany tylko w laboratorium/bring-to-life/aliveIII. Nie zmieniano reguł bezpieczeństwa, modelu ani implementacji pamięci. Bez płatnych wywołań.

| Zakres | Wynik |
|---|---|
| Oryginalny pokój, dusza, drugi czytnik i sterownik | 75/75 testów Node |
| Przeglądarka, pamięć i diagnostyka | Profil Kasia, trzy zgody, dwa wpisy, panel źródeł, poprawienie kawy, kosz i przywrócenie, izolacja Filipa, F5 i powrót do Kasi |
| Restart procesu z tej samej paczki | Na obu rozmiarach ponownie widoczne imię psa i poprawiona notatka |
| Ochrona | Alarm po F5. W pamięci brak edycji i włączania zgód. Wyjaśnienie osobno z potwierdzeniem. STOP zamyka ekran pamięci i wyświetla brak potwierdzenia treningu |
| Interfejs | 16/16 kontroli. 360 × 800 i 1366 × 584 przy 100% tekstu oraz Lite przy 200% z CPU spowolnionym czterokrotnie. Start, ustawienia, pamięć i STOP. Brak przewijania w bok i pełny STOP w oknie |
| Dostępność | 4 skany axe bez wykrytych naruszeń przy 360 px i ograniczeniu ruchu. Powrót Esc przywraca fokus. STOP testowany również przez Enter |
| Zdarzenia głosu | Próba ze sztucznymi zdarzeniami API przeglądarki i rzeczywistymi adapterami Cloud III. Usta nieruchome przed startem, ruch przy starcie i granicy słowa, zamknięcie przy pauzie, końcu i przerwaniu. Stare zdarzenie granicy słowa po przerwaniu nie rozpoczyna ruchu |

Próby wykonano w Chromium na Linux. Odbiór fizyczny Windows i Samsung M12 pozostaje otwarty. Nie potwierdzono poprawności akustycznej, płynności rzeczywistego lektora, obsługi czytnikiem ani jakości płatnego modelu. Żadna próba nie uruchamia treningu na urządzeniu.

Powtórka wymaga Node 24, Chrome lub Chromium i Python Playwright. W świeżym katalogu danych uruchom paczkę z domyślnymi adapterami i ustaw LAB na adres z konsoli. Wykonaj check.py, ponownie uruchom serwer z tym samym katalogiem i zaktualizuj LAB. Następnie layout.py i accessibility.py z AXE_JS wskazującym axe.min.js. voice.py uruchom na świeżym profilu. Test ten zastępuje zdarzenia urządzeń wyłącznie w sesji Playwright. Skrypty testowe są dostępne w repozytorium i pakiecie dowodowym.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
