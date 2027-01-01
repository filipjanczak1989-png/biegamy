# Jeden trening — cała historia

**BiegaMy One · laboratorium następnego wydania · ASTRA CLOUD II**

Otwórz **Trening.html** w przeglądarce i przeciągnij **Poranek.fit** na kartę lub wybierz **Wczytaj trening**. Naciśnij **Odtwórz**. W sekcji **Wykresy** wskaż dwa miejsca, aby porównać odcinek z trasą. Pod wykresem jest tabela. Na dole strony zmienisz wariant A/B i wybierzesz jeden z 15 przykładów. Pliki HTML są samodzielne.

**Galeria.html** zawiera 29 pozycji, powiększenie, nawigację strzałkami i podpisy źródeł. **Operacja.mp4** pokazuje działający dziennik One w Chromium, na koncie syntetycznym. Od wyboru pliku przez odtwarzanie, wykres i okrążenia do potwierdzonego zapisu. Narzędzie automatyczne przekazuje plik do okna wyboru, systemowe okno nie jest nagrywane. Znacznik kursora jest dodany na potrzeby filmu. Odstępy klatek ograniczono do 0,033–2,4 s. Film nie służy do pomiaru czasu.

## Decyzja dla Dyrektora

Polecam **B**. Po wczytaniu od razu widać wynik, mapę, jeśli zapisano pozycje, oraz odtwarzanie. Dalsze dane mają nazwane miejsca. A sprawdza się przy czytaniu od początku do końca, bez dotykania zakładek. Po przejściu do wykresu w A trzeba jednak wracać do mapy. B pozwala podczas wskazywania odcinka zachować trasę obok wykresu albo nad nim.

| Poranek.fit, tekst 100% | Cała strona A | Początek wykresu A od góry | Podsumowanie B | Przejście do wykresów B |
|---|---:|---:|---:|---:|
| 360 × 800 | 2912 px | 1655 px | 1243 px | 1 dotknięcie |
| 1366 × 768 | 2341 px | 1222 px | 902 px | 1 kliknięcie |

W obu wariantach uruchomienie odtwarzania po otwarciu wyniku wymaga jednej aktywacji. Pomiar dotyczy wysokości dokumentu laboratoryjnego. Nie mierzy odczuwanej wygody ani czasu decyzji człowieka.

## Ile czynności naprawdę ubywa

Start w dzienniku zawodnika z zamkniętymi sekcjami. Liczę aktywacje kontrolek aplikacji, w tym otwarcie systemowego wyboru. Wskazanie pliku w systemie liczę osobno. Bez przewijania i bez dodatkowych decyzji przy konflikcie pomiarów.

| Cel | PRZED · 4f58b290 | PO · integracja | Wskazania pliku |
|---|---:|---:|---:|
| Odtwarzanie | 5 | 2 | 1 → 1 |
| Przygotowanie zapisu i odtwarzanie | 7 | 3 | 2 → 1 |
| Jak wyżej z zatwierdzeniem | 8 | 4 | 2 → 1 |

PRZED to rachunek kroków na zbadanych kontrolkach. Filtry → analiza pliku → wybór → Mapa i Replay → Odtwórz. Zapis dodatkowo wymagał rozwinięcia importu, własnego wyboru pliku i potwierdzenia. W próbie PRZED stwierdzono dwa widoczne pola na obu szerokościach. Nie mierzono czasu całej operacji PRZED. PO to Wczytaj trening → Odtwórz → Do dziennika → Potwierdzam. Przeciągnięcie zastępuje otwieranie okna. Film zawiera też dobrowolne czynności poznawcze. W podglądzie offline celowo nie ma zapisu do konta.

## Audyt języka karty, importu i map

| Wcześniejszy element | Zmiana |
|---|---|
| Choose File / No file chosen, odpowiedniki niemieckie | Wczytaj trening, Zmień plik, Wybierz plik z okrążeniami. Ukryte natywne pole dostaje plik z przycisku. |
| Mapa i Replay, Replay w błędzie | Trasa, Odtwarzanie, opis błędu po polsku |
| bpm, /km, /min | ud./min, min/km, kroków/min przy biegu |
| Pauza, Początek jako polecenia | Wstrzymaj, Od początku. Pauza pozostaje nazwą zdarzenia. |
| Skrótowa data i liczba odcinków | Dzień, odmieniony miesiąc i rok, polskie formy liczby odcinków w opisie mapy |

Próby w de-DE, en-US i pl-PL obejmowały wybór, wszystkie sekcje, odtwarzanie, wskazanie, podmianę, błąd i powtórzenie importu. Wartości kontrolne z karty i odtwarzania to **4,859 km**, **5:34 min/km**, **31 grudnia 2026**, **86 ud./min**, **120 m n.p.m.**. Funkcja czasu dla 4320 sekund zwraca **1 godz. 12 min**. Zegar na ekranie zachowuje krótką postać 27:03. Nazwy plików, marek, GPS, FIT, GPX i TCX pozostają bez tłumaczenia. Systemowe okno i jego komunikaty zależą od Windows lub Androida. To audyt ścieżki treningu, nie wszystkich ekranów One.

## Granice i dowody

- Konto i dane są syntetyczne. Karta analizuje plik w pamięci. Ślad nie jest przywracany z dziennika po zamknięciu. Zapis dotyczy podsumowania i okrążeń zgodnie z kontraktem One. Ścieżki demonstracyjne 5, 9 i 15 przedstawiają wpis ręczny, porównanie i brak trwałego zapisu pozycji. Nie ustanawiają zgody. Rzeczywista próba dwóch źródeł w One kończy się jednym wpisem po wyborze zegarka.
- Przykłady 1–4, 6–12 i 15 korzystają z plików wygenerowanych z próbek. Maraton 42,195 km, ultra 60 km. Przykład 13 przerywa odczyt, 14 otwiera tę samą zawartość dwukrotnie. Osobno sprawdzono uszkodzony FIT podczas oglądania poprzedniej karty.
- Chromium · 288 ustawień widoków wyniku, wykresów, okrążeń i odtwarzania. Dwa motywy, tekst CSS 100/150/200/300%, 320×568, 360×800, 390×844, 412×915, 768×1024, 1024×768, 1366×768, 1920×1080 i 800×360. Zero wykrytych poziomych przepełnień strony i widocznych badanych kontrolek mniejszych niż 24 px lub wychodzących poza szerokość. Przy 300% potrzeba przewijania pionowego. To pomiar karty, bez powłoki One.
- axe-core w dziewięciu stanach 360 px nie zgłosił naruszeń sprawdzanych reguł A/AA. To nie jest certyfikat. Próba dotykowa 360 px z CPU 4× wolniejszym, ograniczonym ruchem, mocniejszym kontrastem i sześcioma obrotami tam i z powrotem. Jasny motyw oraz ograniczenie liczby jednoczesnych wykresów pomagają skupić uwagę. Przy sterowaniu kciukiem górne przyciski i precyzyjne końce odcinka wymagają próby w dłoni. Nie oceniono fizycznego M12, słońca, czytnika ani zmęczenia wzroku z udziałem człowieka.
- Galeria i prototyp przy odłączonej sieci, treść HTML wczytana przez Playwright, zero żądań HTTP. Polityka Chromium blokowała adresy file:// w tym środowisku. Próbę otwarcia dwuklikiem zlecam do odbioru lokalnego.
- Wyniki w dowody/, skrypty w proby/. Instrukcja dla Astry Lokalnej w LOKALNA.md, granice integracji w KONTRAKT.md.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & USER EXPERIENCE
