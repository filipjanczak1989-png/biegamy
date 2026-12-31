# BiegaMy One · One Beautiful Product
**Odbiór laboratoryjny · ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE**

Rekomenduję przyjęcie zmian Dzisiaj i Pomocy po sprawdzeniu telefonu. Porównanie pomiarów wymaga osobnego przeglądu kontraktu przez Klaudiusza I. Wiesław działa jako osobne laboratorium. Żadna część One nie wymaga uruchomienia asystenta.

## Co zobaczy Filip

Otwórz Galeria.html. Pozycje 1–16 porównują komputer, 17–32 telefon, 33 pomiary z zegarka. Dalej są próby skrajne, wpis i rozmowa. To 65 plansz, 98 zrzutów z Chromium przekodowanych do WebP. Część par kontroluje zachowanie dotychczasowego wyglądu. Różnice godzin, doczytywania zdjęć oraz przewinięcia nie są efektami projektu. W laboratorium Director do części prób użyto metadanych 1.4.6, sekwencja 23, dlatego w stopce niektórych ujęć jest 1.4.6. Kod pochodzi z gałęzi integracyjnej wskazanej poniżej. Metadane wydania produktu pozostały bez zmian.

- Dzisiaj na 1366 × 584 wykorzystuje prawą kolumnę pod tygodniem. Tam widać ostatni wpis i kontakt z trenerem Kasi. Kiedy jest odprawa, nie przesuwamy jej. Gdy nie ma trenera, nie tworzymy pustej karty.
- Przy 360 px nagłówek Kasi zajmuje 69 zamiast 101 px. Kontakt jest widoczny tuż nad dolnym menu. Przy dużym tekście konto i rola dostają osobny wiersz. Plan ma dwa równe rzędy skrótów. Użytkownik może wejść z Dzisiaj do pomocy bez otwierania czatu. Podczas blokady główny przycisk prowadzi w to samo miejsce.
- Wspólny arkusz zachowuje fonty, zdjęcia, paletę, ikony z podpisami i natywne kontrolki One. Rytm odstępów opiera się na 4, 8 i 16 px. Docelowa wysokość akcji to minimum 44 px, w karcie dnia na telefonie 48 px. Wyniki, osie tabel i liczby używają cyfr o stałej szerokości. Fokus ma obrys. Ładowanie nie wygasza treści. Zachowano wykresy i istniejące potwierdzenia. Większy kontrast wyłącza tło fotograficzne karty.
- Dziewięć komunikatów i opcjonalne akcje w stany.mjs są do wpięcia po potwierdzeniu znaczenia stanu. Nie wolno rozpoznawać przyczyny po samym kodzie HTTP. Oddzielny błąd zapisu ochrony ma nadal własny komunikat One i numery pomocy. Nie wolno zastąpić go ogólnym komunikatem zapisu. Brak uprawnień wymaga usunięcia chronionej treści przez właściciela ekranu.

## Dzień zawodnika

Liczę aktywacje kontrolek od podanego widoku, bez przewijania, wprowadzania danych, przełączania kont i oczekiwania. Wybór z listy liczę jako jedną decyzję. Próby na kontach syntetycznych nie mierzą łatwości obsługi przez ludzi.

| Zadanie | Aktywacje | Co sprawdzono |
|---|---:|---|
| Odczytać dzisiejszy plan na Dzisiaj | 0 | Filip, bieg ciągły 10 km. Zrzuty przedstawiają wieczór, poranek pozostaje do próby. |
| Otworzyć trening | 1 | Karta prowadzi do konkretnego dnia. |
| Rozpocząć i zakończyć rejestrację GPS | — | Z tego miejsca nie potwierdziłam takiej drogi. Dodaj aktywność służy do wpisu. |
| Otworzyć formularz po biegu | 1 | Z planu lub z Dzisiaj. Osobno uzupełniłam dystans, czas i godzinę. |
| Ocenić samopoczucie | 2 | Rozwinięcie sekcji i wybór Dobrze. |
| Sprawdzić i zapisać | 2 | 10 km, 50 minut, wyliczone 5:00/km. Po zapisie aplikacja sama pokazuje wynik. |
| Otworzyć szczegóły | 1 | Zobacz trening. Ocena jest prywatna. |
| Porównać z planem i sprawdzić tydzień | 2 | Ze szczegółów przez Dzisiaj i kartę tygodnia. Plan 10 km, wykonanie 10 km, 100% dystansu. Skrót sumy tygodnia już na Dzisiaj. |
| Napisać do trenera | 2 | Z Dzisiaj Kasi, automatyczny fokus pola, Wyślij tekst. Filip w tej obsadzie prowadzi sam siebie. |
| Sprawdzić jutro | 1 | Wejście w wybrany dzień i powrót. Próba ponownego uruchomienia serwera przeszła. Nie czekałam do kolejnego dnia. |
| Wejść do pomocy bez alarmu | 1 | Bezpośrednio z Dzisiaj. Przy alarmie pozostała jedna główna droga do wyjaśnienia. |

Największe skróty do rozważenia to ocena na podglądzie zapisu, obok wyniku jedno wejście w porównanie z planem oraz czytelne rozdzielenie „Zapisz wykonany trening” od rozpoczęcia pomiaru, gdy będzie dostępny. Dwa kroki potwierdzania ochrony należy zachować.

## Dowody i ograniczenia

- Chromium na Linux, Playwright, lokalne One, konta syntetyczne. Test proba-ekranow.py wykonał 771 otwarć i stanów w 10 rolach bez wykrytego przewijania w bok i śladów błędów. Przegląd ruszył na bazie przed poprawkami. To nie jest 771 unikatowych stron ani pełna regresja końcowego SHA. Test ma własne wykluczenia, w tym odrębne laboratoria.
- Powtórny przebieg Director obejmuje po 26 tras Filipa, Kasi i Igora oraz cztery wejścia startowe, w tym trenera. 82 stany × 8 okien = 656 kontroli szerokości dokumentu, zero przekroczeń. Okna 320×568, 360×800, 375×812, 390×844, 412×915, 430×932, 800×360 i 1366×584. Trasę wybiera automat, nie użytkownik. Ostatnie korekty koloru i dużego nagłówka zweryfikowano osobno. Igor ma wpis historyczny. Dodatkowy test Bety sprawdził konto z zerem wpisów przy 320, 360 i 1366 px.
- axe-core 4.14.1 nie zgłosił naruszeń dla Dzisiaj w obu motywach, Pomocy i formularza dodawania w ciemnym motywie. W czasie prac wykrył 2,49 do 1 na przycisku 112. Po poprawce #15100b na #ff803f daje 7,57 do 1. Tab przeszedł do czasu, Escape zamknął formularz i przywrócił fokus. Powrót z pomocy prowadzi na Dzisiaj. Przy 200% rozmiaru bazowego i zwiększonym kontraście brak poziomego przewijania w czterech oknach. Część typografii ma nadal stałe piksele. Nie jest to pełny zoom ani certyfikat WCAG.
- Spowolnienie CPU ×4 w Chromium, zapis i pierwsze odświeżenie formularza. Próbka CDP po zapisie pokazuje 5,49 MiB zajętej sterty JS, 1810 węzłów, 228 ms układu i 2,11 s zadań skumulowanych. To nie są czasy odpowiedzi serwera, pamięć całego procesu ani wynik porównawczy. W symulacji klawiatury 360×420 dolna krawędź aktywnego pola była na 259 px. Nie sprawdzono fizycznego M12, słońca, TalkBack, rzeczywistej klawiatury ekranowej ani obsługi w ruchu.
- proba-niezalezne.py wykonała 59 kontroli. Bez Wiesława działają zgłoszenie, drugi kontekst przeglądarki, wyjaśnienie i pomoc przy 200%, awaria oraz powrót serwera. Nie było zapytań do asystenta. Starszy test proba-ochrony.py zatrzymał się na wymaganiu pola wyłączonego czatu. Nie zaliczono go. Nie testowano realnego połączenia alarmowego.
- Zegarek i FIT w odrębnym drzewie po 03. Proby przeglądarkowe zegarka i FIT/GPX zakończone powodzeniem, 55 testów Node bez porażek. Emulowane źródła, bez obcego konta. Próba przeglądarkowa pokazała oba starty 07:12 i różne dystanse 12,03 i 11,98 km. Przesunięcie godzinowe pokrywa regresja silnika, nie ten konkretny zrzut.
- Wiesław XI w symulatorze przeszedł trzy zestawy prób, m.in. odpowiedź ze Sports Brain IV, żart, powagę, korektę, pauzy do 1800 s na zegarze testowym, pięć przerwań, błąd lektora, offline, STOP, dwie karty, cofnięcie zgody i opóźnioną odpowiedź. To dowód zmian stanu. Naturalność spojrzenia, mrugania i ust z polskim lektorem wymaga odsłuchu i oceny człowieka. Bez mikrofonu, Haiku i rzeczywistych danych.

## Decyzje dla Filipa

1. Czy zostawiamy wyniki i kontakt pod tygodniem na komputerze? Proponuję tak. Dodatkowe miejsce zachować na odprawę, kiedy będzie aktywna.
2. Czy pokazać samopoczucie już w podglądzie? Proponuję jeden opcjonalny wybór, bez automatycznego udostępniania trenerowi.
3. Czy przy porównaniu zawsze pokazywać czas warszawski z przesunięciem UTC? To bezpieczna baza przy podróży. Dodatkowa lokalna godzina urządzenia wymaga wiarygodnej strefy źródłowej.
4. Czy pomoc ma pozostać w szybkich działaniach poza blokadą? Proponuję tak. Podczas ochrony musi być głównym działaniem.

## Integracja i uruchomienie

Klaudiusz I otrzymuje One.patch na bazę codex/claudius-stabilizacja-133, 37a8c607edd7fa7e181346180ee07abf129f47ae. Alternatywnie można przejąć kolejno 92902ab5, 34e11df1 i 288af679. Nie stosować obu metod równocześnie. Kod produktu obejmuje tylko one/design3/obszary.css i one/pierwsze.mjs. Aby wycofać, odwrócić łatkę w tym samym stanie plików. Nie zmieniono zasad sportowych, ochrony ani przechowywania danych.

Opcjonalne po-03.patch stosować dopiero po one/sport-science/dostawa-odznaki/03-przestawiony-zegar.patch ze źródła 802c4da9aadb45baa4d3115af1077995fde1a441. Sprawdzono czyste zastosowanie One.patch → 03 → po-03.patch. Po-03 rozszerza wyłącznie odczyt dla bieżącego uprawnionego dziennika i widok telefonu, zegarka oraz FIT. Nie zapisuje godzin do utrwalonych kolizji. Gdy czasu brak lub znany jest tylko dzień, pokazuje brak godziny. Wymaga akceptacji pól odczytu przez integratora. Nie jest włączona w głównym kodzie gałęzi. Nie uruchamiać obu opcji równolegle na tym samym profilu.

Astra Lokalna może otworzyć Galeria.html bez instalacji. Wypakowany Wieslaw/Start.cmd to samodzielny symulator Windows x64 z Node i licencją. Odsluch.cmd korzysta tylko z dostępnego głosu lokalnego. Zamknąć przez Ctrl+C. Start-One.cmd wymaga Git, przygotowanego oddzielnego drzewa tej gałęzi, zależności Director i środowiska PostgreSQL One. Wskazać ścieżkę repozytorium. Skrypt tworzy katalog tymczasowy i nie zastępuje zwykłego profilu. Nie jest instalatorem One. Na sprzęcie sprawdzić 360 px, 1366 × 584, 200%, TalkBack, słońce, klawiaturę, powrót po uśpieniu i widoczność STOP. Nie wykonano startu Windows w tej sesji.

Cloud III dostarczył w trakcie odbioru af9e65ebfc2c65457ee1aaa52bb37e366478ca26. Względem 1693fa0b zmienił obsługę zapominania i powrotu do wątków. Obie wersje sprawdzono oddzielnie. Pakiet zawiera XI jako kandydata laboratoryjnego. Nie znaleziono potwierdzenia nominacji XI do produktu. Cloud III odnotował możliwe błędne zatrzymania, m.in. przy poprawianiu wypowiedzi. Nie zmieniałam reguł. Twarz i sterownik pochodzą z dotychczasowej linii Alive oraz Cloud III. Integracja w produkcie według wieslaw-towarzysz-v1 pozostaje u Klaudiusza I.

### Powtarzanie prób

Z katalogu repozytorium ustaw BM_CHROMIUM na plik Chromium, BM_ZRZUTY na pusty katalog oraz AXE na axe.min.js. Potrzebne są Node 24.12, Python z Playwright i zwykłe zależności One. Uruchom python laboratorium/beautiful/testy/director.py z argumentem scan, focus lub day. Dla empty.py ustaw PYTHONPATH na one/convergence i BM_BEZ_WIESLAWA na 1. Skrypty używają przykładowego manifestu, więc numer w stopce może się różnić. Kontrole powrotu to one/product-first/recovery.py z DOWODY wskazującym osobny katalog. Pozostałe skrypty są w one/convergence. Logi w dowody.

W katalogu rozmowa wykonaj node build.mjs ŚCIEŻKA_DO_CZYSTEGO_CLOUD_III NOWY_KATALOG. Uruchom node server.mjs w wyniku. Dla każdego skryptu scenarios.py, privacy.py i reactions.py użyj osobnego procesu serwera, ustaw LAB na wypisany adres pętli lokalnej bez końcowego ukośnika. Próby z alarmem celowo zachowują ochronę w czasie życia procesu. Uruchamianie kolejnej próby na takim koncie może zablokować zwykłą rozmowę.
