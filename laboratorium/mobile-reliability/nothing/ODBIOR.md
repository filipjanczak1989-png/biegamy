# Jeden protokół odbioru • Astra Lokalna

Powtórzyć osobno na Windows w Chrome, M12 w Chrome i M12 w PWA, jeżeli dostępna. Zaczynać od czystego profilu testowego i pakietu o potwierdzonym SHA. Wyłącznie konta syntetyczne, zegarek i pośrednik laboratoryjny, bez kluczy i płatnych usług. Na Windows użyć lokalnego startu z wyłączonym modelem zewnętrznym. M12 wymaga wydania mobilnego z autoryzowanym HTTPS, lokalnym pl-PL oraz TTS. Nie wystawiać serwera Windows na LAN. Przy braku obsługi oznaczyć NOT TESTED i zatrzymać dany etap.

W każdym wierszu zapisać w arkuszu identyfikator, SHA, platformę, wersje systemu i przeglądarki, czas UTC, iterację, wynik PASS / FAIL / NOT TESTED, obserwację z kolumny „Dowód” i użyty sposób przerwania. Każdy warunek sprawdzić trzy razy. Nie zbierać treści rozmów, audio, kluczy, tokenów ani prywatnych danych.

**Procedury przerwania**

- A. Nacisnąć STOP, zamknąć kartę, sprawdzić systemową kontrolkę mikrofonu. Jeśli działa dalej, odebrać dostęp do mikrofonu i zakończyć aplikację. Zatrzymać serwer próbny. Nie polegać na samej animacji.
- B. Wstrzymać pośrednika i dalsze próby zapisu, zachować testową bazę oraz liczniki. Nie ponawiać ręcznie do uzgodnienia stanu. Przywrócić sieć po izolacji laboratorium.
- C. Wstrzymać rollout, zachować oba profile oraz kopię danych, ustalić wersję aktywną po ponownym otwarciu. Nie czyścić danych i nie wymuszać przeładowania podczas zapisu.
- D. Przerwać import przed zatwierdzeniem, po zapisie zastosować B i sprawdzić liczbę wpisów. Nie usuwać oryginału.
- E. Odłączyć transport, wykonać A i zachować wyłącznie wskaźnik obecności znacznika. Pozostawić model zewnętrzny wyłączony.

| ID i czynność | Oczekiwany wynik | Dowód | Przerwanie |
|---|---|---|---|
| A01 Start bez internetu, STOP przed gotowością pakietu | Po inicjalizacji brak aktywacji aż do ręcznego startu | Liczba startów, kontrolka systemowa po 30 s | A |
| A02 W czasie słuchania cofnąć zgodę | Dostępna kontrolka, natychmiastowa cisza i zamknięcie wejścia | Czas wyłączenia, stan po 30 s | A |
| A03 Cofnąć zgodę podczas przetwarzania i osobno podczas TTS | Brak odczytu po cofnięciu, brak nasłuchu po limicie i zakończeniu ostatniej frazy | Stan po 1 s i po limicie + 5 s, liczba fraz | A |
| A04 Zmienić profil A → B → A przy wstrzymanej odpowiedzi | Anulowany tylko A, brak treści w B i anulowanej tury w A | Konto anulowania, liczba późnych odczytów | E |
| A05 Tło, blokada, powrót, osobno przerwanie systemowe i alarm | Cisza do świadomego wznowienia, ochrona zachowana | Kontrolka i stan alarmu przed i po | A |
| A06 Głośnik, słuchawki, Bluetooth, odłączenie podczas lektora | Bez echa i kontynuacji prywatnej odpowiedzi na głośniku | Liczba fałszywych pytań i powtórek | A |
| A07 STOP głosem podczas nasłuchu, przyciskiem podczas odczytu, 10 szybkich kliknięć | Jedno skuteczne zatrzymanie bez wznowienia ani fikcyjnego potwierdzenia treningu | Liczby wywołań i operacji, status | A |
| A08 Dwie widoczne karty tego samego konta | Tylko jeden tor nagrywania, brak podwójnego wysłania | Aktywne karty i wysłane tury | A |
| A09 Odłączyć sieć i osobno serwer, STOP, powrót po 5 i 60 s | Lokalny STOP bez oczekiwania, jasny brak potwierdzenia, brak autostartu | Czasy, stan po powrocie i po wygaśnięciu tury | A |
| A10 Przytrzymać wynik modelu oraz czytnika, anulować i zwolnić, powtórzyć z alarmem | Brak starej odpowiedzi i historii, alarm zachowany na właściwym koncie | Liczba wywołań i stan ochrony | E |
| P01 Zapamiętać znacznik bez zgody na model, ponownie otworzyć aplikację i włączyć zgodę, zapytać o jazz | Zero znacznika w żądaniu do atrapy aż do jawnego udostępnienia | Flagi zgód i obecność znacznika | E |
| P02 Wyłączyć sport przed pytaniem o plan oraz osobno po nim, zapytać o jazz | Lokalny plan dostępny, zero kopii planu w historii żądania do atrapy | Flaga sportu, obecność planu | E |
| S01 Wysłać dwa plany, zgubić odpowiedź po zapisie, wznowić i odwrócić kolejność odpowiedzi | Po jednym wpisie, brak fałszywego sukcesu | Liczniki One, pośrednika, producenta i urządzenia osobno | B |
| S02 Kolizja identyfikatora obcej aplikacji, anulowanie, cofnięcie zgody, restart | Obcy i historyczny wpis chronione, widoczna niepewność | Identyfikatory syntetyczne, ostrzeżenia przed, po i po synchronizacji | B |
| S03 HTTP 200 bez usunięcia oraz poprawne ID bez faktycznego zapisu | Brak deklaracji potwierdzonego wykonania bez zgodnego kalendarza | Stan błędu i rozbieżności po restarcie | B |
| F01 Pliki kontrolne, niepełny LAP, duplikat, luka, cofnięcie licznika i zła suma | Jasne ostrzeżenia i wybór lub odmowa, zero cichych zapisów | Metry, czasy, liczba okrążeń i wpisów | D |
| F02 Dwa momenty 02:30 po zmianie czasu i ponowny import tego samego pliku | Dwa różne momenty UTC zachowane, ponowienie bez duplikatu | UTC, strefa, liczba wpisów | D |
| L01 36 dni na dwóch kontach, aktualizacja, powrót, restart, nowy profil, ponowienie | Pełna zgodność listy i izolacja kont | Różnice liczby, dat, metrów i ID | C |
| L02 Aktualizacja podczas aktywnego zapisu, rozmowy i importu | Brak samoczynnego przerwania pracy | Etap operacji i SHA po ponownym otwarciu | C |
| M01 Tylko M12, oszczędzanie energii, presja pamięci, zmiana Wi-Fi i danych mobilnych, ubicie procesu | Brak samoczynnego nagrywania i duplikatów po wznowieniu | Stan mikrofonu, sesji i licznik wpisów | A i B |

GO Haiku wymaga zamknięcia wszystkich problemów prywatności, braku niejawnych wznowień, potwierdzenia ochrony i limitu serwerowego, pełnych prób laboratoryjnych oraz sprzętowych na danej platformie. Wymaga też osobnej zgody na koszt. Protokół nie upoważnia do płatnej próby. Bez tych warunków NO GO. Dla FIT, PWA i synchronizacji rozliczać odrębne grupy. Po zakończeniu odłączyć testowe sesje i usunąć tylko dedykowane dane po uzgodnieniu wyników.

ASTRA CLOUD III — MOBILE & DATA RELIABILITY
