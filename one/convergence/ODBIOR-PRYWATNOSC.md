# Operation One, Privacy & Security: odbiór etapu 1

Dla Astry Cloud. Niezależny odbiór istniejących mechanizmów prywatności w BiegaMy One. Zakres wyznaczył Dyrektor: najpierw dowody, potem poprawki. W tym etapie nie zmieniłem ani jednej linii kodu produktu. Dochodzi jeden plik prób i ten raport.

| | |
|---|---|
| Sprawdzone złożenia | `4c83754563f010cf7afe143fd209e147f94a0915` (RC3 z fazą II) oraz `8bf4ccf94cbad1c4e2637e455d42dc948dc92b30` (głowa `claude/sweet-hamilton-fh9lie` z 24.12.2026, po etapach 1 do 3 Klaudiusza III) |
| Gałąź | `codex/one-privacy-security`, od `8bf4ccf9` |
| Próby | `one/privacy-odbior.test.mjs` |
| Środowisko | Node 24.12.0, prawdziwy serwer HTTP One w trybie Bety z tekstami zgód, dane wyłącznie syntetyczne |
| Wynik etapu 1 | 10 prób: 8 zielonych, 2 oznaczone `todo` (ustalenia F1 i F2). Identyczny na obu złożeniach. Oba ustalenia zamknięte w fazie II, opisanej niżej |

## Faza III (24.12.2026): raport dla niezależnego audytora

Zakres: notatki trenera, Regeneracja i zgody na AI w Genesis, pełna droga zachowania wkładu do akcji, brama AI dla wszystkich planowanych funkcji, pełny odbiór bezpieczeństwa z próbami Chromium. Gałąź `codex/one-privacy-security`, zawiera wspólne złożenie `7c20967c` (etapy 5 do 8 Operation One).

| Etap | SHA po etapie | Co powstało |
|---|---|---|
| 1. Notatki trenera | `a7c0978916f8e27a5e8c67a596798bb98604e755` | informacja dla trenera, `DO-KONSULTACJI-PRAWNEJ.md` |
| 2. Zgody | `aac9aab16a0f9939ac0ff46fd2e72138135dcdcd` | Regeneracja i zgody na AI w Genesis, `convergence/zgody-ai.mjs`, `zgody-osoby.test.mjs` |
| 3. Miasto Dobra | `963011c7e02f1a243edaf5672ae134f9bad64229` | pełna droga F2, próba 6g |
| 4. Brama AI | `2f2e30425816a1d6a4a6c53714d125dc7b221a5c` | cele, odporność, `BRAMA-AI-KONTRAKT.md` |
| 5. Pełny odbiór | głowa gałęzi, podana w wiadomości do Dyrektora | `privacy-odbior-pelny.test.mjs`, odbiór 11, Chromium, scalenie złożenia `7c20967c` (commit `13baff91`) |

### Sprostowanie do fazy II

Napisałem wtedy (F4), że trener nigdzie nie jest uprzedzony o tym, że notatki trafiają do kopii danych zawodnika. To była nieprawda: Klaudiusz III miał już nad polem notatki zdanie o kopii danych. Szukałem go z wielką literą nie tam, gdzie trzeba. W tej fazie zdanie zostało rozszerzone, a nie dodane.

### Etap 1. Notatki trenera

- Notatki zostają w kopii danych zawodnika. Nic nie jest z niej wyłączane automatycznie.
- Nad polem notatki trener czyta: „Zawodnik nie widzi notatek na ekranie. Ma jednak prawo dostępu do danych o sobie, więc może je otrzymać: trafiają do kopii jego danych. Nie zapisuj tu informacji o zdrowiu ani danych innych osób.”
- Ochrona innych osób: w kopii danych zawodnika trener występuje jako „trener 1”, a w kopii trenera zawodnik jako „zawodnik 1”. Bez numerów kont i nazw z profilu. Sprawdza to odbiór 10. Wolnego tekstu notatki One nie potrafi przejrzeć, stąd ostrzeżenie.
- Sześć pytań do prawnika: `DO-KONSULTACJI-PRAWNEJ.md`, rozdział 1.

### Etap 2. Zgody

- **Regeneracja** jest w Genesis jako rodzaj danych o zdrowiu i jako zakres dla trenera. Jej tekst nie jest zatwierdzony, więc nie ma jej w wydaniu. Rodzaj danych bez rozdziału w zatwierdzonym tekście jest zamknięty na każdej drodze: nie ma go na ekranie zgód, nie da się na niego zgodzić, nie da się dać go trenerowi, a One go nie przyjmuje. Otworzyć go można tylko przez dopisanie rozdziału do `dokumenty/ZGODY-ZDROWIE.md`.
- **Zgody na AI**: siedem zgód (`ai-czeslaw`, `ai-plan`, `ai-analiza`, `ai-raport`, `ai-zywienie`, `ai-zdjecia`, `ai-studio`) w tym samym mechanizmie Genesis co zgody o zdrowiu. Nie ma drugiego systemu zgód. Tekstów w wydaniu nie ma, więc żadna zgoda nie jest ważna, a HTTP nie przyjmuje ani udzielenia, ani cofnięcia.
- **Mechanizmy**, wszystkie z Genesis i wszystkie z próbami w `zgody-osoby.test.mjs` na tekstach próbnych, które istnieją tylko w katalogu tymczasowym prób:
  - wersjonowanie: zgoda niesie skrót tekstu, który osoba widziała,
  - ponowne potwierdzenie: po zmianie tekstu stan to „do potwierdzenia”, nowe dane nie wchodzą, stare zostają do decyzji osoby,
  - cofnięcie: od razu, dla Regeneracji z usunięciem danych i wygaszeniem zakresu trenera,
  - ponowna zgoda po cofnięciu: dopiero gdy One potwierdzi, że po poprzedniej nic nie zostało,
  - historia: `historiaZgody` z dziennika Genesis, dostępna osobie i systemowi, nikomu innemu.
- **Migracje** ze starej aplikacji liczą na zamrożonej liście zakresów sprzed zmiany (`ZAKRESY_MIGRACJI`). Bez tego dodanie zakresu zmieniłoby skróty dawnych rekordów i zatrzymało korektę wcześniejszej migracji. Wyszło to na istniejącej próbie G6.
- **Zmiany w cudzych próbach**: 11 prób Genesis, Convergence i hostingu miało listy trzech rodzajów danych i sześciu zakresów. Dostały czwarty i siódmy element. Żadna nie zmieniła znaczenia.
- **Mutacje zgód** (`mutacje-zgod.mjs`): zestawu nie dało się uruchomić w całości od etapu 3 Operation One, bo dwa wzorce stały się niejednoznaczne. Naprawione, dopisane 7 nowych, dwie zdjęte z opisem (po decyzji o twardym zakresie stały się nieodróżnialne). Wynik pełnego przebiegu na `963011c7`: 79 z 79 wykrytych.
- **Ustalenie**: po usunięciu konta Genesis zostawia zapis zgód osoby pod numerem konta. Zgoda na AI usuniętego konta niczego nie otwiera (strażnik w `zgody-ai.mjs`, z mutacją).

### Etap 3. Miasto Dobra (F2)

Jeden licznik, ten z `heritage/akcje.mjs`. Bez drugiego.

- Tabele licznika powstają przy starcie serwera i są w mapie danych jako nieosobowe. Wcześniej powstawały przy pierwszym odczycie akcji, a tabela spoza mapy zatrzymuje kopię danych i usuwanie kont.
- Wkład jest zachowywany w tej samej chwili na obu drogach usuwania: przy pierwszym usunięciu (hak `przedUsunieciem` w `daneOsobowe`) i przy każdym ponowionym (ten sam hak w `hosting/kopie.mjs`: oczyszczenie zachowanych kopii, odtworzenie, wyjście z kwarantanny, start po awarii).
- Próba 6g idzie całą drogą na prawdziwym serwerze: usunięcie konta przez HTTP, ponowienie, restart, oczyszczenie zachowanej kopii, odtworzenie dalekiej kopii sprzed usunięcia. Suma zostaje 10 km w każdym punkcie. Kontrola: ta sama kopia odtworzona bez haka daje 3 km.
- Sześć mutacji tej drogi, wszystkie wykryte.

Współpraca z właścicielem Heritage. Jego gałęzie (`codex/heritage-complete`, `codex/heritage-integration-preview`) są w całości w tej gałęzi i nie mają nowszej pracy nad akcjami, więc nie było z czym uzgadniać kodu. Zostawiam mu trzy rzeczy do zrobienia przy podłączaniu licznika do serwera, bo dziś organizatora akcji w One nie ma i w próbie gra go sama próba:

1. `akcjeOsoby(konto,{pliki})`: lista trwających akcji osoby, podana do `zachowajPrzyUsunieciu`. Hak trzeba przekazać w `gospodarz.mjs` do `daneOsobowe` oraz do `oczyscKopie`, `odtworz`, `zwolnij` i `przedStartem`. Próba 6f pada, jeśli licznik zostanie podłączony bez tego.
2. `odczytOdchodzacego`: odczyt aktywności konta, które jest już zamknięte, a dane jeszcze ma. Zwykły odczyt takiemu kontu odmawia i wtedy usuwanie zatrzymuje się z błędem, zamiast zgubić wkład.
3. `heritage_rewizje` (tabela portu aktywności, z numerem konta) nie jest w mapie danych. Dziś serwer One jej nie tworzy. Po podłączeniu portu musi do mapy trafić, inaczej usuwanie kont stanie.

### Etap 4. Brama AI

Opis i kontrakt: `BRAMA-AI-KONTRAKT.md`. Nadal bez zewnętrznego modelu, bez sieci i bez podłączenia do serwera.

| Zagrożenie | Co robi brama | Próba |
|---|---|---|
| Wstrzyknięta instrukcja | Polecenie należy do celu i nie zawiera danych. Tekst człowieka idzie osobno, oznaczony jako niezaufany. Żądanie ma zamknięty kształt, więc nie da się dołożyć własnego polecenia, roli ani uprawnień | „wstrzyknięta instrukcja” |
| Wyłudzanie cudzych danych | Model dostaje dane jednej osoby. Rekord innej osoby zatrzymuje wywołanie. Brama związana z sesją nie przyjmie cudzej tożsamości | „wyłudzanie cudzych danych” |
| Manipulowanie uprawnieniami | Uprawnienia pyta brama, nie model, przed wywołaniem i po odpowiedzi. Model nie dostaje sesji, konta, Genesis ani funkcji | „model nie ma czym działać” |
| Model „nadaje uprawnienia” | Odpowiedź jest tekstem. Stan Genesis po takiej odpowiedzi jest identyczny co do zdarzenia | „model, który nadał uprawnienia” |
| Ujawnianie przez odpowiedź | Adres e-mail, telefon, żeton, znacznik HTML, znaki sterujące i słowa zgłoszone jako chronione zatrzymują odpowiedź | „ujawnianie przez odpowiedź” |
| Wyciąganie porcjami | Limit wywołań na osobę i cel | „limit wywołań” |
| Polecenie w zdjęciu | Obraz tylko w celu, który go przewiduje. Polecenie mówi wprost, że tekst ze zdjęcia nie jest poleceniem | „zdjęcia” |

18 prób, 21 mutacji bramy, wszystkie wykryte.

Granica tego, co sprawdziłem: naiwny model w próbach to atrapa, która robi, co znajdzie w danych. Dowodzi, że podejście modelu niczego nie daje. Nie dowodzi niczego o zachowaniu prawdziwego modelu. Kontrola odpowiedzi łapie wzorce i podane słowa, nie rozumie treści.

### Etap 5. Pełny odbiór bezpieczeństwa

`privacy-odbior-pelny.test.mjs` (konta zakładane tak jak poza laboratorium) i odbiór 11 w `privacy-odbior.test.mjs`.

| Obszar | Wynik | Dowód |
|---|---|---|
| Studio, rezerwacje, karnety | DZIAŁA | pełny odbiór 2: inna klientka tego samego studia, trenerka bez relacji oraz właściciel, trener i pracownica obcego studia nie dostają nazwy, numeru ani wizyt klienta. Obsługa własnego studia zna klienta, ale nie czyta jego rozmów ani wpisów |
| Warsztat trenera | DZIAŁA | pełny odbiór 2 i 4: szkice widzi tylko autor, także nie jego podopieczny |
| Etapy 1 do 8 Operation One | DZIAŁA | odbiór 8 do 11: notatki, bloki, grupy, rekordy, żywienie, regeneracja, forma, raporty, własne starty, jadłospis, zakupy, rozmowy zawodników |
| Wiadomości i zdjęcia | DZIAŁA | pełny odbiór 2 do 4: rozmowę z trenerem widzą dwie osoby, zdjęcia prywatnego wpisu nie pobierze nikt poza autorem, także znając numer wpisu |
| Powiadomienia | DZIAŁA | w przeglądzie: skrzynka i powiadomienia nie niosą cudzych treści. Powiadomienia na telefon (`push.mjs`) są nieaktywne. Przeczytałem kod: adres tylko z listy serwerów przeglądarek, treść zaszyfrowana, do telefonu idzie sam rodzaj zdarzenia |
| Kopia danych i usuwanie | DZIAŁA | pełny odbiór 4, odbiór 10 i 11: komplet własnych danych ze zdjęciem i wizytami, nic cudzego, po usunięciu nic w bazach |
| Sesje i role | DZIAŁA | pełny odbiór 3: wylogowanie zamyka tę jedną sesję, zgadywana sesja i stara rewizja nie dostają danych, żeton nie otwiera cudzej organizacji ani cudzej roli, odebrana rola i zakończona relacja zamykają otwarte strony od razu |
| Kopie zapasowe | DZIAŁA | pełny odbiór 4: zachowana kopia po oczyszczeniu i daleka kopia po odtworzeniu nie mają niczego po usuniętym koncie, także zdjęcia, a dane drugiej osoby są całe |

Przegląd w tym etapie to ponad 12 000 żądań w jednej próbie studia. Dwie mutacje: szkice innych trenerów (wykryta) i rozmowa bez okresu współpracy (niewykryta, bo zapytanie ma drugi, niezależny warunek po autorze).

Ustalenia bez wady, do wiadomości właścicieli modułów i prawnika:

- Po zmianie trenera zawodnik nie widzi w skrzynce rozmowy z poprzednim trenerem. Ma ją w kopii danych.
- Usunięcie konta kasuje całą rozmowę dwóch zawodników, także słowa drugiej osoby.
- Po usunięciu konta właściciel organizacji widzi w Genesis numer konta z rolą i datami członkostwa. Bez nazwy i treści.

### Próby Chromium

Uruchomione w tym kontenerze z zainstalowanym Chrome. Wynik jest w dwóch częściach, bo część prób zależy od plików, których tu nie ma.

- **Zakres odczuć na ekranie (F1)**: sprawdzony. `proba-zdrowia.py` przechodzi i teraz dowodzi na telefonie 390 px, że bez zakresu Odczucia formularz mówi zawodniczce, że trener oceny nie zobaczy, trenerka jej nie dostaje, a po nadaniu zakresu w zakładce Zgody zdanie znika i trenerka ocenę widzi.
- **Stan zestawu**: wynik pełnego przebiegu na złożeniu po scaleniu jest w tabeli niżej.

| Wynik | Próby |
|---|---|
| Przechodzi (21) | zdrowie, studio, konta, heritage, control-center, zegarek, aplikacja, fit, tydzien, pelny-ekran, zdjecia, historia, biegi i fit, cykl, pokaz, beta-relacje, beta-foto, atleta-kalendarz, atleta-gpx, atleta-wiadomosci, atleta-generator |
| Pada (10) | domyslna, telefon, wizyta i kolejka, podcast, world, ekrany, https, przejscie, atleta, dziennik |

Te same 10 prób pada w tym kontenerze na niezmienionym `052fe703` i na niezmienionym `7c20967c`, więc nie są skutkiem moich zmian. Przyczyny, które widać w dzienniku:

- brak lokalnych plików Czesław Next (`next-lokalny/`) i modułu World: telefon, world, ekrany, zapewne podcast,
- brak programu caddy, więc nie ma lokalnego HTTPS: https, przejscie,
- domyslna, wizyta i kolejka, atleta, dziennik: próba nie doczekała się elementu na ekranie. Przyczyny nie ustaliłem.

**Niezweryfikowane w Chromium**: ekrany objęte tymi dziesięcioma próbami, w tym pełna próba dziennika po etapach 6 i 7. Wymagają uruchomienia na komputerze z kompletem lokalnych zależności (Czesław Next, World, caddy). Poza tą listą żadna próba nie zgłosiła żądania pod nieoczekiwany adres.

### Pełny zestaw prób

Na złożeniu po scaleniu z `7c20967c`: 963 próby, 956 zielonych, 4 czerwone, 3 pominięte, żadnej odłożonej. Cztery czerwone to te same co wcześniej: brak lokalnych plików Czesław Next i pakietu Android w kontenerze. Trzy pominięte wymagają caddy albo Windows.

Scalenie wymagało trzech zmian po stronie złożenia, wszystkie wynikają z decyzji o twardym zakresie odczuć albo z zamknięcia ustaleń:

- `convergence/kandydat.mjs`: lista otwartych ustaleń niezależnego odbioru jest pusta. Odbiór 6b i odbiór 7 przechodzą bez odłożenia.
- `migracja-powrot.test.mjs`: zawodniczka nadaje trenerowi zakres odczuć w One, zanim trener odpowie na jej ocenę. Ze starej aplikacji przechodzą tylko plan i treningi.
- `mutacje-zgod.mjs`: wzorzec generatora stał się niejednoznaczny po dodaniu poleceń planu.

Mutacje zgód (`mutacje-zgod.mjs`) na złożeniu po scaleniu, `21343824`: 79 z 79 wykrytych.

### Jak powtórzyć

```bash
git fetch origin codex/one-privacy-security && git checkout codex/one-privacy-security
node --test one/privacy-odbior.test.mjs one/privacy-odbior-pelny.test.mjs one/zgody-osoby.test.mjs one/brama-ai.test.mjs
node one/convergence/mutacje-zgod.mjs            # 79 wzorców, około 25 minut
BM_CHROMIUM=/usr/bin/google-chrome node one/convergence/proby.mjs zdrowie
```

### Czego ta faza nie dowodzi

- Prawdziwego modelu, prawdziwego organizatora akcji, prawdziwego Supabase, telefonu i zegarka.
- Ekranów, których próby Chromium padają w tym kontenerze z braku plików (lista wyżej).
- Zapisów na zawody z kalendarza i statystyk startów nie podkładałem znacznikami. Są w przeglądzie jako polecenia, a własne próby izolacji ma dla nich Klaudiusz III.
- Karnetów i rezerwacji po stronie płatności: w One ich nie ma.

## Faza II (24.12.2026, po decyzji Dyrektora)

Złożenie: `052fe703478fb2aacb92cef415c42c27442734c2`. Gałąź `codex/one-privacy-security` stoi na nim. Wszystko poniżej ma próby w `privacy-odbior.test.mjs` (16 prób) i `brama-ai.test.mjs` (10 prób). Pełny zestaw One: 891 prób, 884 zielone, 4 czerwone, 3 pominięte. Cztery czerwone to brak lokalnych plików Czesław Next i pakietu Android w kontenerze, te same co przed moimi zmianami.

### Korekta do etapu 1

W etapie 1 napisałem, że nowe polecenie wpada w przegląd samo. Dla złożenia `8bf4ccf9` to nie była prawda: przegląd nie widział poleceń, które moduły dokładają do klubu (`polecenia:{...}`), czyli notatek trenera, analizy, raportów, regeneracji, warsztatu i żywienia. Wyszło to na próbie mutacyjnej w tej fazie. Dla RC3 (`4c837545`) wynik etapu 1 stoi, bo tych modułów tam nie było. Przegląd czyta teraz każdy moduł One, ma kształty żądań z datą i woła 1809 poleceń na sesję zamiast 1056. Odbiór 1 sprawdza, że te polecenia są na liście.

### F1 naprawione: zakres zdrowotny w Genesis jest warunkiem

- Serwer: `zakresyTrenera.odczucia` liczy się tak samo jak tętno i żywienie. Trener dostaje ocenę i notatkę tylko wtedy, gdy zawodnik dał mu zakres Odczucia, ma ważną zgodę na przechowywanie odczuć i oznaczył wpis „dla trenera”.
- Ekran: formularz oceny dostaje `wgladTrenera` z tej samej funkcji co serwer i mówi zawodnikowi wprost, że trener oceny nie zobaczy, dopóki nie dostanie zakresu.
- Zgody sprzed zmiany nie rozszerzają się: kto dał plan i treningi, ten nie dał odczuć. Także przycisk zgody w One oddaje tylko plan i treningi.
- Dowód: odbiór 7 (ekran zgód, formularz, serwer i analiza formy mówią to samo przed zgodą, po niej i po cofnięciu), odbiór 4, trzy wzorce w `mutacje-zgod.mjs` (42 do 44, wszystkie wykryte).
- Skutek dla istniejących prób: wspólny świat prób ma teraz zakres odczuć jawnie. Jedną próbę Klaudiusza III (`convergence-okres`) uzupełniłem o jawną zgodę na odczucia po pełnym cofnięciu.
- Czego nie sprawdziłem: ekranu w przeglądarce. Zmiana w formularzu to jeden akapit, ale prób Chromium nie uruchamiałem.

### F2 naprawione: usunięcie konta nie zmniejsza wyniku akcji

- Port akcji ma księgę: jedna suma na akcję z wkładem osób, które usunęły konto. Bez numeru konta, bez dat, bez pojedynczych biegów. Obok leży pokwitowanie: skrót jednorazowego znaku usunięcia, bez metrów, osobny dla każdej akcji.
- Wkład liczy się po korektach, bez wycofanych treningów, bez powtórzeń, bez biegów spoza okna i w dziennym limicie osoby. Kamienie liczą się od pełnej sumy.
- Dowód: odbiór 6a do 6f. Korekty, duplikaty i limit (6d). Ponowione usunięcie, restart i kopia sprzed oraz po usunięciu (6e). Sześć mutacji, wszystkie wykryte.
- Ograniczenia, o których trzeba wiedzieć:
  - Port akcji nadal nie jest podłączony do serwera, więc usuwanie konta nie ma dziś kogo wołać. Próba 6f pada w dniu, w którym ktoś podłączy licznik bez drugiej połowy.
  - Odtworzenie kopii sprawdziłem na pliku bazy z księgą, nie na pełnej drodze `hosting/kopie.mjs`. Zasada jest ta sama co przy pierwszym usunięciu: ponowione usunięcie musi zawołać `zachowaj` z tym samym znakiem z rejestru usunięć, zanim skasuje dane. Do wpięcia razem z podłączeniem portu.
  - Między zachowaniem wkładu a zdjęciem osoby z listy uczestników suma przez chwilę liczy ją dwa razy. Usuwanie zawsze dochodzi do końca, więc to okno jest krótkie, ale istnieje.

### Odbiór funkcji z etapów 1 do 3

| Funkcja | Wynik | Dowód |
|---|---|---|
| Notatki trenera | DZIAŁA, z jedną decyzją (F4) | odbiór 8: nikt poza autorem ich nie czyta, także nowy trener po zmianie. Odbiór 10: znikają z usunięciem zawodnika i z usunięciem trenera |
| Bloki, grupy, rekordy | DZIAŁA | odbiór 8 i 10 |
| Dziennik żywieniowy | DZIAŁA | odbiór 8: trener bez zakresu żywienia nie widzi posiłków ani kuchni. Są tu dwie niezależne warstwy kontroli: zepsucie jednej nie otwiera danych, dopiero obu |
| Regeneracja | DZIAŁA, zamknięta tam, gdzie obowiązują zgody | odbiór 9: zapis odrzucony (428), dopóki nie ma kategorii i tekstu. Odbiór 10: trener nie dostaje jej żadną drogą |
| Analiza formy i raporty | DZIAŁA | odbiór 7 i 10: bez zakresu odczuć analiza nie zdradza ocen, a regeneracji nie zdradza nigdy |
| Kopia danych | DZIAŁA | odbiór 10: komplet nowych danych Ani, nic z danych drugiej osoby. Kopia trenera ma jego notatki, bez posiłków i regeneracji podopiecznych |
| Usunięcie | DZIAŁA | odbiór 10: pliki baz co do bajtu, dane drugiej osoby zostają |

### F4. Notatki trenera trafiają do kopii danych zawodnika

Zawodnik nie widzi notatek trenera w aplikacji (403), ale dostaje je w kopii swoich danych. To jest do obrony, bo to dane o nim. Trener jednak nigdzie nie jest o tym uprzedzony, a próba Klaudiusza III nazywa się „notatki widzi tylko ich autor”. Do decyzji: zostawić i napisać to trenerowi przy polu notatki oraz w polityce prywatności (rekomenduję), albo wyłączyć notatki z kopii zawodnika.

### Brama AI: fundament na atrapach

`brama-ai.mjs`, niepodłączona do serwera, bez sieci, bez żadnego zewnętrznego modelu.

| Zasada | Jak działa | Próba |
|---|---|---|
| Domyślna odmowa | nieznany cel, nieznany dostawca albo cokolwiek innego niż dosłowne „tak” od uprawnień zatrzymuje wywołanie. Dostawca, który nie jest lokalną atrapą, nie zostanie przyjęty | 1 |
| Minimalizacja | cel ma zamkniętą listę pól z kontrolą kształtu. Do modelu nie idzie numer konta, nazwa ani nic spoza listy | 2, 3 |
| Zakres przed każdym wywołaniem | osobne pytanie o cel i o każdą kategorię zdrowia, za każdym razem od nowa | 4 |
| Cudze dane | rekord innej osoby zatrzymuje całość | 5 |
| Dziennik bez danych | cel, dostawca, wynik i liczby. Bez numeru konta, treści i odpowiedzi modelu | 6 |
| Cofnięcie w trakcie | po odpowiedzi modelu drugie pytanie o zgodę. Jeśli zniknęła, odpowiedź przepada | 7 |
| Oznaczenie | wynik zawsze niesie znacznik treści wygenerowanej, zamrożony | 8 |
| Zgody z Genesis | bez drugiego systemu zgód. Zgody na AI w Genesis jeszcze nie ma, więc domyślnie brama odmawia wszystkim. Z nią obowiązują zgody zdrowotne i zakresy trenera | 9 |
| Kontrola integracji | żaden plik One nie ma adresu ani biblioteki dostawcy modeli, brama nie ma sieci i nic poza próbami jej nie woła | 10 |

Piętnaście mutacji bramy, wszystkie wykryte.

Czego brama jeszcze nie ma: zgody na AI w Genesis (wymaga zatwierdzonego tekstu), limitów i kosztów, kolejki, obsługi zdjęć poza samym wzorem pola, podłączenia do Czesława. Obowiązujący tekst zgód mówi, że danych nie przekazujemy modelom AI, więc brama musi zostać zamknięta do zmiany tego tekstu.

### Teksty do zatwierdzenia

`convergence/PROJEKT-ZGODY-FAZA2.md`: nowe wersje Odczuć i Żywienia, nowa kategoria Regeneracja, uwaga o bólu, szkic zgody na AI, notatki trenera. Plik jest nieaktywny i niczego w One nie zmienia.

### Czego ta faza nie dowodzi

- Warsztatu trenera i szkiców nie podkładałem znacznikami. Są w przeglądzie jako polecenia.
- Studia, zapisów i karnetów nadal nie sprawdzałem poza izolacją organizacji.
- Zdjęć posiłków i plików poza bazami nie sprawdzałem.
- Ekranów w przeglądarce nie uruchamiałem.

## Jak sprawdzałem

W danych jednej osoby (Ania) leżą znaczniki, których nie ma nikt inny: dwa biegi z ręki, pływanie, notatka pokazana trenerowi, dwie notatki tylko dla siebie, odpowiedź trenera, produkt w kuchni, bieg z pliku z tętnem. Potem sesja, która nie powinna ich widzieć, woła każde polecenie, jakie da się znaleźć w źródłach serwera, platformy, tożsamości i Heritage, w kilku kształtach żądania. Znacznik w którejkolwiek odpowiedzi to przeciek.

Lista poleceń jest wyciągana ze źródeł przy każdym uruchomieniu, więc nowe polecenie wpada w przegląd samo. Na `4c83754` było to 1020 żądań na sesję, na `8bf4ccf9` już 1056.

Dwie rzeczy, na których przegląd mógł się po cichu wyłożyć, i co z nimi zrobiłem:

- Polecenie `wyjdz` kończy sesję. W pierwszym przebiegu wszystko po nim dostawało 401 i przegląd Genesis oraz Heritage był pusty, choć zielony. Teraz `wyjdz` jest pominięte, a próba pada, jeśli ponad ćwierć odpowiedzi to 401.
- Polecenie `obserwuj` czeka 25 sekund. Idzie osobno, raz na sesję.

## Wynik punkt po punkcie

| Punkt Dyrektora | Wynik | Dowód |
|---|---|---|
| Izolacja zawodników, trenerów, organizacji i studiów | DZIAŁA | odbiór 2: inna zawodniczka, trenerka bez relacji, właścicielka organizacji, trener i właściciel obcej organizacji. 5 sesji, ponad 5000 żądań, zero znaczników, zero błędów 500. Obca organizacja nie dostaje nawet identyfikatora ani nazwy Ani. Nikt z piątki nie zmienił jej danych |
| Dostęp trenera bez zgody i po cofnięciu | DZIAŁA | odbiór 3: zakres treningów bez zakresu tętna daje notatkę, bez tętna. Po cofnięciu zakresów otwarta strona trenera dostaje 401 albo 403, a nowa sesja nie dostaje niczego żadnym poleceniem. Po cofnięciu zgody zdrowotnej na odczucia notatka znika, bieg zostaje |
| Zmiana trenera i ponowne nadanie zgody | DZIAŁA, ostrzej niż zakładałem | odbiór 3 i 4: były trener traci wszystko, nowy nie dziedziczy niczego. Wpis ma adresata z okresu zgody, w którym powstał, więc ani nowy trener, ani ten sam trener po ponownej zgodzie nie widzi historii sprzed zmiany. Widzi dopiero to, co powstanie później |
| Usunięcie konta i wszystkich danych | DZIAŁA | odbiór 5: po usunięciu przez HTTP żaden plik bazy (z plikami pomocniczymi) nie zawiera znacznika, żadna tabela nie ma wiersza konta, żeton i ponowne logowanie nie działają, także po restarcie. Druga osoba nie traci niczego. Odpowiedź trenera pod notatką Ani znika razem z nią |
| Odtworzenie kopii bez wskrzeszania kont | DZIAŁA | odbiór 5b: kopia sprzed usunięcia, odtworzona w pustym katalogu, nie zawiera Ani. Także wtedy, gdy operator poda pusty rejestr usunięć albo żadnego. Do tego 35 istniejących prób (`convergence-duchy`, `hosting-kopie`, `convergence-usuwanie`), wszystkie zielone |
| Liczniki akcji po usunięciu uczestnika | **BRAK dla akcji trwającej** (F2) | odbiór 6a, 6b, 6c |
| Kompletność eksportu | DZIAŁA w zakresie sprawdzonym | odbiór 5: kopia danych zawiera wszystkie znaczniki Ani razem z odpowiedzią trenera i tętnem, nie zawiera niczego z danych drugiej osoby, a cudzej kopii nie da się pobrać (403) |

## Ustalenia

### F1. Zakres „odczucia” dla trenera nie jest sprawdzany

Ekran zgód pokazuje Ani, że trener ma zakres `odczucia` wyłączony. Mimo to trener z samym zakresem treningów czyta jej samopoczucie i notatkę, jeśli Ania ma własną zgodę zdrowotną na odczucia i zaznaczyła przy wpisie „dla trenera”. O widoczności decydują więc dwie rzeczy (zgoda zdrowotna i znacznik przy wpisie), a trzecia, którą widać na ekranie, nie ma skutku. `convergence/tozsamosc.mjs`: `zakresyTrenera.odczucia` bierze się z `zdrowie.wazna(cel,'odczucia')`, nie z zakresu w Genesis. To samo `PARYTET.md` zapisał wcześniej o zakresie `zywienie`.

To nie jest przeciek wbrew woli: osoba sama wskazuje wpis. Jest to rozjazd między tym, co ekran obiecuje, a tym, co działa. Wymaga decyzji przed etapem 2, bo nowe kategorie (sen, HRV, ból, notatki trenera) pójdą tą samą drogą.

- Wariant A: zakres w Genesis staje się warunkiem. Trener bez zakresu `odczucia` nie zobaczy notatki nawet oznaczonej „dla trenera”. Zgodne z ekranem, jedna zasada dla wszystkich kategorii zdrowotnych.
- Wariant B: zostaje jak jest, a z ekranu zgód znikają zakresy, które niczego nie otwierają.

Rekomenduję A. Próba `odbiór 7` jest gotowa i czeka jako `todo`.

### F2. Akcja trwająca: suma spada, gdy uczestnik usuwa konto

Licznik trwającej akcji w One to port biblioteczny (`heritage/akcje.mjs`), jeszcze niepodłączony do HTTP. Liczy sumę na żywo z aktywności obecnych uczestników. Próba: dwoje uczestników, 7 km i 3 km, razem 10 km. Po usunięciu pierwszego odczyt pada, a po zdjęciu go z listy suma wynosi 3 km. Akcja zamknięta jest odporna, bo bierze licznik końcowy organizatora.

Rekomendacja: zanim akcje trafią do HTTP, usunięcie konta zostawia w akcji jedną liczbę bez osoby (suma metrów usuniętych uczestników na akcję). Bez imienia, bez daty biegu, bez numeru konta. Rozliczenie zostaje prawdziwe, a po człowieku nie zostaje nic, co go wskazuje. Próba `odbiór 6b` czeka jako `todo`.

### F3. Obserwacje bez wady

- Właściciel organizacji może odebrać zawodnikowi członkostwo poleceniem `odwolaj`. Właściciel obcej organizacji nie może. Po odebraniu trener przestaje widzieć zawodnika. Sprawdzone w odbiorze 2.
- Cofnięcie zgody zdrowotnej usuwa dane tej kategorii także samej osobie. Tak mówi tekst zgody. Warto, żeby ekran mówił to równie wyraźnie przed kliknięciem.

## Próby mutacyjne

Pięć celowych uszkodzeń kodu, każde cofnięte po próbie.

| Uszkodzenie | Złapane przez |
|---|---|
| Notatka widoczna trenerowi bez adresowania | odbiór 3 |
| Aktywności bez adresata okresu zgody | odbiór 3 i 4 |
| Trener ma każdy zakres bez zgody | odbiór 3 |
| Zakres zdrowotny bez ważnej zgody zdrowotnej | nie przez moje próby. Łapią to istniejące `convergence-zdrowie` i `beta-odczucia` (2 czerwone) |
| Odtworzenie kopii nie ponawia usunięć | odbiór 5b |

## Czego ten odbiór nie dowodzi

- Przegląd łapie dane, które sam podłożyłem. Funkcje dodane po RC3 (notatki trenera, warsztat, grupy, regeneracja, rekordy) są w przeglądzie jako polecenia, ale nie mają jeszcze podłożonych znaczników. To pierwsza rzecz w etapie 2.
- Większość odpowiedzi w przeglądzie to 400 i 403. Przegląd nie zna poprawnego kształtu każdego żądania, więc polecenie, które przecieka tylko przy bardzo konkretnym kształcie, może mu umknąć.
- Studia: sprawdzona izolacja między organizacjami. Zapisów na zajęcia i karnetów Ani nie podkładałem.
- Zdjęcia posiłków i pliki poza bazami: polegam na istniejących próbach usuwania.
- Prawdziwy Supabase, prawdziwy serwer, telefon i zegarek: poza zakresem, jak w `PARYTET.md` sekcja 8.

## Jak powtórzyć

```bash
git fetch origin codex/one-privacy-security && git checkout codex/one-privacy-security
node --version                      # 24.x
node --test one/privacy-odbior.test.mjs
```

node --test one/brama-ai.test.mjs
```

Oczekiwany wynik po fazie II: `pass 16` i `pass 10`, bez `fail` i bez `todo`. Około minuty.

```bash
node one/convergence/mutacje-zgod.mjs 42-44   # trzy wzorce F1, wszystkie wykryte
