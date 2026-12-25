# BiegaMy One • W rytmie kroku

[Strona główna](index.html) · [Centrum dnia](dzien.html) · [Analiza biegu](bieg.html) · [Galeria Chromium](galeria/index.html)

W katalogu `one/astra` uruchom `python3 -m http.server 3000 --bind 127.0.0.1` i otwórz http://127.0.0.1:3000/. Prototyp można też otworzyć z rozpakowanego folderu przez index.html. Wszystkie zasoby są lokalne.

## Kierunek

„Twój bieg. Nasze tempo.” Pierwsze spojrzenie należy do zawodniczki. W centrum dnia kamera oddala się na tyle, żeby pokazać zadanie. Po biegu zostaje ślad widoczny na mapie. Ruch z lewej do prawej powtarza się w pochyleniu liter, etapach treningu i wykresie. Pomarańcz prowadzi wzrok od koszulki przez odcinki pracy do przebiegu trasy.

## Materiały

- **Koncepcje fotograficzne AI** — [biegaczka](ruch.webp) i [bieżnia](tor.webp). Postaci ilustracyjne. Brak osobnego załącznika z wizualizacją wzorcową w przekazanym materiale.
- **Archiwum marki** — para.webp to hero-filip-kasia-750.webp. Znak z logo_transparent.png w niższej rozdzielczości z kadrowaniem i filtrem SVG z one/index.html. Bez liftingu.
- **Zrzuty działającego interfejsu** — 18 plików JPEG w galeria/. Zapis pełnych stron wykonany przez Playwright. Widoczne w nich fotografie AI są tłem aplikacji.
- Barlow Condensed ExtraBold Italic z Google Fonts (OFL.txt), ikony Lucide (Lucide.txt). Strzałki, wykresy i schemat miasta rysowane lokalnie.

## System wizualny

| Zastosowanie | Wartość |
| --- | --- |
| Tło i tekst na przycisku | #07070A |
| Powierzchnia | #17171B |
| Znak przy etykietach | #E8561E |
| Akcja i zaznaczenie | #FF682D |
| Tekst główny i pomocniczy | #F8F6F1 i #BBBCC2 |
| Tytuł i wynik | Barlow Condensed 800 italic, interlinia 0,91–1,15 |
| Opisy i kontrolki | Arial z systemowym zamiennikiem sans-serif, zwykle 15–18 px |
| Układ | 6% marginesu po bokach, maks. 1520 px treści aplikacji, odstęp kolumn 24 px, promień 20 px |

Nagłówek prowadzi do obu widoków zawodnika. Przycisk główny ma 54 px wysokości. Kalendarz używa aria-pressed, a opis informuje o wykonaniu. Wykres planu koduje czas szerokością, pracę wysokością i kolorem. Szczegóły tekstowe dostępne są w oknie planu. W analizie wybierz tempo lub tętno, przesuń suwak dotykiem, myszą albo strzałkami. Wybór odcinka ustawia środek kilometra na mapie. Grafika PNG 1080 × 1350 powstaje lokalnie i zachowuje etykietę demo. Przejścia stron korzystają z View Transitions, z uwzględnieniem ograniczenia ruchu.

## Źródła i ograniczenia

Baza RC3 to `3e2d68459f4c5794409ab52a8bca67248d5a3e56`. Przegląd objął INTEGRATION_MAP.md, UX.md, ODBIOR-ASTRA-RC2.md, wygląd profilu i zmiany w RC3 dotyczące tygodnia, wyboru aktywności, kilometrów i testów. W analizie pozostaje godzina rozpoczęcia, żeby odróżniać biegi z tego samego dnia.

To odizolowane widoki do oceny. Nie pobierają kont, danych FIT ani lokalizacji. Nie zmieniają API, mechanizmów bezpieczeństwa, serwera One ani danych. Brak zapisu i wysyłki do sieci społecznościowych. Nawigacja tygodnia zmienia opis wybranego dnia, główne zadanie pozostaje dzisiejsze. Wskazówka Czesława to przygotowany przykład, bez wywołania modelu. Treningi, rozmowy, sen, forma i progi stref są syntetyczne. Plan z dwoma kolejnymi dniami odcinków służy pokazaniu ostrzeżenia, nie jest zaleceniem treningowym.

Schemat miasta nie odwzorowuje geografii. Położenie na pętli odpowiada ułamkowi dystansu. Tempo i tętno mają 200 próbek po 50 m. Czas wynika z tempa, średnia tętna jest ważona czasem. Strefy zaokrąglono do sekund. Tło mapy powstaje przy zmianie rozmiaru, a ruch wskaźnika korzysta z bufora Canvas 2D.

## Przegląd i kolejne decyzje

1. Pierwsza kompozycja miała dobre proporcje na dużym ekranie, lecz przy 390 px strzałki były przesunięte, a opis tempa łamał się w trzech wierszach.
2. Wyśrodkowanie kontrolek, osobny wiersz tempa, ikony i punkty kilometrowe poprawiły odczyt. Przy 768 px zdjęcie nadal ucinało twarz, a wykres wymagał wskazania punktu w celu odczytu skali.
3. Zmieniono kadr tabletowy, dodano pionową skalę oraz odczyt po najechaniu. Na najmniejszych ekranach opisy dzielnic pozostają drugoplanowe, dokładną pozycję podaje tekst nad wykresem.

Po akceptacji warto w pierwszej kolejności przenieść typografię, przyciski i stany fokusu do wspólnych komponentów panel.mjs i styl.css. Potem połączyć tydzień z widokiem planu, a wykres z widokiem analizy, zachowując istniejący wybór biegu i obsługę braków GPS. Przed udostępnianiem rzeczywistych tras zaprojektować ukrywanie adresów. Kolejny etap to wspólny język kalendarza, widoku trenera i klubu. Każdy etap wymaga oceny na sprzęcie i przeglądu dostępności.

## Kontrola w Chromium 156

Playwright bez GPU, widoki 360 × 780, 390 × 844, 430 × 932, 768 × 1024, 1440 × 900 i 1920 × 1080. Wszystkie 18 wariantów bez poziomego przepełnienia także po wydłużeniu tytułu i akapitu. W próbach działały slajdy, zmiana dnia, otwarcie i zamknięcie planu, przełączenie serii, klawisz End, dotknięcie suwaka do 768 px, wybór pierwszego odcinka i pobranie PNG. Sprawdzono wczytanie trzech obrazów po każdym z sześciu wyborów galerii.

Axe-core nie zgłosił naruszeń w regułach wcag2a, wcag2aa i wcag21aa w podstawowych stanach. Kontrast na zdjęciach oceniono wzrokowo. Czasy do loadEventEnd wyniosły 51–407 ms na lokalnym serwerze w pojedynczym przebiegu. Wyniki nie obejmują wolnej sieci, fizycznych telefonów, czytników ekranu ani pełnego audytu WCAG. Nie uruchamiano zestawu integracyjnego backendu.
