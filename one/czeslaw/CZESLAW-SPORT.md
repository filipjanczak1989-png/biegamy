# Wiesław: Sport Intelligence Pro

Stan po etapie 9 operacji „Wiesław Next”. Trzy analizy z danych, które One już ma: jeden trening, kilkanaście tygodni
i regeneracja na tle obciążenia. Kod: `czeslaw/sport-pro.mjs`. Próby: `czeslaw-sportpro.test.mjs`. Dane wyłącznie syntetyczne.

## Pięć części każdej analizy

| Część | Podpis w oknie | Co zawiera |
|---|---|---|
| `fakt` | Fakty | liczba albo stan prosto z danych, z datą albo okresem |
| `hipoteza` | Hipoteza | możliwe wyjaśnienie; zawsze z liczbą, z której wynika |
| `brak` | Czego brakuje | czego w danych nie ma, a zmieniłoby odpowiedź |
| `rekomendacja` | Rekomendacja | co zrobić dalej; nigdy leczenie i nigdy zmiana planu bez człowieka |
| `granica` | Granice interpretacji | czego z tych danych nie wolno wnioskować |

Rodzaje `brak` i `granica` są nowe (kontrakt koperty: `KONTRAKTY.md`). Dotychczasowe reguły nadal używają `uwaga`.
Kolejność jest stała: fakty, hipotezy, braki, rekomendacje, uwagi, granice.

Zasady, których pilnują próby:
- Wiesław nie diagnozuje. W żadnej analizie nie pada nazwa choroby ani urazu.
- Współwystępowanie nie jest przyczyną. Hipoteza o regeneracji mówi „w tym samym czasie”, a granica mówi to drugi raz wprost.
- Punktem odniesienia są własne wcześniejsze dane osoby, nie normy z tabel.
- Czego nie ma w danych, to jest nazwane w części „Czego brakuje”, a nie pominięte ani zgadnięte.
- Progi (`PROGI_PRO`) decydują tylko o tym, kiedy Wiesław mówi o hipotezie.

| Próg | Wartość | Znaczenie |
|---|---|---|
| `rowno` | 3% | rozrzut tempa, poniżej którego bieg albo seria są równe |
| `polowy` | 2% | różnica tempa połówek, od której Wiesław mówi o szybszej albo wolniejszej końcówce |
| `dryf` | 5% | wzrost tętna w drugiej połowie; hipoteza o zmęczeniu tylko przy równym tempie |
| `wzrost` | 10% | średni tygodniowy przyrost kilometrów w bloku |
| `obciazenie` | 15% | wzrost obciążenia tygodnia wobec własnej średniej |
| `hrv`, `tetno`, `sen` | 10%, 5 uderzeń, 30 minut | zmiana wobec własnych wcześniejszych pomiarów |

## Co obejmuje każda analiza, a czego nie

**Jeden trening** („Przeanalizuj wczorajszy trening”, „Rozbierz mi ostatni trening”, „Czy pobiegłem równo?”)

| Wymaganie | Stan | Skąd |
|---|---|---|
| realizacja założeń | jest | dystans planu i wykonania, powtórzenia w zadanym zakresie tempa |
| stabilność tempa | jest | rozrzut tempa okrążeń części głównej |
| równomierność wysiłku, split dodatni i ujemny | jest | tempo połów liczone z czasu i dystansu |
| rozkład intensywności | częściowo | podział czasu na pracę, przerwy oraz rozgrzewkę i schłodzenie; stref tętna One nie ma |
| dryf tętna | jest, tylko dla zawodnika | tętno połów; wymaga czterech okrążeń z tętnem |
| jakość interwałów | jest | seria, zakres tempa, rozrzut, połowy serii |
| podbiegi i zbiegi | brak | One nie przechowuje wysokości z pliku; analiza mówi to w „Czego brakuje” |
| przerwy odpoczynkowe | jest | liczba i średni czas przerw między powtórzeniami, łączny czas przerw |
| porównanie z wcześniejszymi podobnymi | jest, jeden trening wstecz | ten sam rodzaj z planu, do pięciu tygodni |
| odczucie subiektywne | jest, tylko dla zawodnika | ocena biegu z dziennika; komentarza Wiesław nie powtarza |

**Kilkanaście tygodni** („Pokaż analizę długoterminową”, „Jaki jest trend?”, „Jak mi idzie trening po przerwie?”)

| Wymaganie | Stan | Skąd |
|---|---|---|
| objętość tygodniowa i miesięczna | jest | okresy po cztery tygodnie z 12 tygodni One; sumy miesięcy kalendarzowych ma osobna reguła Klaudiusza I |
| regularność | jest | tygodnie z treningiem i dni treningowe |
| trendy tempa i tętna | brak | One ich nie liczy; analiza mówi to w „Czego brakuje” |
| zmiany obciążenia | jest | punkty One, cztery tygodnie wobec czterech wcześniejszych |
| CTL, ATL, TSB | jest | liczby One, bez przeliczania |
| bloki treningowe | jest | blok budowania albo schodzenia: co najmniej trzy tygodnie w jedną stronę |
| przygotowanie do zawodów | częściowo | dni do startu i sygnał rosnącej objętości w ostatnich dwóch tygodniach; pełne przygotowanie w etapie 13 |
| zmiany formy | częściowo | forma dziś i cztery tygodnie temu |
| historia rekordów | jest | rekord na tle poprzedniego najlepszego wyniku |
| powrót po przerwie | jest | co najmniej dwa puste tygodnie, tygodnie po powrocie wobec średniej sprzed przerwy |

**Regeneracja** („Czy regeneracja nadąża za obciążeniem?”, „Czy dobrze się regeneruję?”)

| Wymaganie | Stan | Skąd |
|---|---|---|
| sen, HRV, tętno spoczynkowe | jest | średnia z 7 dni wobec własnej wcześniejszej średniej |
| zmęczenie, samopoczucie | brak | Wiesław nie ma odczytu samopoczucia z kolejnych dni; mówi to w „Czego brakuje” |
| obciążenie a regeneracja | jest | ostatni pełny tydzień wobec własnej średniej, zestawiony z pomiarami |
| indywidualne poziomy odniesienia | jest | wyłącznie własne wcześniejsze pomiary osoby |

## Zgody i prywatność

- Analiza czyta sesją pytającego, tymi samymi odczytami co reszta Wiesława. Nowych poleceń serwera nie ma.
- Tętno, odczucie, sen i HRV są danymi o zdrowiu: odpowiedź dostaje znacznik, nie trafia do historii rozmów i nie wychodzi na lustro,
  recepcję ani robota.
- Trener dostaje analizę treningu bez tętna i bez odczucia (odczyt z tętnem nie jest dla niego w ogóle wołany), a analizy regeneracji
  nie dostaje wcale. Okrążeń zawodnika trener nie zobaczy, jeżeli zawodnik mu ich nie pokazał: Wiesław mówi wtedy „nie widzę”.
- Po cofnięciu zgód serwer nie wpuszcza pytania o zawodnika (403). W pamięci nie ma czego odcinać.
- Nowe pola w odczytach: `wykonano` (dystans i czas wykonania jednostki), `przerwy` (łączny czas przerw), `odczucie` (tylko w odczycie
  zdrowotnym), `rekordy-historia` (do pięciu wyników na dystans).

## Dla Klaudiusza III: obliczenia do centralnej analityki One

Te liczby powstają dziś w `sport-pro.mjs` z odczytów `pomiary` i `analiza`. Każda jest prosta i każda powinna docelowo mieszkać
w analityce One, żeby ekrany i Wiesław mówili to samo. Proponuję kolejność według wartości:

| Obliczenie | Wejście | Dziś w Wiesławie |
|---|---|---|
| rozrzut tempa części głównej | okrążenia z etapem dodatnim | `rozrzut` |
| tempo połów biegu (ważone czasem i dystansem) | okrążenia | `polowy`, `tempoCzesci` |
| dryf tętna przy równym tempie | okrążenia z tętnem | w `analizaTreningu` |
| podział czasu: praca, przerwy, reszta | okrążenia, seria, `bilans.przerwy` | w `analizaTreningu` |
| bloki tygodni (budowanie, schodzenie) | 12 tygodni | w `analizaDlugoterminowa` |
| przerwa i powrót | 12 tygodni | w `analizaDlugoterminowa` |
| poprzedni najlepszy wynik przed rekordem | wyniki na dystans | w `analizaDlugoterminowa` |
| obciążenie tygodnia wobec własnej średniej | 12 tygodni | w `regeneracjaObciazenie` |

Czego One nie liczy, a czego brakuje analizom: trend tempa i tętna na spokojnych biegach, wysokość z pliku (podbiegi i zbiegi),
strefy tętna, samopoczucie z kolejnych dni jako szereg. Gdy to powstanie w One, Wiesław to przeczyta, a części „Czego brakuje” znikną.
Wcześniejsza lista (różnica tempa wobec poprzednich biegów tego samego rodzaju, rozrzut tempa w serii, procent zmiany między
okresami, porównanie serii między tygodniami) pozostaje aktualna.

## Rzeczywiste odpowiedzi

Odpowiedzi silnika na odczytach podanych w próbie (kształt taki sam, jaki oddaje serwer One). Analiza treningu z prawdziwego serwera
jest w `czeslaw-sportpro.test.mjs`, w ostatniej próbie.

### Jeden trening: równy bieg z rosnącym tętnem

**Ania:** Przeanalizuj wczorajszy trening

**Wiesław:** Fakty: Trening Bieg ciągły z 2026-12-22: plan 10 km, wykonane 10 km (100%) w 52:30. Rozrzut tempa między okrążeniami: 0,2% (od 5:14/km do 5:16/km). To równy bieg. Pierwsza połowa biegu: 5:15/km, druga: 5:15/km. Tętno: pierwsza połowa średnio 143, druga 151 (+6,2%). Twoje odczucie po treningu: ciężko. Poprzedni trening tego rodzaju (2026-12-15): 10 km, całość średnio 5:20/km. Teraz 5:15/km, o 5 s/km szybciej.

Hipoteza: Tętno rosło przy równym tempie. Możliwe wyjaśnienia to narastające zmęczenie, upał albo za mało płynów. Dane nie mówią, które z nich.

Czego brakuje: One nie ma z tego treningu danych wysokości, więc nie rozdzielę podbiegów i zbiegów.

Rekomendacja: Jeżeli po tej analizie chcesz coś zmienić w planie, zrób to z trenerem albo poproś mnie o propozycję do zatwierdzenia.

Granice interpretacji: To jeden trening. O formie mówi dopiero kilka podobnych jednostek z rzędu. Tempo pochodzi z okrążeń zegarka. Trasa, wiatr i sygnał GPS potrafią je zmienić o kilka sekund na kilometr. To obserwacje z danych treningowych, a nie ocena zdrowia. Ból, zawroty głowy albo duszność to sprawa dla lekarza, nie dla mnie.

### Ten sam trening oczami trenera

**Piotr:** Przeanalizuj jej ostatni trening

**Wiesław:** Fakty: Trening Bieg ciągły z 2026-12-22: plan 10 km, wykonane 10 km (100%) w 52:30. Rozrzut tempa między okrążeniami: 0,2% (od 5:14/km do 5:16/km). To równy bieg. Pierwsza połowa biegu: 5:15/km, druga: 5:15/km. Poprzedni trening tego rodzaju (2026-12-15): 10 km, całość średnio 5:20/km. Teraz 5:15/km, o 5 s/km szybciej.

Czego brakuje: Tętno i odczucie zawodnika nie są częścią tej rozmowy. Zobaczysz je na jego ekranie treningu, jeśli dał Ci taki zakres. One nie ma z tego treningu danych wysokości, więc nie rozdzielę podbiegów i zbiegów.

Rekomendacja: Decyzja o korekcie następnej jednostki należy do Ciebie. Mogę przygotować propozycję zmiany do zatwierdzenia.

Granice interpretacji: To jeden trening. O formie mówi dopiero kilka podobnych jednostek z rzędu. Tempo pochodzi z okrążeń zegarka. Trasa, wiatr i sygnał GPS potrafią je zmienić o kilka sekund na kilometr.

### Kilkanaście tygodni: blok budowania przed startem

**Ania:** Pokaż analizę długoterminową

**Wiesław:** Fakty: Objętość w kolejnych okresach po cztery tygodnie (średnio na tydzień): 30,0 km, 37,0 km, 48,3 km. Ostatni okres kończy się 2026-12-20. Ostatnie cztery tygodnie wobec czterech wcześniejszych: +30% kilometrów. Obciążenie tygodnia (punkty One): średnio 145, wcześniej 111 (+30%). Regularność: 12 z 12 pełnych tygodni z treningiem, średnio 4,0 dnia treningowego w takim tygodniu. Forma według One: CTL 42,5, ATL 55,1, TSB -12,6. 2026-11-25 było: CTL 36,2, TSB -3,8. Blok budowania: 6 tygodni z rzędu (36, 40, 42, 46, 50, 55 km). Najbliższy start: Dycha Zimowa, 2027-01-03, 10 km. Zostało 11 dni. Rekord 10 km: 48:10 (2026-11-08). Poprzedni najlepszy wynik: 49:30 (2026-06-01), poprawa o 1:20.

Hipoteza: Do startu mniej niż dwa tygodnie, a objętość nadal rośnie. Zwykle w tym czasie się ją zmniejsza; czy tak ma być, wie trener.

Czego brakuje: Trendu tempa i tętna na spokojnych biegach One jeszcze nie liczy. Bez niego nie powiem, czy to samo tempo kosztuje dziś mniej.

Rekomendacja: Pokaż to zestawienie trenerowi przy planowaniu następnego okresu.

Granice interpretacji: To obraz z 12 pełnych tygodni dziennika. Treningu, którego nie ma w dzienniku, tu nie widać. Wzrost kilometrów i zmiana formy występują obok siebie. Z tych danych nie wynika, że jedno powoduje drugie.

### Powrót po przerwie

**Ania:** Jak mi idzie trening po przerwie?

**Wiesław:** Fakty: Objętość w kolejnych okresach po cztery tygodnie (średnio na tydzień): 41,8 km, 9,5 km, 33,5 km. Ostatni okres kończy się 2026-12-20. Ostatnie cztery tygodnie wobec czterech wcześniejszych: +253% kilometrów. Obciążenie tygodnia (punkty One): średnio 101, wcześniej 29 (+253%). Regularność: 9 z 12 pełnych tygodni z treningiem, średnio 4,0 dnia treningowego w takim tygodniu. Schodzenie z objętości: 4 tygodnie z rzędu (40, 36, 30, 28 km). Przerwa: 3 tygodnie bez treningu, do 2026-11-15. Po powrocie: 38, 40, 36, 30, 28 km w kolejnych tygodniach, a przed przerwą średnio 41,8 km.

Hipoteza: Pierwszy tydzień po przerwie miał prawie tyle kilometrów, co tygodnie przed nią. Powrót od razu na dawną objętość bywa za szybki; to obserwacja z liczb, nie ocena zdrowia.

Czego brakuje: One policzy formę od 2027-02-01: potrzebuje 42 dni ciągłego treningu. Nie ma zapisanego startu, więc nie odniosę tych tygodni do przygotowań. Na żadnym dystansie nie ma rekordu z wcześniejszym wynikiem do porównania, więc nie pokażę historii rekordów. Trendu tempa i tętna na spokojnych biegach One jeszcze nie liczy. Bez niego nie powiem, czy to samo tempo kosztuje dziś mniej.

Rekomendacja: Pokaż to zestawienie trenerowi przy planowaniu następnego okresu.

Granice interpretacji: To obraz z 12 pełnych tygodni dziennika. Treningu, którego nie ma w dzienniku, tu nie widać. Wzrost kilometrów i zmiana formy występują obok siebie. Z tych danych nie wynika, że jedno powoduje drugie.

### Regeneracja na tle obciążenia

**Ania:** Czy regeneracja nadąża za obciążeniem?

**Wiesław:** Fakty: Sen: średnio 6:50 z ostatnich 7 dni, Twoja wcześniejsza średnia to 7:30. HRV: średnio 50 z ostatnich 7 dni, Twoja wcześniejsza średnia to 60. Tętno spoczynkowe: średnio 54 z ostatnich 7 dni, Twoja wcześniejsza średnia to 48. Obciążenie ostatniego pełnego tygodnia (do 2026-12-20): 126 punktów One, Twoja średnia z wcześniejszych tygodni to 90 (+40%).

Hipoteza: Obciążenie wzrosło, a jednocześnie widzę: niższe HRV, wyższe tętno spoczynkowe, krótszy sen. To się zdarzyło w tym samym czasie. Dane nie mówią, że jedno wynika z drugiego: na te pomiary wpływa też praca, stres, podróż i pora pomiaru.

Czego brakuje: Nie mam Twojego samopoczucia ani oceny zmęczenia z ostatnich dni. To one mówią najwięcej o tym, jak znosisz trening.

Rekomendacja: Powiedz o tym trenerowi przed następną mocną jednostką. Jeżeli źle się czujesz, decyzja o treningu należy do Ciebie i lekarza, nie do liczb.

Granice interpretacji: Porównuję Cię z Twoimi wcześniejszymi pomiarami, nie z normami. Siedem dni to krótki okres i jedna zarwana noc potrafi zmienić średnią. To obserwacje z danych treningowych, a nie ocena zdrowia. Ból, zawroty głowy albo duszność to sprawa dla lekarza, nie dla mnie.

### Bez zgody na dane o zdrowiu

**Ania:** Czy dobrze się regeneruję?

**Wiesław:** Czego brakuje: Nie mam danych o śnie, HRV ani tętnie spoczynkowym. One przyjmuje je dopiero po Twojej osobnej zgodzie na ten rodzaj danych.

Granice interpretacji: Bez tych pomiarów mogę mówić tylko o obciążeniu, nie o regeneracji.

## Ograniczenia

- Analiza jednego treningu wymaga jednostki z planu z zapisanymi okrążeniami. Bieg spoza planu nie ma dziś okrążeń dostępnych Wiesławowi.
- Porównanie z podobnym treningiem sięga jednej jednostki wstecz i pięciu tygodni. Rodzaj pochodzi z planu.
- Połowy tętna liczone są z okrążeń, nie z zapisu sekunda po sekundzie. Przy długich okrążeniach to grube przybliżenie.
- „Rozkład intensywności” to podział czasu, nie strefy.
- Analiza długoterminowa widzi 12 tygodni, bo tyle oddaje One.
- Regeneracja porównuje 7 dni z wcześniejszą średnią One; długość wcześniejszego okresu ustala One.
- Trener nie ma analizy regeneracji i nie widzi tętna w analizie treningu, także gdy zawodnik dał mu zakres tętna na ekranie.
  To świadome zawężenie: rozmowa z Wiesławem nie jest drugą drogą do danych o zdrowiu.
