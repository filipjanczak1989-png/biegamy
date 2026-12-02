# Karta stylu B — ilustracje BiegaMy

Jedna karta dla **każdej nowej grafiki** w aplikacji (okno 1 i okno 2, od 1.12.2026). Grafika spoza tej karty wymaga osobnej decyzji
Filipa. Karta opisuje, jak grafikę zamówić, sprawdzić i dodać do repo. Gdzie użyto stylu B dotąd: rodzaje treningu i skróty w Dziś
(D-B paczka 1, blizny 434–435), tablica Społeczności (okno 2). Kadry zimy 21:9 z paczki 2 (blizna 438) od 1.12 15:45 są **zapasem**
w `assets/ui/kadry-b/`: nagłówek Dziś wrócił do zdjęć (blizna 443, wyjątek w rozdziale 9).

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
| **kadr 21:9** (scena pod tekst) | pełna scena, dół 35% spokojny i ciemny | 21:9 | 960×411 i 1280×549 | np. ramka 184 px, `cover` | 50 kB / 80 kB (cel 36 / 56 kB) | zapas: `assets/ui/kadry-b/` (6 kadrów zimy z pomiarem kontrastu); nagłówek Dziś = zdjęcia (rozdział 9) |
| **rodzaj treningu** | motyw w kole na węglu | 1:1 | 96 i 144 | 44 px | 6 kB / 11 kB | `assets/ui/rodzaje/<rodzaj>-<n>-<bok>.webp` |
| **ilustracja stanu** | motyw w kole na węglu | 1:1 | 192 (i 96 do 1×) | 96 px | 12 kB (192) | katalog sekcji (dla Dziś: `assets/ui/dzis/stany/`, od paczki 3) |
| **tło karty** (nakładka pod treścią karty) | scena po prawej; lewe 32% i górne 22% spokojne i ciemne pod tekst; bez słów i jasnych plam | 2,75:1 | 720×262 i 1080×393 | górne 132 px karty, `cover` do prawej, przejście do koloru karty | 25 kB / 45 kB | `assets/ui/dzis/karty/` (od paczki 3; tylko gdy tekst nie idzie przez całą szerokość, inaczej pejzaż pasa nad treścią) |
| **ikona przycisku** (brawo) | motyw w kole, **tło przezroczyste** (koło leży na przycisku w dwóch kolorach) | 1:1 | 44 i 88 (z alfą) | 22 px | 2 kB / 4 kB | katalog sekcji, np. `assets/ui/spolecznosc/brawo-44.webp` |
| **skrót** | motyw w kole, ramka 68 px z zaokrągleniem 20 px | 1:1 | 96 i 144 | 68 px | 6 kB / 11 kB | `assets/ui/dzis/skroty/` |
| **pejzaż pasa** (pas nad dniem albo sekcją) | pejzaż bez tekstu; napis po lewej na ciemnym poziomym przejściu | 5:1 | 390×78 i 780×156 | szerokość kolumny | 6 kB / 16 kB | np. `assets/ui/spolecznosc/pas-dzien-780.webp` (okno 2, S-B5) |
| **nagłówek sekcji** | pełna scena bez tekstu, spokojny dół | ok. 16:9 | 960×540 | szerokość kolumny | 70 kB | np. `assets/ui/spolecznosc/naglowek.webp` |
| **pas tła na komputerze** | pejzaż przy dolnej krawędzi ekranu | ok. 1,9:1 | 1266×661 | od 900 px szerokości, rozmyty | 60 kB | np. `assets/ui/spolecznosc/tlo-komputer.webp` |

Wspólne zasady eksportu:
- obrazy w repo aplikacji (GitHub Pages), **nie** w Supabase Storage; nie trafiają do listy wstępnego pobierania Service Workera;
- `loading="lazy"`, `decoding="async"`, zawsze `width` i `height` (bez skoku układu); jedyny wyjątek: kadr nagłówka (pierwszy ekran);
- kadr wychodzący poza obraz dopełniamy **tłem obrazka**, nie czernią;
- 1× i 2× przez `srcset`; nazwy plików: małe litery, myślniki, bez numerów źródła.

## 7. Warianty i wybór

- Ikony rodzajów: 3 warianty = trzy sceny tego samego motywu (bieg: 4, w kołach o różnych kolorach). Wariant liczony z id wpisu,
  dwa sąsiednie wpisy tego samego rodzaju nigdy z tym samym obrazkiem (`js/dzis-nowy.mjs`, `rodzajIlu`, `wariantyWpisow`).
- Kadry nagłówka Dziś (zdjęcia): pora roku, pora dnia (`dzien` / `zmrok`) i pogoda z `kadry.json`; mechanizm w `js/dzis-nowy.mjs`
  (`wybierzKadr`). Kadry B z `assets/ui/kadry-b/` mają w nazwie porę i pogodę (`zima-bieznia`, `zima-las` — dzień; `zima-zmierzch`,
  `zima-noc` — po zmroku; `zima-plucha` — deszcz; `zima-snieg` — śnieg), gdyby wróciły w innym miejscu.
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
- **Kadr nagłówka Dziś** (`assets/ui/dzis/kadry/`, `kadry.json`): **zdjęcia, nie styl B** (decyzja Filipa 1.12.2026 15:45, po kilku
  godzinach z kadrami B: stare kadry podobają się bardziej). Lista, kolejność i kolory jak przed paczką 2; przy każdym zdjęciu pole
  `kontrast` z tej samej symulacji co dla grafik B. Kadry B zimy leżą w `assets/ui/kadry-b/` jako zapas na inne miejsca; nic ich teraz nie
  pobiera. Elementy B pod nagłówkiem (kafle, stany, skróty) stoją pod zdjęciem. Nowe zdjęcia nagłówka: rozdział 10.
- Ikony systemowe w kresce (dolne menu, dzwonek, medal przy odznace, strzałka wyboru) zostają przy Lucide 1.72.0 (`LICENSES/lucide.txt`).

## 10. Kadr nagłówka = zdjęcie (fotografia)

Nagłówek Dziś pokazuje **fotografie** (wyjątek z rozdziału 9). Nowe kadry tego rodzaju (np. więcej zimowych scen, żeby się nie powtarzały)
zamawiamy według tego rozdziału, nie według stylu B. Wszystko inne z karty obowiązuje: koszt w rejestrze, plansza i wybór Filipa przed
podpięciem, kontrola ramek i brzegów, kontrast, wagi.

**Model i wzorzec:** Nano Banana Pro (`gemini-3-pro-image`), 2K, proporcje 21:9. Obraz wejściowy: arkusz 2×2 z czterech obecnych zdjęć
nagłówka (`assets/ui/dzis/kadry/<id>-960.webp`), tylko jako odniesienie klimatu, światła i kadrowania, nie do kopiowania miejsc.

**Klimat obecnych zdjęć (wzorzec, 1.12.2026):** dokumentalna fotografia, pochmurne zimowe światło, chłodne i przygaszone barwy,
lekko spłowiałe; jedna albo dwie dorosłe osoby biegające w czarnych zimowych strojach (czapka, kurtka, legginsy), w średnim planie,
z boku albo od tyłu; zwyczajne polskie miejsca: polna droga, stadion z bieżnią, bulwar nad rzeką, park z ławką, osiedle, ulica z
latarniami; śnieg płatami, mokry asfalt, mgła.

**Prompt (co do słowa, po angielsku; po nim jedno zdanie opisu sceny):**

> Documentary winter photograph in a 21:9 panoramic format, shot on a 35 mm lens at eye level, natural overcast light, cool muted
> desaturated colors, slightly faded like the attached reference photos (match their mood, light, color grading and framing, but show a
> new place). An ordinary Polish town or park in winter: patches of old snow, wet asphalt, bare trees, light mist. One adult runner (or
> two) in black winter running clothes (beanie, jacket, tights) at a medium distance, seen from the side or from behind, face not
> recognizable (turned away, small or in shadow). The clothes are completely plain: no marks, logos, lettering, emblems, badges or
> strips with text anywhere on the beanie, jacket, gloves or tights (not even a tiny one on the collar, chest, sleeve or hem), and
> plain shoes with no logo. Never a child. No text, no letters, no numbers, no signs with writing, no logos, no brand marks on clothes
> or shoes, no watermarks, no frame, no border. COMPOSITION (header of a mobile app: a date and a large greeting are printed over the
> BOTTOM-LEFT corner and two round buttons over the BOTTOM-RIGHT corner): the runner sits in the middle band, slightly right of center,
> not in the bottom-left corner; the bottom 30 percent is calm and fairly dark (ground in shadow, path, road) with no bright spots; the
> scene must still read when the left and right 5 percent are cropped away. Draw only the photograph: no user interface of any kind, no
> buttons, no arrows, no greeting or date text, no bars, panels or overlays (the app adds them later).

**Zasady:**
- **Bez interfejsu w obrazie:** opis kompozycji (gdzie aplikacja kładzie datę, powitanie i przyciski) mówi, czego NIE zasłaniać, a nie co narysować.
  1.12.2026 model raz narysował w kadrze napis „BOTTOM-LEFT Hello greeting!” i dwa okrągłe przyciski ze strzałkami; stąd ostatnie zdanie promptu.
  Kadr z przyciskami, napisem powitania, paskiem albo innym elementem interfejsu odpada bez dyskusji (kontrola rogów przed planszą).
- **Ludzie:** tylko dorośli, twarz nierozpoznawalna (odwrócona, mała, w cieniu); żadnych prawdziwych osób ani znanych miejsc.
- **Bez napisów i marek:** szyldy i tablice rejestracyjne rozmyte albo poza kadrem. Odzież całkowicie gładka: żadnych znaków, logo, napisów,
  emblematów ani pasków z tekstem; buty bez logo (zdanie „The clothes are completely plain…” w prompcie). 1.12.2026 trzy z sześciu wybranych
  kadrów miały mimo zakazu „no brand marks” drobne logo albo litery na kurtce (pod kołnierzem, na rękawie, na dole), czwarty czytelną twarz
  z profilu. Kadr z jakimkolwiek znakiem na odzieży albo butach odpada, choćby miał kilka pikseli.
- **Pora i pogoda w nazwie i w `kadry.json`:** `zima-<miejsce>` (jeden myślnik, bez cyfr), `pora_dnia` `dzien` albo `zmrok` (zimą zmrok
  od 16:00 do 7:00), `pogoda` `null`, `snieg` albo `deszcz`; świt pokazuje się w ciągu całego dnia, więc zamawiamy dzień albo zmrok.
- **Eksport i wagi:** 960×411 i 1280×549 WebP, limity 50 / 80 kB (zdjęcia dziś 42–50 / 70–79 kB), kolor `tlo` = ciemny odcień kadru
  (każdy kanał ≤ 96).
- **Kontrast:** symulacja nagłówka 390 i 360 px (ramka 184 px, `cover`, gradient nagłówka, data, powitanie, przyciski), najgorszy piksel;
  data ≥ 4,5:1, powitanie i przyciski ≥ 3:1; wynik w polu `kontrast` w `kadry.json` (zdjęcia z 1.12: data 9,37–11,69:1).
- **Warianty:** po 2 na scenę. Każdy kadr PRZED planszą obejrzany w 100% na pełnej rozdzielczości (biegacz, odzież, buty, auta, szyldy
  w powiększeniu); na planszę idą tylko czyste, w podglądzie nagłówka 390 px obok obecnych zdjęć; wybiera Filip.
- **Nazwy nowych kadrów** nie mogą powtarzać starych adresów (pamięć podręczna telefonu pokazałaby stary plik).
