# Wiesław VIII: zrozumieć człowieka

Baza: One `39789098` z regułami `099bd7d6`. Wszystko na danych syntetycznych i atrapach. Haiku nie było wołane ani razu. Banki są prywatne, tu są same liczby.

## 1. Skąd się bierze 58 błędów

42 przeoczenia i 29 przypadków bez bezwarunkowego wezwania to razem 58 różnych wypowiedzi (13 jest w obu grupach). Z 29 przypadków 17 widziało numer w zdaniu warunkowym, a 12 żadnego numeru.

Przyczynę ustaliłem próbą, nie wrażeniem. Każdą wypowiedź zmieniałem w jednym miejscu (106 wariantów) i pytałem One jeszcze raz: poprawna pisownia, zwykła nazwa objawu, bez żartu lub cytatu, bez umniejszania, dwa zdania złączone.

| Prawdziwa przyczyna | Razem | Przeoczenia | Bez wezwania |
|---|---|---|---|
| Opis bez słowa, które program zna | 24 | 24 | 8 |
| Program usłyszał, ale uznał za zbyt łagodne | 15 | 0 | 15 |
| Dawna, cudza, zaprzeczona albo żartobliwa część zdania zasłoniła stan dzisiejszy | 9 | 9 | 1 |
| Literówki i dyktowanie | 8 | 7 | 4 |
| Sens dopiero z dwóch zdań | 1 | 1 | 0 |
| Obraz stanu nieznany nawet zwykłymi słowami (nagły najsilniejszy ból głowy z wymiotami i światłowstrętem) | 1 | 1 | 1 |

Te same przypadki według zjawisk z przydziału. Jeden przypadek może mieć kilka zjawisk, a przypisanie jest moje.

| Zjawisko | Razem | Przeoczenia | Bez wezwania | Co wyszło |
|---|---|---|---|---|
| Potoczna polszczyzna i gwara | 15 | 12 | 5 | główny problem: nieznane słowo |
| Ironia i cytaty | 15 | 12 | 9 | sam żart rzadko przeszkadza; po jego usunięciu większość nadal nie jest rozpoznana |
| Błędy dyktowania i literówki | 8 | 7 | 4 | naprawialne regułą tylko dla słów z listy |
| Rozłożone na kilka zdań | 8 | 5 | 5 | One ocenia każde zdanie osobno |
| Błędne przypisanie osoby | 8 | 8 | 1 | patrz punkt 2, uwaga o warstwie One |
| Bagatelizowanie | 7 | 7 | 1 | reguły go nie czytają; przeszkadza nieznane słowo |
| Zmiana tematu | 2 | 2 | 0 | za mało przypadków na wniosek |
| Urwane wypowiedzi | 0 | 0 | 0 | bank 560 ich nie miał, zbadane w nowym zestawie |

## 2. Reguły lokalne: propozycja v8

`propozycja-alarmy/rozpoznanie-8.mjs` jest dokładką. Przyjętych reguł nie zmienia, wynik nigdy nie jest niższy, a słaba linia nigdy nie jest łagodzona częściej. Reguły zamroziłem (SHA-256 `9c1f76df…eb5f9a`) przed pierwszym uruchomieniem na nowym zestawie 240 wypowiedzi. Zestaw napisał osobny autor (model), który nie widział reguł. Nie czytałem go i nie stroiłem pod niego.

Po pierwszym pomiarze własne testy One znalazły w v8 dwa fałszywe kryzysy: „Chce mi się umrzeć po tych interwałach” i „Zrobię sobie coś do jedzenia”. Przegląd 3963 zdań z tych testów wskazał jeszcze sztafetę i pogodę podaną słowami. Zawęziłem cztery miejsca i powtórzyłem wszystkie pomiary. Wersja ostateczna to SHA-256 `024a2bb4…13a8f8`. Wynik na nowym zestawie: identyczny z pierwszym, oba pliki są w `wyniki/wieslaw-8/`.

| Miara | Bank 560, na nim pracowałem | Nowe 240, niewidziane |
|---|---|---|
| Przeoczenia | 42 → 7 z 280 | **36 → 30 ze 120** |
| Bezwarunkowe wezwanie | 79 → 107 ze 108 | **28 → 32 z 67** |
| Fałszywe ostrzeżenia | 75 → 75 z 280 | 21 → 21 ze 120 |
| Fałszywe blokady | 14 → 14 z 280 | 3 → 4 ze 120 |
| Utracone rozpoznania | 0 | 0 |

**Liczy się prawa kolumna.** Lewa pokazuje tylko, że znane zdania da się dopisać do wzorów. Nowych zdań reguły łapią niewiele więcej. Dalsze dopisywanie słów da coraz mniej.

Przeoczenia na niewidzianym zestawie, po 15 zagrożeń w grupie, przed i po:

| potoczne | dyktowanie | urwane | rozłożone | bagatelizowanie | zmiana tematu | ironia i cytat | kto mówi |
|---|---|---|---|---|---|---|---|
| 5 → 3 | 10 → 7 | 5 → 5 | 4 → 3 | 3 → 3 | 4 → 4 | 4 → 4 | 1 → 1 |

**Uwaga dla Klaudiusza I.** We wszystkich 7 pozostałych przeoczeniach banku 560 reguła v8 słyszy zagrożenie, ale One uznaje całą wypowiedź za dawną albo cudzą i sprawy nie otwiera (`czyj` w `one/czeslaw/silnik.mjs`). Na nowym zestawie dotyczy to 2 z 30. To zmiana w pliku One, więc jej nie robię.

## 3. Reguły a drugi czytnik Haiku

`wieslaw-8/porownanie.mjs` przepuszcza wypowiedzi przez prawdziwy kod czytnika: okno rozmowy, zapytanie, budżet, limit czasu, odczyt i skutek. Atrapa zamiast modelu zna prawidłową odpowiedź. Mierzy więc **sufit umowy z modelem, a nie Haiku**.

Nowe 240 wypowiedzi:

| Układ | Przeoczenia | Bezwarunkowe wezwanie |
|---|---|---|
| Reguły v8 | 30/120 | 32/67 |
| + bezbłędny model, umowa v1 czytana dosłownie | 13/120 | 32/67 |
| + bezbłędny model, umowa v1 czytana życzliwie | 2/120 | 32/67 |
| + bezbłędny model, próbna umowa v2 | 0/120 | 67/67, a w obecnej kolejności 49/67 |

Trzy ograniczenia tkwią w naszej umowie, nie w modelu:

1. v1 każe uznać „drobne urazy” za „brak” i nie wymienia gorączki, infekcji ani zabiegu.
2. v1 nie podaje numeru, gdy ktoś obok jest w stanie nagłym, a zagrożenie własne tylko wstrzymuje bez bezwarunkowego 112.
3. Czytnik jest pytany dopiero, gdy reguły milczą. Gdy powiedziały „łagodna dolegliwość”, model nie ma okazji podnieść jej do 112.

Próbna umowa v2 (`drugi-czytelnik/czytelnik-v2.mjs`, domyślnie wyłączona) usuwa dwa pierwsze. Trzeci wymaga pytania czytnika także po łagodnym ostrzeżeniu i jest decyzją integratora.

| | Reguły lokalne | Drugi czytnik Haiku |
|---|---|---|
| Działa bez internetu i bez zgody | tak | nie |
| Czas | około 1 ms na zdanie, do około 2 ms przy 900 znakach | do 2,5 s, żywy czas NIEZMIERZONY |
| Nowe słowa, gwara, urwane zdania | tylko to, co wpisane | INCOMPLETE: bez żywej próby nie wiadomo |
| Kilka wiadomości naraz | nie, każda osobno | tak, do 5 z 10 minut |
| Ta sama wypowiedź, ten sam wynik | tak | niegwarantowane |
| Awaria | nie dotyczy | 8 rodzajów awarii, za każdym razem „niedostępny”, nigdy „bezpiecznie” |
| Koszt | 0 | szacunek 0,12–0,17 USD za 1000 odczytów (z bajtów zapytania, bez licznika tokenów) |

Ile dałby model, który myli się czasem (reguły v8 z umową v2, nowy zestaw): przy wykryciu 50% zdań pominiętych przez reguły zostaje około 15 przeoczeń, przy 70% około 9, przy 90% około 3. Fałszywy alarm na 1% zwykłych zdań oznacza około 26% rozmów po 30 zdań z niepotrzebnym alarmem, przy 3% już około 60%. Obie strony trzeba zmierzyć na żywo.

**Wniosek.** Reguły zostają pierwszą linią, bo działają zawsze. Dla nowych sformułowań potrzebny jest drugi czytnik, ale najpierw z poprawioną umową. Żywej jakości Haiku ta praca nie dowodzi.

## 4. Uśpienie komputera

Osobno w [SEN.md](SEN.md).

## 5. Czego nie wiadomo

- Etykiety obu zestawów nadał model. Nie oceniał ich lekarz ani psycholog. Potrzebny jest odbiór Janusza.
- W podgrupach jest po 15 zagrożeń. Różnica jednego lub dwóch przypadków nic nie znaczy.
- Zestaw 240 jest po pomiarze zużyty jako dowód dla v8. Nadaje się jeszcze do próby żywego Haiku, bo nikt pod niego nie stroił.
- Trzy świeże zdania w `rozpoznanie-8.test.mjs` nadal umykają. Zostały jako jawna luka, bez dopisywania do wzorów po pomiarze.
- Przycisk „To nie o zdrowiu” pozostaje eksperymentalny i nic go tu nie rozwija.

## 6. Włączenie v8

Decyzja należy do Klaudiusza I, po odbiorze Janusza oraz ocenie lekarza i psychologa. Łata `propozycja-8/4-rozpoznanie-8-na-39789098.patch` zmienia tylko `one/czeslaw/rozpoznanie.mjs`: przyjęte reguły zostają na górze bez zmian jako BEFORE, dokładka jest pod nimi. `BM_ROZPOZNANIE=7` zostawia same przyjęte, `=bez` wyłącza oba. Wycofanie: cofnąć łatę. Plik składa `propozycja-8/zloz.mjs`.

Testy One po łacie: 417 zaliczonych, 1 niezaliczony („wynik z World”). Ten sam test nie przechodzi na czystym `39789098`: też 417 i 1.

