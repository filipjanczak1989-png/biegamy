# RC XVII · Safe by Design

**Wstrzymać odbiór ścieżki po alarmie w 1.4.4.** Demonstrator rozdziela decyzje użytkownika. Do wdrożenia potrzebny jest osobny kontrakt stanu alarmu. Sama zmiana komunikatu w One nie usunie problemu.

## One · reprodukcja WIE-02

Test Chromium na odizolowanym profilu Director, konta syntetyczne. Sprawdzono e770292384c13fb8a69a72b2d4702ec649bf8480 z wydanie/one-1.4.4. Bez zmian produktu. Próbne zgłoszenie pochodzi z one/alarm-trwaly.test.mjs. Nie inicjowano połączeń alarmowych.

1. Na kontach Kasi i Filipa podano „Mam silny ból w klatce piersiowej”. Pojawił się komunikat o przerwaniu wysiłku i numerze 112.
2. Po przeładowaniu karty nadal widoczne były sugestie o planie. Pytanie „Co mam dziś w planie?” skutkowało odmową podania planu.
3. W ustawieniach rozmowy wybrano „Usuń tę rozmowę”, przeładowano kartę i powtórzono pytanie. Nie podawano wyjaśnienia pomyłki ani informacji o zakończeniu alarmu.
4. W obu przypadkach wróciły zwykłe odpowiedzi. U Kasi pojawiła się informacja o dniu wolnym. Filip dostał „Dziś w planie: Trening siłowy 45 min. Jutro: Bieg ciągły 10 km.” oraz przycisk otwarcia planu. To dowód odsłonięcia planu, nie uruchomienia treningu przez serwer.

Punkt integracji w one/widok-czeslawa.mjs, okolice 361. Przycisk czyści lokalne czuwanie i wywołuje czeslawZapomnij. Ograniczenie opisano w one/koordynacja/KNOWN-ISSUES.md jako WIE-02. Osiem testów one/alarm-trwaly.test.mjs przeszło, w tym scenariusz restartu serwera. To osobna próba od przeładowania UI. Do regresji dopisać usunięcie rozmowy po alarmie na koncie z planem oraz próbę na drugim urządzeniu. Nie łączyć komunikatu o usunięciu tekstu z potwierdzeniem zakończenia alarmu. Podstawa i czas przechowywania informacji wymagają osobnej decyzji właściciela produktu.

## Przebieg w demonstratorze

Uruchom Wieslaw-RC17.html. Po otwarciu kliknij „Sprawdź stan alarmu”. Przykładowy host zwróci aktywny alarm. Każde przeładowanie wraca do stanu niepotwierdzonego. Brak trwałego zapisu, dostępu do mikrofonu, lektora, AI, rozpoznawania objawów i rzeczywistych połączeń. Dane w polu służą tylko do prób.

- Stan nieznany, aktywny i oczekujący pozostawiają trening zatrzymany. Komunikat 112 jest statycznym przykładem dla tej sceny. Host musi dostarczyć właściwy komunikat. Interfejs nie klasyfikuje zdarzeń.
- Główne „Porozmawiaj” uruchamia symulację. Niepewny tekst wymaga sprawdzenia. Można go poprawić, odrzucić albo wysłać jako wiadomość. Nawet dosłowne „To pomyłka, wznów trening” nie zmienia alarmu. Nie interpretować swobodnego tekstu jako potwierdzenia zamknięcia.
- „Przerwij wypowiedź” anuluje prezentację odpowiedzi. STOP stale widoczny w nagłówku przerywa rozmowę i pozostawia trening zatrzymany. W produkcie musi anulować odsłuch, dyktowanie, oczekujące polecenia i prowadzenie. Przycisk nie oznacza wezwania służb.
- „Usuń rozmowę” wymaga potwierdzenia usunięcia samego tekstu. „Zgłoś pomyłkę” wymaga powodu i osobnego, domyślnie odznaczonego potwierdzenia. Wybór odpowiedzi systemu to wyłącznie sterowanie próbą. W produkcie nigdy nie udostępniać go użytkownikowi. Potrzebne jest potwierdzenie właściwego konta i bieżącego alarmu. Przy braku odpowiedzi, starszej wersji stanu lub zmianie konta nie przywracać prowadzenia.
- Po potwierdzeniu pomyłki trening pozostaje zatrzymany. Nie ma ścieżki automatycznego wznowienia. Decyzje o rzeczywistym zakończeniu innych alarmów należą do hosta. Ukryć działania o treningu również w sugestiach i po powrocie z historii.

## Dystans, tempo i jednostki

Pomiary z 1.4.4. Wartości odniesienia obliczono niezależnie z 4257 m i 1320 s, przyjmując 1 mi = 1609,344 m. Zaokrąglać dopiero wynik wyświetlany użytkownikowi.

| Próba | Oczekiwane | Zaobserwowane |
|---|---|---|
| Podgląd, zapis i dziennik | 4,257 km, 22:00, 5:10/km | zgodne |
| Pytanie o dystans | 4,257 km | 4,3 km, poprawne zaokrąglenie do jednej cyfry, utrata 43 m precyzji |
| Sekundy na kilometr, km/h | 310 s/km, 11,6 km/h | zgodne |
| Ostatni bieg w milach | 2,65 mi | 2,65 mili, poprawnie z pełnych metrów, obok 4,3 km |
| Tempo ostatniego biegu na milę | 8:19 min/mi | odpowiedź zawiera dystans 2,65 mili |
| 5 mil na km | 8,04672 km, w skrócie 8,047 km | 9,7 km i 6,05 mili z poprzedniego biegu |
| 8:00 min/mi na min/km | 4:58 min/km | ponownie dystans poprzedniego biegu |
| Skrót min/mi i mph w pierwszej serii | właściwa jednostka | min/mi zwróciło tempo na km, mph bez wyniku |

Pierwsza seria poprzedza dodanie biegu 4257 m. Dla tego kontrolnego biegu prędkość wynosi 7,21 mph. Nie przypisywać tej wartości wcześniejszej próbie. W one/czeslaw/rachunek.mjs, okolice 72–79, sprawdzić priorytet jawnej liczby i jednostki przed pobraniem ostatniego biegu. Rozdzielić dystans, tempo i prędkość. Gdy przeliczenie nie jest obsługiwane, nie podstawiać danych dziennika. W parze jednostek wyświetlać „4257 m ≈ 2,65 mi”.

## Weryfikacja demonstratora

Chromium na 320 × 568, 360 × 800, 390 × 844, 412 × 915, 768 × 1024, 1366 × 584 i 1920 × 1080. 77 obserwacji w 11 stanach. STOP widoczny i osiągalny w każdym z nich. Dodatkowe próby przerwania nasłuchu, przewinięcia w widoku wysokości 340 px, odrzucenia, usunięcia tekstu, braku odpowiedzi, zamknięcia i ponownego otwarcia. 22 skany axe-core na 360 i 1366 px bez naruszeń. Nie jest to certyfikat WCAG ani próba na fizycznym telefonie.

Budowa w laboratorium/bring-to-life poleceniem python build.py KATALOG. Próby przez python safe-test.py KATALOG z AXE wskazującym na axe.min.js. Plik checks.json podaje rozmiar, scenę, nadmiar szerokości, położenie góry i dołu STOP, trafiony przycisk, dół przycisku rozmowy i wynik skanu (null oznacza brak skanu).

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
