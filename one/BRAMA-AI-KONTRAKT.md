# Brama AI w One: kontrakt dla modułów

Dla każdego, kto chce, żeby jego moduł korzystał z modelu: Wiesław, generator planów, analizy treningowe, raporty trenerskie, analizy żywieniowe, rozpoznawanie zdjęć, asystenci studia.

Stan na 24.12.2026: brama jest fundamentem. Nie jest podłączona do serwera, nie zna żadnego zewnętrznego modelu i odmawia wszystkim, bo w One nie ma zatwierdzonego tekstu zgody na AI. Kod: `brama-ai.mjs`, zgody: `convergence/zgody-ai.mjs`, próby: `brama-ai.test.mjs`.

## Jedna zasada

Dane osoby trafiają do modelu wyłącznie przez `bramaAI().wywolaj()`. Żaden moduł nie woła modelu sam, nie importuje biblioteki dostawcy i nie zna jego adresu. Pilnuje tego próba „kontrola integracji”, która czyta każdy plik w `one/`.

## Jak moduł woła bramę

Moduł nie tworzy bramy. Dostaje od serwera bramę związaną z sesją:

```js
const ai=brama.dlaSesji(p.kontekst(sesja))        // konto, organizacja i rola pochodzą z sesji, nie z żądania
const w=await ai.wywolaj({podmiot,cel,dostawca,dane,pytanie,chronione})
// w.tresc  tekst odpowiedzi
// w.ai     {wygenerowane:true,cel,dostawca,model,czas}
```

| Pole | Co to jest |
|---|---|
| `podmiot` | Czyje dane idą do modelu. Zawodnik podaje siebie, trener podopiecznego, studio własną organizację. Zawsze jedna osoba albo jedna organizacja |
| `cel` | Jeden z celów z tabeli niżej. Cel wyznacza polecenie dla modelu, listę pól i wymagane zgody |
| `dostawca` | Nazwa zarejestrowana w bramie. Dziś mogą to być tylko lokalne atrapy |
| `dane` | Tablica rekordów, najwyżej 400. Brama weźmie z nich tylko pola celu |
| `pytanie` | Wolny tekst od człowieka, do 1000 znaków. Tylko w celu, który go przewiduje |
| `chronione` | Słowa, których odpowiedź nie może zawierać: nazwy innych osób z organizacji, numery kont. Podaje moduł, bo brama ich nie zna |

Pola `kto` nie podaje się przez `dlaSesji`. Każde pole spoza tej listy zatrzymuje wywołanie (`nieznane-pole`), więc nie da się dołożyć własnego polecenia, roli ani uprawnień.

## Cele

| Cel | Kto może wołać | Zgoda na AI w Genesis | Zgody o zdrowiu | Pola rekordu |
|---|---|---|---|---|
| `czeslaw` | zawodnik | `ai-czeslaw` | brak | dzien, rodzaj, metry, czas. Przyjmuje `pytanie` |
| `plan` | zawodnik, trener | `ai-plan` | brak | dzien, rodzaj, metry, czas |
| `analiza-treningu` | zawodnik, trener | `ai-analiza` | brak | dzien, rodzaj, metry, czas |
| `analiza-treningu-z-odczuciami` | zawodnik, trener | `ai-analiza` | odczucia | jak wyżej oraz feel, notatka |
| `analiza-tetna` | zawodnik, trener | `ai-analiza` | tetno | dzien, metry, czas, tetno |
| `analiza-regeneracji` | zawodnik | `ai-analiza` | regeneracja | dzien, sen, hrv, tetno |
| `rozumienie` | zawodnik | `ai-czeslaw` | brak | nr, kto, tekst (ostatnie wypowiedzi). Limit 240 na godzinę |
| `wypowiedz` | zawodnik | `ai-czeslaw` | brak | fakt (gotowe zdania One bez danych o zdrowiu). Limit 240 na godzinę |
| `raport-okresu` | zawodnik, trener | `ai-raport` | brak | dzien, rodzaj, metry, czas |
| `raport-trenera` | trener | `ai-raport` | brak | dzien, rodzaj, metry, czas |
| `analiza-zywienia` | zawodnik, trener | `ai-zywienie` | zywienie | dzien, posilek, kcal, bialko, tluszcz, wegle |
| `posilek-ze-zdjecia` | zawodnik | `ai-zdjecia` | zywienie | dzien, obraz (do 4 MB) |
| `asystent-studia` | wlasciciel, pracownik | `ai-studio` | brak | dzien, zajecia, limit, zapisanych. Bez danych osób |

Nowy cel dopisuje się w `CELE` w `brama-ai.mjs` i w `ZGODA_CELU` w `convergence/zgody-ai.mjs`, nigdzie indziej. Próby nie przepuszczą celu bez listy pól, bez zgody w Genesis, z polem po którym da się wskazać człowieka (`konto`, `nazwa`, `email` i podobne) ani z polem o zdrowiu bez zadeklarowanej kategorii.

## Co musi być prawdą, żeby wywołanie przeszło

Wszystko naraz, sprawdzane przed każdym wywołaniem i drugi raz po odpowiedzi modelu:

1. Osoba, której dane idą do modelu, ma ważną zgodę na AI dla tego celu, czyli zgodę na aktualny, zatwierdzony tekst. Dziś takiego tekstu nie ma.
2. Dla każdej kategorii zdrowia w celu osoba ma ważną zgodę na przechowywanie tych danych.
3. Jeśli woła trener: ma od tej osoby zakres w Genesis na treningi i na każdą kategorię zdrowia w celu. Zgoda osoby na AI nie zastępuje zakresu dla trenera.
4. Zawodnik pyta wyłącznie o siebie. Studio pyta wyłącznie o własną organizację.
5. Rola wołającego jest na liście celu.
6. Osoba nie przekroczyła limitu wywołań dla tego celu (domyślnie 20 na godzinę, cele rozmówcy mają własny limit).

Zgody na AI żyją w Genesis, w tym samym mechanizmie co zgody o zdrowiu: decyduje wyłącznie osoba, osobno dla każdej zgody, wersja to skrót tekstu, zmiana tekstu wymaga ponownego potwierdzenia, cofnięcie działa od razu, historia leży w dzienniku. Moduł nie pyta o zgodę sam i nie trzyma własnej kopii decyzji.

## Okres zakresu: model nie dostaje więcej niż trener

Zakres zdrowotny, który zawodnik daje trenerowi, obejmuje dane zapisane od chwili nadania. Pierwsze nadanie nie odsłania wcześniejszej historii, ponowne nadanie nie odsłania danych sprzed cofnięcia (`convergence/CYKL-ZGODY.md`). To samo dotyczy każdego wywołania modelu przez trenera:

- Moduł bierze dane dla trenera tą samą drogą, którą trener je czyta (te same polecenia, po `poczatekZakresu`). Nie sięga do tabel obok tej drogi.
- Brama dostaje `poczatek` (`poczatekZGenesis(g)`) i odrzuca całe wywołanie trenera, jeśli w celu ze zdrowiem jest rekord sprzed dnia nadania zakresu: `dane-sprzed-zgody`, 403. Brama zna tylko dzień rekordu, więc to druga linia, nie pierwsza.
- Wyniki modelu zapisane w tabeli modułu podlegają tej samej regule przy odczycie przez trenera: analiza policzona z danych, do których trener stracił dostęp, nie może do niego wrócić po ponownym nadaniu zakresu.
- Zawodnik we własnej sprawie dostaje całą swoją historię.

## Co dostaje model

Zamrożony obiekt i nic więcej:

```js
{cel, instrukcja, rekordy, niezaufanePola, pytanie}
```

- `instrukcja` jest stała dla celu. Moduł jej nie zmienia i nie dopisuje.
- `rekordy` mają tylko pola celu. Bez numeru konta, nazwy, organizacji, sesji.
- `niezaufanePola` wymienia pola z wolnym tekstem człowieka (na przykład `notatka`). `pytanie` ma postać `{niezaufane:true,tekst}`.
- Dostawca ma obowiązek przekazać modelowi polecenie oddzielnie od danych i pytania (rola systemowa i rola użytkownika albo ich odpowiednik). Sklejenie wszystkiego w jeden tekst jest błędem integracji.

Model nie dostaje sesji, Genesis ani żadnej funkcji. Nie ma narzędzi. Jego odpowiedź jest tekstem: obiekt, tablica albo „wywołanie narzędzia” kończą się odmową `zla-odpowiedz` i nic z nich nie jest wykonywane. Model nie może nadać uprawnień, zmienić zgody ani wykonać operacji, bo brama nie ma jak tego zrobić w jego imieniu.

## Co moduł robi z odpowiedzią

- Pokazuje `w.tresc` jako zwykły tekst (`textContent`), nigdy jako HTML.
- Pokazuje obok, że to treść wygenerowana, na podstawie `w.ai`. Znacznika nie da się zdjąć i nie wolno go pomijać.
- Nie wykonuje niczego, co odpowiedź „poleca”. Jeżeli odpowiedź ma stać się planem albo wpisem, człowiek zatwierdza ją tym samym poleceniem, którym zatwierdziłby własny tekst, z jego zwykłą kontrolą uprawnień.
- Nie zapisuje odpowiedzi poza własną tabelą opisaną w mapie danych. Tabela z wynikami modelu trafia do `DANE_O_ZDROWIU` pod zgodą na AI, żeby cofnięcie zgody je usuwało, oraz do `MAPA`, żeby trafiały do kopii danych i znikały z kontem.
- Nie zapisuje do logów treści żądania ani odpowiedzi. Dziennik bramy ma cel, dostawcę, wynik i liczby.

## Odmowy

Każda odmowa to błąd z polami `kod` i `powod`. Moduł pokazuje człowiekowi zwykły komunikat, bez szczegółów.

| `powod` | `kod` | Znaczenie |
|---|---|---|
| `nieznany-cel` | 400 | Celu nie ma w `CELE` |
| `nieznany-dostawca` | 403 | Dostawca nie jest zarejestrowany w bramie |
| `nieznane-pole` | 400 | W żądaniu jest pole spoza kontraktu, także `kto` przy `dlaSesji` |
| `brak-tozsamosci` | 400 | Brakuje konta, organizacji, roli albo podmiotu |
| `rola-poza-celem` | 403 | Ta rola nie może wołać tego celu |
| `zle-dane` | 400 | `dane` albo `chronione` mają zły kształt albo jest ich za dużo |
| `zle-pytanie` | 400 | Pytanie w celu, który go nie przewiduje, puste, za długie albo ze znakami sterującymi |
| `brak-zgody` | 403 | Któryś z warunków z rozdziału wyżej nie jest spełniony. Brama nie mówi który |
| `cudze-dane` | 403 | W danych jest rekord innej osoby |
| `dane-sprzed-zgody` | 403 | Trener przekazuje rekord zdrowotny sprzed dnia, w którym dostał zakres |
| `zly-rekord`, `zly-ksztalt` | 400 | Rekord nie jest obiektem albo dozwolone pole ma niedozwoloną wartość |
| `limit` | 429 | Za dużo wywołań tej osoby w tym celu |
| `blad-dostawcy` | 502 | Dostawca rzucił błąd. Jego treść nie wychodzi |
| `zla-odpowiedz` | 502 | Odpowiedź nie jest niepustym tekstem do 20 000 znaków |
| `odpowiedz-ujawnia` | 502 | W odpowiedzi jest adres e-mail, numer telefonu, żeton, znacznik HTML, znak sterujący albo chronione słowo. Po dwukropku stoi rodzaj |
| `zgoda-cofnieta-w-trakcie` | 409 | Zgoda zniknęła, kiedy model pracował. Odpowiedź przepadła |

## Czego brama nie załatwia

- Nie sprawia, że model nie da się podejść. Zakłada, że się da, i pilnuje, żeby podejście niczego nie dało: model nie ma cudzych danych, nie ma narzędzi i nie ma komu rozkazywać.
- Kontrola odpowiedzi łapie wzorce i słowa z listy `chronione`. Nie rozumie treści. Nazwisko, którego moduł nie podał, przejdzie. Dlatego pierwszą obroną jest to, że model nie dostaje cudzych danych.
- Nie liczy kosztów i nie kolejkuje.
- Nie ocenia, czy rada modelu jest dobra. Porady zdrowotne i treningowe wymagają osobnej decyzji i osobnego oznaczenia.

## Wiesław: ostateczny kontrakt integracji

Stan faktyczny na 24.12.2026. Wiesław Next jest osobnym składnikiem pobieranym przez `instaluj.mjs` do `one/next-lokalny/`. Nie zawiera adresu ani biblioteki żadnego dostawcy modeli (sprawdzone tym samym wzorcem co reszta One) i jego jedyne żądanie sieciowe idzie do własnego serwera studia. One korzysta dziś z jego biblioteki ruchów, nie z modelu. Brama nie jest z nim połączona. Ten rozdział mówi, jak ma wyglądać połączenie, kiedy zapadną decyzje z następnego rozdziału. Niczego nie włącza.

**Wiesław jako rozmówca zawodnika (cel `czeslaw`)**

1. Wiesław nie woła modelu. Woła jedno polecenie serwera One, które serwer zamienia na `brama.dlaSesji(p.kontekst(sesja)).wywolaj({podmiot,cel:'czeslaw',dostawca,dane,pytanie,chronione})`. Nazwę polecenia i ekran wybiera właściciel Wiesława, a polecenie trafia do `convergence/izolacja-rejestr.json` jak każde inne.
2. `podmiot` to konto z sesji. Wiesław nie przyjmuje numeru konta z żądania i nie odpowiada trenerowi o podopiecznym: cel `czeslaw` dopuszcza tylko rolę zawodnika.
3. `dane` to treningi tej jednej osoby w polach `dzien, rodzaj, metry, czas`. Serwer czyta je sam, tym samym odczytem, którym pokazuje dziennik. Wiesław nie przysyła danych z przeglądarki.
4. `pytanie` to tekst wpisany przez zawodnika, do 1000 znaków. Trafia do modelu oznaczony jako niezaufany. Historii rozmowy brama nie przyjmuje: każde pytanie jest osobnym wywołaniem. Jeżeli rozmowa ma mieć pamięć, potrzebny jest nowy cel z własną listą pól i własnym odbiorem.
5. `chronione` wypełnia serwer: nazwy pozostałych osób z organizacji zawodnika. Bez tej listy kontrola odpowiedzi nie zna cudzych nazwisk.
6. Odpowiedź jest tekstem. Wiesław pokazuje ją przez `textContent`, z oznaczeniem z `w.ai`, i nie wykonuje niczego, co w niej stoi. Głos (synteza mowy) dostaje ten sam tekst po kontroli bramy, nie surową odpowiedź modelu.
7. Wiesław nie zapisuje pytań ani odpowiedzi w przeglądarce (`localStorage`, IndexedDB) ani w logach. Jeżeli mają być przechowywane, tabela trafia do `MAPA` i do `DANE_O_ZDROWIU` pod `ai-czeslaw`, żeby eksport, usunięcie konta i cofnięcie zgody ją obejmowały.
8. Odmowę (`brak-zgody`, `limit`, `odpowiedz-ujawnia` i pozostałe) Wiesław pokazuje jednym zdaniem bez szczegółów. Przy `brak-zgody` kieruje do Mojego konta, zakładka Zgody. Sam nie pyta o zgodę i jej nie zapisuje.

**Wiesław na ekranie studia (wiele osób przed jednym ekranem)**

9. Ekran studia nie jest sesją zawodnika. Dopóki nie powstanie osobny cel z osobnym odbiorem, Wiesław na ekranie studia nie przekazuje modelowi danych żadnej osoby. Może użyć celu `asystent-studia`, który niesie wyłącznie grafik (dzień, zajęcia, limit, zapisanych) i wymaga zgody `ai-studio` właściciela.
10. Obraz z kamery, pozycja ciała, nagranie głosu i rozpoznanie osoby nie mają celu w bramie. Bez nowego celu, nowej zgody i nowego odbioru nie wychodzą poza urządzenie.

**Czego Wiesław nie może, niezależnie od tego, co odpowie model**

- nadać ani odebrać uprawnień, zmienić zgody, zapisać planu, treningu, wizyty ani wiadomości,
- zapytać o inną osobę niż ta z sesji,
- dostać sesji, żetonu, numeru konta, adresu e-mail, nazwy osoby,
- wywołać modelu inną drogą niż brama. Pilnuje tego próba „kontrola integracji”. Uwaga dla audytora: ta próba nie czyta katalogu `one/next-lokalny/`, bo to kod pobierany. Przed połączeniem trzeba ją rozszerzyć o ten katalog albo przypiąć wydanie Wiesława po sprawdzeniu.

**Odbiór połączenia** (warunek złożenia, nie dziś): próby z `brama-ai.test.mjs` powtórzone przez prawdziwe polecenie serwera, w tym wstrzyknięcie w pytaniu, prośba o cudze dane, cofnięcie zgody w trakcie i limit, a polecenie w przeglądzie izolacji z podłożonymi danymi.

## Zanim ktokolwiek podłączy prawdziwy model

1. Decyzja Dyrektora o dostawcy i miejscu przetwarzania, umowa powierzenia.
2. Zatwierdzony plik z tekstami zgód na AI w `one/dokumenty/` i zmiana zdania „nie przekazujemy modelom AI” w obowiązujących zgodach.
3. Ekran zgód na AI w Moim koncie. Dziś go nie ma i HTTP nie przyjmuje tych zgód.
4. Zmiana w bramie, która dopuści dostawcę innego niż lokalna atrapa, z własnym odbiorem. Dziś brama odrzuca każdego dostawcę bez `lokalny:true`, a próba integracji pada, gdy cokolwiek poza próbami importuje bramę.
5. Niezależny audyt.
