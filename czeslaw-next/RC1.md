# Czesław Next 1.0 | przegląd przed RC1

**Decyzja techniczna: wstrzymać wydanie.** Dostępny jest build do niezależnego audytu. Najważniejszą przeszkodą w Studio jest opóźnienie pomiaru sylwetki. Na badanym torze WASM wiele wyników przekroczyło 250 ms. Do prezentacji wybierz sterowanie ręczne. Brak APK i kwalifikacji sprzętowej.

## Stan wersji prezentacyjnej

[Instrukcja uruchomienia Studio i galeria 27 ekranów](STUDIO.md) opisuje nowszą wersję. Wariant jednoekranowy działa jako plik i z lokalnego serwera. Opcjonalny koordynator pięciu widoków stosuje parowanie i synchronizację w pamięci. Przeglądarka przetwarza obraz lokalnie i rysuje szkielet. Połączenie kamery z automatycznym liczeniem pozostaje zablokowane. W aktualnej wersji powtórzenie wymaga ręcznego potwierdzenia.

Nie odnaleziono odrębnego raportu niezależnej recenzji w dyskusji PR ani udostępnionych materiałach projektu. Weryfikacja wykonana w tej gałęzi nie zamyka tej bramki.

## Pierwsze uruchomienie

1. Z izolowanej kopii gałęzi otwórz [czeslaw-next.html](../czeslaw-next.html) w przeglądarce lub uruchom w katalogu repozytorium `node czeslaw-next/produkt/serwer.cjs`. Wejdź na http://127.0.0.1:8080/czeslaw-next.html. Zakończ serwer przez Ctrl+C.
2. W panelu sprawdź dostępność funkcji i ustaw głos. Przejdź do Studio, wybierz przysiad bez kamery. Po demonstracji dodawaj powtórzenia przyciskiem lub strzałką w prawo. Sprawdź pauzę, wznowienie, Stop i powrót do recepcji. Escape zatrzymuje sesję. Ukrycie karty wraca do recepcji.
3. Run i Race korzystają z zegara symulacji. Coach pokazuje przykładowe dane. W Robot poruszają się wyłącznie elementy rysunku. Zestawienia publiczne bez zatwierdzonego źródła mają pozostać puste.
4. Dopisz `?diag=1` do adresu lokalnego, aby zobaczyć liczniki. Liczba zadań dotyczy sesji. Zegar interfejsu działa także w recepcji. `?obs=1` to osobny widok transmisji.
5. Dopiero po dopuszczeniu próby sprzętowej użyj `node czeslaw-next/produkt/serwer.cjs --kamera` i wypisanego URL. Pobranie wag wymaga curl i internetu. Dla diagnostyki dopisz `&diag=1`. Zgoda na kamerę następuje osobno. Samodzielny plik nie pobiera wag.

[Start](produkt/widoki/start.jpg) · [Studio](produkt/widoki/studio.jpg) · [Oddech](produkt/widoki/oddech.jpg) · [Run](produkt/widoki/run.jpg) · [Race](produkt/widoki/race.jpg) · [Coach](produkt/widoki/coach.jpg) · [Robot](produkt/widoki/robot.jpg) · [Głos](produkt/widoki/glos.jpg) · [Klub](produkt/widoki/klub.jpg) · [Panel](produkt/widoki/panel.jpg)

## Macierz dowodów

| Status | Zakres potwierdzenia | Granica |
|---|---|---|
| Gotowe i zweryfikowane lokalnie | Otwarcie offline, ręczna seria, pauza, Stop, wydech, nawigacja, wykres w Chromium | Jeden silnik przeglądarki. Brak oceny czytelności z 3 m |
| Gotowe i zweryfikowane lokalnie | Testy reguł Core, odrzucania nieznanych odpowiedzi, przerwania mowy i cofnięcia pamięci sesji | Nie ma połączenia z modelem zewnętrznym |
| Działające w symulatorze | Run, odtwarzanie próbek, strefy, Race 24/48 h z awarią, okrążenia, Coach, klub | Brak dowodu dokładności GPS, wyników zawodów lub wpłat |
| Działające w symulatorze | Ruch chwytaka, gniazda, gesty i awarie | Sprawdzanie wybranych punktów nie obejmuje całej bryły ramion |
| Wymagające testu sprzętowego | Vision dla 11 ruchów, kalibracja, TV, WebGL, dźwięk, wibracja, pilot | Syntetyczne punkty i model na sztucznym obrazie nie potwierdzają rozpoznawania ludzi |
| Wymagające zgody właściciela | Dane uczestników, okres przechowywania, model, dostawca głosu, integracje, publikacja | Dozwolone wyłącznie próby odizolowane |
| Niedokończone | Rozmowa przez mikrofon, fonemy, synteza strumieniowa, pełna integracja planu trenera i wyników, FIT, kadencja, projekt mechaniczny i kosztorys całości ([wycena części makiety](robotyka/MAKIETA.md)) | Zobacz [blokady](BLOCKERS.md) |
| Zablokowane | Android i próby GPS/BLE przy wygaszonym ekranie | Brak kompilatora i urządzenia. [Projekt i instrukcja](android/README.md) |
| Zablokowane | Trening automatyczny na docelowym stanowisku | Brak walidacji sprzętowej i niestabilna przepustowość |

## Architektura i bezpieczeństwo

- Źródła produktu są w `produkt`. Składanie pobiera SVG z istniejącego Studio, style, katalog ćwiczeń i progi odznak. Adapter kamery zwraca jedynie lokalną nakładkę i jakość podglądu. Body uruchamia się z wyłączonym pomiarem z obrazu. Każda zmiana kontraktu kamery wymaga ponownego złożenia i testu z prawdziwym workerem.
- Core obsługuje zdarzenia i priorytety rozmowy. Brain akceptuje od dostawcy wyłącznie klucz znanej odpowiedzi i odrzuca spóźnione odpowiedzi. Katalog lokalnych komunikatów i wspólny kanał mowy ograniczają wypowiedzi. Część sesji ma własny stan w interfejsie. Niezależny audyt powinien sprawdzić każdą ścieżkę omijającą kolejkę Core.
- Vision analizuje obraz w lokalnym wątku. Core nie potrzebuje klatek ani punktów. Dopóki ładowany jest kod z CDN, istnieje ryzyko zmiany zależności. Przed dystrybucją wymagane lokalne kopie o sprawdzonej integralności. Serwer nasłuchuje na pętli zwrotnej, ogranicza pliki i Host, blokuje mikrofon i geolokalizację. CSP strony zawiera skróty skryptów i stylów. Worker dopuszcza jsDelivr i kompilację WASM.
- Bez produkcyjnych kont, bazy i płatnych wywołań. Pamięć kontekstu jest ulotna. Cofnięcie powinno unieważnić także odpowiedź w locie. Historia Androida nie jest gotowa na urządzenie współdzielone. Nie wpisuj danych osób do prób ani raportów.
- Narzędzie budowania [esbuild](https://raw.githubusercontent.com/evanw/esbuild/main/LICENSE.md) ma licencję MIT. [TensorFlow.js](https://raw.githubusercontent.com/tensorflow/tfjs/master/LICENSE) i [biblioteka detekcji](https://raw.githubusercontent.com/tensorflow/tfjs-models/master/LICENSE) korzystają z Apache 2.0. [Metadane wydawcy](https://www.kaggle.com/api/v1/models/list?search=movenet) zwróciły dla google/movenet w formacie TfJs licencję Apache 2.0 zarówno dla [MultiPose Lightning 1](https://www.kaggle.com/models/google/movenet/TfJs/multipose-lightning/1), jak i [SinglePose Lightning 4](https://www.kaggle.com/models/google/movenet/TfJs/singlepose-lightning/4). Pierwszy wariant obsługuje Studio. Drugi służy wyłącznie do porównania na sztucznym obrazie. Wersję i sumy kontrolne trzech części MultiPose oraz manifestu ustala [lokalny loader](studio/proba.cjs). Przed redystrybucją zweryfikować obowiązkowe noty i pełne zależności Androida. Nie dołączono wag ani kluczy.

## Niezależny audyt i wydanie

Zacznij od [wyników](TEST_RESULTS.md), [decyzji](DECISIONS.md) i [przekazania](HANDOFF.md). Zapisz SHA, wersje narzędzi i warunki testu. Na czystej kopii gałęzi wykonaj z katalogu repozytorium kolejno:

```powershell
npm.cmd exec --yes --package=esbuild@0.25.12 -- node czeslaw-next/produkt/zloz.cjs
git diff --exit-code -- czeslaw-next.html
node --test --test-concurrency=2 "tests/*.test.js"
node js/generator-planu.js
node czeslaw-next/mutacje.cjs
$env:BM_PROBA_STUDIO='1'
node --expose-gc tests/czeslaw-next-studio.test.js
node czeslaw-next/produkt/przegladarka.cjs
```

Ostatni krok wymaga ustawienia BM_CHROMIUM na ścieżkę przeglądarki i wyłączonego łańcucha. Zbadaj także Firefox i Safari, ukrycie karty, klawisze, utratę sieci w czasie startu, Stop podczas opóźnionej odpowiedzi, równoległe zdarzenia mowy i podmianę identyfikatora sesji. Upewnij się, że obca komenda nie może zmienić planu, wykonać obliczeń, wywołać sprzętu ani ominąć zakazu niedozwolonej techniki lub diagnozowania.

### Checklista po zgodzie na sprzęt

- [ ] Sprawdź widoczność przy 1366 × 768 oraz 1920 × 1080 z kilku metrów. Ustawienie z planera potwierdź w praktyce dla każdej pozycji.
- [ ] Na docelowym komputerze przejdź [scenariusze kamery](studio/README.md). Odmów dostępu, zasłoń kamerę, opóźnij model o minutę, naciśnij Stop podczas startu. Po Stop sprawdź kontrolkę i zasoby.
- [ ] Dla każdego ćwiczenia porównaj z ręcznym liczeniem, także po zasłonięciu stawu, wyjściu z kadru i wejściu drugiej osoby. Odrzuć wynik przy braku wiarygodności. Nie zapisuj obrazu.
- [ ] Zapisz backend, FPS, p50 i p95, opóźnienie wyniku, odrzucone klatki, pamięć, CPU i GPU przy starcie i po godzinie. Sprawdź brak podwójnego głosu i powrót do recepcji dla kolejnej osoby.
- [ ] Osobno wykonaj próby telefonu z instrukcji Androida. Nie podłączaj symulatora do silników. Wymagana odrębna ocena konstrukcji i niezależnego wyłącznika awaryjnego.

### Próba instalacji i wycofanie

Do odbioru używaj lokalnego serwera z przypiętego commitu. Przy błędzie zatrzymaj sesję, sprawdź zwolnienie kamery, zakończ serwer i wróć do poprzedniego sprawdzonego artefaktu w osobnym katalogu. Nie zmieniaj bazy, gałęzi głównej ani istniejącego stanowiska. Sam plik HTML nie zastąpi serwera wag. Nie ma wdrożenia do cofnięcia na produkcji.

Dopiero po zamknięciu blokad, przeglądzie Claude'a i decyzji właściciela przygotować osobną integrację w łańcuchu BiegaMy z poprzednim artefaktem do przywrócenia. W razie pomieszania sesji, niekontrolowanego dostępu do danych lub zajętej kamery po Stop przerwać odbiór.
