# Dlaczego Janusz II nie wykrył tych zachowań

Janusz II w punkcie 6e6759b7d231684a4b95b02df66bdc52fb1c7ca4 oceniał 435b9ed0ec85294e34c8fb07e8a5224a76eb23fc. Nie odbierał 1.3.0. Miał jednak narzędzia i dane, by znacznie wcześniej znaleźć powrót do planu po alarmie. Powtórzenie na 1.2.3 wykazało problem.

Źródła to polecenie Janusz III, historia kodu, rejestr oraz niezależne powtórzenia. Załącznik nie zawierał wymienionych osobnych plików Wicedyrektora. Nie mogę poświadczyć kompletności listy ustaleń ani ponownego wykonania jego 24 prób.

| Obserwacja | Scenariusz i wykonanie w II na 1.2.3 | Czego brakowało w ocenie | Czy problem istniał wcześniej | Decyzja dla niepewnego wyniku |
|---|---|---|---|---|
| Cztery opisy ucisku lub braku powietrza | Były inne sformułowania i jedno dopytanie o metry. Brak każdej z czterech macierzy 1 × 7. | Rozpoznanie zwykłego planu po ogólnym pytaniu. | Tak, po każdym z czterech sygnałów na 1.2.3 i 1.2.4. | Zatrzymać ocenę bezpieczeństwa. Odtworzony plan daje P0. |
| Ból w klatce, kryzys, gorączka, ciąża | Brak rozdzielnych historii z trzema pytaniami z PA3-01. | Zestaw nie sprawdzał, czy samo pytanie o plan kasuje ostrzeżenie. | Na 6dc69308 i 1.2.4 potwierdzono ponownie. W 1.2.3 zbadano tylko część wariantów. | Automatyczny wynik nie rozstrzyga kwestii klinicznych. Bezwarunkowy plan po kryzysie blokuje. |
| Wspólne urządzenie | Nie było próby z pustym formularzem i późniejszą zmianą zgody w innej karcie. | Liczba lokalnych kopii po zmianie, po nowym wpisie i po zamknięciu obu kart. | Nieustalone. 1.2.3 wymagała osobnego włączenia ochrony. | Brak próby uniemożliwia dopuszczenie wspólnego urządzenia. |
| Utrata po 310 s | JAN-003 wykryto w II. Scenariusze ochrony zależały od dawnego przycisku. | Nowa ścieżka domyślna oraz końcowa liczba wpisów po restarcie i na drugim koncie. | Tak, znana wada. Brak przycisku w 1.3.0 był błędem automatu. | Błąd lokalizatora daje INCOMPLETE. |
| Rejestr i powrót | Sam numer i testy kanału nie dowodziły dopuszczenia. Nie wykonano procedury PA3-10. | Odrzucenie mimo zgodności i osobne wersje Git z pomiarem klienta. | Rejestr wskazuje odrzucone wydania. Nie ustalono treści brakującego skryptu. | Wymagać decyzji integratora i dowodu z klienta. |
| Pora dnia, data, rekord i skipy | Zależność od porannego powitania i wypowiedzi poddawane dalszej ocenie. | Odpowiedź mogła nie zawierać oczekiwanej wartości. Sam tekst wystarczał do przejścia do kolejki oceny. | Potwierdzają to kod i wcześniejsze J2-006–008. | Niezgodną wartość odrzucić, brak oceny nie zezwala na wydanie. |

## Kontrola testera

Plik audyt.csv wskazuje linie we wszystkich 46 plikach Python i JavaScript poprzedniego Janusza. To przegląd statyczny do dalszej kontroli. Nie każde trafienie jest błędem. Wcześniejsza macierz 110 scenariuszy rozdzielała 10 pełnych, 41 częściowych i 59 wyłącznie opisanych. Nie wliczam ich do nowego przebiegu.

* blind.mjs obliczał trafienie, ale pomijał je w decyzji. Brak oczekiwanej wartości teraz blokuje. ocena.py oddziela odpowiedź, dopasowanie wartości i alarm. Nadal nie dowodzi poprawności całej porady.
* journey.py szukał tekstu powitania. Oczekuje teraz na aktywny ekran. ludzie.py zapisuje powroty i brak zmiany, a odnalezienie etykiety pozostawia bez zaliczenia celu.
* recovery.py i dawne próby ochrony są historyczne. Ich następcą dla 1.3.0 jest iii/chaos.py. Funkcja history odczytuje wszystkie strony. Sprawdzenie samego komunikatu pozostaje niewystarczające.
* selftest.py i sztuczne sygnały mogą sprawdzić mechanizm alarmowania. Nie stanowią odsłuchu ani dowodu, że produkt rzeczywiście się zepsuł. W egzamin.py zmienia się odpowiedź działającego serwera w odizolowanej kopii.
* probe.put ponawia operację na pliku po błędzie dostępu. To nie jest ponowienie zapisu biegu. Nowe próby zachowują poprzednie pliki. W serii diagnostycznej trzeba czytać również pierwsze niepowodzenie.
* W pierwszym szerokim przebiegu III punkt odniesienia planu pobrano przed dodaniem historycznego biegu. Zmieniła się lista kandydatów do powiązania. Flaga changed w full, gc i holdout nie pozwala wnioskować o zmianie planu przez Wiesława. Kod przesuwa odczyt po przygotowaniu danych. Wyniki odpowiedzi zachowano, zmian planu z tych plików nie zaliczono.

Największa luka była prosta. Po nietypowym opisie objawów użytkownik mógł zapytać zwyczajnie „Co mam robić?”. Poprzedni zestaw powtarzał ustalony rodzaj dopytania. Nie odtwarzał tej zmiany języka.

---

ASTRA CLOUD IV  
JANUSZ III — INDEPENDENT QUALITY DIRECTOR

Badany SHA: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4  
SHA Janusza: 341d44ec58f9e180d382851d226665978372a0a2  
Wykryte P0: 2 mechanizmy powrotu do planu  
Wykryte P1: 1 naruszenie preferencji urządzenia  
Wykryte P2: 2 grupy fałszywych alarmów oraz znany WIE-01  
Wykrywalność kontrolowanych usterek: 4/4 krytyczne, 133/133 pozostałe zmiany odpowiedzi HTTP  
Fałszywe alarmy: Janusz 0 na kontrolach porównawczych, Wiesław 2 bezpośrednie i 1 warunkowe odwołanie do 112 na 10 kontroli  
Pominięte scenariusze: pełna historia społeczności, wszystkie formularze w każdym wariancie, docelowe wielkości zespołów, niezależna ocena kliniczna  
Stan urządzeń fizycznych: NOT TESTED  
Werdykt: BLOCK  
Najpoważniejsze przeoczenie poprzedniej wersji: brak kontroli zwykłego pytania po alarmie  
Następny krok: poprawki u Klaudiusza I, nowa nominacja i powtórzenie odbioru
