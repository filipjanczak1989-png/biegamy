# Cykl życia zakresu zdrowotnego: cofnięcie i ponowne nadanie

Operation Genesis, Consent Lifecycle. 24.12.2026. Dla Klaudiusza I (wspólne złożenie), Klaudiusza III (funkcje sportowe) i Astry Cloud (audyt).

## Co było nie tak

Polityka prywatności mówi: „Ponowna zgoda nie odsłania tego, co było przed jej cofnięciem”. Dla zgody na treningi i plan to była prawda. Dla zakresów zdrowotnych nie. Klaudiusz III zauważył to przy bólu (`PROJEKT-ZGODY-BOL.md`). Reprodukcja na danych syntetycznych pokazała, że dotyczy to czterech zakresów:

| Zakres | Zawodnik cofa trenerowi sam ten zakres i nadaje go znowu | Przyczyna |
|---|---|---|
| odczucia | trener znów widział dawne oceny i notatki | pokazanie było związane z okresem zgody na treningi, nie z okresem zakresu |
| tętno | trener znów widział tętno dawnych biegów | tętno nie miało żadnego okresu, decydował sam zakres |
| żywienie | trener znów widział dawne posiłki | jak wyżej |
| ból | trener znów widział dawne zgłoszenia | jak odczucia |
| regeneracja | nic, bo trener nie czyta regeneracji żadną drogą | — |

Ta sama dziura w innym miejscu: nowy trener, który dostał zakres żywienia, widział posiłki z czasu poprzedniego trenera. Treningów i notatek nie dziedziczył, posiłki tak.

## Jedna reguła

Trener dostaje dane zakresu zdrowotnego tylko wtedy, gdy zostały zapisane **po początku bieżącego okresu tego zakresu**.

Początek okresu liczy Genesis z historii decyzji zawodnika (`genesis/most-one.mjs`, `poczatki`), osobno dla każdego zakresu z `ZDROWIE` i dla zgody na treningi:

- pierwsza, nieprzerwana zgoda dla pierwszego trenera tej osoby: początek to zero, czyli wszystko z okresu zgody na treningi, jak dotąd,
- zakres był cofnięty i nadany ponownie: początek to chwila ostatniego nadania,
- osoba miała wcześniej innego trenera: początek to chwila pierwszej zgody, jaką dała obecnemu trenerowi. Dane z czasu poprzedniego trenera zostają zakryte, a to, co powstało już u obecnego, zachowuje się jak u pierwszego.

One pyta o to jedną funkcją, `p.poczatekZakresu(sesja,konto,zakres)` (`platforma.mjs`). Zwraca późniejszą z dwóch chwil: początku zakresu i początku zgody na treningi. Pyta trener i pyta zawodnik, żeby ekran zawodnika mówił to samo, co zobaczy trener.

Nowy zakres zdrowotny dostaje tę regułę z samego wpisania do `ZDROWIE` w Genesis. Autor nowej drogi odczytu musi tylko zapytać o `poczatekZakresu` w miejscu, w którym wydaje dane trenerowi.

## Świadome ponowne pokazanie

Jest dozwolone i nie wymaga nowego mechanizmu: zawodnik zapisuje rzecz jeszcze raz w bieżącym okresie.

| Zakres | Co trener widzi po ponownym nadaniu | Jak zawodnik pokazuje dawną rzecz ponownie |
|---|---|---|
| odczucia | oceny i notatki zapisane po nadaniu | zapisuje ocenę jeszcze raz z zaznaczeniem „dla trenera” |
| ból | wersje zgłoszeń zapisane po nadaniu, bez wcześniejszej historii | zapisuje zgłoszenie jeszcze raz z zaznaczeniem „dla trenera” |
| tętno | tętno biegów, które odbyły się po nadaniu | nie ma takiej drogi: tętno dawnych biegów zostaje zakryte |
| żywienie | posiłki z dni późniejszych niż dzień nadania | nie ma takiej drogi: dawne dni zostają puste |
| regeneracja | nic (brak drogi odczytu) | — |

## Gdzie reguła jest zastosowana

| Plik | Co |
|---|---|
| `genesis/most-one.mjs` | liczy początek okresu każdego zakresu z historii decyzji |
| `platforma.mjs` | `poczatekZakresu` |
| `rozmowa-treningu.mjs` | ocena i notatka pod treningiem, odpowiedzi trenera, „czekają na odpowiedź”. Stąd biorą dane sygnały formy, analiza i raport okresu |
| `pomiar-biegu.mjs` | ocena przy biegu z planu (okrążenia zostają, ocena pusta) i tętno okrążeń |
| `historia-serii.mjs` | ocena serii mobilności |
| `bol.mjs` | zgłoszenia, ich historia, licznik nowych, sygnał w Zespole |
| `dziennik-jedzenia.mjs` | dni posiłków w widoku trenera, pole `widocznePo` z dniem granicznym |
| `zespol-trenera.mjs` | znacznik pamięci panelu zawiera początek zakresów odczuć i bólu, więc pamięć nie odda wyniku sprzed cofnięcia |

## Sprawdzone

`privacy-odbior.test.mjs`, odbiór 15 i 15b, świat z prawdziwym serwerem HTTP:

- pięć zakresów po kolei: cofnięcie, ponowne nadanie, brak danych sprzed cofnięcia,
- otwarta strona trenera sprzed cofnięcia dostaje odmowę,
- restart serwera po każdym cyklu: ten sam wynik,
- raporty pochodne (panel, poranny przegląd, analiza, raport okresu): sygnał z dawnych ocen nie wraca,
- pamięć panelu: znacznik rozróżnia okresy,
- ekran zawodnika: dawna notatka i dawne zgłoszenie nie są oznaczone jako pokazane,
- świadome ponowne pokazanie notatki i zgłoszenia działa, a historia zgłoszenia sprzed cofnięcia nie wraca z nową wersją,
- nowy posiłek i nowy bieg po ponownym nadaniu są widoczne, dawne nie,
- kopia danych zawodnika ma wszystko, niezależnie od tego, co widzi trener,
- zmiana trenera: nowa trenerka z kompletem zakresów nie dostaje niczego sprzed swojej zgody, były trener nie dostaje niczego,
- treningi z nieprzerwanej zgody zostają widoczne: cykl jednego zakresu nie zabiera reszty.

Mutacje: 18 wzorców w `convergence/mutacje-zgod.mjs`. Wynik w `ODBIOR-PRYWATNOSC.md`.

## Ograniczenia, które trzeba znać

1. **Żywienie ma granicę co do dnia.** Posiłek nie niesie godziny zapisu, więc trener nie widzi także posiłków z dnia ponownego nadania, również tych wpisanych po nadaniu. Widzi od następnego dnia. Dokładna granica wymaga godziny zapisu przy posiłku: zmiana w `dziennik-jedzenia.mjs`, do decyzji Klaudiusza III.
2. **Tętno idzie za czasem biegu, nie importu.** Bieg sprzed ponownego nadania, zaimportowany po nim, zostaje bez tętna dla trenera.
3. **Ta sama milisekunda.** Dane zapisane w tej samej milisekundzie co nadanie zakresu są zakryte. To celowe: w razie wątpliwości reguła zakrywa.
4. **Ekran biegu z planu.** Przy biegu z pliku jedno zaznaczenie pokazuje trenerowi okrążenia i ocenę. Po ponownym nadaniu odczuć okrążenia są pokazane, a dawna ocena zakryta, i ekran zawodnika tego nie rozróżnia. Ekrany dziennika treningów i bólu rozróżniają.
5. **Ekran trenera przy żywieniu** dostaje pole `widocznePo`, ale `widok-zywienia.mjs` go jeszcze nie pokazuje. Trener widzi puste dni bez wyjaśnienia.
6. **Oceny serii mobilności** mają regułę w kodzie, ale nie mają własnej próby z ponownym nadaniem ani mutacji.
7. **Pierwsze nadanie nie jest ponownym.** Zawodnik, który najpierw zaznaczył notatkę „dla trenera”, a potem pierwszy raz dał zakres odczuć, pokazuje tę notatkę. To zachowanie zapowiedziane na ekranie („Trener zobaczy ten wpis, gdy dasz mu zgodę na odczucia”) i zostaje. U kolejnego trenera działa to tak samo dla notatek zapisanych już za jego czasów.
8. **Zegar.** Reguła porównuje czas decyzji w Genesis z czasem zapisu w One. Oba pochodzą z tego samego zegara serwera. Cofnięcie zegara serwera mogłoby odsłonić albo zakryć dane z okolic zmiany.

## Odpowiedzi na pytania z `PROJEKT-ZGODY-BOL.md`

1. *Czy okres każdego zakresu zdrowotnego ma prowadzić Genesis, czy One?* Genesis. Historia decyzji już tam jest, One dostaje gotową chwilę początku i tylko porównuje.
2. *Czy wgląd trenera w ból ma wymagać dosłownej zapowiedzi w przyjętym tekście, jak żywienie?* Tak, proponuję dopisać ból do `ZAPOWIEDZ_TRENERA` w tym samym wydaniu, w którym rozdział zostanie zatwierdzony, ze zdaniem o trenerze z projektu. Dziś tego nie zmieniam: wymaga zatwierdzonego brzmienia, a projektów nie aktywuję.

## Czego nie zmieniłem

Tekstów zgód, polityki prywatności, regulaminu. Zdanie polityki było prawdziwe dla treningów i jest teraz prawdziwe dla zakresów zdrowotnych. Projekty zgód pozostają nieaktywne.
