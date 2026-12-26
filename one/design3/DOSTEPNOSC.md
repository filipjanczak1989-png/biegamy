# Kontrola WCAG 2.2 AA

Chromium 156, dane syntetyczne. 147 punktów wejścia i dwa dodatkowe stany rozwinięte. W obu wariantach zbadano szerokości 320, 360, 390, 430, 768, 1024, 1080 × 1920, 1440 i 1920 px. Łącznie 2682 próby szerokości dokumentu. Po poprawkach brak przekroczeń o więcej niż 1 px w końcowych próbach. Tabele, osadzone dokumenty i panorama mogą przewijać się lokalnie. Pomiary w trakcie kolejnych etapów uzupełniano powtórkami po zmianach, bez pełnej ponownej sesji od zera na końcowym SHA.

axe-core 4.14.1 z tagami wcag2a, wcag2aa, wcag21aa, wcag22aa na 40 wybranych stanach w obu motywach przy 1440 px. W ostatnich odczytach 80 prób bez zgłoszonych naruszeń tych reguł. Lista stanów i pozostałe próby w kontrola.csv. Brak próby oznacza wyłącznie pomiar szerokości. Wyniki nie obejmują pełnego wnętrza izolowanych ramek, wszystkich ręcznych kryteriów, czytników ekranu, sprzętu kiosku ani każdej kombinacji danych. Nie jest to certyfikat zgodności.

Poprawiono podpis trenera i kontrast zaznaczenia etapów, liczniki Miasta, role i znaczniki konta, etykiety Studio oraz szerokość strony stanowiska. Oględziny obrazów ujawniły dodatkowo potrzebę jasnego tekstu nad zdjęciami w nagłówkach profilu, kuchni i społeczności.

Sprawdzono zmianę dnia w tygodniu i trzech etapów treningu, dwie strzałki i Escape na wykresie, oba odczyty tej samej daty, pusty filtr po 400 znakach, reset, układ kart, odpowiednie ukrywanie wierszy ośmioosobowej tabeli i fokus na karcie. Miesiąc miał 31 przycisków dat. Po wybraniu 2 grudnia 2026 fokus trafił na właściwą kartę dnia po zwolnieniu blokady gospodarza. W ramkach kalendarza i World odczytano dark i light na 1440 i 390 px bez wymuszenia koloru w Playwright.

Przed akceptacją potrzebne pozostają testy ręczne obsługi klawiaturą i czytnikiem, powiększenia, zmian orientacji, gestów, błędów wieloetapowych, napisów na dynamicznych obrazach oraz urządzeń współdzielonych.
