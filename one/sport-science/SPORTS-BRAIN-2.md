> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Sports Brain II — Know Your Athlete. Raport integracyjny

Dla: Klaudiusz I (integracja), Cloud III (rozmowa Wiesława). Gałąź `claude-cloud/science-of-running`, kontynuacja dostawy `67146665`.
Wszystko w `one/sport-science/`. Żaden plik wspólny, silnik rozmów ani wspólny silnik One nie został zmieniony. Dane wyłącznie syntetyczne. Żadnego wywołania modelu.

## Co jest w dostawie

| Etap | Plik | Co daje |
|---|---|---|
| I | `odbior/wzorzec-sb2.py`, `odbior/wzorzec-sb2.json`, `odbior/odbior-sb2.mjs` | 246 przypadków matematyki liczonych niezależnie (Python, ułamki), porównanych z One i z kalkulatorem |
| II | `rozmowa.mjs` | rejestr obliczeń z numerami i osiem narzędzi rozmowy wieloturowej |
| II | `odbior/wzorzec-sb2-rozmowa.py`, `.json`, `odbior/odbior-sb2-rozmowa.mjs` | 30 przypadków rozmowy i 170 sprawdzeń profili wobec niezależnych liczb |
| III | `profile.mjs`, `stan-wiedzy.mjs` | dziesięć profili syntetycznych; co o osobie wiadomo, co częściowo, czego nie ma i dlaczego |
| IV | `poziomy.mjs` | odpowiedź krótka, normalna i szczegółowa z jednego wyniku; ślad każdej liczby |
| V | `metody.mjs`, `WIARYGODNOSC.md` | wzory, źródła z oceną pewności, zakres i ograniczenia |
| VI | `pakiet.mjs`, `odbior/ekonomia-sb2.json` | minimalny pakiet dla modelu, zakresy zgód, filtr historii (XXIII-02), dobór narzędzi |
| — | `kontrakt-sports-brain-2.json` | wszystkie kontrakty w jednym pliku, generowane z kodu |
| — | `sports-brain-2.test.mjs` | 35 testów strażniczych |

## Macierz

| Zestaw | Przypadki | Wynik |
|---|---|---|
| Audyt matematyki (`wzorzec-sb2`) | 246 | 245 zgodnych, 1 opisana różnica we wspólnym silniku (SB2-01) |
| Rozmowa wieloturowa (`wzorzec-sb2-rozmowa`) | 30 | 30 zgodnych |
| Macierz 1.4.6 (bez zmian) | 116 | 116 zgodnych |
| Razem | 392 | |
| Profile (sprawdzenia, poza macierzą przypadków) | 170 | 170 zgodnych |

Żaden przypadek nie powtarza innego (test sprawdza unikalność celu i wejścia). Wzorce da się odtworzyć:

```bash
python3 -I one/sport-science/odbior/wzorzec-sb2.py > one/sport-science/odbior/wzorzec-sb2.json
```

```bash
node one/sport-science/odbior/profile-sb2.mjs > /tmp/profile-sb2.json
```

```bash
python3 -I one/sport-science/odbior/wzorzec-sb2-rozmowa.py /tmp/profile-sb2.json > one/sport-science/odbior/wzorzec-sb2-rozmowa.json
```

## Etap I: wyniki audytu

**Poprawione we własnym module** (znalezione przez niezależny wzorzec albo profile):

1. Interwały: czas odcinków był zaokrąglany przed sumowaniem (7 × 300 m po 3:07/km dawało 393 s zamiast 392,7 s).
2. Powtórzenia na czas z tempem nie miały dystansu.
3. Dwie serie bez podanej przerwy między nimi były sumowane jako „cały trening”. Teraz jest pytanie o przerwę (`przerwaPoSerii`).
4. Tempo sprintu na odcinku do 400 m (na przykład 100 m w 12,5 s) było odrzucane jako błąd.
5. Brakowało prędkości wznoszenia przy zerowym przewyższeniu.
6. Prognoza brała za podstawę wynik z trasy górskiej (od 30 m podejść na kilometr).
7. Rozliczenie planu u osoby bez planu dawało stan „częściowe” zamiast „brak danych”.

**Różnice we wspólnych silnikach — propozycje, niczego nie zmieniałem:**

| Nr | Plik | Opis | Propozycja |
|---|---|---|---|
| SB2-01 | `reguly-treningow.mjs`, `forma.mjs` | Monotonia jest zaokrąglana do 0,1 przed porównaniem z progiem 2. Tydzień `[40,40,40,40,15,0,40]` ma monotonię 2,03, po zaokrągleniu 2,0, i sygnał nie powstaje. Ten sam wzorzec dotyczy progu świeżości −30. | Porównywać wartość dokładną, zaokrąglać tylko zapis |
| SB2-02 | `reguly-treningow.mjs` | `monotoniaIStrain` przy mniej niż 7 wartościach dzieli sumę przez 7, a odchylenie liczy z podanych. Dziś nieosiągalne przez `forma.mjs`. | Odrzucać tablicę krótszą niż 7 |
| SB2-03 | `wyscig.mjs`, `rekordy.mjs` | Półmaraton to 21 097 m w jednym pliku i 21 097,5 m w drugim. | Jedna stała |
| SB2-04 | `forma.mjs` | `prognozy` nie daje prognozy na dystans samego wyniku źródłowego. | Do decyzji; nie jest błędem liczbowym |
| XIX-02 | `wykonanie.mjs` | Procent realizacji zaokrąglany przed progami 70% i 130% (zgłoszone wcześniej, nadal otwarte). | Jak SB2-01 |
| SB2-05 | `wyscig.mjs`, `przebieg.mjs` | Reguła 1 m podejścia = 10 m płaskiego jest ostrożniejsza niż literatura (1:8) i nie liczy zbiegów. | Opisać jako umowę; zrobione w `WIARYGODNOSC.md` |

Granice zmiennoprzecinkowe progu wzrostu 1,3 i limitu rekordu +2% zgadzają się z obliczeniem dokładnym.

## Etap II: rozmowa wieloturowa

Rejestr (`biegamy-rejestr-obliczen-v1`) to zwykła wartość JSON, którą przechowuje wołający. **Nie jest pamięcią rozmowy** i niczego nie zapisuje.

- Każde obliczenie ma numer (`o1`, `o2`…). Pytanie zwrotne numeru nie dostaje.
- Odwołanie: numer albo `ostatnie`, `poprzednie`, `wariant`. „Ostatnie” to ostatni ważny wynik, który nie jest wariantem ani przeliczeniem, więc „a na stadionie?” po „a na kilometr?” liczy się od wyniku, a nie od przeliczenia.
- Korekta tworzy nowe obliczenie; stare traci ważność i wskazuje następcę. Numer starego prowadzi do nowego z uwagą.
- Rejestr mieści 8 obliczeń. Odwołanie do tego, co wypadło, kończy się pytaniem, nigdy liczbą.

| Pytanie | Narzędzie | Zachowanie |
|---|---|---|
| A gdybym pobiegł trochę wolniej? | `co_gdyby` | „trochę” nie jest liczbą: pytanie „o ile” i trzy przykłady nazwane przykładami |
| Co muszę poprawić? | `do_celu` | bez celu pytanie „względem czego”; z celem różnica w liczbach, bez porad treningowych |
| Dlaczego dziś spokojnie? | `dlaczego` | fakty z planu i dziennika; pole `nieWiadomo` mówi, że uzasadnienia autora planu One nie przechowuje; sprawdza, czy plan w ogóle jest spokojny |
| A ile to wychodzi na kilometr? | `na_kilometr` | z dokładnych liczb wskazanego obliczenia |
| A na stadionie? | `na_stadionie` | okrążenia i czas okrążenia; uwaga o pierwszym torze |
| Pomyliłem się, chodziło mi o zeszły tydzień | `popraw` | okres ze słów liczony od dnia rozmowy; nierozpoznany okres to pytanie |
| Porównaj z moim poprzednim startem | `porownaj_start` | tylko ten sam dystans (±2%); inaczej odmowa z listą startów |
| Czy realizuję plan trenera? | `plan_trenera` | tylko jednostki z `autor: 'trener'`; własny plan to „brak danych” |

Wejście dla Cloud III: `krok(rejestr, nazwa, argumenty, {dane})` zwraca `{wynik, rejestr, id}`. Definicje dla modelu: `narzedziaRozmowy()`. Port bez modelu: `odpowiedzRozmowy(tekst, {rejestr, dane})`.

**Wymaganie do danych:** `plan_trenera` potrzebuje pola `autor` (`'trener'` albo `'zawodnik'`) na jednostce planu. Bez niego narzędzie odpowiada, że nie wiadomo, czyj to plan. Adapter danych Wiesława musi to pole przekazać; nie sprawdzałem, czy produkcyjny plan je ma.

## Etap III: profile

Dziesięć profili: początkująca, powrót po przerwie, rekreacyjny, ambitny, maratonka, górski, stadion, nieregularny, dwa urządzenia, bez zegarka. Niezależny wzorzec potwierdził między innymi:

- drugi zegarek nie podwaja kilometrów (16 duplikatów oznaczonych i 16 wykrytych po czasie startu i dystansie);
- osoba bez zegarka nie ma tempa w ruchu, postojów, tętna ani przewyższeń, a dystans ma 84% wpisów; brak nie staje się zerem;
- osoba z nieregularnymi treningami i początkująca nie mają formy (cisza, za krótka historia);
- plan trenera jest tylko tam, gdzie jednostki ułożył trener.

`stanWiedzy(dane)` podaje też `niedostepne`: narzędzia, których dla tej osoby nie ma sensu wołać, z powodem.

## Etap IV: trzy poziomy

`odpowiedzSportowa(wynik, {poziom})`, kontrakt `biegamy-odpowiedz-sportowa-v1`.

| Poziom | Liczb | Znaków | Zastrzeżeń |
|---|---|---|---|
| `krotka` (do słuchania w biegu) | do 2 | do 160 | do 1 |
| `normalna` (rozmowa) | do 5 | do 520 | do 2 |
| `szczegolowa` (trener) | wszystkie | bez limitu | wszystkie, plus metoda, zakres, źródła |

Każda liczba ma w polu `liczby` nazwę, zapis, wartość, jednostkę, źródło, podstawę, niepewność i numer obliczenia. `sprawdzSlad` potwierdza, że w tekście nie ma liczby spoza wyniku narzędzia (także słownej). Prognoza jest przedziałem na każdym poziomie. Tekst jest szkieletem treści; styl i głos należą do Cloud III.

## Etap V: wiarygodność

Pełna lista w `WIARYGODNOSC.md`. Najważniejsze:

- Wykładnik Riegela 1,06 jest wartością spopularyzowaną; w pracy z 1981 r. dopasowanie to około 1,077. Oznaczone jako niepotwierdzone w źródle.
- Próg monotonii 2,0 i progi stosunku obciążeń 0,8–1,3 nie zostały potwierdzone w pracach, którym się je przypisuje. Są umową.
- Stałe 42 i 7 dni to praktyka trenerska, nie zmierzona fizjologia.
- Wzór Riegela zawyża możliwości w maratonie u biegaczy rekreacyjnych (Vickers i Vertosick 2016).
- Źródła sprawdzałem w rekordach wydawców i streszczeniach. **Pełnych tekstów prac nie czytałem.**

## Etap VI: ekonomia Haiku i zgody

Pomiar na 100 wynikach syntetycznych, 2,2 znaku na token jak w RC XXIII (`odbior/ekonomia-sb2.json`):

| Co | Przed | Po |
|---|---|---|
| Wynik narzędzia przekazany modelowi | 1171 tokenów | 144 tokeny (pakiet, poziom normalny) |
| Definicje 28 narzędzi | 18 453 tokeny | 5190 tokenów (dobór do pytania, średnio) |
| Jedna tura (instrukcja, narzędzia, wynik) | 19 857 tokenów | 5566 tokenów (−72%) |

Wiarygodność po odchudzeniu: tekst poziomu krótkiego i normalnego da się w całości sprawdzić z samego pakietu (test). Model dostaje zapis liczby, a nie wartość dokładną, więc nie ma z czego liczyć na nowo. `sprawdzWypowiedz` odrzuca zdanie z liczbą spoza pakietu.

**XXIII-02 (plan wraca przez historię).** Każdy wynik i każdy wpis rejestru ma zakres: `pytanie` (liczby podane przez osobę) albo `sport` (plan i dziennik z One). Zakres dziedziczą przeliczenia, warianty, korekty i skróty.

- `pakietDlaModelu` nie wydaje wyniku o zakresie `sport` bez zgody na dane sportowe; odpowiedź układa się wtedy lokalnie.
- `filtrujHistorie(fragmenty, zgody)` działa przy każdym żądaniu z aktualnymi zgodami, więc obejmuje też historię sprzed cofnięcia zgody. Fragment bez zakresu nie wychodzi.
- `skrotHistorii` nadaje skrótowi najszerszy zakres fragmentów.
- `kontrolaWysylki` to ostatnia kontrola: wykrywa zapis liczby z obliczenia bez zgody w treści żądania.
- Lokalny rejestr i dostęp osoby do własnego planu zostają nienaruszone.

**To jest kontrakt i biblioteka, nie poprawka w produkcie.** Luka XXIII-02 jest w silniku rozmów (`one/czeslaw/`), którego nie zmieniam. Żeby ją zamknąć, Cloud III musi oznaczać fragmenty historii zakresem i wołać filtr przed wysyłką. XXIII-01 („Zapamiętaj”) dotyczy pamięci i jest poza moim zakresem.

## Co trzeba zrobić po stronie integracji

1. Cloud III: przechowywać rejestr obok historii; wołać `krok` dla narzędzi `rozmowa_*`; oznaczać odpowiedzi asystenta zakresem wpisu rejestru; filtrować historię i skróty przez `filtrujHistorie`.
2. Cloud III: użyć `pakietDlaModelu` jako treści `tool_result` zamiast pełnego wyniku i `INSTRUKCJA` w instrukcji systemowej.
3. Klaudiusz I: zdecydować o SB2-01…05 i XIX-02 we wspólnych silnikach.
4. Adapter danych: przekazać `autor` jednostki planu.

## Ograniczenia

- **Nie uruchomiłem żadnego modelu.** Nie wiem, czy Haiku wybierze właściwe narzędzie rozmowy, czy poprawnie użyje pakietu i zwięzłych schematów. Macierz sprawdza narzędzia i port tekstowy, nie model.
- Dobór narzędzi do pytania stroiłem na 30 przykładach i 8 pytaniach operacji. Na innych zdaniach skuteczności nie zmierzono. Gdy żadna reguła nie pasuje, model dostaje wszystko.
- Liczba tokenów jest szacunkiem z długości tekstu.
- Port tekstowy rozpoznaje podane sformułowania i ich bliskie warianty; nie jest rozumieniem języka. Zdanie łączące stadion z nowymi liczbami („a na stadionie 5 km w 20 minut?”) trafia do zwykłego kalkulatora i dostaje tempo bez okrążeń.
- Okres ze słów obejmuje: dziś, wczoraj, przedwczoraj, bieżący i poprzedni tydzień, bieżący i poprzedni miesiąc, ostatnie N dni. Nazwy miesięcy i „dwa tygodnie temu” kończą się pytaniem.
- `do_celu` porównuje wynik z celem liczbowo. Nie ocenia, czy cel jest osiągalny.
- `porownaj_start` bierze czasy z zapisów, nie z oficjalnych wyników, i nie porównuje trasy ani pogody.
- `dlaczego` rozstrzyga „spokojny czy mocny” tylko dla rodzajów, których nazwa to mówi; bieg długi zostaje nierozstrzygnięty.
- Profile są syntetyczne. Nie testowałem na danych prawdziwych osób ani na telefonie.
- U początkującej „rekord na 3 km” i prognoza na 1 km pochodzą z biegów treningowych i są tak oznaczone; zawodnik stadionowy nie ma prognozy na 5 km i dalej, bo One bierze za podstawę wyniki od 5 km do maratonu.
- Źródła naukowe: tylko rekordy wydawców i streszczenia.
- Nie zrobiłem: osobowości, głosu, interfejsu, pamięci, zmian planu, ocen zdrowia.

## Jak sprawdzić

```bash
node --test one/sport-science/*.test.mjs
```

```bash
node one/sport-science/odbior/odbior-sb2.mjs
```

```bash
node one/sport-science/odbior/odbior-sb2-rozmowa.mjs
```

```bash
node one/sport-science/odbior/odbior-146.mjs
```
