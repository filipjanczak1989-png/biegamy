# BiegaMy One • W rytmie kroku II

[Otwarcie](index.html) · [Centrum dnia](dzien.html) · [Analiza](bieg.html) · [Porównanie](galeria/index.html) · [Film](galeria/demo.mp4) · [Wyniki testów](QA.md)

## Uruchomienie

Z katalogu **one/astra** w repozytorium lub z głównego katalogu rozpakowanego ZIP uruchom `python3 -m http.server 3000 --bind 127.0.0.1`. Otwórz [V2](http://127.0.0.1:3000/v2/) lub [V1](http://127.0.0.1:3000/). Serwer statyczny zapewnia wspólne pochodzenie dla Canvas i fotografii. Otwarcie plików przez file:// może blokować pobieranie PNG. V2 używa logo, fontu, dwóch zdjęć i licencji z katalogu nadrzędnego.

Wybierz ikonę słońca lub księżyca w nagłówku. Wybór zostaje w localStorage pod kluczem astra2. Parametr ?theme=light lub ?theme=dark wymusza motyw konkretnego widoku.

## Trzy sceny

1. **Strona główna.** Pierwszy kadr pokazuje wysiłek z bliska. Następnie rzeczywisty widok telefonu zmienia się po wyborze „Mój dzień” albo „Analiza”. Link obok telefonu otwiera pełny widok. Po zdjęciu założycieli i zapowiedzi Czesława przestrzeń otwiera się na góry World. Finał wraca do autentycznego gestu na mecie.
2. **Centrum dnia.** Wybór dnia aktualizuje zdjęcie, tytuł, wskazówki, etapy, stan zegarka i okno planu. W niedzielę plan zawiera 2 km rozruchu, 10 km biegu ciągłego oraz 2 km schłodzenia. Dotknięcie słupka lub strzałki zmienia odczyt. Wysokość słupka oznacza zaplanowaną intensywność, szerokość odpowiada proporcji czasu albo dystansu w obrębie sesji. Tygodniowy pasek pokazuje najwyższą intensywność dnia. Wykresy poniżej opisują ostatnie siedem dni do środy, niezależnie od przeglądanego dnia planu. Wybór wiersza odsłania wartości dobowe.
3. **Analiza.** Dotknij kilometra, uruchom odtwarzanie lub przesuń suwak pod mapą. Zmień kolor trasy, powiększ ją i przeciągnij. Na małych ekranach początkowo widać znaczniki co 2 km. Po przybliżeniu pojawiają się pozostałe. Dwie serie mają osobne skale. Zakres wybiera się co 500 m. Dotknięcie wiersza odcinka ustawia jego granice. Odtwarzanie pełnej trasy kończy się celebracją. Przycisk rekordu dotyczy najlepszego z czterech powtórzeń.

## Podpis i komponenty

Trzy pochylone kreski są skrótem wizualnym rosnącego wysiłku. Ten sam kierunek powtarza się w obramowaniu telefonu, wypełnieniach tygodnia i cyklu oraz w ukośnym przejściu między widokami. Kreski pojawiają się też podczas ładowania. Znak BiegaMy zachowuje kadrowanie z One. W jasnym motywie stosujemy jego oryginalny ciemny wariant. Czesław ma animowany znak z trzynastu linii. Nie jest to zapis pomiaru ani mowy.

| Element | Dark Performance | Light Editorial |
| --- | --- | --- |
| Tło / powierzchnia | #09090B / #18191C | #F8F5ED / #EDE9DE |
| Tekst / pomocniczy | #F9F6EF / #BDBDC2 | #1D1916 / #655F57 |
| Pierwsza / druga seria | #FF702F / #8EDFEA | #B73A08 / #00687B |
| Fotografia | Ciemny las, ciepłe światło boczne | Jasne góry, kadr pod światło |
| Mapa | Grafit, granatowa rzeka, jasne drogi | Papier, turkus, jasne ulice i zielone brzegi |

Bazowy pomarańcz #E8561E łączy oba motywy. Przyciski używają #FF722E z ciemnym tekstem. Barlow Condensed ExtraBold Italic wyznacza nagłówki i wyniki, Arial obsługuje opisy i cyfry tabelaryczne. Pola treści mają od 4 do 5,6% marginesu. Kalendarz, filtr danych, przyciski ikon i selektory mają minimum 44 px wysokości. Krótkie etapy można również wybrać dużymi strzałkami. Motyw jasny zmienia sposób kadrowania, tonalność, krawędzie panoramy, wykresy i kartografię.

Wspólne pliki to core.css, core.js, theme.js i icons.js. Każdy ekran ma oddzielny dokument, style i skrypt. studio.js generuje pliki na urządzeniu. Żaden ekran nie wymaga WebGL, konta ani zewnętrznych usług. Obrazy w galerii i nagranie nie są pobierane przez widoki aplikacji.

## Inspiracje i źródła

- [Nike Running](https://www.nike.com/running) prowadzi od dużego hasła do wyboru odpowiadającego potrzebie biegacza. [Sport w Awwwards](https://www.awwwards.com/websites/sports/) dostarczył punktów odniesienia dla skali postaci, m.in. Equinox i Carlos Sainz, oraz oszczędnej typografii na pejzażu Sail Racing. Inspiracją z [Taycana](https://www.porsche.com/usa/models/taycan/taycan-models/taycan/) jest oddzielenie parametrów od opowieści o produkcie, a z [TrainingPeaks](https://www.trainingpeaks.com/coach-features/) przejście od kontekstu planu do pojedynczego odcinka. Przegląd dotyczył publicznych materiałów i miniatur, bez kopiowania zasobów.
- Zdjęcia [medali](https://filipjanczak1989-png.github.io/biegamy-assets/gal-08.webp) i [mety](https://filipjanczak1989-png.github.io/biegamy-assets/gal-07.webp) pochodzą z archiwum BiegaMy wskazanego przez o-nas.html. Opis filozofii parafrazuje tę samą stronę. Oryginał zdjęcia pary z V1 zachowano w para.webp.
- day.webp, sport.webp, world.webp, ruch.webp i tor.webp są materiałami koncepcyjnymi AI. Postacie nie są klientami ani trenerami. World to zapowiedź artystyczna. Lucide i Barlow Condensed na licencjach w ../Lucide.txt i ../OFL.txt.

## Granice demonstracji

Wszystkie aktywności, wiadomości, cykl przygotowań, synchronizacja, odczucia i wskazówki to lokalne przykłady. Czesław wybiera gotowy tekst. Nie łączy się z modelem ani zegarkiem. Dwa sąsiednie dni interwałów służą ilustracji ostrzeżenia. Forma i regeneracja są samooceną w skali 1–5. Obciążenie oznacza minuty ukończonego ruchu. Każdy trend ma własny zakres od minimum do maksimum, więc wysokości różnych wierszy nie są porównywalne. Przerywany okrąg oznacza brak pomiaru. Przykładowe strefy nie mają zastosowania medycznego.

Miasto i pętla są fikcyjne. Położenie odpowiada dystansowi wzdłuż ścieżki SVG. Animacja przechodzi przez próbki w stałym przyspieszonym rytmie. Wykres ma 200 próbek po 50 m. Tempo i tętno bazują na sekwencji V1. Suma czasów daje 48 min, tętno jest ważone czasem. Kadencja, wysokość i moc są symulowane, długość kroku wynika z tempa i kadencji. Profil terenu pokazano w dwóch wymiarach. Brak danych historycznych do rekordów życiowych.

Studio eksportuje 3 szablony w 3 rozmiarach. Domyślnie nie rysuje trasy. Wariant mapy w tym stanie pokazuje linię tempa. Po świadomym włączeniu śladu pomija po kilometrze na obu końcach, bez nazwy miejsca, mapy bazowej, danych osobowych i współrzędnych. Kształt może być rozpoznawalny. Przed podłączeniem realnych aktywności potrzebne będą strefy prywatności i ponowna zgoda przy eksporcie. Generator jedynie pobiera obraz.

Zachowano V1 z e03cb74f3fa0f891fe48cf184e8c4c5fdb638953. Zmiany ograniczono do one/astra/v2. Brak integracji z API, serwerem One, bazą i produkcją.
