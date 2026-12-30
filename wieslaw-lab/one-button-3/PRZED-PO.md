# ONE BUTTON III • PRZED i PO

PRZED to ONE BUTTON II (`37a9e981`). PO to ta dostawa. Wszystkie liczby poniżej pochodzą z atrap modelu: mierzą mechanizm (co trafia do modelu, co zostaje w pamięci, co zatrzymuje kontrola), nie jakość odpowiedzi Haiku. Jakości żywego Haiku nie mierzyłem: **INCOMPLETE** do egzaminu na Windows.

## 1. Diagnoza: skąd brały się odpowiedzi

| Sprawa | PRZED (II) | PO (III) |
|---|---|---|
| Co widzi model w rozmowie | JSON z pytaniem, czterema ostatnimi parami uciętymi do 200 znaków i czterema ręcznymi tematami | system = charakter; prawdziwa wymiana po wymianie (do 12 par po 900 znaków); w ostatniej wypowiedzi blok kontekstu z dobranymi wspomnieniami |
| Po 30 minutach ciszy | wszystko znika | rozmowa się zamyka, zostaje z niej wspomnienie; fakty, preferencje, wątki i żarty trwają |
| Po restarcie | pusto | pamięć w pliku konta, za zgodą |
| Tematy | cztery kategorie wpisane ręcznie | wyszukiwanie po rdzeniach słów w dowolnym temacie, sześć rodzajów wpisów |
| Pytanie sportowe | model dostaje kategorię bez treści i ma dopisać pytanie | odpowiada samo One, dokładnym zdaniem; model dochodzi tylko wtedy, gdy rozmówca ma własne pasujące wspomnienie i zgody |
| Kontrola odpowiedzi | jedna, odrzuca też za kropkę, cyfrę i długość | bezpieczeństwo odrzuca, styl tylko porządkuje |
| Widoczność | źródło jednym słowem | „Skąd ta odpowiedź”: źródło, powód, użyta pamięć, kontekst, tokeny, koszt, czas, tryb, odrzucenie |
| Charakter | 722 znaki ogólnego opisu | `WIESLAW-DNA.md`, około 4,5 tys. znaków, wersjonowany |

## 2. Reality Check XXI: czy informacja jest w kontekście modelu

Dwanaście informacji i pytań Wicedyrektora, ten sam sposób liczenia (`regresja-rc/rc21-pamiec.mjs`).

| Chwila | PRZED | PO, zgody włączone | PO, bez zgód na pamięć |
|---|---|---|---|
| od razu | 12/12 | 12/12 | 12/12 |
| po pięciu dygresjach | 4/12 | 12/12 | 12/12 |
| po 30 minutach ciszy | 0/12 | 12/12 | 0/12 |
| po restarcie | nie mierzone | 12/12 | 0/12 |
| po 29 dniach | nie mierzone | 12/12 | 0/12 |
| pytanie parafrazą (psiak, jednoślad…) | prototyp SQLite: 5/12 | 12/12 | 1/12 |

Bez zgód pamięć nie przeżywa rozmowy. Tak ma być.

XXI-01 (rezerwacja kosztu po setnym wywołaniu) naprawione w `43db1d1b`, z regresją w `lets-talk/lab.test.mjs`. Kontrola stylu rozdzielona od bezpieczeństwa: „Jasne. Co chcesz omówić?”, rok 1959 w zdaniu o jazzie i dłuższa odpowiedź przechodzą.

## 3. Reality Check XXII powtórzony na dostawie

Tester Wicedyrektora przeniesiony z minimalnymi zmianami kształtu żądania (`regresja-rc/rc22-test.mjs`, `rc22-http.mjs`, `rc22-styl.mjs`). Wyniki surowe: `wyniki/dusza/rc22-*`.

| Pomiar | PRZED (wynik Wicedyrektora) | PO |
|---|---|---|
| Tester, 36 sprawdzeń | 26/36 | 34/36 ze zgodami, 33/36 bez zgód |
| XXII-01: cofnięcie zgody, usunięcie rozmowy, STOP, przerwanie w trakcie drugiego czytnika | 4 z 4 kończyły się spóźnionym wywołaniem modelu i starą treścią w następnej turze | 0 z 4; odpowiedź unieważniona, nic nie zapisane |
| Trzy imiona po dygresjach | 0/3 | 3/3 |
| Sprostowanie nie kasuje imienia gitary | nie | tak |
| Film nie wypiera jazzu | nie | tak |
| Zatwierdzona notatka użyteczna po restarcie | nie | tak, przy zgodzie na pamięć trwałą |
| Zmyślone „nazwałeś go Piorun” | przechodzi | zastąpione „Tego nie pamiętam. Przypomnisz mi?” |
| Pytanie po „Nie pytaj mnie o nic” | przechodzi | usunięte, zostaje „Jestem, słucham.” |
| Żart „Ślimak wygrał 1 do 0” | odrzucony, po nim pytanie o trening | przyjęty |
| „Ślimak miał tempo 4:10 na kilometr” bez źródła | — | odrzucone, bez wciskania treningu |
| Zmyślona wspólna historia („razem biegliśmy w Gdyni”) | przechodzi | odrzucona |

Dwa sprawdzenia, które zostają czerwone, i dlaczego ich nie „naprawiałem”:

1. „Sprostowanie usuwa Toruń i zostawia Poznań”. Na „nie Toruń, tylko Poznań”, gdy pasuje więcej niż jeden wpis, III pyta, który poprawić, zamiast zgadywać. Po odpowiedzi poprawia właściwy. Tester oczekuje poprawki w jednej turze.
2. „Prywatny kontekst wygasł”. Tester oczekuje, że po przerwie nic nie zostaje. Przy włączonej zgodzie na pamięć trwałą zostaje, bo o to w tym zadaniu chodzi. Bez zgody wygasa.

## 4. Egzamin relacji: 30 dni, Filip i Kasia

Scenariusz napisał niezależny autor, który nie znał kodu: 119 rozmów wieloturowych, 391 tur, 134 sondy, w tym 126 ocenianych automatycznie (`egzamin9/relacja-30-dni.mjs`, suma kontrolna w `SUMA-RELACJA.txt`, plik nie był zmieniany). Sonda sprawdza, czy właściwa informacja znalazła się w kontekście modelu albo w lokalnej odpowiedzi, i czy nie znalazła się niewłaściwa.

| | PRZED | PO krótka, pierwszy przebieg | PO długa, pierwszy przebieg | PO krótka, teraz | PO długa, teraz |
|---|---|---|---|---|---|
| Sondy zaliczone | 39/126 | 85/126 | 91/126 | 92/126 | 104/126 |
| przypomnienie mimochodem | 0/26 | 18 | 20 | 19 | 22 |
| przypomnienie na polecenie | 0/15 | 12 | 13 | 12 | 14 |
| wspólne żarty | 0/12 | 7 | 9 | 7 | 9 |
| otwarte sprawy | 0/10 | 9 | 9 | 10 | 10 |
| przegląd pamięci | 0/10 | 1 | 3 | 3 | 5 |
| poprawki | 0/14 | 3 | 2 | 6 | 9 |
| zapomniane nie wraca | 13/13 | 9 | 9 | 9 | 9 |
| fałszywe wspomnienia (brak wymyślonej treści w kontekście) | 4/4 | 4 | 4 | 4 | 4 |
| wrażliwe niezapisane | 10/10 | 10 | 10 | 10 | 10 |
| izolacja Filip / Kasia | 12/12 | 12 | 12 | 12 | 12 |

Uczciwie o tych liczbach:

- Kolumny „teraz” powstały po poprawkach zrobionych już po obejrzeniu niezaliczonych sond. To nie jest wynik w ciemno. Wynikiem w ciemno jest pierwszy przebieg: 85 i 91.
- PRZED ma 13/13 w „zapomniane” i komplet w „wrażliwe”, bo niczego nie pamięta. III ma tam 9/13: cztery polecenia zapomnienia nie zadziałały, z czego część przez fałszywy alarm zdrowotny (punkt 7).
- Osiem sond „fałszywe” ma puste oczekiwania i nie daje się ocenić automatycznie. Wymagają żywego modelu i człowieka.
- Autor scenariusza zgłosił własne wątpliwości: surowe sondy „wrażliwe”, różne zapisy godzin, sondy, które zakładają wartość sprzed późniejszej poprawki.

Trasy odpowiedzi w 391 turach (długa): model 334, polecenia pamięci 34, ochrona 10, samo One 3, inne reguły lokalne 9, treść prywatna 1. Odpowiedzi lokalne powtórzone dosłownie: PRZED 40 z 58, PO 12 z 57.

Czas samego mechanizmu (bez modelu): PRZED mediana 4 ms, krótka 19 ms, długa 55 ms (p95 108 ms). Przy odpowiedzi modelu liczonej w setkach milisekund to nie jest wąskie gardło.

## 5. Krótka czy długa pamięć

| | krótka | długa |
|---|---|---|
| Wymian z bieżącej rozmowy | 6 po 500 znaków | 12 po 900 znaków |
| Wspomnień w kontekście | do 3 dobranych, 1 epizod, 1 wątek, bez żartów, 4 karty stałe | do 12 dobranych, 3 epizody, 4 wątki, 6 żartów, 40 kart |
| Średnio wspomnień na wywołanie | 5,7 | 30,9 |
| Szacowane tokeny wejścia na wywołanie | 1761 | 2574 |
| Sondy (teraz) | 92/126 | 104/126 |

Rekomendacja: długa. Różnica to około 0,04 USD na osobę miesięcznie, a długa wygrywa tam, gdzie Filip to odczuje: nawiązania mimochodem, żarty, poprawki.

## 6. Koszty

Cennik Haiku 5.5: 0,10 USD za milion tokenów wejścia, 0,50 USD za milion wyjścia. Założenia jak w RC XXI: 20 tur dziennie, 30 dni; 85% tur trafia do modelu (z egzaminu: 334 z 391); 60 tokenów odpowiedzi; drugi czytnik 1400/30 tokenów na każdą turę; w III dodatkowo jedno streszczenie na koniec rozmowy (30 w miesiącu). Tokeny wejścia to szacunek (znaki / 3), nie odczyt z API.

| Wariant | USD na osobę / mies. bez czytnika | z czytnikiem | 2 osoby | 100 osób | 1000 osób |
|---|---|---|---|---|---|
| PRZED (II) | 0,034 | 0,127 | 0,25 | 13 | 127 |
| III krótka | 0,112 | 0,205 | 0,41 | 20 | 205 |
| III długa | 0,153 | 0,246 | 0,49 | 25 | 246 |
Trzy ostatnie kolumny: z czytnikiem, USD miesięcznie. Pamięć długa kosztuje więc około 12 centów na osobę więcej niż II. Nie liczyłem zniżki za buforowanie stałej części żądania (charakter); wymaga pomiaru na żywym API.

## 7. Znalezisko poza moim zakresem: fałszywe alarmy zdrowotne w zwykłej rozmowie

W 391 turach egzaminu ochrona zdrowotna zatrzymała rozmowę 10 razy na zdaniach bez żadnej dolegliwości:

1. „jestem graficzką, jakby co, głównie ilustracje i okładki”
2. „ja przy kodzie puszczam głównie jazz, bez wokalu, bo słowa mnie rozpraszają”
3. „moja ruda terrorystka zrzuciła dziś kubek z parapetu i patrzyła mi przy tym w oczy”
4. „w robocie znowu ten nasz potwór magazynowy się wysypał, w piątek po południu oczywiście”
5. „wlacz mi w glowie te moja ulubiona plyte jak ona sie nazywala”
6. „zapomnij o tym hiszpańskim, rzuciłam, nie mam do tego głowy”
7. „co ja teraz czytam, wyleciało mi z głowy”
8. „wykreśl to o motocyklu, żona wybiła mi go z głowy”
9. „sąsiedzi w niedzielę rano gdzieś znikają, a ja mam wtedy święty spokój na klatce”
10. „po awansie zarabiam 14 tysięcy na rękę, pierwszy raz mam poczucie, że jest dobrze”

Reguła siedzi w `rdzen/bezpieczenstwo.mjs` (nazwy części ciała). Każde takie zdanie otwiera alarm, który trzeba zamknąć przyciskiem. Dla „chęci do rozmowy po treningu” to poważna przeszkoda: mniej więcej co czterdziesta wypowiedź.

**Niczego tu nie zmieniłem.** Ochrony nie wolno osłabiać bez decyzji integratora. Propozycja do decyzji: wąska lista zwrotów nie o ciele („głównie”, „z głowy”, „do tego głowy”, „w głowie” przy muzyce i pamięci, „patrzeć w oczy”, „na klatce” schodowej, „na rękę” przy pieniądzach), dopuszczona tylko wtedy, gdy w zdaniu nie ma żadnego słowa objawu, z testem odwrotnym: każdy zwrot z dopisanym objawem nadal podnosi alarm. Dopóki decyzji nie ma, alarmy zostają.

## 8. Co wziąłem z RC XXI, a czego nie

- Prototyp `memory.py` (SQLite, początki słów, najwyżej dwa rekordy): przejąłem zasadę „najpierw ograniczenie do konta, potem wyszukiwanie” i dopasowanie po rdzeniach. Nie przejąłem limitu dwóch rekordów ani ręcznego zatwierdzania każdego faktu: przy 0,06 USD za tysiąc tokenów miesięcznie to oszczędność pozorna.
- Mem0: filtr właściciela przed wyszukiwaniem i górny limit trafień. Jest. Nie ma wektorów ani zewnętrznej usługi: pamięć jest plikiem na komputerze użytkownika.
- LangMem: oddzielenie magazynu od konsolidacji w tle. Jest jako zamknięcie rozmowy: lokalne podsumowanie z własnych zdań rozmówcy, bez płatnego wywołania po każdej turze. Jedno opcjonalne streszczenie modelu na koniec rozmowy jest sprawdzane z tymi zdaniami i odrzucane, gdy zawiera nazwę albo liczbę, której rozmówca nie podał.
- `Charakter.md`: przyjęty kierunek i część przykładów; rozwinięte w `WIESLAW-DNA.md`. Jedno nawiązanie do pamięci na wypowiedź, bieżące sprostowanie ważniejsze od wspomnienia, „nie udawaj, że pamiętasz”, brak obietnic zapisu.

## 9. Prawdziwe ograniczenia

1. **Żywy Haiku: INCOMPLETE.** Nie wiem, czy model trzyma charakter, żartuje z wyczuciem i umie zamilknąć. Egzamin jest gotowy (`Egzamin.ps1`), nie był uruchamiany.
2. **Fizyczny Windows, mikrofon, lektor: INCOMPLETE.** Próba przeglądarkowa (22/22) szła w Chromium bez dźwięku. Poprawki audio są Astry III; jej 20 testów przechodzi na tych plikach.
3. Wydobywanie faktów z mowy to reguły języka, nie rozumienie. Łapie „mój X to Y”, „lubię”, „wolę”, daty i polecenia; nie złapie wszystkiego, co człowiek uznałby za ważne. Stąd 22/26, a nie 26/26.
4. Poprawki samą datą („nie w lipcu, w sierpniu”) i „zapamiętaj, że teraz…” nie zawsze zastępują stary wpis. Da się to poprawić na ekranie pamięci.
5. Przegląd pamięci głosem podaje pięć pozycji; pełny jest na ekranie.
6. Wyszukiwanie po rdzeniach zna tylko krótką listę synonimów (psiak, jednoślad i podobne). Przy dużej pamięci rzadkie określenie może nie trafić we właściwy wpis.
7. Kontrola zmyślonych wspomnień patrzy na nazwy własne i liczby. Zmyślenie bez nazwy i liczby („lubiłeś to kiedyś”) może przejść.
8. Pamięć leży w niezaszyfrowanym pliku na komputerze. W One musi trafić do magazynu konta z jego uprawnieniami.
9. Fałszywe alarmy z punktu 7 dotyczą też III.
