> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Sports Brain III — The Coach Who Knows Why

Kontynuacja od `249da528`. Gałąź `claude-cloud/science-of-running`, wyłącznie `one/sport-science/`. Dane syntetyczne, bez modelu, bez płatnych wywołań, bez zmian wspólnych silników.

## Co powstało

| Plik | Rola |
|---|---|
| `sezon.mjs` | Siedem narzędzi analizy sezonu (`sezon_*`), wiarygodność zapisów, widok właściciela i trenera |
| `profile-sezon.mjs` | 24 profile zawodników z pełnym sezonem (52 tygodnie) i 13 ręcznych przypadków granicznych |
| `dobor.mjs` | Ograniczenie pakietu narzędzi dla modelu: najwyżej 6 definicji, reszta jako katalog |
| `odbior/wzorzec-sb3.py` + `wzorzec-sb3.json` | Niezależny wzorzec w Pythonie, liczony z samego zrzutu danych |
| `odbior/odbior-sb3.mjs`, `zrzut-sb3.mjs` | Porównanie modułu ze wzorcem |
| `odbior/obciazenie-500.mjs` + dwa pliki JSON | Pomiar obciążenia dla 500 osób |
| `odbior/pytania-sb3.mjs`, `generuj-sb3.mjs`, `ekonomia-sb3.json` | Pomiar doboru narzędzi |
| `kontrakt-sports-brain-3.json` | Kontrakt dla Cloud III i Klaudiusza I (generowany z kodu) |
| `sports-brain-3.test.mjs` | 16 testów strażniczych |
| zmienione: `rozmowa.mjs`, `pakiet.mjs`, `poziomy.mjs`, `metody.mjs`, `stan-wiedzy.mjs`, `dziennik.mjs` | Podłączenie narzędzi sezonu do rejestru, korekt, poziomów odpowiedzi, zgód i rejestru metod |

## Osiem punktów zlecenia

| # | Zlecenie | Narzędzie | Co zwraca |
|---|---|---|---|
| 1 | Sezon, progresja, regularność | `sezon_przeglad` | dystans, tygodnie z biegiem, najdłuższa seria i przerwa, zmienność tygodni, trend tygodniowego dystansu, zmiana tempa biegów spokojnych |
| 2 | Przygotowania do kolejnych zawodów | `sezon_przygotowania` | 12 tygodni przed startem i różnice wobec poprzedniego przygotowania: dystans, szczyt, najdłuższy bieg, biegi długie, jakość, tygodnie bez biegu, schodzenie, realizacja planu |
| 3 | Poprawa wyniku a zmiana warunków | `sezon_starty` | różnica wyniku oraz werdykt: warunki porównywalne, różne, częściowo znane albo nieznane |
| 4 | Realizacja planu i przyczyny odchyleń | `sezon_odchylenia` | realizacja jednostek i dystansu osobno; przyczyny tylko z danych |
| 5 | „Dlaczego”, „co się zmieniło”, „co by było gdyby”, korekty | `sezon_odchylenia`, `sezon_zmiana`, `sezon_gdyby`, `rozmowa_popraw` | porównanie dwóch okresów; dwa warianty rachunku; korekta okresu, daty startu i liczby |
| 6 | Braki i dane niewiarygodne | `sezon_dane` + wykluczenia we wszystkich narzędziach | zapisy wykluczone i oznaczone, pokrycie pomiarów |
| 7 | Weryfikacja wzorów i źródeł | `wzorzec-sb3.py`, `metody.mjs`, `WIARYGODNOSC.md` | patrz niżej |
| 8 | Ograniczenie pakietu narzędzi | `dobor.mjs` | patrz niżej |

### Zasady, których moduł pilnuje

- **Przyczyna to tylko fakt z danych.** Zgłoszona niedostępność, zgłoszenie w dzienniku odczuć (do 2 dni wstecz, tylko przy zgodzie na dane o zdrowiu), bieg przeniesiony o dzień, start w odstępie do 2 dni, inna aktywność tego dnia, zapis wykluczony. Reszta to „brak przyczyny w danych”. Profil `opuszcza`: 100 jednostek niewykonanych, 100 bez przyczyny.
- **Przerwa w bieganiu nie jest przyczyną.** Jednostki niewykonane w przerwie dłuższej niż 14 dni są liczone osobno i nie zmniejszają liczby „bez przyczyny”.
- **Poprawa jest nazywana poprawą tylko przy znanych i porównywalnych warunkach.** Profil `upal` (8°C wobec 27°C): „z danych nie da się rozdzielić zmiany formy od zmiany warunków”. Profil `trasa`: czas gorszy, tempo równoważne po płaskim lepsze, wynik mówi o odwróceniu kierunku. Temperatura nie jest przeliczana na sekundy.
- **Zapis wykluczony nie wchodzi do żadnej liczby,** a wynik mówi, ile zapisów pominięto.
- **Rachunek „co by było gdyby” liczy objętość i realizację, nie wynik sportowy,** i nie mówi, czy zmiana jest dla osoby odpowiednia.
- Moduł nie zmienia planu, nie zaleca treningu i nie ocenia zdrowia. Zgłoszenie z dziennika odczuć jest faktem o danych; wynik, który go używa, ma zakres `zdrowie` i bez tej zgody nie wychodzi do modelu.

## Wykorzystanie raportów Wicedyrektora

| Raport | Ustalenie | Co z nim zrobiono w module |
|---|---|---|
| RC XIX, XV-02 | 100% jednostek ukrywa 62,5% dystansu | `realizacja jednostek` i `realizacja dystansu` są dwiema osobnymi liczbami |
| RC XIX, XV-03 | wpis dopisany po dwóch dniach wypada z rozliczenia | rozliczenie idzie po dacie biegu; wpisy po 48 h są policzone osobno (`biegi dopisane po czasie`) |
| RC XIX, XIX-02 | procent zaokrąglany przed progami 70/130 | progi porównywane z wartością dokładną; przypadek `granica-70` (7000, 7001, 12 999, 13 000 m) |
| RC XIX, XV-04 i RC XXIV, XXIV-01 | bieg sprzed zgody widoczny dla nowego trenera | `odbiorca: 'trener'` pomija zapisy `sprzedZgody`, podaje tylko ich liczbę; pełna historia dopiero przy `historiaUdostepniona: true` |
| RC XXIV | skala: 500 osób, pełny rok | badanie obciążenia poniżej; profile `poCzasie`, `zmianaTrenera`, `opuszcza` odtwarzają ich przypadki |

XIX-01 (stronicowanie listy trenera) i XV-05 (niedostępność w kalendarzu grupy) dotyczą interfejsu, nie tego modułu.

## Odbiór

| Sprawdzenie | Wynik |
|---|---|
| `odbior-sb3.mjs`: moduł wobec wzorca w Pythonie | 37 dzienników (24 profile + 13 granicznych), 373 przypadki, 4457 liczb, **0 różnic** |
| Mutacje modułu wobec wzorca (18 różnych zmian progów i wzorów) | 15 wykrytych od razu; 3 mutacje progów (70%, temperatura, dystans) przeszły niezauważone i były powodem dopisania przypadków granicznych; po dopisaniu 18 z 18 |
| Mutacje wobec testów strażniczych (7 zmian zasad) | 7 z 7 wykrytych |
| `sports-brain-3.test.mjs` | 16 z 16 |
| Testy modułu `one/sport-science/*.test.mjs` | 137 z 137 |
| Regresja z mapami, wyglądem i blizną 420 | 151 z 151 |
| `odbior-sb2.mjs` | 246 przypadków, 245 zgodnych, 1 znany (SB2-01), 0 nieopisanych |
| `odbior-sb2-rozmowa.mjs`, `odbior-146.mjs` | 30/30 i 170/170; 116/116 |
| Odpowiedzi na trzech poziomach (24 profile × 7 narzędzi × 3) | żadnej liczby spoza wyniku narzędzia |

Wzorzec w Pythonie nie czyta żadnego pliku modułu ani One. Dostaje sam zrzut danych (`zrzut-sb3.mjs`: zapisy, plan, niedostępności, zgłoszenia) i liczy z opisu definicji, razem z własnym odrzucaniem duplikatów i własnymi flagami wiarygodności. Test odtwarza plik wzorca z Pythona przy każdym przebiegu.

## Weryfikacja źródeł (punkt 7)

Strony wydawców i PubMed są z tego środowiska niedostępne. **Żadnej pracy nie przeczytano w pełnym tekście.** Nowe pozycje mają w rejestrze ocenę „fragment wyszukiwarki”: opis i treść widziane tylko we fragmentach wyników wyszukiwania. Identyfikatorów DOI dla nich rejestr nie podaje.

| Praca | Do czego służy | Co potwierdzono we fragmentach | Czego nie potwierdzono |
|---|---|---|---|
| Bosquet i in. 2007, MSSE 39(8) | schodzenie przed startem | 27 ze 182 prac; największy efekt przy 2 tygodniach i objętości mniejszej o 41–60% | — |
| Ely i in. 2007, MSSE 39(3) | temperatura a wynik | stopniowe pogorszenie przy WBGT 5→25°C, mocniej u wolniejszych | wartości na stopień |
| El Helou i in. 2012, PLoS ONE 7(5) | temperatura a wynik | 1 791 972 wyniki, zależność krzywoliniowa z optimum | wartości optimum i straty na stopień |
| Gilgen-Ammann i in. 2020, JMIR mHealth 8(6) | błąd dystansu zegarków | błąd 3,2–6,1%, w mieście i lesie zaniżenie do 9% | — |
| Feely i in. 2023, Front Sports Act Living 4 | przerwy w treningu | 292 323 biegaczy; przerwa od 7 dni szła w parze z czasem gorszym o 5–8% | przyczyny przerw (praca ich nie zna) |
| Gabbett 2016 | progi 0,8–1,3 i 1,5 | oba progi są we fragmentach pracy; ocena zmieniona z „niepotwierdzone” | pełny kontekst |
| Vickers i Vertosick 2016 | prognoza maratonu | brzmienie streszczenia; kalibracja używa wykładnika 1,07 | — |
| Riegel 1981 | wykładnik prognozy | dopasowanie 1,07732 ze źródeł wtórnych | wykładnik 1,06 nadal „niepotwierdzony w źródle” |
| Foster 1998 | monotonia 2,0 | 25 zawodników, progi indywidualne | uniwersalny próg 2,0 nadal „niepotwierdzony” |

Wnioski dla produktu: moduł nie przelicza temperatury na sekundy (literatura nie daje jednej wartości), nie ocenia schodzenia jako dobrego lub złego i nie przelicza przerwy osoby na stratę czasu. Próg 1% dla „dystansu zmierzonego” jest węższy niż typowy błąd zegarka, co rejestr metod mówi wprost.

## Ograniczenie pakietu narzędzi (punkt 8)

Model ma 35 narzędzi (19 kalkulatora, 8 rozmowy, 7 sezonu, dopowiedzenie). `ograniczNarzedzia(tekst, {zgody, stan, rejestr})` daje najwyżej 6 pełnych definicji i katalog reszty (nazwa i jedno zdanie). Gdy żadna reguła nie pasuje, model dostaje sam katalog i prosi o schemat po nazwie (`schematNarzedzia`).

| Pakiet definicji | Tokeny (szacunek) |
|---|---|
| wszystkie, pełne opisy | 20 093 |
| wszystkie, zwięzłe | 16 098 |
| dobór grupami z Sports Brain II (średnio) | 7 362 |
| **dobór z limitem (średnio 4,5 narzędzia)** | **1 903** |
| dobór z limitem + katalog reszty | 4 000 |
| sam katalog | 2 402 |

Wynik narzędzia sezonu: 3 244 tokeny w pełnej postaci, 236 w pakiecie normalnym, 144 w krótkim.

Pomiar na 44 pytaniach napisanych po regułach; reguł po pomiarze nie strojono. **37 z 44 trafionych od razu**, 7 chybionych, z czego wszystkie 7 narzędzi jest w katalogu (0 nieosiągalnych). Dobór grupami z SB II trafia 39 z 44 przy czterokrotnie większym pakiecie. Chybione pytania są zapisane w `ekonomia-sb3.json`; przykłady: „Czy jestem przemęczony?”, „Mój zegarek czasem wariuje. Widać to?”. Reguły są słownikowe i polskie. Modelu nie uruchamiano, więc nie wiadomo, jak często Haiku sięgnie po katalog ani czy wybierze z niego trafnie.

## Obciążenie dla 500 osób

`node --expose-gc one/sport-science/odbior/obciazenie-500.mjs`. Jeden proces Node 24, jeden wątek, 4 rdzenie w kontenerze, dane w pamięci. 500 sezonów (24 profile × ziarna): 96 297 zapisów, 100 028 jednostek planu, 3 500 wyników narzędzi, 0 błędów.

| Miara | Stan obecny | Z symulacją SB3-01 |
|---|---|---|
| 7 narzędzi sezonu na osobę, mediana / p95 | 5,4 / 8,0 ms | 5,5 / 8,4 ms |
| 7 narzędzi sezonu, 500 osób | 2,8 s | 2,8 s |
| `stanWiedzy` na osobę, mediana / p95 | 31,8 / 39,7 ms | 2,9 / 4,9 ms |
| `stanWiedzy`, 500 osób | 16,4 s | 1,5 s |
| pamięć procesu (RSS) po przebiegu | 4 192 MB | 165 MB |
| sterta po zwolnieniu | 7,6 MB | 7,6 MB |

Analiza sezonu jest tania: około 180 osób na sekundę na jednym wątku. Koszt leży gdzie indziej (zgłoszenie SB3-01 niżej).

To pomiar jednego procesu w tym kontenerze. Nie jest prognozą serwera, telefonu ani Edge Function. Nie mierzono: odczytu z bazy, sieci, równoległych sesji, modelu. Czasy zależą od maszyny; liczby zapisów i wyników są powtarzalne.

## Zgłoszenia dla integratora (propozycje, nic nie zastosowano)

| Nr | Gdzie | Ustalenie | Propozycja |
|---|---|---|---|
| **SB3-01** | `supabase/functions/_shared/reguly-treningow.mjs`, `kluczDaty` | Tworzy nowy `Intl.DateTimeFormat` przy każdym wywołaniu. Jedno liczenie formy dla pełnego sezonu (191 wpisów) tworzy 740 formaterów: 34 ms i pamięć natywna, której proces nie oddaje. Przy 500 osobach 4,2 GB RSS. Dotyczy też Edge Functions, które importują ten plik. | Jeden formater na strefę, trzymany w mapie. Symulacja bez zmiany pliku: `stanWiedzy` 11 razy szybciej, RSS 4 192 → 165 MB. Plik jest pod bramką `bramka-reguly.js`, więc zmiana należy do integratora. |
| SB3-02 | dziennik One | Zapis nie ma chwili dopisania (`zapisano`), temperatury ani znacznika `sprzedZgody`. | Bez tych pól moduł działa, ale nie oznaczy wpisów po czasie, nie porówna temperatury i nie odfiltruje historii dla trenera. Pola są opisane w kontrakcie (`daneDodatkowe`). |
| SB3-03 | plan i dziennik odczuć | Moduł oczekuje `niedostepnosci: [{od, do}]` i `zgloszenia: [{dzien, rodzaj}]`. | Do uzgodnienia, skąd One je poda; bez nich przyczyny „niedostępność” i „zgłoszenie” nigdy się nie pojawią. |
| SB2-01…05, XIX-02 | bez zmian | otwarte z poprzedniego raportu | — |

We własnym module poprawiono ten sam wzorzec co w SB3-01 (`dziennik.mjs`, `dzienLokalny`).

## Kontrakt dla Cloud III

- Wywołanie bez zmian: `krok(rejestr, nazwa, argumenty, {dane, odbiorca, zgody})`. Narzędzia sezonu trafiają do rejestru obliczeń jak pozostałe.
- `rozmowa_popraw` działa na wynikach sezonu: `okres` (słowami albo daty) oraz `zmiany` (`start`, `wariant`, `biegowNaTydzien`, `a`, `b`). Dla `sezon_zmiana` poprawiony okres jest porównywany z okresem tej samej długości bezpośrednio przed nim, o czym mówi uwaga w wyniku.
- `rozmowa_co_gdyby` na wyniku sezonu odsyła do `sezon_gdyby`. `rozmowa_na_stadionie` i `na_kilometr` na wyniku sezonu dopytują.
- `odpowiedzSportowa` i `pakietDlaModelu` obsługują narzędzia sezonu bez zmian w wywołaniu.
- Pola, które trzeba powtórzyć osobie, gdy są: `nieWiadomo`, `uwagi`, `zalozenia`. Niosą to, czego z danych nie da się powiedzieć.
- `ograniczNarzedzia` zastępuje `dobierzNarzedzia` tam, gdzie liczy się rozmiar kontekstu; stare wywołanie zostaje.
- Stan `błąd wywołania` z opisem przy złej dacie, okresie w przyszłości i odwróconym okresie.
- Pytania o zdrowie zostają poza modułem (port tekstowy odpowiada `nie moje`).

## Kontrakt dla Klaudiusza I

- Wszystkie zmiany są w `one/sport-science/`. Żaden wspólny plik nie został zmieniony.
- `kontrakt-sports-brain-3.json` i `odbior/ekonomia-sb3.json` są generowane (`node one/sport-science/odbior/generuj-sb3.mjs`); test pilnuje, że są aktualne. Pliki Sports Brain II zostały wygenerowane ponownie, bo doszły narzędzia i metody.
- Do decyzji: SB3-01 (wspólny plik pod bramką), SB3-02 i SB3-03 (pola danych).
- W teście SB II zbiór ocen źródeł dostał jedną nową wartość („fragment wyszukiwarki”). Żadna oczekiwana liczba nie została zmieniona.

## Ograniczenia

- Modelu nie uruchamiano: dobór narzędzi i pakiety są zmierzone rozmiarem i trafieniem reguł, nie zachowaniem Haiku.
- Źródła naukowe znane tylko z fragmentów wyszukiwarki; pełnych tekstów nie czytano.
- Profile są syntetyczne. Prawdziwe dzienniki mogą mieć błędy, których generator nie przewidział.
- Temperatura w zapisie to nie WBGT; wiatr, nawierzchnia i samopoczucie nie są w danych.
- Rodzaj treningu pochodzi z oznaczenia w dzienniku. Źle oznaczony bieg zmienia liczbę „jakości” i tempo biegów spokojnych.
- Trend liniowy nie widzi cykli: sezon z dwoma szczytami może mieć trend bliski zera.
- Przeniesienie jednostki jest rozpoznawane tylko o jeden dzień i tylko w dniu bez innej jednostki.
- Okno „zgłoszenie do 2 dni wstecz” jest umową. Dłuższa przerwa po zgłoszeniu ma przyczynę w danych tylko w pierwszych dniach.
- Progi wiarygodności łapią oczywiste pomyłki, nie błąd pomiaru rzędu kilku procent.
- Pomiar obciążenia dotyczy jednego procesu w kontenerze.
