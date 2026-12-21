# Pomiary Alpha

| Środowisko | Obserwacja | Granica interpretacji |
|---|---|---|
| Windows, Node 24.12.0, dwa procesy testowe, fe880029 | 836,20 s pełnej regresji w świeżym klonie | Czas zestawu nie mierzy czasu odpowiedzi aplikacji |
| Chrome, World w One, symulator | Dwa przejścia po zmianie dnia po 26 m, 10 pkt. Odczyty 60 i 46 FPS. Ostatnie przejście po zmianie trenera 60 FPS | Odczyty chwilowe. Wcześniej przestój przy 1 m. Brak potwierdzenia stabilności długiej sesji |
| APK offline | 0.1 zajmuje 4 056 149 B, 0.2 zajmuje 2 808 743 B, 0.3 zajmuje 2 826 542 B | Nowa ikona zwiększa rozmiar względem 0.2 o 17 799 B. Sprawdzono piksele, bez oceny czasu instalacji |
| Gradle offline | 0.3 w 98 s po ponowieniu dostępu do pliku R.jar. 7 z 35 zadań wykonanych od nowa | Ciepły cache, nie jest to czas pierwszej instalacji SDK |

Chrome miał również przerwany przebieg na etapie pakietu offline. Dziennik wskazał przekroczenie czasu, bez potwierdzonej przyczyny. Ponowienie przeszło bez zmiany limitu. Brakuje profilu RAM, GPU, p95 i długiego testu Vision na sprzęcie docelowym. Nie uruchamiano wielu ciężkich prób jednocześnie.

Świeży klon e14b0f48062f761112b4ec9e340426cadae3c402. Instalacja z nowym cache npm, 23/23 składników, próba restartu dwóch procesów. Pełna regresja 5032 zaliczone, 0 błędów, 1 pominięty (migracja poza commitem), 103 zestawy, 460,60 s. Osobno One 103/103, World 8/8, Next 1/1. Wykryte mutacje 32/32 i 10/10. Po testach czyste drzewo Git. Różnica między dwoma czasami przebiegu może wynikać z obciążenia komputera. Nie jest podstawą do wniosku o przyspieszeniu programu.

Alpha IX. Na 800 m i 7 m/s test niezależny wymaga czasu 800/7 s przy kroku 450 ms. Wcześniej doliczano resztę klatki po mecie. Nowy test sprawdza również liczbę bramek. Próba Chrome z symulowanym opóźnieniem i utratą kontekstu dotyczy odzyskiwania stanu w otwartej karcie. Nie potwierdza trwałego wznowienia po zamknięciu procesu.

[Pomiar zapisów Studio](POMIAR_STUDIO.md) na 355c8e34. W jednej próbie przy 500 syntetycznych klientach p95 operacji zapisu wyniósł 21,72 ms. Ponowne otwarcie i odtworzenie zajęło 52 ms. Bez pomiaru sieci ani równoległych klientów.

World po 355c8e34. Na 26 metrach obserwator DOM widział jedną aktualizację licznika punktów. Odczyt 48 FPS. Ostatnia klatka przed sztucznym opóźnieniem 683 ms zajęła 0,4 ms logiki oraz 2,1 ms wywołania renderera. To czas po stronie JS bez pomiaru ukończenia pracy GPU. Brak podstaw do porównania średniego FPS. Próg przerwy pozostaje powyżej 500 ms.

Alpha XI • dwie nieudane próby World w pełnym scenariuszu przy ustawieniu Medium. Pauza na 19 m po 683 ms i na 0 m po 749 ms. W drugiej próbie obserwator animacji strony odnotował też 1182 ms odstępu. Sterta JS według performance.memory 17 519 054 B przed, 13 347 168 B na końcu pomiaru. To dwa odczyty, bez wniosków o wycieku lub czasie GPU. Obie karty widoczne bez utraty WebGL. Dokładnej pauzy na 1 m nie odtworzono w tych próbach.

World po zmianie • Chrome bez interfejsu, Medium. Samodzielna próba --world osiągnęła 26 m, 10 pkt, odczyt HUD 36 FPS i 758 ms maksymalnego odstępu obserwatora. W pełnym przebiegu 26 m, 10 pkt, odczyt 35 FPS, maksimum 654,5 ms na starcie obserwacji. Pomiar obserwatora obejmuje rozruch przed pierwszą klatką gry. Nie jest to średnia FPS. Wymuszone przerwy odpowiednio 682 i 686 ms zatrzymały grę. Obie próby przeszły wznowienie po przejściu na Low oraz odtworzenie kontekstu i zapis. Różne obciążenia maszyny, brak dowodu na jedną przyczynę wcześniejszych pauz.

Alpha XI • node one/proba.mjs --meta. Chrome, Low, symulator bieżni 190, tryb Przygoda. Od startu do 800 m w 03:22 obserwator requestAnimationFrame zanotował 6067 wywołań, maksymalny odstęp 100 ms, zero odstępów powyżej 150 ms. To częstotliwość wywołań, nie pomiar pracy GPU. Bez utraty WebGL i pauzy. Sterta JS według performance.memory od początku i co 200 m w bajtach 22168870, 18162777, 17544887, 12441990, 12900233. Punkty odpowiednio 165, 330, 495 i 660 na kolejnych ćwiartkach. Razem z powtórką i sprawdzeniem historii 209544 ms. Jeden przebieg na Low nie wyklucza przestojów na innych ustawieniach.

## Kalendarz trenera po eeb2b3f7

Uruchom node one/proba-terminow.mjs na gałęzi z narzędziem odbiorowym po pełnej regresji. Każdy rozmiar korzysta z odrębnej próbnej bazy SQLite. Czas od pierwszego zapisu przez ponowienie i przeniesienie przez granicę roku albo odwołanie do odczytu przez zawodnika, łącznie z asercjami w tej części. Percentyl to element o numerze zaokrąglonym w górę w posortowanej próbce. Pojedynczy przebieg bez rozgrzewki.

Konta | p50 ms | p95 ms | maks. ms
---|---|---|---
5 | 30,07 | 103,46 | 103,46
25 | 34,83 | 141,92 | 147,54
100 | 29,65 | 49,67 | 232,82
500 | 26,13 | 33,10 | 92,78

Poza pomiarem sprawdzono porównanie obu ról, odmowę dla trenera innej organizacji, odmowę zapisu zawodnikowi, odczyt po zamknięciu i otwarciu bazy, powiadomienia i konflikt starej wersji. Sesje zawodników wykonywano kolejno. Pomiar lokalnych metod bez sieci, HTTP, renderowania oraz 500 równoległych połączeń. Nie należy z różnicy percentyli wnioskować o przyspieszeniu wraz z liczbą kont.

Alpha XII • Chrome --meta, symulator World. 800 m, 660 pkt, 16 obręczy i 4 bramki, kolejny start i zapis, 209 320 ms z powtórką. Na pierwszej trasie między wywołaniami requestAnimationFrame 12 101 odstępów, mediana 16,6 ms, p95 16,9 ms, maksimum 366,3 ms, dwa powyżej 150 ms. Percentyle liczone po mecie metodą najbliższej rangi. Sterta JS według przeglądarki 21 266 978 B przed i 12 468 134 B po. Dwie próbki nie wykluczają wycieku. Brak utraty WebGL i przestoju na metrze w tej próbie. Nie jest to pomiar opóźnienia sprzętowego ani dowód naprawy przestoju.

Synteza systemowa • Chrome z wyciszeniem. Odczyt listy bywa pusty przed voiceschanged. Zdarzenie startu nastąpiło po 1074 i 198,2 ms w jednej kolejnej próbie na każdym z dwóch głosów. Wyniku nie można traktować jako pomiaru dźwięku ani porównania jakości. Brak pomiaru Piper i obciążenia na docelowych konfiguracjach.

## ST-07 • koszt sprawdzenia wersji
Windows, Node 24.12.0, baza SQLite w pamięci. Skrypt node one/pomiar-migawki.mjs tworzy wyłącznie sztuczne obciążenie JSON. Pięć rozgrzewek i 100 odczytów, mediana dolna i p95 w ms. Podczas obu serii trwała osobna regresja. Dla 742 B przed 0,0236 i 0,0555, po 0,0199 i 0,0365. Dla 758902 B przed 4,6311 i 14,2706, po 0,0222 i 0,0457. Do porównania bazowego skopiuj wyłącznie skrypt obok seria-sqlite.mjs ze stanu 63d8c6cd. Nie ekstrapoluj na czas odpowiedzi HTTP. Koszt pełnego zapisu nadal zależy od długości historii.

## Iron Engine • Chrome i World
- Próba --world w trakcie zmian. Pauza ręczna przez 550 ms bez ruchu i bez kolejnych żądań animacji w ramce. Wymuszona luka 699 ms, logika i wywołanie renderera poprzedniej klatki 0,2 i 3,5 ms. Przełączenie na Low, utrata i odtworzenie WebGL, wznowienie oraz zapis punktów. Próbnik obejmujący zmianę profilu przed grą wykazał też 1148,7 ms przerwy.
- Pierwsze --meta przerwane na 565 m po 420 pkt. Pauza klatka, zarówno odstęp RAF, jak i maksymalny krok 848,7 ms. Kontekst WebGL zachowany. 423 pominięcia na 4712 wywołań, maksymalna seria 8. Pomiar na bramkach początkowo nieodświeżony. Nie zidentyfikowano źródła luki ani historycznego zatrzymania na 1 m.
- Po korekcie odświeżania pomiaru na bramkach i co ok. 1,5 s oraz dodaniu obserwatora długich zadań w teście, drugie --meta w Chrome Low. 800 m, 660 pkt, 16 obręczy, 4 bramki. Drugi start, Stop i dwa wyniki w historii gry. 209390 ms razem. 12128 odstępów RAF, p50 16,6 ms, p95 16,8 ms i maks. 116,6 ms. Najdłuższy krok gry 149,7 ms. 737 pominięć przy niegotowym rendererze, seria do 4. Sterta JS 21727428 i 13486756 B. Brak długich zadań zarejestrowanych przez obserwator w tej próbie. Pomiary nie są dowodem stałego FPS, braku wycieków lub usunięcia przyczyny wcześniejszej pauzy.

Nocny przebieg na Windows, Node 24.12.0. Na d98d197f regresja w odseparowanym klonie trwała 2053,144 s według zegara testów. Czas obejmuje przerwy środowiska. Pojedyncze próbki wolnej pamięci podczas prac od ok. 229 MB do 1,09 GB. Wolne miejsce przed wydaniem ok. 3,42 GB. Są to parametry hosta, nie pomiar pamięci aplikacji. Brak przypisanego pomiaru CPU syntezy i testu wielogodzinnego. Zestawy ciężkie uruchamiano kolejno.

2b9076c82c83562ec98e198b8b5f51df682193cb • 800 m na stabilnej kopii, Chrome --meta, wejście symulowane. 209733 ms z powtórką, wynik 660 pkt, 16 obręczy, 4 bramki. Dla 12104 odstępów RAF p50 16,6 ms, p95 17,1 ms i maksimum 432,8 ms. Jedna luka powyżej 150 ms między 600 m a metą. Silnik pominął 1052 renderowania. Bez utraty WebGL. Zgłoszenie pamięci na mecie 12814390 B, brak miary całego procesu i GPU. Nie ustalono przyczyny wcześniejszego przestoju. Odstępy RAF nie są pomiarem liczby wyświetlonych klatek.

bc345e36a7e899db2a300070af8c9ba99eaf8120 • Chrome na zamrożonej kopii, próba World 26 m, 10 pkt. Próbnik renderera 435 klatek, 27 pominiętych, jedna ponad 150 ms, maks. RAF 687 ms. Pamięć JS w próbniku 20 971 988 → 14 587 834 B. Bez utraty WebGL. Krótka obserwacja nie wyjaśnia historycznego przestoju i nie rozstrzyga o wyciekach.

Trust Chain • lokalny SQLite w pamięci, test pomiar-biegu.test.mjs. W jednym przebiegu przed commitem licznik i pierwsza strona zajęły 0,79 / 0,78 / 6,53 ms dla 10 / 100 / 1000 zdarzeń. JSON 1355 / 2714 / 2756 B. Pełne przejście po stronach po 20 wpisów bez braków i powtórek. Czas licznika uwzględnia sprawdzanie aktualności, zależy od liczby zdarzeń. Bez pomiaru sieci ani deklaracji p95.

Trust Chain • Chrome 26 m / 10 pkt, odczyt 30 FPS, bez utraty WebGL. Próbnik przed wstrzyknięciem awarii miał 508 klatek, jedną powyżej 150 ms (699,2 ms). Późniejszy maxRaf 683,1 ms obejmuje celowe opóźnienie 650 ms w proba.mjs. Tych dwóch okien nie należy mieszać ani wnioskować z nich o przyczynie historycznego postoju przy 1 m.

ORG-012 • Windows, Node 24.12.0, syntetyczny odbior-studia.mjs. 5 aktywnych wizyt, 5 różnych stanowisk, 4 kolejne otwarcia. Przykładowy przebieg przed commitem 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba dał 169, 146, 74 i 13 ms dla całych faz z otwarciem i zamknięciem SQLite, 16384 B pliku po zamknięciu. Operacje sekwencyjne w jednym procesie, bez pomiaru obciążenia sieci. Dwie równoległe próby HTTP ostatniego miejsca obejmuje odbior-restart.mjs.

W zamrożonym klonie 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba ten sam skrypt dał 146, 134, 73 i 13 ms. SQLite po zamknięciu 16384 B. Próbki po jednym przebiegu, bez wnioskowania o przyspieszeniu. Nie mierzono szczytowego CPU ani RAM serwera w izolacji.

World • 20fec08893715b7343738e743dc9f98570690154, Chrome --world, osobno po regresji. Symulator osiągnął 26 m, 10 pkt. Obserwator strony w oknie rozruchu miał 495 odstępów, jeden powyżej 150 ms (1095 ms). Sterta JS 20400713 i 12531176 B na końcach okna. Wskazanie 30 FPS jest chwilowe. Po wymuszonym opóźnieniu 650 ms nastąpiła pauza przy 667 ms, 341 pominiętych żądań na 615, najdłuższa seria 6. W osobnej symulacji WEBGL_lose_context pełna pauza, powrót obrazu, stały dystans do ręcznego wznowienia i zapis. Brak dowodu przyczyny wcześniejszego postoju.

WORLD-706 • próba --meta po --world w tym samym klonie, nowy proces i profil. Wynik negatywny. Trasa 800 m na Low zatrzymana w 02:58 na 706 m, 550 pkt. Maksymalny odstęp RAF i kroku 599,2 ms, jedna luka powyżej 150 ms, 2311 pominiętych z 10713 wywołań, najdłuższa seria 3. Brak sygnału utraty WebGL. Na moment odczytu lista długich zadań pusta. Brak wpisów nie wyklucza opóźnionego dostarczenia zdarzeń.

Na d6ce3e3ccfae936cde653f7fb2e37cecce51a389 gra zachowuje w pamięci pięć ostatnich odstępów powyżej 150 ms lub przerw kroku powyżej 500 ms. Pole canvas.dataset.pomiar po pauzie zawiera listę slad. Wszystkie czasy w ms. raf to odstęp znaczników requestAnimationFrame, realnie to odstęp wejść do callbacku, zwloka to różnica performance.now() względem bieżącego znacznika, krok to odstęp od ostatniego kroku gry. pominiete mierzy serię oczekiwania na gotowość, logika i render dotyczą poprzedniej narysowanej klatki po stronie JS. Nie jest to pomiar GPU. Wznowienie zeruje punkt odniesienia. Test --meta po błędzie czeka 200 ms na dodatkowy odczyt i nadal kończy się błędem.

Chrome --world przed zapisem tej wersji, wymuszona pauza na 32 m. Ślad raf 665,9, realnie 665,8, zwloka 0,6, krok 665,9, pominięto 0, logika 0,2, render 3,3. Symulacja utraty WebGL, przywrócenie i zapis OK. Wcześniejszy odczyt 24 FPS nie jest średnią ani testem fizycznego sprzętu.

Ponowna próba --meta na d6ce3e3ccfae936cde653f7fb2e37cecce51a389 przeszła. 800 m w 03:22, 660 pkt, 16 obręczy i 4 bramki. 209815 ms łącznie z ponownym startem, zapisem drugiego wyniku i kontrolą dwóch wpisów historii. 12077 odstępów RAF, p50 16,6 ms, p95 17 ms, maks. 349,5 ms, dwie luki ponad 150 ms, najdłuższy krok 383 ms. 3851 pominiętych z 12078 żądań. Nie przeliczaj percentyli RAF na FPS renderera. Pamięć JS na początku i końcu 21547002 oraz 12971168 B. Nie mierzono całej pamięci procesu, GPU ani CPU. W logu sukcesu konsola skróciła zagnieżdżone wpisy śladu. Przy błędzie ślad wypisywany w JSON. Przyczyna pauzy w poprzedniej próbie nadal nieustalona.

## WORLD-START • pierwsza klatka

Windows, Chrome --world, c2aea49901beb9ff90e83eb123d23e3cca0cddb9. Przy starcie widoczna karta, bez utraty WebGL. Zatrzymanie na 0 m, 0 pkt. Druga klatka, odstęp znaczników RAF 765,6 ms, wejścia do obsługi oddalone o 25,8 ms, opóźnienie drugiego wywołania 1 ms. Pierwszy znacznik poprzedzał wejście o ok. 740,8 ms. Logika i render poprzedniej klatki po 0 ms. Stary zegar włączał ten czas do pierwszego kroku. Teraz bazą jest co najmniej moment wejścia do pierwszego callbacku po starcie lub wznowieniu. Późniejsze kroki nadal obejmują pominięte klatki. Bez zmiany limitu 500 ms.

Test ze śladem początkowym i rzeczywistą przerwą 600 ms. Najpierw brak funkcji, później serwer odmówił wydania zmienionych zasobów (503), po aktualizacji dwóch sum 14/14. Lokalna próba po poprawce przekroczyła 26 m, 10 pkt pomimo odstępu RAF 766,4 ms przy starcie. Celowa blokada na 32 m dała pauzę 683 ms. To inny przypadek niż historyczny WORLD-706. Dla --meta log JSON zawiera czas próby, czas zadań wątku renderera z CDP w sekundach, zmiany widoczności i pięć ostatnich anomalii. Czas zadań nie mierzy całego CPU ani pracy GPU.

## WORLD-706 • diagnostyka na d9e2d3dafc85f336e82ba7c937fa277f592e64f5

W klonie pierwsza próba --world skończyła się z nieaktywnym przyciskiem Start po stałym oczekiwaniu 3 s. Kolejna weszła do gry, 19 m i 0 pkt. 30 kolejnych pominięć, krok 515,8 ms przy RAF 16,6 ms. W obu przypadkach błąd testu. Sprawdzić stan gotowości i komunikat startowy przed próbą kliknięcia, zachować asercję oraz ograniczenie czasowe.

Dwie próby --meta Low, symulator, każda w nowym profilu. Obie niedokończone. Na 613 m interwał RAF był regularny, 30 kolejnych wywołań trafiło na niegotowy renderer, krok 516,1 ms. Na 197 m między wejściami upłynęło 675,8 ms (zwłoka 642,7 ms), następnie na 198 m krok 648,7 ms. To dwa różne ślady. Karty widoczne, bez zgłoszenia utraty kontekstu. Brak potwierdzenia zapisu mety. Starszy sukces na d6ce3e3c miał maksymalny krok 383 ms i mniej pominięć na całej trasie niż obecnie na 613 m. Nie ma kontrolowanego porównania obciążenia systemu. Pamięć obejmuje stertę JS. Nie ustalono przyczyny wcześniejszego zdarzenia na 706 m. Nie zmieniano progu pauzy. Próby powstrzymane przez kontrolę wolnej pamięci nie są przejściami gry.

Końcowe odczyty z konsoli Chrome (kolejno 613 i 198 m)

```json
[
  {
    "m": 613,
    "pkt": 495,
    "pauza": "klatka",
    "silnik": {
      "klatki": 9329,
      "pominiete": 7962,
      "ponad150": 0,
      "maxRaf": 50.39999999999418,
      "maxKrok": 516.1000000000058,
      "seria": 0,
      "maxSeria": 30,
      "slad": [
        {
          "m": 613,
          "raf": 16.60000000000582,
          "krok": 516.1000000000058,
          "realnie": 16.59999990463257,
          "zwloka": 1.2999998092709575,
          "pominiete": 30,
          "logika": 0.6000001430511475,
          "render": 3.8999998569488525
        }
      ]
    },
    "stan": "Symulacja bez sprzętu. Suwak reguluje rytm. Strzałki zmieniają tor. Esc kończy grę.",
    "utrata": false,
    "czas": "02:34",
    "pamiecPo": 12879470,
    "klatki": 9342,
    "luki": 1,
    "max": 216.40000000002328,
    "pamiec": 21756858,
    "widocznosc": [
      [
        3686.0999999046326,
        "visible"
      ]
    ],
    "dlugieZadania": [],
    "doMs": 159344,
    "p50": 16.60000000000582,
    "p95": 17.099999999998545,
    "probki": 9340,
    "czasWatkuS": 18.140639,
    "czasProbyS": 155.82093160000002
  },
  {
    "m": 198,
    "pkt": 115,
    "pauza": "klatka",
    "silnik": {
      "klatki": 3014,
      "pominiete": 2575,
      "ponad150": 1,
      "maxRaf": 648.7000000000044,
      "maxKrok": 648.7000000000044,
      "seria": 0,
      "maxSeria": 14,
      "slad": [
        {
          "m": 197,
          "raf": 33.69999999999709,
          "krok": 250.1999999999971,
          "realnie": 675.8000001907349,
          "zwloka": 642.7000001907363,
          "pominiete": 13,
          "logika": 0.20000004768371582,
          "render": 1.7999999523162842
        },
        {
          "m": 198,
          "raf": 648.7000000000044,
          "krok": 648.7000000000044,
          "realnie": 6.799999952316284,
          "zwloka": 0.8000001430482371,
          "pominiete": 0,
          "logika": 0.20000004768371582,
          "render": 1.5
        }
      ]
    },
    "stan": "Symulacja bez sprzętu. Suwak reguluje rytm. Strzałki zmieniają tor. Esc kończy grę.",
    "utrata": false,
    "czas": "00:50",
    "pamiecPo": 13024254,
    "klatki": 3037,
    "luki": 1,
    "max": 648.7000000000044,
    "pamiec": 23713522,
    "widocznosc": [
      [
        4025.2000000476837,
        "visible"
      ]
    ],
    "dlugieZadania": [],
    "doMs": 54847,
    "p50": 16.60000000000582,
    "p95": 16.89999999999418,
    "probki": 3031,
    "czasWatkuS": 5.809877999999999,
    "czasProbyS": 51.2189908
  }
]
```
