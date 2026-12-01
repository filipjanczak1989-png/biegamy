# Karta stylu B — ilustracje BiegaMy

Jedna karta dla **każdej nowej grafiki** w aplikacji (okno 1 i okno 2, od 1.12.2026). Grafika spoza tej karty wymaga osobnej decyzji
Filipa. Karta opisuje, jak grafikę zamówić, sprawdzić i dodać do repo. Gdzie użyto stylu B dotąd: rodzaje treningu i skróty w Dziś
(D-B paczka 1, blizny 434–435), kadry nagłówka (paczka 2, blizna 438), tablica Społeczności (okno 2).

## 1. Model i koszty

| zastosowanie | model | rozmiar zamówienia |
|---|---|---|
| ikony w kole (rodzaje, stany, skróty, puste stany) | Gemini **Nano Banana 2.1** (`gemini-nano-banana-2.1`) | 1K, 1:1 |
| sceny szerokie (kadry nagłówka, pejzaże pasów) | Gemini **Nano Banana Pro** (`gemini-3-pro-image`) | 2K, proporcje sceny |

- Interfejs: Gemini Interactions API. Klucz **tylko** ze zmiennej środowiskowej `GEMINI_API_KEY`, nigdy w repo, w logach ani w raporcie.
- Każde wywołanie trafia do rejestru kosztów (poza repo) z nazwą zadania. Zadanie ma limit w USD ustalony przez Filipa; generator
  odmawia wywołania, gdy suma przekroczyłaby limit.
- Orientacyjnie (1.12.2026): ikona 2.1 ok. 0,045 USD, scena Pro 2K ok. 0,14 USD.

## 2. Wzorzec (obraz wejściowy)

Każde zamówienie idzie z obrazem wzorcowym, żeby nowa grafika trzymała wagę i ziarno zestawu:
- **ikony w kole:** arkusz 2×2 z czterech ikon zestawu (Wybieganie, Tempo, Regeneracja, Start: `assets/ui/rodzaje/<rodzaj>-1-144.webp`
  albo ich surowe pliki), 1024×1024, JPEG;
- **sceny:** ten sam arkusz, ale wyłącznie jako odniesienie stylu i palety (prompt mówi wprost: „nie rysuj kół ani ikon”).

## 3. Prompt stylu (co do słowa, po angielsku)

**Ikony** — wspólny wstęp i styl, po nich opis motywu i sceny:

> One single small spot illustration, centered: one bold round patch filling about 80 percent of the square, plain charcoal background
> around it, exactly like the round patches on the attached sheet (same flat risograph style, same visual weight). It must be recognizable
> at 44 pixels by the COLOR OF THE ROUND PATCH and one bold silhouette, not by small details: very few details, strong contrast, nothing
> touching the edge of the square.
>
> Flat editorial illustration in a risograph print style: no outlines, bold simple shapes, visible paper grain and slight ink
> misregistration. Strictly limited palette: near-black charcoal (#0f0f13) background, warm orange (#e8561e), light orange (#ff9060),
> cream (#f5f3ef) and a muted teal (#1e7f8a). No text, no letters, no numbers, no logos, no watermarks, no frames. The attached sheet shows
> the existing icon set of this app: match its exact drawing style, palette, shading, proportions and visual weight, but draw something new.

**Sceny** (kadr nagłówka; dla innych scen zmienia się tylko akapit COMPOSITION):

> Wide panoramic banner illustration in a 21:9 format, flat editorial illustration in a risograph print style: no outlines, bold simple
> shapes, visible paper grain and slight ink misregistration. Match the drawing style, grain and palette of the attached icon sheet, but use
> it ONLY as a style reference: do NOT draw round patches, badges or icons, draw a full-bleed landscape scene edge to edge. Strict palette:
> near-black charcoal (#0f0f13), warm orange (#e8561e), light orange (#ff9060), cream (#f5f3ef) and muted teal (#1e7f8a), plus darker and
> lighter tints of exactly these colors, nothing else. Winter in a Polish town or park. No text, no letters, no numbers, no logos, no signs
> with writing, no watermarks, no frame. COMPOSITION (this is the header of a mobile app: a date and a large greeting are printed over the
> BOTTOM-LEFT corner and two round buttons over the BOTTOM-RIGHT corner): the bottom 35 percent of the image is calm and fairly dark
> (ground in shadow, path, road, dark snow) with very little detail and no bright spots; the main subject sits in the middle horizontal
> band, slightly right of center; the top part is calm sky. The scene must still read when the left and right 5 percent are cropped away.
> People: at most one small ADULT runner, a simple flat silhouette seen from the side or from behind, no face details, never a child, no
> recognizable person.

## 4. Paleta

| kolor | hex | rola |
|---|---|---|
| węgiel | `#0f0f13` | tło ikon i ramek, najciemniejsze partie scen |
| pomarańcz | `#e8561e` | akcent, plama koła (np. Interwały, Start) |
| jasny pomarańcz | `#ff9060` | plama koła (np. Tempo, Siłownia), światło lamp, słońce |
| krem | `#f5f3ef` | plama koła (np. Wybieganie, Spacer), jasne kształty, niebo w dzień |
| morski | `#1e7f8a` | plama koła (np. Regeneracja, Rower, Pływanie), cienie, woda |

Ikony: tylko te pięć kolorów. Sceny: także ciemniejsze i jaśniejsze odcienie **tych samych** kolorów, nic poza nimi.

## 5. Zakazy

- **Napisy:** żadnych liter, cyfr, logo, znaków wodnych, szyldów z tekstem (tekst nakłada aplikacja, w czcionkach aplikacji).
- **Ramki:** żadnych obramowań ani passe-partout. Model rysuje je mimo zakazu (1.12: 4 z 12 kadrów), dlatego każda grafika przechodzi
  kontrolę brzegów (rozdział 8).
- **Ludzie:** bez twarzy i rozpoznawalnych osób, nigdy dzieci. Biegacz to mała, płaska sylwetka dorosłego, z boku albo od tyłu.
- **Marki i miejsca:** bez logotypów, bez rozpoznawalnych budynków i prawdziwych tras.
- **Ikony:** motyw nie dotyka krawędzi kwadratu; rozpoznawalny przy rozmiarze na ekranie po kolorze koła i sylwetce, nie po detalu.

## 6. Rodzaje grafik: proporcje, eksport, wagi

| rodzaj | kształt | proporcje | eksport (WebP) | na ekranie | limit wagi | katalog |
|---|---|---|---|---|---|---|
| **kadr nagłówka** | pełna scena, dół 35% spokojny i ciemny | 21:9 | 960×411 i 1280×549 | ramka 184 px, `cover` | 50 kB / 80 kB (cel 36 / 56 kB, lżej niż zdjęcia) | `assets/ui/dzis/kadry/` + wpis w `kadry.json` |
| **rodzaj treningu** | motyw w kole na węglu | 1:1 | 96 i 144 | 44 px | 6 kB / 11 kB | `assets/ui/rodzaje/<rodzaj>-<n>-<bok>.webp` |
| **ilustracja stanu** | motyw w kole na węglu | 1:1 | 192 (i 96 do 1×) | 96 px | 12 kB (192) | katalog sekcji (dla Dziś: `stany/` obok `kadry/`, od paczki 3) |
| **skrót** | motyw w kole, ramka 68 px z zaokrągleniem 20 px | 1:1 | 96 i 144 | 68 px | 6 kB / 11 kB | `assets/ui/dzis/skroty/` |
| **pejzaż pasa** (nagłówek sekcji) | pełna scena bez tekstu, spokojny dół | ok. 16:9 | 960×540 | szerokość kolumny | 70 kB | katalog sekcji, np. `assets/ui/spolecznosc/naglowek.webp` |
| **pas tła na komputerze** | pejzaż przy dolnej krawędzi ekranu | ok. 1,9:1 | 1266×661 | od 900 px szerokości, rozmyty | 60 kB | np. `assets/ui/spolecznosc/tlo-komputer.webp` |

Wspólne zasady eksportu:
- obrazy w repo aplikacji (GitHub Pages), **nie** w Supabase Storage; nie trafiają do listy wstępnego pobierania Service Workera;
- `loading="lazy"`, `decoding="async"`, zawsze `width` i `height` (bez skoku układu); jedyny wyjątek: kadr nagłówka (pierwszy ekran);
- kadr wychodzący poza obraz dopełniamy **tłem obrazka**, nie czernią;
- 1× i 2× przez `srcset`; nazwy plików: małe litery, myślniki, bez numerów źródła.

## 7. Warianty i wybór

- Ikony rodzajów: 3 warianty = trzy sceny tego samego motywu (bieg: 4, w kołach o różnych kolorach). Wariant liczony z id wpisu,
  dwa sąsiednie wpisy tego samego rodzaju nigdy z tym samym obrazkiem (`js/dzis-nowy.mjs`, `rodzajIlu`, `wariantyWpisow`).
- Kadry: pora roku, pora dnia (`dzien` / `zmrok`) i pogoda z `kadry.json`; mechanizm w `js/dzis-nowy.mjs` (`wybierzKadr`).
- Przed podpięciem: **plansza dla Filipa** z 2–3 wariantami każdej grafiki, pokazana w rozmiarze docelowym (44 / 68 / 96 px albo
  symulacja nagłówka 390 i 360 px), obok grafik, z którymi mogłaby się mylić. Wybiera Filip; reszta zostaje poza repo.

## 8. Kontrola przed dodaniem do repo

1. **Ramka narysowana przez model:** na każdym z czterech brzegów sprawdzamy wiersze i kolumny pikseli od krawędzi do środka. Jasny,
   jednolity pas (średnia jasność > 200, odchylenie < 22) z **czterech** stron szerszy niż 20 px = ramka: przycinamy z zapasem 10 px
   i kadrujemy na nowo do właściwych proporcji. (Jasne niebo tylko u góry to nie ramka.)
2. **Czarny pas:** więcej niż 20 pikseli brzegu o wszystkich kanałach < 8 = kadr wyszedł poza obraz: dopełnić tłem obrazka.
3. **Ikona dotyka krawędzi:** więcej niż 20 pikseli brzegu jaśniejszych niż 60 = motyw przycięty.
4. **Kontrast** (grafika, na której leży tekst albo przyciski): symulacja w rozmiarze ekranu z gradientem i położeniem tekstu jak w CSS;
   najgorszy piksel tła: mały tekst ≥ 4,5:1, duży tekst i ikony przycisków ≥ 3:1. Wynik wpisujemy przy grafice (np. pole `kontrast`
   w `kadry.json`).
5. **Waga i wymiary:** limity z tabeli; testy repo sprawdzają wymiary WebP z nagłówka pliku i wagę (np. blizny 383, 434, 435, 438).
6. **Czytelność w rozmiarze docelowym** na planszy, obok sąsiadów (patrz rozdział 7).

## 9. Świadome wyjątki od stylu B

- **Ulica** (scena akcji: `js/ulica-scena.mjs`, `js/ulica.mjs`, `assets/ulica/`, `assets/akcja/`): osobny świat akcji, kolorowa scena w innej kresce. **Nie przerabiamy jej
  na styl B.** W Dziś dostaje subtelną ramkę lub obrys w stylu B, żeby wyglądała na zamierzone „okno do innego świata” (paczka 3);
  sama scena bez zmian.
- **Odznaki** (`assets/odznaki/`): kolekcja z własnym językiem medali. **Nie przerabiamy na styl B.** W widokach B pokazujemy je jako
  miniatury, bez zmiany grafik.
- Ikony systemowe w kresce (dolne menu, dzwonek, medal przy odznace, strzałka wyboru) zostają przy Lucide 1.72.0 (`LICENSES/lucide.txt`).
