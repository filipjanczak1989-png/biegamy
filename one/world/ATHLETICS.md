# BiegaMy Athletics · odbiór laboratoryjny

W menu World wybierz **BIEGAMY ATHLETICS**. To symulator. Strzałki w lewo i prawo wybierają sąsiedni tor w treningu. Strzałki góra i dół zmieniają prędkość o 1 km/h. P zatrzymuje i wznawia, C zmienia kamerę, Esc kończy. Powrót do zapisanego stanu wymaga przycisku „Wznów zapis”. Przy zawodach pozycję prowadzi model konkurencji.

Do interwałów wybierz „Założenia odcinka”. Wpisanie km/h lub użycie plusa czy minusa przełącza symulator na stałą prędkość. Postój zatrzymuje zawodnika również w trybie ręcznym. Tempo jest w sekundach na kilometr, cel wyniku lub obiegu w sekundach. Dla prowadzenia po segmentach wybierz „Według odcinka”. Lampy odtwarzają harmonogram niezależnie od opóźnienia zawodnika. Dla tempa 240 s/km sprawdź 100 m po 24 s i 400 m po 96 s.

## Współrzędne i zegar

- `bieznia.mjs` liczy w metrach, bez współczynników zależnych od profilu grafiki. `m` to droga, `u` to współrzędna wzdłuż pierwszego toru w treningu swobodnym. Na zewnętrznym torze przekroczenie 400 m drogi nie zalicza mety. W konkurencjach ze startem przesuniętym `u` stanu oznacza postęp od startu, a `pozycja()` zwraca punkt konkurencji. Pełne obiegi konkurencji zapisujemy co 400 m od startu. Ostatnie niepełne 400 m wchodzą do wyniku.
- `lekko.mjs` liczy międzyczasy co 100 m oraz narastające pary metrów i sekund na granicach struktury. Stoper nie nalicza pauzy. Próba z krokiem powyżej 500 ms zatrzymuje się przed zmianą odległości. Nie używa bram gry do zaliczania kolejnych 800 m.
- Podstawa wymiarów to [World Athletics, Technical Information](https://worldathletics.org/about-iaaf/documents/technical-information), Technical Rules 2026 TR14, TR16, TR17.5, Facilities Manual 2019 §2.2.1 oraz plan oznaczeń 2.2.1.6a. Jest to wizualizacja wybranych konkurencji, bez homologacji i bez stref zmian sztafet.

## Integracja One

- Własny plan przychodzi przez istniejący `planWorld`. Szczegółowe cele One zostają w panelu gospodarza. Do ramki trafia dozwolona projekcja czasu, dystansu, rodzaju i powtórzeń. Ręczne tempo stadionu służy wyłącznie symulacji. `krokWorld` przekazuje indeks. Zmiana struktury unieważnia stary kursor.
- `stadionWorld` przenosi migawkę do panelu. Host szereguje żądania istniejącego Atlasu. `zapisStadionu` potwierdza zapis w zakresie bieżącej osoby i organizacji. Przy awarii sprawdź ostatni potwierdzony punkt. Po wygaśnięciu sesji ponownie zaloguj tę samą osobę. Nie przedłużaj sesji z ramki.
- Zapis co 10 s czasu treningu, po zmianie odcinka, na pauzie i na końcu. Jeden punkt wznowienia i do 12 prób wirtualnych w stanie Atlasu. Rozpoczęcie kolejnej jednostki może nadpisać niedokończoną. Powrót do dnia w One pokazuje metry wirtualne. Żadnego zapisu jako rzeczywisty wynik, modyfikacji celu tygodnia, punktów ani rekordu rzeczywistego.
- Bez hosta próby są dostępne do przeładowania. Rekord w tej funkcji oznacza najlepszą zachowaną próbę o tym samym dystansie i torze startowym. Duch interpoluje międzyczasy.

## Wiesław · do przeglądu przez opiekunów głosu i treści

`zawody` używa przekazanych funkcji `mow(tekst,stan)` i `cisza()`. Źródłem czasu, numeru etapu i różnicy tempa jest bieżąca próba. Stan powitania to `witaj`, odcinka i obiegu `liczy`, ostrzeżenia i końca odpoczynku `zegarek`, ostatniego okrążenia `macha`, zakończenia `brawo`. Priorytet zachowują pauza i wyciszenie. Głos lokalny PL jest opcjonalny. Nie ma połączenia z mikrofonem. Portret i Alive pozostają w obecnej warstwie. Publiczne tablice 3D czytają wyłącznie etykietę wydarzenia i liczniki. Miejsce obok pomiaru czasu pozostaje wolne.

## Powtarzanie kontroli

Z katalogu repozytorium po przygotowaniu zależności One, Node 24, Python z Playwright i Chromium. Przeglądarka musi obsługiwać WebGL 2. Opcjonalnie ustaw BM_CHROMIUM na ścieżkę do Chromium.

```sh
node one/przygotuj.mjs
node --test one/world/qa/stadion.test.mjs
node one/world/qa/stadion-dystanse.mjs
mkdir -p wyniki/plan wyniki/restart wyniki/dlugi
python3 one/world/qa/stadion-plan.py wyniki/plan
python3 one/world/qa/stadion.py wyniki/restart --restart
python3 one/world/qa/stadion.py wyniki/dlugi --dlugi
python3 one/world/qa/stadion-profile.py /sciezka/do/Laboratorium wyniki/profile
python3 one/world/qa/metryki.py wyniki/profile/*.json
```

Skrypt planu podaje krótki demonstracyjny zestaw w odpowiedzi dnia. Próba długa używa ręcznych 18 km/h i wymaga około 33 minut plus czas ponownego wejścia. Test profili mierzy rzeczywiste odstępy wysyłania klatek na ścieżce symulowanej w 1001 krokach. Nie jest testem prędkości biegu w czasie rzeczywistym.
