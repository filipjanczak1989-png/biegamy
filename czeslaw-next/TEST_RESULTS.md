# Wyniki

## Vision | runda 6

Chromium headless bez GPU i WebGL, wejście 640 × 480, identyczny wzorzec z OffscreenCanvas, prawdziwe wagi i detektor pose-detection 2.1.3, TFJS 4.22.0. Przed to 640, po to 160 dla tego samego MultiPose z siatką 160. Kolejność poniżej, także odwrotna para. Zimny wynik osobno, dalej p50/p95 w ms metodą najbliższej rangi. Kolumna spóźnień oznacza przekroczenie 250 ms, niezależnie od jakości. Mała próba, p95 jest maksimum. Zajętość komputera zmienna.

| Silnik | Szer. | Wątki | Limit FPS | Zimny | Pobranie | Transfer | Tensor | Inferencja | Odczyt | Obróbka | DOM | Wynik | FPS | Spóźnione |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| wasm Multi | 640 | 1 | 15 | 3801.7 | 0.11/0.18 | 0.34/30.69 | 27.88/288.08 | 381.03/1624.63 | 0.02/0.04 | 0.12/5.93 | 0.07/0.08 | 424.05/1925.84 | 1.46 | 10/12 |
| wasm Multi | 160 | 1 | 15 | 659.8 | 0.1/0.2 | 0.19/1.14 | 3.55/10.82 | 251.68/971.33 | 0.02/0.03 | 0.13/0.32 | 0.06/0.07 | 256.14/975.83 | 3.04 | 7/12 |
| cpu Multi | 640 | 1 | 5 | 8595.53 | 0.12/0.23 | 1.92/3.67 | 149.28/163.65 | 8203.47/9470.86 | 0.03/0.11 | 0.31/0.76 | 0.07/0.08 | 8291.57/9637.82 | 0.12 | 3/3 |
| wasm Multi | 320 | 1 | 5 | 954.22 | 0.1/0.56 | 0.3/3.95 | 9.33/66.71 | 308.46/785.72 | 0.02/0.04 | 0.13/0.48 | 0.07/0.08 | 321.35/798.14 | 2.58 | 9/12 |
| wasm Multi | 160 | 2 | 5 | 2241.18 | 0.1/0.66 | 0.42/13.77 | 9.19/32.77 | 285.47/1182.29 | 0.02/0.06 | 0.13/0.27 | 0.06/0.08 | 290.03/1216.78 | 2.05 | 7/12 |
| wasm Single | 640 | 1 | 15 | 522.13 | 0.12/0.34 | 0.28/4.74 | 43.23/246.22 | 350.74/1128.45 | 0.02/0.6 | 0.13/0.64 | 0.07/0.09 | 395.84/1203.02 | 1.79 | 12/12 |
| cpu Multi | 160 | 1 | 5 | 5684.43 | 0.3/0.32 | 1.72/1.99 | 119.24/137.46 | 8395.88/9264.9 | 0.12/0.24 | 0.34/1.73 | 0.08/0.09 | 8536.22/9389 | 0.11 | 3/3 |
| wasm Multi | 160 | 1 | 15 | 760.96 | 0.11/1.03 | 0.32/3.66 | 4.99/13.78 | 308.88/2082.97 | 0.02/0.09 | 0.15/0.35 | 0.07/0.08 | 314.32/2092.91 | 1.9 | 12/12 |
| wasm Multi | 640 | 1 | 15 | 939.44 | 0.11/0.12 | 0.63/4.56 | 37.74/93.63 | 289.45/1593.23 | 0.02/0.03 | 0.15/1.75 | 0.06/0.08 | 350.79/1689.36 | 1.81 | 11/12 |

Pobranie to createImageBitmap, transfer do początku obsługi wiadomości, tensor obejmuje skalowanie i przygotowanie detektora, inferencja to wykonanie grafu. Odczyt obejmuje data lub dataSync. DOM mierzy aktualizację jednego pola, bez renderowania ekranu. FPS zawiera odstępy. Skrypt profil/proba.mjs uruchamiano przez import w kontekście strony Studio. Próba dwóch wątków wymagała izolacji COOP/COEP, a SinglePose osobno podstawionych lokalnych wag tfhub.dev/google/tfjs-model/movenet/singlepose/lightning/4. Wagi nie są częścią repozytorium. [Kod pomiaru w bibliotece](https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/movenet/detector.js).

**Wniosek.** Na tym komputerze Vision nie zapewnia wiarygodnego treningu w czasie rzeczywistym. Mniejszy tensor skraca przygotowanie w WASM, lecz dominuje inferencja. CPU zwraca wynik po limicie 4 s, co odtwarza mechanizm awarii. Tylko narzędzie pomiarowe pozwala czekać do 30 s. W Studio dostępna pozostaje seria ręczna.

W osobnej próbie profilu oszczędnego z wirtualną kamerą i prawdziwymi wagami po ok. 30 s odczytano p50/p95 323,5/510,8 ms, 2,8 kl./s i 56 spóźnionych klatek. Po Stop zero zasobów. Brak dowodu skuteczności na ludziach.

Testy Studio i profilu 28/28, mutacje profilu 9/9 wykryte. Polecenie `node --test tests/czeslaw-next-profil.test.js tests/czeslaw-next-studio.test.js`.

## Race

6/6 testów, 10/10 mutacji wykrytych. Symulator przechodzi pełne 24 i 48 godzin w krokach minutowych, także z przerwą, awarią, utratą GPS i odtworzeniem stanu. Czas na linii między próbkami to interpolacja. Nie jest to pomiar sędziowski.

## Body i Breath

5/5 testów. Pierwsza seria wykryła 8/9 mutacji. Dodano sprawdzenie próby naliczenia w pauzie i ponowiono jedyną niewykrytą zmianę. Teraz 9/9. Test syntetycznych stawów sprawdza przerwanie ruchu przy drugiej osobie, luce i starym pomiarze.

## Brain

4/4 testy, 6/6 mutacji. Próby negacji, nieznanych poleceń, wstrzyknięcia dodatkowego tekstu, nieautoryzowanych poleceń modelu i spóźnionych odpowiedzi.

## Analizy

5/5 testów, 6/6 mutacji. Testy izolacji publicznych pól, braku zgody, niezgodnego czasu i ograniczeń podobieństwa.

## Robotyka

3/3 testy. 5/6 mutacji, po wydłużeniu obserwacji po blokadzie ponownie uruchomiono pozostałą, uzyskując wykrycie 6/6.

## Jedno wejście

3/3 testy integralności, serwera i anulowania. Chromium offline przeszło ręczny przysiad 5/5, pauzę i wznowienie, fazę wydechu, Stop, ruch symulatora, 48 h w Race i wykres. Po powrocie do recepcji zero zadań sesji. Pierwsze sprawdzenie pauzy odczytywało tekst SVG zamiast licznika. Po zawężeniu selektora powtórzono pełny scenariusz.

Wizualnie przejrzano 10 ekranów przy 1366 × 768 oraz start 1920 × 1080 i 390 × 844. Przy próbie bez aktywacji użytkownika brak zdarzeń syntezy. Po aktywacji użytkownika Chromium, 5 prób, pierwszy start syntezy 2197 ms, p50 753 ms i p95 2197 ms. Czas zadań renderera 1,780 s w 22,719 s. Sterta JS 1689296 do 1182480 B. Nie jest to pomiar odsłuchu ani CPU całego urządzenia.

## Android

4/4 testy mostka i wywołanie wygenerowanego zasobu w Node, dla 1500 ms uzyskano 1500 ms. Jedna pierwotna mutacja równoważna, bo Run już zeruje tempo po utracie GPS. Usunięto zduplikowaną kontrolę i rozszerzono test. 6/6 końcowych mutacji wykrytych.

## Integracja i ekosystem

489/489 w zestawie Czesława i zgód. W tym 3/3 testy klubu. Test produkt/przegladarka.cjs zakończony kodem 0, obejmuje trzy szerokości, pauzę, pełną serię ręczną, wydech, Coach, 48 h, Run i powtórkę. Po symulowanym ukryciu karty OBS zachował ekran publiczny, a oddech wrócił do recepcji. Osobna próba kamery testowej z rzeczywistym modelem WASM po Stop pokazała zero zadań, bez komunikatu gratulacji i po 15 s recepcję. Wyniki wirtualnego obrazu nie potwierdzają skuteczności na ludziach.

## Audyt przed RC1

Pierwszy przebieg całego repozytorium dał 5093 zaliczone, 1 porażkę i 1 pominięty. Skaner wywołań zgłosił dziewięć nazw po minifikacji. Po zmianie budowania 7/7 w niezmienionym skanerze, produkt 3/3, generator planów 555/555. Race 8/8, cztery nowe mutacje 4/4. Długa próba Node z wymuszonym GC 26/26, 1500 powtórzeń, 12 odczytów sterty w zakresie 7093624 do 7298976 B, test 100 sesji. To symulacja bez kamery fizycznej.

## Powtórzenie po zmianie bundlera

- Node 24.12.0, `node --test --test-concurrency=2 "tests/*.test.js"`. 5104 testy, 5103 zaliczone, 0 porażek, 0 anulowanych, 1 pominięty, 803586,7805 ms. Test blizny 172 sam zgłosił brak migracji w tym commicie. Nie wykonywano migracji. Podczas pełnego przebiegu dopracowano międzyczasy. Po ostatnim buildzie osobno uruchomiono zestaw Next 226/226, skaner kodu 7/7 i produkt 3/3.
- `node czeslaw-next/mutacje.cjs` w Node 24. Po dołączeniu zależności Studio do kopii roboczej bazowe zestawy przeszły. Wykryte 29/29 mutacji, w tym 9 profilu, 14 Race i 6 Brain. Wyniki częściowo powtarzają wcześniejsze próby, nie sumować. Skrypt wymaga błędu asercji.
- Chromium z wymuszonym brakiem sieci, wyłączonym GPU i WebGL. Rozszerzony scenariusz E2E zakończony kodem 0. Zmiana uczestnika przez Escape wyczyściła pole pytania. Komunikat o bólu zakończył rozmowę. W pliku offline brak widocznego startu kamery. Zero prób HTTP i HTTPS w obserwowanej karcie. Dwa lokalne złożenia dały tę samą zawartość, 221114 bajtów.
- Kontrola wzorców 119 plików tekstowych Next i testów. Brak trafień adresów e-mail, UUID oraz sprawdzanych prefiksów kluczy i tokenów. Nazwy metod przechwytywania tylko w trzech testach. Skan nie obejmuje historii Git, binariów ani wszystkich możliwych formatów sekretów.

## Powtórzenie z nieruchomego commitu

Na 943f8e97 przed próbą i po niej identyczny HEAD oraz czysty katalog roboczy. Node 24.12.0, `node --test --test-concurrency=2 "tests/*.test.js"`, kod 0. Z 5104 testów zaliczono 5103, porażek 0, anulowanych 0, pominiętych 1 (blizna 172, migracja poza commitem). Czas 393121,7293 ms. Po uzupełnieniu dokumentacji sprawdzono lokalne odnośniki i sumy części makiety, ponowiono 6/6 testów produktu i modelu robota.

## Studio wieloekranowe i Smart Mirror

Porównanie wykonano w pięciu osobnych oknach jednego Chromium headless, bez GPU i WebGL. Pierwsze okno to Mirror, drugie Control. Następnie dołączyły Reception, Robot i OBS. Ten sam proces, rzeczywiste wagi MultiPose Lightning 1 na WASM i wejście syntetyczne 640 × 480. Test przeglądarkowy podmienia źródło kamery. Dane pomiarowe pochodzą z rzeczywistego workera. Okna pomiarów po rozgrzaniu trwają około 20 s. Spóźnienie obejmuje cały wynik powyżej 250 ms, percentyle dotyczą samej inferencji.

| Przebieg | Okna | Wyniki | FPS | p50 ms | p95 ms | Spóźnione |
|---|---:|---:|---:|---:|---:|---:|
| Pierwszy | 2 | 55 | 2,75 | 285,5 | 628,2 | 40 |
| Pierwszy | 5 | 46 | 2,25 | 345,2 | 715,3 | 41 |
| Po ograniczeniu pracy w bezczynności | 2 | 73 | 3,65 | 199,3 | 571,4 | 24 |
| Po ograniczeniu pracy w bezczynności | 5 | 65 | 3,20 | 241,9 | 381,8 | 32 |

Przy pięciu widokach przepustowość spadła w obu próbach. Zmienna dostępność pamięci i stała kolejność prób ograniczają porównanie. Nie wykazano przyczyny całej różnicy. Bez pomiaru sprzętowego, bez kwalifikacji liczenia. Nakładka nie ma interfejsu do dodawania powtórzeń.

Chromium potwierdziło równoległe parowanie pięciu ról na pętli zwrotnej, ręczny licznik w obu widokach, pauzę i wznowienie między oknami, Stop, oddech oraz ponowne połączenie po odcięciu sieci Mirror na 5,5 s. Zestaw stref 6/6, prezentacja 5/5, Race 9/9. Odtwarzalny skrypt mutacji 46/46, w tym 11 stref i 6 prezentacji. Wizualna kontrola wykryła konflikt klasy tabliczki postaci z licznikiem oraz zaokrąglenie mety 24 h. Dodano sprawdzenie położenia wyniku i test 240 pętli.

Odtwarzanie przez `node czeslaw-next/produkt/przegladarka.cjs` z ustawionym BM_CHROMIUM. BM_AUTOMAT=1 sprawdza tempo pokazu bez klikania Dalej. BM_STREFY=1 wybiera test pięciu ról. BM_MODEL=1 razem z BM_STREFY pobiera wagi i porównuje wydajność. Bez tej opcji zestaw ról działa bez internetu. BM_WIDOKI=1 odświeża zrzuty, więc stosować wyłącznie w kopii roboczej. Test rzeczywistego modelu nie wymaga fizycznej kamery.

Next 238/238. W Chromium pełny automatyczny przebieg bez pomijania rozdziałów, 17/17 na ekranie 1366 × 768, oba rozmiary pionowe, brak próby HTTP w pracy z pliku. Zasymulowany obraz i punkty w osobnej próbie na serwerze lokalnym. Potwierdzono brak samoczynnego przyrostu wyniku oraz zakończenie strumienia i workera po Stop. Pierwsze podejście do wstrzyknięcia atrapy nie aktywowało domeny Page w narzędziu Chromium. Po korekcie ponowiono scenariusz.

Po złożeniu wieloekranowego buildu pełna regresja Node z równoległością 2 zakończona kodem 0. Z 5116 testów zaliczono 5115, 0 porażek, 0 anulowanych i jedno pominięcie (blizna 172, brak migracji w tej gałęzi). Czas 408110,5365 ms. Podczas tej próby aktualizowano instrukcje i narzędzie pakowania poza kodem produktu.

## Vision po 0.1 Alpha

[Warunki, błędy i komplet pomiarów](lab/README.md). Trzy przebiegi CPU na silnik. Na tym wzorcu żadna konfiguracja nie spełnia obu celów stabilnie. Wybrany zestaw produktu, laboratorium i stref 12/12. Po przejściu na lokalne pliki pięć okien Chromium ponownie przeszło scenariusz synchronizacji i utraty połączenia. Dwa okna 4,05 FPS, p50/p95 inferencji 197,1/351,8 ms i 20 spóźnień na 81 wyników. Pięć okien 5,25 FPS, 149,5/240,1 ms i 5 spóźnień na 105 wyników. Nie wyciągać z tego wniosku, że dodatkowe okna przyspieszają analizę.

Interfejs i kadr 11/11 w zestawie urządzenia, prezentacji i produktu. Chromium offline przeszło menu diagnostyki, 17 widoków, oba ekrany pionowe i reakcję na sztuczne zasłonięcie kostki. Ponowny test pięciu okien zakończony kodem 0. Przejrzano zrzuty, w drugiej iteracji włączono przerwanie tylko podczas mowy i skorygowano podgląd w wersji wieloekranowej.

Run. 28/28 w zestawie proba, run, urzadzenie, prezentacja i produkt. Chromium offline przeszło interwały z pauzą, odłączenie GPS i tętna, powrót oraz Replay. Przejrzano zrzuty po zmianie skali. Pierwsze uruchomienia mutacji przerwane z powodu zależności Replay od analiz. Po rozdzieleniu 53/53 wykryte, w tym 7 nowych. Bez urządzeń terenowych.

Po dodaniu kontraktu 8/8 w parze integracja i proba, 252/252 w całej grupie czeslaw-next, 62/62 mutacji po rozdzieleniu reguły odznak od raportów i dodaniu jawnej asercji dla spóźnionego zamknięcia sesji.

Regresja uruchomiona po Run dała 5124 zaliczone, 1 błąd, 1 pominięty. Test 420 wykrył lokalne wagi bez reguły binarnej. Po kompresji pięciu lokalnych plików potwierdzono zgodność bajtów i manifestu 23/23, a zestaw lab oraz 420 przeszedł 9/9. Bez zmian testu 420 i reguł repozytorium.

Robot, produkt i prezentacja 16/16. Cały katalog mutacji 69/69 wykrytych. Chromium offline przeszło rozłączenie podczas próby, zatrzymanie, ponowną próbę i odbiór. Obejrzano widok dwóch ramion.

Po zmianie Race 20/20 w zestawie Race, produkt i prezentacja. Zestaw Next 261/261, mutacje 74/74. Chromium offline przeszło 48 h, zmianę strategii i odnowienie akceptacji, przypomnienie i międzyczasy. Test wysokości wykrył 1103 px zamiast 1080. Po korekcie i ponownym obejrzeniu 1920 × 1080 bez przewijania. Oba pionowe widoki mieszczą się na ekranie. Drugi przebieg całego repozytorium dał 5137 zaliczonych, 1 błąd w 420, 1 pominięty. W tym czasie działały też inne procesy testowe. Po ich zakończeniu 420 przeszedł 5/5. Nie uruchamiać jednocześnie testów tworzących pliki tymczasowe i skanu całego drzewa.

Po zmianie mostka 265/265 testów Next i 82/82 mutacji. W tym 8 testów Androida. Zasób silnik.html z esbuild 0.25.12 sprawdzony w Node VM. Utworzenie biegu, odtworzenie w pauzie oraz odmowa po błędnej inicjalizacji przeszły. Brak narzędzi java, javac, gradle, adb i kotlinc w PATH.

Powtórka całej regresji bez Chromium, node --test --test-concurrency=2 "tests/*.test.js". Wynik 5143 testy, 5142 zaliczone, 0 błędów, 1 pominięty z powodu migracji poza commitem. Czas 596,4 s. Przebieg rozpoczął się przed zakończeniem zmian mostka Androida. Końcowy zestaw 265 testów Next sprawdzono również niezależnie po zmianach.

0.3 Alpha. 270/270 testów Next, 89/89 mutacji. Chromium przeszło plik offline, trzy układy lustra w dwóch rozdzielczościach, zmianę uczestnika, awaryjne przerwanie, utratę widoczności kostki, odmowę kamery, emulację interfejsów ChromeOS z deviceMemory 2, pięć okien i ponowne połączenie. 37 zrzutów po zmianach oraz 28 bazowych. Wyniki realnego modelu na syntetycznym wejściu w lab/PROBY.md.

Pełna regresja uruchomiona z 7c81406c przed kolejną iteracją biblioteki dała 5147 zaliczonych, 0 błędów i 1 pominięty test migracji na 5148. Czas 425,1 s. Próbę przeprowadzono bez przeglądarki. Biblioteka, Body i strefy po zmianach 15/15. Sprawdzono czasy pięciu zestawów i wygenerowanie wszystkich ilustracji w Chromium.

## Głos po bibliotece

13/13 testów repertuaru i powiązanych modułów. 98/98 mutacji wykrytych. Chromium offline, emulacja odmowy, 40 pokazów i próba 10 powitań w laboratorium zakończone poprawnie po naprawie współdzielenia kolejki. Pierwszy ponowny start przeglądarki zatrzymany przy niskiej wolnej pamięci, kolejny przeszedł bez zmiany progu. Pomiar System.Speech opisany w GLOS.md.

## Próby odporności

Pełny przebieg rozpoczęty po 39be1446 wykonał 5158 testów w 480,10 s. 5157 przeszło, 0 błędów, 1 pominięta migracja. W trakcie tej próby trwała praca nad Ultra, więc wynik nie stanowi regresji zamrożonego końcowego commitu. Osobno 16/16 testów Race i wykryte 104/104 mutacje.

Polecenie `node --expose-gc czeslaw-next/lab/trwalosc.mjs 10000` zakończyło 10 000/10 000 sesji w 7047 ms czasu rzeczywistego, CPU procesu 7594 ms. p95 cyklu sesji wyniosło 1,46 ms. Po 5000 zdarzeń utraty widoku i 5000 sesji ręcznych pozostał taki sam zestaw aktywnych zasobów Node (1). Sterta po wymuszonym GC po pierwszym tysiącu 5814 KiB, po ostatnim 5592 KiB. Dziesięć odtworzeń 48 godzin zawodów z przerwą, luką GPS i restartem zgadzało się ze wzorcem tego samego silnika. To przyspieszone testy logiki. Brak sprzętu, pracownika modelu, dźwięku oraz fizycznej pracy przez dwie doby.

Chromium offline po poprawce. Widok ultra-tempo początkowo wymagał 1103 px wysokości. Zmiana samego marginesu nie wystarczyła. Po dostosowaniu minimalnej wysokości głównego obszaru oba scenariusze Ultra mieszczą się w 1920 × 1080. Test potwierdza wynik 1:39:00 dla 15 km i odchylenie +540 s oraz obsługę przekroczenia limitu liczby okrążeń.

Po 48cc5abd. Testy łącza i produktu 7/7. Jedna przerwana próba wyłączona z wyników. Po poprawce pełne przebiegi 65,0 s oraz 67,2 s na syntetycznych scenach w Chromium. Wyniki w lab/PROBY.md.
