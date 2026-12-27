# Wiesław Next: inteligentny trener

Operacja „Wiesław Next” rozwija silnik Wiesława etapami 7 do 21. Ten dokument jest dziennikiem etapów: co doszło, jak działa,
czym jest sprawdzone i czego jeszcze nie ma. Gałąź: `codex/czeslaw-next-intelligence`, wyprowadzona z Grand Convergence
`11ab4418bb6c7429456e1543bd84a3d40f18633d`. Zamrożone wydanie i `main` pozostają nietknięte.

Granice, które obowiązują w każdym etapie: dane wyłącznie syntetyczne, żadnych płatnych usług ani prawdziwych dostawców modeli,
żadnych nowych zgód, żadnej diagnozy, żadnej zmiany planu bez zatwierdzenia przez człowieka, żadnego sterowania urządzeniami,
uprawnienia zawsze z serwera One.

Dokumenty towarzyszące: `CZESLAW-PARYTET.md` (co umie Wiesław wobec wymagań), `CZESLAW-TESTY.md` (próby i ich wyniki),
`CZESLAW-PAMIEC.md` (pamięć i preferencje), `SILNIK.md` (budowa silnika), `KONTRAKTY.md` i `INTEGRACJA.md` (dla pozostałych zespołów).
`CZESLAW-SPORT.md` (Sport Intelligence Pro). Dokumenty `CZESLAW-GLOS.md`, `CZESLAW-WORLD.md` i `CZESLAW-KOSZTY.md` powstają razem ze swoimi etapami.

## Punkt wyjścia: co zmienił Klaudiusz I po dostawie etapów 1 do 6

Sprawdzone przed startem (15 plików Wiesława, +547 / -130 wierszy wobec `9ac8498c`). Wszystko zachowane:

- trening z odcinkami i tempem, ból przed każdą inną odpowiedzią (`oBolu`), pogawędka, nowe okno Wiesława,
- następny tydzień (`plan-dalej`), „Ile w tym miesiącu?”, „Kto jutro trenuje?”, „Ilu mam zawodników?”,
- odpowiedzi o jednym dniu, starcie i rekordzie, wyjaśnienia pojęć (TSB), trzecia osoba u trenera, plan dnia recepcji.

Stan wyjściowy na nietkniętym Grand Convergence: 1213 prób, 1212 zaliczonych, 0 niezaliczonych, 1 pominięta (tylko Windows).

## Etap 7: naturalne rozumienie języka

**Co doszło.** Dwie warstwy przed regułami, obie bez modelu i bez odczytu danych:

1. `czeslaw/jezyk.mjs`: język. Zamienia mowę biegaczy na słowa, które znają reguły (tysiączki, życiówka, kilosy, połówka, puls,
   OWB1, BC2, WB3, BNP, 10k), poprawia literówki w słowach z dziedziny, rozpoznaje dzień („wczorajsze”, „w sobotę” z czasem
   przeszłym), dzieli wiadomość z kilkoma pytaniami i wskazuje temat zdania.
2. `czeslaw/rozmowa.mjs`: kontekst bieżącej rozmowy. Pamięta wyłącznie temat i dzień ostatniego pytania, przez 30 minut,
   w pamięci procesu. Zdanie niepełne („A tętno?”, „To co byś zmienił?”, „A przedwczoraj?”) dziedziczy temat. Gdy nie ma czego
   odziedziczyć albo zdanie pasuje do dwóch tematów, Wiesław zadaje jedno krótkie pytanie i przyjmuje odpowiedź numerem lub słowem.
   Jedyny wyjątek: prośba, której czegoś brakuje („Dodaj spokojny bieg”) albo z której właśnie powstała propozycja, czeka w całości na jedną następną wiadomość.

Do reguł sportowych doszły trzy odpowiedzi na dopytania o interwały: porównanie z poprzednimi seriami (do czterech tygodni wstecz),
tętno na powtórzeniach i „co byś zmienił” jako propozycja do oceny. Nowy odczyt `plan-wstecz` korzysta z istniejącego polecenia
`tydzienPlanu`. Nowych poleceń serwera nie ma.

**Zasady, których pilnują próby.**

| Zasada | Jak jest spełniona |
|---|---|
| Słowa człowieka zostają jego słowami | pamięć rozmów zapisuje oryginał; nazwy własne w propozycjach pochodzą z oryginału |
| Bez zgadywania | literówka to przestawione litery, brak litery albo litera za dużo, i tylko gdy pasuje jedno słowo z dziedziny; zwykłe słowa, polecenia i nazwy własne zostają |
| Polecenie to nie dopytanie | „Usuń wczorajszy”, „Przesuń trening” nigdy nie dziedziczą tematu |
| Pełne pytanie ma pierwszeństwo | własny temat w zdaniu zawsze wygrywa z odziedziczonym |
| Kontekst jest prywatny | osobny dla osoby, osobowości i zawodnika, o którym rozmawia trener; znika z „Usuń tę rozmowę” |
| Kontekst nie rozszerza dostępu | dopytanie przechodzi przez te same odczyty i te same zgody co pełne pytanie |
| Tętno pozostaje daną o zdrowiu | odpowiedź ma znacznik zdrowia i nie trafia do pamięci; trener dostaje odmowę zamiast liczb |
| Propozycja do oceny to tekst | nie tworzy zapisu do zatwierdzenia i nie zmienia planu |
| Długi wywód nie jest pytaniem | kropka nie dzieli wiadomości; druga próba tematem tylko dla zdań do 8 słów |

**Rzeczywiste rozmowy** (serwer One, dane syntetyczne, zegar 2026-12-23, bez modelu):

### Zawodniczka: rozmowa bez powtarzania kontekstu

**Ania:** Jak poszły wczorajsze tysiączki?

**Wiesław:** Fakty: Trening Interwały z 2026-12-22: 6 powtórzeń, średnie tempo serii 3:28/km. Najlepsze powtórzenie: nr 1, 3:25/km. Najwolniejsze: nr 6, 3:32/km. Pierwsze 3:25/km, ostatnie 3:32/km. W zadanym zakresie tempa: 5 z 6. Kadencja na powtórzeniach: średnio 89. Moc na powtórzeniach: średnio 310 W. Tętno na powtórzeniach: od 150 na pierwszym do 160 na ostatnim.

Hipoteza: Tempo spadało w trakcie serii: ostatnie powtórzenie było o 7 s/km wolniejsze od pierwszego. Możliwe, że początek był za szybki.

Rekomendacja: Na kolejnej takiej jednostce zacznij pierwsze powtórzenie w wolniejszej granicy zakresu.

**Ania:** A w porównaniu z poprzednimi?

**Wiesław:** Fakty: Ten trening: Interwały z 2026-12-22, 6 powtórzeń po 1 km, średnio 3:28/km. Wcześniej: Interwały z 2026-12-15, 6 powtórzeń po 1 km, średnio 3:28/km, w zakresie 5 z 6. Rozrzut tempa między powtórzeniami: teraz 3,4%, wtedy 3,4%.

Hipoteza: Średnie tempo serii jest takie samo jak 2026-12-15.

Uwaga: Jedna seria szybsza albo wolniejsza to jeszcze nie trend. Pogoda, trasa i dzień tygodnia też mają tu głos.

**Ania:** A tętno?

**Wiesław:** Fakty: Tętno na powtórzeniach (Interwały, 2026-12-22): 150, 152, 154, 156, 158, 160. Najwyższe: 160. Różnica między pierwszym a ostatnim powtórzeniem: 10 uderzeń.

Hipoteza: Tętno rosło z powtórzenia na powtórzenie. Przy równym tempie tak zwykle wygląda narastające zmęczenie w serii.

Uwaga: To odczyt z zegarka, nie badanie. Pasek, temperatura i kofeina potrafią go zmienić.

**Ania:** To co byś zmienił?

**Wiesław:** Fakty: Podstawa: Tempo spadało w trakcie serii: ostatnie powtórzenie było o 7 s/km wolniejsze od pierwszego. Możliwe, że początek był za szybki.

Rekomendacja: Propozycja do oceny: zacząć kolejną taką serię w tempie średniej z tej, czyli około 3:28/km, zamiast 3:25/km na pierwszym powtórzeniu.

Uwaga: To propozycja do oceny, nie zmiana planu. Decyzja należy do Ciebie i trenera.

### Zawodniczka: literówki, slang, kilka pytań naraz

**Ania:** Kiedy mam satrt i jaka mam forme?

**Wiesław:** 1. Najbliższy start: Dycha Zimowa, 2027-01-03, 10 km. Zostało 11 dni.

2. Fakty: Start: Dycha Zimowa, 2027-01-03, 10 km, za 11 dni.

Rekomendacja: Ustal z trenerem, jak ma wyglądać ostatni tydzień przed startem. Prognoza to przedział, a nie obietnica.

Uwaga: One policzy formę od 2027-01-25: potrzebuje 42 dni ciągłego treningu. Nie mam jeszcze pełnego tygodnia w dzienniku, więc nie podam średniej objętości. One nie ma prognozy na ten dystans: brakuje świeżego wyniku na zbliżonym dystansie.

**Ania:** ile natlukłem kilosów w tym tygodniu

**Wiesław:** W tygodniu od 2026-12-21 masz 1 bieg, razem 12 km. Twój cel tygodnia to 30 km.

**Ania:** pokaż życiówki

**Wiesław:** Nie masz jeszcze wpisanego rekordu.

**Ania:** Dodaj BC2 10k w piątek

**Wiesław:** Fakty: Przygotowałem propozycję: Dodać do Twojego planu: Bieg ciągły, 10 km, 2026-12-25. Dzień 2026-12-25 jest w planie wolny. Plan tego tygodnia urośnie z 12 km do 22 km.

Rekomendacja: Nic się nie zmieni, dopóki jej nie zatwierdzisz. Propozycja czeka poniżej przez dobę.

Uwaga: Masz plan od trenera. Własny trening zobaczy obok swoich jednostek.

*(propozycja do zatwierdzenia: Dodać do Twojego planu: Bieg ciągły, 10 km, 2026-12-25.)*

**Ania:** hm

**Wiesław:** Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach.

### Dopytanie bez rozmowy: krótkie pytanie doprecyzowujące

**Ela:** A w porównaniu z poprzednimi?

**Wiesław:** Co mam porównać: 1) ostatni trening, 2) interwały, 3) postępy?

**Ela:** 2

**Wiesław:** Fakty: Nie widzę treningu z zapisaną serią powtórzeń w tym tygodniu, więc nie mam czego porównać.

### Trener o zawodniczce

**Piotr:** jaka ma forme przed wyscigiem

**Wiesław:** Fakty: Start: Dycha Zimowa, 2027-01-03, 10 km, za 11 dni.

Rekomendacja: Do startu 11 dni: czas ustalić ostatnie jednostki i tempo startowe.

Uwaga: One policzy formę od 2027-01-25: potrzebuje 42 dni ciągłego treningu. Nie mam jeszcze pełnego tygodnia w dzienniku, więc nie podam średniej objętości. One nie ma prognozy na ten dystans: brakuje świeżego wyniku na zbliżonym dystansie.

**Piotr:** Jak poszły jej wczorajsze tysiączki?

**Wiesław:** Fakty: Z dnia 2026-12-22 nie widzę jednostki z planu, która ma zapisaną serię powtórzeń.

**Piotr:** A tętno?

**Wiesław:** Uwaga: Tętno zawodnika nie jest częścią tej rozmowy. Zobaczysz je na jego ekranie treningu, jeśli dał Ci taki zakres.

**Sprawdzone.** `czeslaw-jezyk.test.mjs`: 10 prób (6 warstwy języka i rozmowy, 2 na prawdziwym serwerze, 2 silnika z kontrolowanym
zegarem). 35 mutacji warstwy języka, rozmowy, silnika i reguł: 35 wykrytych. Pierwszy przebieg wykrył 25 z 30; każda luka dostała
własną próbę (zwykłe słowa o literę od sportowych, polecenie z dniem, pełne pytanie „dlaczego”, dzień z własnym tematem,
porównanie serii o różnej długości odcinków, dwa przestawienia w krótkim słowie).

**Co wykrył pełny przebieg prób One.** Pierwsza wersja etapu zepsuła trzy próby Klaudiusza I w `trasa.test.mjs`. Poprawione przed
checkpointem, każda poprawka ma własną próbę i mutację:
- druga próba tematem nadpisywała wyjaśnienie pojęcia („Co to jest TSB?”). Teraz uruchamia się tylko, gdy nie odpowiedziała żadna warstwa;
- pełne pytanie o dzień („Co miałam w poniedziałek?”) było brane za dopytanie. Sam dzień jest dopytaniem tylko z łącznikiem albo jako jedno, dwa słowa;
- poprawianie literówek zamieniało zwykłe słowa na sportowe („napisz” na „zapisz”, „drugi” na „długi”, „firma” na „forma”). Przegląd
  wszystkich zdań z prób One pokazał 20 takich zamian. Poprawka rozpoznaje teraz tylko przestawione litery, brak litery i literę
  za dużo, podmianę litery wyłącznie w słowie od 9 liter, a poleceń nie poprawia wcale. Wyniki całości: `CZESLAW-TESTY.md`.

**Ograniczenia etapu 7.**
- Odmiana jest rozpoznawana po rdzeniach słów, nie przez analizę gramatyczną. Rzadkie formy mogą nie trafić w regułę.
- Kontekst rozmowy żyje w pamięci procesu. Restart serwera zaczyna rozmowę od nowa (niczego nie ujawnia, najwyżej dopyta).
- Usunięcie konta nie czyści stanu rozmowy natychmiast: cztery pola robocze (temat, dzień) wygasają same po 30 minutach.
  Nie zawierają treści ani danych o zdrowiu i bez ważnej sesji nie da się ich odczytać.
- Dopytania „porównaj”, „tętno” i „co byś zmienił” mają pełne odpowiedzi dla interwałów. Dla pozostałych tematów dopytanie
  wraca do reguły tematu; szersze porównania dochodzą w etapie 9.
- Trener nie widzi serii powtórzeń zawodnika, jeżeli zawodnik ich nie udostępnił. Wiesław mówi wtedy „nie widzę”, nie zgaduje.
- Formy grzecznościowe i rodzaj gramatyczny odpowiedzi nie zależą jeszcze od preferencji osoby (etap 15).
- Język angielski i mieszany nie jest obsługiwany poza pojedynczymi słowami biegaczy (easy, long run, PB, HR).

## Etap 8: pamięć długoterminowa i personalizacja

**Co doszło.** Zatwierdzone preferencje: dziewięć rodzajów, zapis wyłącznie po „Zatwierdź” albo ręcznie w panelu, bez informacji
o zdrowiu, z widokiem, poprawką i usuwaniem. Pięć pamięci jest rozdzielonych i pokazanych osobno: bieżąca rozmowa, historia rozmów,
preferencje, profil sportowy i dane dostępne czasowo na podstawie zgody. Zapis starszy niż 180 dni przestaje działać do potwierdzenia.
Wiesław pokazuje sprzeczności między preferencjami a profilem. Pamięć trenera o zawodniku pozostaje sesyjna; architektura pamięci
trwałej i zasady eksportu oraz usuwania są opisane jako propozycja do decyzji, bez żadnego kodu.

Pełny opis, tabela pamięci, polecenia i zapis rozmowy: `CZESLAW-PAMIEC.md`.

**Zmiany poza katalogiem Wiesława** (wszystkie wymuszone przez bramki One, opisane w `INTEGRACJA.md`): trzy nowe polecenia w moście,
wpis tabeli w mapie danych, wpisy w rejestrze izolacji i rejestrze uprawnień, spis modułów, wiersz w próbie usuwania konta,
panel w oknie Wiesława, rozszerzona próba Chromium.

**Sprawdzone.** `czeslaw-pamiec.test.mjs`: 11 prób (5 jednostkowych, 6 na prawdziwym serwerze). 31 mutacji: 29 wykrytych,
2 równoważne dziś (strażnicy stylu „krótko” dla odpowiedzi z propozycją i odpowiedzi o bólu: przy obecnych regułach takie odpowiedzi
nie mają czego stracić, strażnik zostaje na przyszłość). Pierwszy przebieg wykrył 26 z 29; luka w próbie stylu „krótko” pokazała
prawdziwy błąd: odpowiedź o interwałach nie była skracana, bo niesie tętno. Poprawione. Próby Klaudiusza I złapały drugi błąd: „Chcę pobiec nad Jeziorem Świetlik” było brane
za cel sportowy zamiast za wejście do World. Po „chcę…” celem jest teraz tylko zdanie z dystansem, czasem albo wynikiem.
Próba Chromium `czeslaw` przechodzi z panelem pamięci.

**Ograniczenia etapu 8** są w `CZESLAW-PAMIEC.md`. Najważniejsze: preferencje ma tylko zawodnik, pięć z dziewięciu rodzajów jest
na razie tylko pamiętanych, a pamięć trenera wymaga decyzji Dyrektora.

## Etap 9: Sport Intelligence Pro

**Co doszło.** Trzy analizy w `czeslaw/sport-pro.mjs`: jeden trening (założenia, rozrzut tempa, połowy, podział czasu, dryf tętna,
powtórzenia, przerwy, podobny trening wcześniej, odczucie), kilkanaście tygodni (objętość, regularność, obciążenie, forma, bloki,
przerwa i powrót, start, historia rekordów) i regeneracja na tle obciążenia (własne wcześniejsze pomiary jako punkt odniesienia).
Każda odpowiedź ma pięć części: fakty, możliwe wyjaśnienia, czego brakuje, rekomendacje, granice interpretacji. Koperta odpowiedzi
dostała dwa nowe rodzaje części: `brak` i `granica`.

Pełny opis, tabela pokrycia wymagań, progi, lista obliczeń dla Klaudiusza III i zapis odpowiedzi: `CZESLAW-SPORT.md`.

**Czego etap nie daje, bo danych nie ma w One:** podbiegów i zbiegów (brak wysokości), stref tętna, trendu tempa i tętna na spokojnych
biegach, samopoczucia jako szeregu z kolejnych dni. Analizy mówią o tym wprost w części „Czego brakuje”.

**Sprawdzone.** `czeslaw-sportpro.test.mjs`: 9 prób (8 na podanych odczytach, 1 na prawdziwym serwerze). 28 mutacji: 28 wykrytych;
pierwszy przebieg wykrył 27, luka (połowy tętna z mniej niż czterech okrążeń) dostała własną próbę.

## Etap 10: Proaktywny Wiesław (laboratorium)

**Co doszło.** Wiesław sam zauważa sytuacje i przygotowuje podpowiedzi (`czeslaw/proaktywny.mjs`). Podpowiedź to nie działanie:
Wiesław nie zmienia planu, nie wysyła wiadomości, nikogo nie zapisuje na zawody i nie decyduje za człowieka. Wykrywanie działa
na żądanie, z tych samych odczytów i tą samą sesją co rozmowa. Zadań w tle i powiadomień nie ma.

Każda podpowiedź niesie: powód, podstawę w danych, przewidywane konsekwencje (osobno „jeśli przyjmiesz” i „jeśli pominiesz”),
ważność oraz trzy decyzje: przyjmij, odrzuć, odłóż. Przyjęcie oddaje następny krok: pytanie, na które Wiesław odpowie, albo miejsce
w One, w którym człowiek zrobi to sam.

| Dla zawodnika | Skąd |
|---|---|
| przypomnienie o treningu | dzisiejsza jednostka z planu bez wykonania, po godzinie 15 |
| przypomnienie o brakującym odczuciu | wykonany trening z dziś albo z wczoraj bez odczucia (jeden odczyt; podpowiedź mówi tylko, że go brakuje) |
| informacja o rekordzie | rekord z ostatnich 7 dni |
| podsumowanie tygodnia | zamknięty tydzień z treningami, w poniedziałek i wtorek |
| zbliżający się start | 14, 7, 3 i 1 dzień przed startem, za każdym razem jako nowa sytuacja |
| zmiana regularności | ostatni pełny tydzień co najmniej dwa dni poniżej własnej średniej |
| niepełne dane | wpisy, przez które One wstrzymał liczenie formy |
| propozycja omówienia obciążeń z trenerem | sygnały One: szybki wzrost kilometrów, zmęczenie nad formą |

| Dla trenera | Skąd |
|---|---|
| zawodnicy wymagający uwagi, zmiany obciążenia | sygnały z porannego przeglądu |
| pominięte treningi | wczorajsze jednostki bez rozliczenia |
| zaległe odpowiedzi | nieprzeczytane wiadomości od zawodników |
| brak planu na kolejny tydzień | od czwartku, plan następnego tygodnia u najwyżej 12 osób, tylko tych, które pozwalają trenerowi czytać plan |
| zbliżające się starty | starty zawodników w ciągu 14 dni |
| propozycje korekty planu | jako następny krok po przyjęciu podpowiedzi; sama korekta powstaje w rozmowie i wymaga zatwierdzenia |

**Bez zasypywania.** Najwyżej trzy podpowiedzi naraz, jedna na rodzaj, sześć nowych na dobę. Odrzucona i przyjęta nie wracają.
Odłożona wraca po dobie. Rodzaj odrzucony trzy razy w ciągu 30 dni milknie na 30 dni.

**Prywatność.** Zapisywana jest wyłącznie decyzja pod kluczem sytuacji (tabela `czeslaw_podpowiedzi`, w mapie danych, w kopii danych,
znika z kontem i po 60 dniach). Treść podpowiedzi nie jest zapisywana. Klucze podpowiedzi trenera nie zawierają zawodników: nazwy
osób powstają na nowo przy każdym odczycie, więc cofnięta zgoda od razu je zabiera, a trener nadal nie ma trwałej pamięci o nikim.
Właściciel i recepcja nie mają podpowiedzi (odmowa przed treścią żądania).

**Polecenia.** `czeslawPodpowiedzi {}` oddaje listę. `czeslawPodpowiedz {id, decyzja}` oddaje `{stan}` oraz `krok` przy przyjęciu.
Podpowiedź, której osoba nie ma albo która zniknęła z danych, dostaje `{stan:'nieaktualna'}`, bez błędu i bez żadnej zmiany.

**Czego etap nie daje.** „Nietypowa realizacja planu” i „niekompletne jednostki” u zawodników trenera wymagają odczytu zbiorczego
o zespole, którego One nie ma; czytanie planu każdej osoby z osobna przy każdym wejściu byłoby zbyt kosztowne. To prośba do
Klaudiusza III. Podpowiedzi pojawiają się w oknie Wiesława, nie jako powiadomienia.

**Sprawdzone.** `czeslaw-proaktywny.test.mjs`: 7 prób (4 jednostkowe, 2 silnika, 1 na prawdziwym serwerze). 30 mutacji:
28 wykrytych, 2 pokazały zbędny kod (podwójny warunek świeżości rekordu i tygodnia obok ważności podpowiedzi), który usunąłem.
Próba Chromium `czeslaw` obejmuje kartę podpowiedzi z trzema decyzjami.
