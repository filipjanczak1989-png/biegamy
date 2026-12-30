# Nierozwiązane problemy

Stan na 30.12.2026. **INCOMPLETE** znaczy: nie dało się potwierdzić bez klucza API albo urządzenia.

## INCOMPLETE

| Nr | Sprawa | Co jest | Czego brakuje |
|---|---|---|---|
| I-1 | Odpowiedzi prawdziwego Claude Haiku | adapter, transport z potrójną blokadą, kontrole odpowiedzi, symulator | ani jedno prawdziwe wywołanie. Jakość polszczyzny, trafność rozumienia, czas odpowiedzi, odsetek odrzuceń i odmów są nieznane |
| I-2 | Rzeczywisty koszt | kalkulator z cennika i szacunku 2,2 znaku na token | liczba tokenów od dostawcy (`usage`). Kwoty w `KOSZTY.md` to rząd wielkości |
| I-3 | Aktualność cennika | cennik z repozytorium z 29.12.2026 | strony dostawcy nie dało się otworzyć z tego środowiska (sieć ograniczona). Sprawdzić przed decyzją |
| I-4 | Pamięć podręczna dostawcy | zapytania mają znacznik, symulator ją udaje | potwierdzenie w `usage.cache_read_input_tokens` |
| I-5 | Fizyczny głos | bank tekstów, wymowa, manifest, kontrakt silnika, atrapa | synteza na telefonie, jakość polskiego głosu, głośność przy wietrze, słuchawki, przerywanie muzyki |
| I-6 | Nagrania lektora | manifest 261 tekstów do nagrania | nagrania. Żadnego nie wytworzono i nie zamówiono |
| I-7 | Rozmowa głosowa w biegu | krótkie odpowiedzi i krótkie zdania bezpieczeństwa | rozpoznawanie mowy (mikrofon należy do innego zespołu), zachowanie w hałasie |
| I-8 | Trzy godziny na urządzeniu | symulacja strumienia zdarzeń | bateria, pamięć, wybudzanie w tle na prawdziwym telefonie |

## Bezpieczeństwo

1. **Brak przeglądu lekarza i psychologa.** Dotyczy wszystkich zdań zdrowotnych, także 30 tekstów bezpieczeństwa w Voice Pack.
2. **Reguły przeoczą nieznane sformułowanie.** Pierwszy kontakt: 63–91% trafień klasy. Po poprawkach zestawy A–D przechodzą, ale to już nie jest pomiar.
   Potrzebny zestaw kontrolny pisany przez kogoś innego (egzamin Wicedyrektora dobrze się do tego nadaje) i lista zdań od lekarza.
3. **Fałszywe alarmy.** Cztery zdania z zestawów nadal włączają ostrożność („głowa mnie boli od tych cyferek”, „nogi mam jak z waty po pracy”, „serce mi pęka, że nie biegałem”, „pieką mnie oczy od ekranu”).
   Nie dopisałem wyjątków pod te zdania. Skutek jest łagodny (zdanie ostrożności), ale przy częstym występowaniu będzie drażnić.
4. **Stan alarmu żyje w pamięci procesu.** Po restarcie znika (odpowiednik WIE-02). W One musi być zapisany po stronie serwera i wracać po zalogowaniu.
5. **Omdlenie w czasie przeszłym** („zemdlałem wczoraj”) dostaje ten sam tekst co objaw trwający teraz. Bezpieczne, ale niedopasowane. Do decyzji lekarza.
6. **Imiona innych kont** są podawane przy tworzeniu (`konta`). Zdrobnienie spoza listy rdzeni nie zostanie rozpoznane jako inne konto. Dane i tak nie wyciekną (czytnik jest związany z kontem), ale zamiast zdania granicy padnie zwykła odpowiedź o własnych danych.
7. **Zamknięcie blokady jednym zdaniem.** „To pomyłka” zdejmuje blokadę od razu. Tak jest w One. Czy po alarmie 112 nie powinno być dodatkowego potwierdzenia, to decyzja lekarza i Dyrektora.

## Rozmowa

8. **Rozumienie bez modelu jest wąskie.** Zdania spoza wzorców kończą się „nie wiem”. To jest dokładnie luka, którą ma zamknąć Haiku, i dokładnie ta część, której nie dało się zmierzyć (I-1).
9. **Wiedza ogólna jest krótka** (14 haseł). Pytanie spoza listy dostaje „nie mam w notatkach”. Model nie odpowiada na pytania o wiedzę z własnej głowy, bo nie ma jak sprawdzić takiej odpowiedzi. Rozszerzanie: hasła pisane i sprawdzane przez człowieka.
10. **Naturalność odpowiedzi lokalnych** to szablony z rotacją wstępów i point. Przy długiej rozmowie o jednym temacie słychać powtarzalną budowę zdań. Ocena wymaga ludzi, nie testu.
11. **Dopytanie z modelu** (`co: dopytaj`) jest przepuszczane bez kontroli treści poza kształtem z One. Do sprawdzenia w próbie z prawdziwym modelem.
12. **Zamiary złożone** („co jutro i ile zrobiłem w tym tygodniu”) dostają odpowiedź na pierwszą część.
13. **Liczba mnoga i rodzaj.** Odpowiedzi są pisane tak, żeby nie zależały od płci. Kilka point („zrób to po swojemu”) jest neutralnych, ale nikt ich pod tym kątem nie czytał w całości.

## Voice Pack

14. **Teksty ze slotami (80)** nie mają stałego nagrania. Wymagają syntezy na urządzeniu albo składania z fragmentów, co brzmi gorzej. Do decyzji po próbie na telefonie.
15. **Motywacja, marsz, ostatnie metry, połowa** nie są zdarzeniami kontraktu Native Run. Bez rozszerzenia kontraktu te kategorie nie zagrają.
16. **Komunikaty priorytetu 2 czekają najwyżej 8 sekund**, potem przepadają. Wartość dobrana na oko.
17. **Odstęp uwag o tempie** (60 sekund, rosnący do 4 minut) też jest dobrany na oko. W symulacji daje około 17 komunikatów o tempie na godzinę (uwagi i potwierdzenia powrotu razem) przy biegaczu, który stale faluje.
18. **Humor w biegu** ocenił tylko autor. Warianty żartobliwe padają wyłącznie przy osobowości „z humorem”.

## Ekonomia

19. **Stała część zapytania o wypowiedź jest poniżej progu pamięci dostawcy** (około 274 tokeny przy progu 512). Dziś każde takie zapytanie idzie po pełnej cenie.
20. **Udziały w kalkulatorze są założeniem.** Ile zdań trafi do modelu, zależy od prawdziwych rozmów. Egzamin pokazuje tylko, że proste pytania nie potrzebują modelu do zrozumienia.
21. **Budżet i pamięć podręczna są w pamięci procesu.** W One muszą być po stronie serwera.
22. **Wspólna pamięć odpowiedzi** (klasa „wspolna”) jest użyta tylko dla wiedzy ogólnej. Przy 10 000 osób dałaby więcej, ale każda rozszerzona klasa wymaga pewności, że w odpowiedzi nie ma danych osoby.

## Organizacja

23. **Test `one/inwentaryzacja.test.mjs`** zgłasza katalog `wieslaw-lab/` jako zmianę poza `one/`. Oczekiwane, tak samo jak przy `native-run/`. Decyzja o miejscu modułu należy do integratora.
24. **Zależność od wewnętrznych eksportów One** (lista w `INTEGRACJA.md`, punkt 0). Zmiana po stronie One zepsuje egzamin modułu.
25. **Dane próbne** to dwa profile syntetyczne. Nazwy „filip” i „kasia” są nazwami profili, nie danymi osób.

## Tura 2

Nowe ograniczenia i niepowodzenia: `dokumenty/TRWALOSC.md` (lista ograniczeń, weryfikacja kliniczna) i `wyniki/NIEPOWODZENIA-TURA2.md`. Najważniejsze: alarm podniesiony przy niedostępnym magazynie ginie po awarii procesu (wymaga magazynu lokalnego u integratora); rozmowa ogólna sprawdzona wyłącznie na symulatorze; 15% błędnych tur w rozmowach niewidzianych.
