# Miejsca integracji: Cloud II i Cloud III

Decyzja Dyrektora i Wicedyrektora z 30.12.2026, 01:32. Dwa moduły laboratoryjne, każdy na własnej gałęzi. Integruje wyłącznie Klaudiusz I. Ten dokument mówi, gdzie moduł wejdzie do One, w jakim kształcie i co musi być wtedy prawdą. Nie jest potwierdzeniem, że ktoś go przeczytał.

## Wspólne

1. Baza: `79c83d87` albo nowszy numer `codex/claudius-stabilizacja-133`. Pełny numer bazy w opisie każdej dostawy.
2. Własny katalog, poza `one/`. Pliki `one/` wolno importować i nie wolno zmieniać. Zmiana w nich to propozycja w `PROPOZYCJE.md` w katalogu modułu.
3. Bez Androida, Kotlina, wspólnego UI, `main`, produkcji i płatnych wywołań. Dane wyłącznie syntetyczne. Klucza ani śladu trasy nie wolno dodać do repozytorium, bo jest publiczne.
4. Do włączenia trafia zamrożony numer z testami, listą plików i sposobem wycofania. Przy włączaniu przenoszę kod do `one/`, bo strażnik `inwentaryzacja.test.mjs` nie dopuszcza niczego obok.
5. Autor nie odbiera własnej pracy. Egzamin robi Wicedyrektor, odbiór Astry z rezerwy.

## Cloud II, Sports Intelligence

Gałąź `claude-cloud/maps-and-sports-intelligence`. Zakres: mapy GPS i analiza tras, braki Intervals.icu, statystyki, kontrakty danych dla Wiesława, fundament Replay.

| Miejsce | Co już jest | Kształt, w który ma trafić moduł |
|---|---|---|
| Jeden bieg z pliku | `one/przebieg.mjs`: `czytajPrzebieg`, `przebieg`, `miary`, `kilometry`, `najlepsze`, `roznice`, `profilTrasy` | czysta funkcja na wyniku `przebieg()`. Drugiego czytnika FIT, GPX i TCX nie piszemy |
| Czas, ruch i tempo | `one/rodzaje.mjs`: `zmierzonyRuch`, `pomiarTempa`, `tempoOkresu`, `podstawaSpokojnych` | te same reguły i nazwa podstawy przy każdej liczbie. Własnej definicji tempa nie ma |
| Dane dla Wiesława | `one/kontrakt-wieslawa.mjs`, `daneOTempie`, wersja 3 | nowe pole to propozycja wersji 4: wartość, jednostka, podstawa, okres, liczba biegów, powód braku |
| Intervals.icu | `one/convergence/intervals.mjs`, próbny serwer `intervals-probny.mjs` | opis brakujących pól i testy na próbnym serwerze. Działającej integracji nie zmieniamy |
| Mapa biegu w telefonie | od bazy 4 polecenie mostu `przebieg {sesja}` oddaje `{strefa, zdarzenia, komunikaty}`. `zdarzenia` to dziennik native-run-v1, dokładnie wejście `zNativeRun(zdarzenia,{silnik})` z `one/mapy/zrodla.mjs` (eddef4a5) | moduł jako zasób aplikacji. Ekran nie ma sieci, więc mapa jest bez podkładu, a trasa nie wychodzi z telefonu |
| Bieg z telefonu | most `most-1`, polecenie `trening`, kontrakt Native Run v1 | `szczegoly.jakosc.ocena` idzie razem z dystansem. Analiza nie traktuje „słabej” jak „pełnej” |
| Replay | nic | czysta funkcja: przebieg na klatki. Bez ekranu |

**Zgody, które blokują włączenie, a nie pracę w laboratorium:**

- Zgoda na Intervals (`intervals-1`) mówi: „Nie zapisujemy tętna, snu, tras ani notatek. Nie wysyłamy tych danych dalej i nie przekazujemy ich modelom AI.” Tętno albo trasa z Intervals wymaga nowego tekstu, decyzji Dyrektora i pytania każdej osoby od nowa. Pierwsza zgoda obejmuje tylko nowe dane.
- Trasa z telefonu zostaje w telefonie, a trasa z pliku w przeglądarce. Mapa ma więc liczyć i rysować tam, gdzie są dane, bez wysyłania śladu.
- Podkład mapy z internetu zdradza okolicę dostawcy podkładu. Laboratorium rysuje sam kształt trasy. Dostawca podkładu to osobna decyzja.
- Udostępnienie mapy dopiero z zasłoniętym początkiem, końcem i miejscami powrotów. Kryterium: NR-02, `native-run/dane/PROPOZYCJE.md`, „Trasa i prywatność”.

## Cloud III, Wiesław Intelligence

Gałąź `claude-cloud/wieslaw-intelligence`. Widziany checkpoint: `0315862b`, katalog `wieslaw-lab/`. Zakres: rozumienie i Haiku, pamięć rozmowy, osobowość, bezpieczeństwo dialogu, Voice Pack PL, wymowa, koszty.

| Miejsce | Co już jest | Kształt, w który ma trafić moduł |
|---|---|---|
| Model | parametr `rozmowca` silnika `one/czeslaw/silnik.mjs`, kontrakt 1 w `rozmowca.mjs` | obiekt `{rozumienie, wypowiedz}`. `null` musi dawać dokładnie dzisiejszego Wiesława |
| Dostawca Haiku | `one/modele/dostawcy.mjs`, próba na gałęzi `claude/proba-haiku` | poprawka opisu dostawcy. Drugiego adaptera nie ma |
| Koszt i pamięć podręczna | `one/modele/koszt.mjs` | osobne funkcje owijające `rozmowca`: budżet na osobę i miesiąc. Klucz pamięci zawiera konto i organizację |
| Bezpieczeństwo | `czeslaw/{alarmy,kryzys,bezpieczenstwo,granice}.mjs` | nowe reguły jako propozycja i przypadki testowe do tych plików. Laboratorium może tylko zaostrzać |
| Pamięć i osobowość | `czeslaw/{pamiec,watek,stany,osobowosci,preferencje}.mjs` | rozszerzenie istniejących. Kasowanie konta i cofnięcie zgody muszą objąć każdy nowy zapis |
| Wymowa | `one/wymowa.mjs`, jedyne miejsce | nowe przypadki do `wymowa-przyklady.json` i poprawki reguł |
| Voice Pack PL | `KONTRAKT-GLOSU.md`, `one/glos.mjs`, `one/glos-lokalny/` | za istniejącym kontraktem głosu. Licencja głosu, rozmiar i suma pliku w opisie. Drugi adapter głosu nie wraca |
| Głos w biegu | `Teksty.kt`, `Glos.kt` na `codex/native-run-integration` | sam zestaw zdań z kodami komunikatów kontraktu Native Run. Kotlina nie zmienia. W biegu nie ma modelu ani sieci |

Opowieść po biegu (`narracjaReplay` z `wieslaw-lab/przyszlosc/interfejsy.mjs`): polecenie mostu `przebieg` oddaje `komunikaty` jako `{t, a, kod, dane}`, z `t` w milisekundach. Nazwy różnią się od tych w laboratorium:

| Kod silnika | Nazwa w `narracjaReplay` |
|---|---|
| `odcinek` z rodzajem `praca` | `poczatek-interwalu` |
| `za-szybko`, `za-wolno`, `w-tempie` | `powyzej-celu`, `ponizej-celu`, `w-celu` |
| `brak-sygnalu`, `sygnal-wrocil` | `utrata-gps`, `powrot-gps` |
| `kilometr`, `pauza`, `wznowienie`, `koniec-planu`, `koniec` | bez zmian |

Kody są częścią kontraktu native-run-v1 i ich nie zmieniam. Tłumaczenie należy do modułu Cloud III. Zdania w biegu są w jednym pliku `Teksty.kt`: Cloud III przysyła zestaw zdań z kodami, a ja go wstawiam.

**Co musi być prawdą przy włączeniu:**

1. Jest jeden Wiesław. Laboratorium ma dziś własny przebieg rozmowy (`wieslaw-lab/wieslaw.mjs`). Służy do prób, ale do One wchodzą warstwy przez miejsca z tabeli, a nie drugi silnik.
2. Liczby podaje One. Model rozumie zdanie i mówi, nie liczy i nie zapisuje planu. Plan zapisuje przycisk „Zatwierdź”.
3. Zdrowie, kryzys, odżywianie, dane z Intervals i dane innych osób nie trafiają do modelu.
4. Bez klucza, sieci i budżetu rozmowa działa z reguł. Każda usterka z `one/mutacje-rozmowcy.mjs` jest nadal wykrywana.
5. Prawdziwe wywołanie Haiku wykonuje na razie wyłącznie Dyrektor, własnym kluczem, na zdaniach bez danych osób.

## Gdzie zakresy się stykają

| Styk | Kto rozstrzyga |
|---|---|
| Cloud II liczy fakt, Cloud III go wypowiada | kontrakt `kontrakt-wieslawa.mjs`, zmienia go tylko Klaudiusz I |
| Matematyka biegu na żywo: Klaudiusz Cloud (NR-01). Analiza po biegu: Cloud II | `native-run/wzorzec/` jest źródłem dla biegu, `one/przebieg.mjs` dla analizy |
| Wymowa: Cloud III. Silnik głosu w przeglądarce: Astra Cloud III, dziś w rezerwie | `KONTRAKT-GLOSU.md` |

## RC XVI: gdzie wejdą nowe technologie

Licencje, rozmiary i sposób wycofania: `ZEWNETRZNE.md`. Przełącznik sprawdza `wlaczone()` z `laboratorium.mjs`. Nic z tej tabeli nie jest w One.

| Technologia | Opiekun | Miejsce | Czego potrzebuję od autora |
|---|---|---|---|
| PMTiles | Cloud II | źródło podkładu w `one/mapy`, obok „samego kształtu trasy” | wycinek z sumą i datą, podpis OpenStreetMap na ekranie i na obrazku, próba bez sieci. Rozwiązuje też kłopot z OpenFreeMap: nikt obcy nie widzi, jaką okolicę ktoś ogląda |
| Free Exercise DB | Astra Cloud I | katalog ćwiczeń Studia, łączenie po identyfikatorze | plik z `publikacja: false`, bez zdjęć. Wejście po podpisie fizjoterapeuty |
| Biblioteka i sceny Studia | Astra Cloud II | ekran Studia, na danych Astry I | adapter zamiast ręcznie przepisanych 16 nazw |
| sherpa-onnx i Parakeet | Astra Cloud III | `one/glos-lokalny`, drugi silnik za kontraktem głosu | tylko szkic tekstu do poprawienia. Wynik niczego nie zatrzymuje, nie zapisuje i nie rozpoznaje objawów |
| Nagrania Piper | Astra Cloud III | pliki dźwiękowe w pakiecie, bez silnika | karta modelu i rewizja pliku o sumie cf757ee3. Do tego czasu wstrzymane |
| sqlite-vec | Cloud III | brak, propozycja autora: nie teraz | wrócić przy setkach wpisów na osobę |

### Wiesław, tura 4 (Cloud III, 0f4e5a41)

- „400 m w tempie 4:30/km”: One liczy to sam od 1.4.4. Moduł `odcinek.mjs` dostanie port `wieslaw-port-obliczen-v1` z `portObliczen` w `one/czeslaw/rachunek.mjs`. Jego dowód `odtworzenie-one.mjs` uruchomiony na 1.4.4 daje w obu zdaniach tę samą liczbę po obu stronach.
- Zestaw objawów z tury 4 (70 zdań) i przypadki odcinkowe z zestawu mowy są stałymi testami One: `czeslaw-kontrola.test.mjs`, `czeslaw-odcinek.test.mjs`.
- `WIESLAW_PROPOZYCJE` zostaje wyłączone. Mniej fałszywych alarmów kosztuje ryzyko przeoczenia, a to decyzja po przeglądzie lekarza.
- Kolejka głosu i polecenia `pauza`, `wznow` dotyczą aplikacji pomiaru. Wejdą do Native Run osobno, po próbie na telefonie.

### Coach, demonstrator Astry II (35ae424b)

Obejrzany w 1366 × 768 i 390 × 844. **Warto wziąć, po odbiorze stabilizacji.** Dziś nie wchodzi, bo nie dokładamy nowych paneli.

| Część | Ocena |
|---|---|
| Cztery liczniki, które od razu zawężają listę | bierzemy, liczby muszą pochodzić z dzisiejszego `pulpit` i `planTrenera` |
| Gęsta lista na komputerze, 11 osób bez przewijania | bierzemy, zastąpi listę Zespołu |
| Raport przed wdrożeniem planu wielu osobom, z powodem pominięcia | bierzemy, serwer sprawdza dostęp i wersję planu przy każdej osobie |
| Odróżnienie braku zgody od braku planu | zgodne z XIV-03 |
| Telefon | do poprawy: pierwsza osoba zaczyna się 720 px od góry, a 15 osób to sześć ekranów. Potrzebny wiersz zamiast karty |
| Kolumna „Prośba o rozmowę” | do ustalenia: One nie ma takiego zgłoszenia, a zgłoszenia bólu nie wolno pokazać na wspólnym ekranie |
| Zestawy widoków | muszą być przypisane do konta i organizacji, demonstrator trzyma je w przeglądarce |
