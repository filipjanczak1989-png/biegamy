# SPORTS BRAIN IX — The Running Scientist

Po otwarciu pliku z biegiem One samo pokazuje „Najważniejsze z tego biegu”: dystans, tempo i to, co w tym biegu było inne niż reszta. Pod spodem są pytania do stuknięcia. Wszystko liczy telefon, bez internetu, konta AI i Wiesława.

Podstawa: integrator `d6f50083` (1.5.0 robocze). Łatki 18–21 wchodzą też na `0f3beae1` (1.5.1). Sprawdzone też na `wicedyrektor/m3-arm64` `02023e90` (następca `4ea4f9fa`, kod One ten sam).

## Dla integratora

Nałóż po kolei. Łatki 18, 19 i 20 nie zależą od siebie. Łatka 21 wymaga 18.

```bash
git apply one/sport-science/dostawa-scientist/18-running-scientist.patch
```

```bash
git apply one/sport-science/dostawa-scientist/19-najszybsze-odcinki-szybciej.patch
```

```bash
git apply one/sport-science/dostawa-scientist/20-decyzja-13-14.patch
```

```bash
git apply one/sport-science/dostawa-scientist/21-analiza-dla-trenera.patch
```

| Łatka | Co robi | Ryzyko |
|---|---|---|
| 18 | rozszerza istniejący silnik o trzy moduły, skrót na ekranie i pytania; `serwer.mjs` podaje trzy pliki więcej, `widok-treningow.mjs` oddaje panelowi zapamiętany plik poprzedniego biegu | bez zmian w bazie, zgodach i wydaniu |
| 19 | `najlepsze` w `przebieg.mjs` przechodzi zapis raz zamiast szukać od nowa dla każdej próbki | ten sam wynik: 4024 porównania, w tym 3519 z lukami |
| 20 | `niepewnyPomiar` ma domyślnie wartość `czeka` | zmienia zachowanie poza trybem domowym, zgodnie z decyzją; zmienia dwa oczekiwania w testach, które opisywały starą zasadę |
| 21 | trener widzi analizę biegu zawodnika, zgodnie z decyzją Dyrektora z 2 stycznia 2027 | bez zmian na serwerze i bez nowej zgody; opis niżej |

Na 1.4.11 z gałęzi Wicedyrektora zamiast 18 użyj `18-wariant-dla-m3-1.4.11.patch`. Różni się tylko brakiem przycisku Wiesława.

Łatka 21 nie ma wariantu dla 1.4.11.

Jeśli manifest wydania wylicza pliki, dopisz `zakresy-biegu`, `fragmenty-biegu`, `porownanie-biegow`. Cofnięcie: to samo polecenie z `-R`.

## 1. Co jest już w One

- Cały silnik analizy z łatki 17: kilometry, połowy, tętno, dryf, kadencja, przewyższenia, powtórzenia, plan, historia, panel z pytaniami.
- Łatki 01–12 i 15, jednostki, zasady wysiłku, 26 odznak okresowych.
- 13 i 14 jako ustawienie. W trybie prywatnym, także na prywatnym serwerze, już działają. Poza nim nie, dlatego jest łatka 20.
- Jeden wysiłek nie mnoży kilometrów, zdobyta odznaka zostaje. F16, F20 i trzy zegarki: testy One przechodzą, moje 31 przypadków drogi pomiaru też.

## 2. Co można włączyć natychmiast

| Pytanie | Co odpowiada teraz |
|---|---|
| Gdzie straciłem najwięcej czasu? | konkretny kilometr, postój albo powtórzenie i liczba sekund; przerwy, rozgrzewka i schłodzenie nie są stratą |
| Czy zacząłem za szybko? | początek wobec końca; w treningu z rozgrzewką ocenia tylko część główną |
| Dlaczego siódmy kilometr był wolniejszy? | najpierw sprawdza, czy był; potem podbieg, postój, przerwa, luka GPS albo „powodu nie widać” |
| Czy ostatnie dwa interwały były słabsze? | różnica i werdykt; bez interwałów mówi o tym najpierw |
| Ile bym pobiegł 10 km tym tempem? | rachunek; przy serii osobno cały bieg i same powtórzenia |
| Czy na podbiegach trzymałem wysiłek? | tylko z tętna albo mocy; z samego tempa nie ocenia |
| Czy jestem szybszy niż miesiąc temu? | spokojne biegi z 28 dni i ich liczba; poniżej 3 s/km to „nie widać zmiany” |
| Czy to jest mój rekord? | kolejność w dzienniku; oficjalny wynik zawodów liczy się osobno |
| Jak wyglądała końcówka? | schłodzenie nie jest kryzysem |
| Co zrobiłem lepiej niż poprzednio? | lepiej, słabiej, inaczej, bez zmian; szybszy spokojny bieg to „inaczej”, nie „lepiej” |

Poprawione przy okazji dwa fałszywe rozpoznania: bieg ze słabszym środkiem był brany za serię „2 razy”, a nierówny bieg tempowy za interwały (27 z 180 prób, teraz 1).

## Co widzi trener (łatka 21)

- **W dzienniku zawodnika**, pod biegiem: dystans, czas, tempo, porównanie z biegami z okresu zgody i plan, jeśli zawodnik go udostępnia. Są to dane, które serwer i tak mu dziś daje.
- **Kilometry, powtórzenia i przerwy** dopiero wtedy, gdy zawodnik przekaże mu plik, a trener otworzy go w dzienniku. One nie wysyła plików na serwer i łatka tego nie zmienia.
- **Tętna analiza trenerowi nie pokazuje**, także z otwartego pliku. Zgoda na tętno jest osobna, a ten ekran jej nie zna. Wykres tętna w podglądzie pliku działa jak dotąd.
- Po cofnięciu zgody liczby znikają. One zamyka sesję trenera, a panel ma też własną odmowę.
- Treningi, których serwer trenerowi nie daje, nie mają analizy. `przedZgoda` zostaje bez zmian.

## 3. Co wymaga decyzji

1. **Trening sprzed zgody, zapisany po niej** (`przedZgoda`). Poza domem trener go widzi. Nie ruszałem.
2. **Zdanie zgody na zapamiętanie trasy.** Analiza czyta ten sam plik. Czy dopisać „i analizy”?

Progi (3% i 5 s dla straty, 8% dla części głównej, 15 s przerwy) są umową produktową, a nie wynikiem badań. Stoją w jednym miejscu: `fragmenty-biegu.mjs` i `powtorzenia-biegu.mjs`.

## 4. Czego nie udało się potwierdzić

- **Samsung M12.** Nie mam telefonu. Chromium z procesorem spowolnionym sześć razy: 5 km około 0,1 s, 10 km 0,2 s, maraton 0,8 s, 100 km 2,2 s, zapis 24-godzinny 3,8 s. To przybliżenie.
- **Prawdziwe pliki.** Wszystko sprawdzono na zmyślonych biegach.
- **Podbiegi i kadencja** nie mają niezależnego wzorca. Mają testy, ale liczy je tylko jeden kod.
- **Przeliczanie tempa pod górę na tempo po płaskim.** Nie potwierdziłem współczynników, więc tego nie ma.
- **Utrata wysokości** różni się od wzorca w 5 z 22 273 liczb, o około 2 m. Zegarek zapisuje wysokość zaokrągloną.
- Cztery testy na czystym 1.5.0 są czerwone także bez moich łatek: jeden w `convergence-siec` (serwer nie podaje `/na-serwerze.mjs` i `/wieslaw-sport.mjs` poza trybem prywatnym), dwa w `convergence-duchy` i jeden w `hosting-kopie` (druga lokalizacja; być może sprawa mojego środowiska).

## Sprawdzenia

| Próba | Wynik |
|---|---|
| Niezależny wzorzec w Pythonie, 322 biegi | 22 268 liczb zgodnych, 5 różnych (opisane wyżej) |
| Ten sam plik w Node i w Chromium bez sieci | 29 z 29 identycznych co do bitu |
| Próba na ekranie | 24 z 24 na 1.5.0 i na 1.4.11 |
| Trener na ekranie, z cofnięciem zgody | `proba-trenera.mjs`: 11 z 11 na 1.5.1 |
| Te same pytania innymi słowami | pierwszy pomiar 50 z 60; po dopisaniu sformułowań 60 z 60, więc to już nie jest niezależny wynik |
| Dawne trzy zestawy pytań | bez zmian: 236/240, 290/300, 175/200 |
| Cały zestaw One na 1.5.0 z łatkami | 373 z 376 plików przechodzi; 3 pozostałe są czerwone także bez łatek. `privacy-odbior` przekroczył limit 7 minut i przeszedł w powtórce, `fit-calosc` opisywał zasadę sprzed decyzji i jest poprawiony w łatce 20, a `universe-podstawy` trzeba uruchamiać z katalogu głównego |
| Celowe błędy | złapane 22 z 25; wymyślonej przyczyny bez liczby nadal nic nie łapie |

Koszt liczenia na komputerze, przed i po (łatki 18 i 19 razem, choć liczb jest więcej):

| Bieg | Przed | Po |
|---|---|---|
| 10 km | 22 ms | 15 ms |
| maraton | 105 ms | 76 ms |
| 100 km | 385 ms | 171 ms |
| zapis 24 h | 939 ms | 357 ms |

Przy 5 km różnicy nie widać (11 i 13 ms). Ten sam zakres liczy się raz. Nowy plik albo zmienione próbki unieważniają pamięć same.

## Dla Astry I i Cloud III

Każdy ważny fragment ma teraz bieg, wersję wpisu, odcisk danych, sekundy, metry, źródło, jakość, różnice i informację, czy da się go pokazać na wykresie i mapie. Nie ma współrzędnych. Szczegóły: `KONTRAKT-MAPA-REPLAY.md`, `KONTRAKT-WIESLAW.md`, `KONTRAKT-ANALIZA-TRENINGU.json`.

## Powtórzenie

```bash
node egzamin/proba-ekranu.mjs <katalog one>
```

```bash
node egzamin/zgodnosc-przegladarki.mjs <katalog one>
```

```bash
node egzamin/biegi-dane.mjs 200 dane.jsonl && python3 -I egzamin/biegi-wzorzec.py dane.jsonl
```

```bash
node egzamin/nierowne-biegi.mjs 60
```
