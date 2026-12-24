# Operation One: decyzje i styki

Dokument dla agentów pracujących równolegle. Opisuje, co z czym się łączy i dlaczego tak.

## Etap 1: pełny dziennik treningowy

### Jeden kalendarz

- Własne treningi zawodnika stoją w tej samej tabeli co plan trenera (`plan_biegow` w `terminy.mjs`). Autorem jest zawodnik (`trener = konto`), a numery mają przesunięcie `WLASNE = 1e9`, więc nie zderzają się z numerami trenera.
- `dopiski_planu` mówi, z jakiego dnia trening przesunięto i w którym okresie zgody zapisano własną jednostkę. Trener widzi własne treningi zawodnika tylko z bieżącego okresu zgody na plan.
- Trener nie zmienia własnych treningów zawodnika. Zawodnik w planie trenera może zmienić wyłącznie dzień.

### Wykonanie

`wykonanie.mjs` to czysta projekcja, niczego nie zapisuje. Kolejność podstaw:

1. wybór z importu FIT i bramki powiązań (`kalendarzBiegow`, `plan-importu.mjs`), łącznie z „bez planu”,
2. decyzja zawodnika do tej wersji jednostki (`wykonania_planu`),
3. automat: jedna jednostka i jeden pasujący wpis tego dnia. Bieg z zadanym dystansem musi mieć od połowy do dwukrotności tego dystansu. O planie trenera na kilometry rozstrzyga bramka importów i automat jej nie poprawia: wybór jednego z dwóch biegów nie dopasowuje po cichu drugiego, a plik dodany bez planu zostaje bez planu.

Ten sam wynik pokazują „Plan i wykonanie”, Historia i raport okresu, zawodnikowi i trenerowi (`realizacja` w `plan-zawodnika.mjs`). Nowy ekran bierze wykonanie stąd, a nie liczy go sam. Pilnuje tego `wspolne-one.test.mjs`.

Stan „brak danych” oznacza brak powiązanego zapisu. Nie zamieniamy go na „niewykonany”, bo to może powiedzieć tylko zawodnik.

### Odznaki

- Rodzaj biegu: oznaczenie zawodnika, plik, plan wykonany tym biegiem. Bez podstawy bieg liczy kilometry, ale nie zasila odznak za rodzaj.
- Przyznane odznaki zostają. Historia odznak tylko rośnie.
- Rower, siła i pozostałe nie zasilają odznak. Dawne reguły tempa nie sprawdzają rodzaju aktywności, więc rower dawałby medale za szybki bieg.
- Etykieta rodzaju nie wchodzi do podpisów źródeł w Heritage.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| `plan-importu.mjs` | Wydzielone `doPlanu` i nowy odczyt `powiazania`. Zasady importu i deduplikacji bez zmian | Klaudiusz I |
| `platforma.mjs` | `okresPlanu(id,cel)` odpowiada też trenerowi o jego podopiecznym | Klaudiusz I i II |
| Zgody | Mechanizm bez zmian. Nowe polecenia trenera nie są w mapie `OPERACJE`, więc wymagają obu zakresów: „plan” i „treningi” | Klaudiusz II |
| `convergence/mapa-danych.mjs` | Dwie nowe tabele osobowe w kopii danych i w usuwaniu konta | Klaudiusz II |
| `migracja/powrot.mjs` | Własny plan zawodnika wraca jako plan bez trenera | Klaudiusz I |

### Ograniczenia

- Dawne treningi inne niż bieg wchodzą do dziennika przy przejściu ze starej aplikacji (`zDawnych` w `dziennik-aktywnosci.mjs`). Kolumna `zegarek` trzyma wtedy numer z zegarka albo `stara/<numer>`. Pusta znaczy: wpisane ręką w One.
- Trener nie może zablokować przesuwania. Dzień wolny od trenera odrzuca jednak przesunięcie na ten dzień.
- Mobilność z Czesławem rozlicza się przez jej własny zapis i nie da się jej dopisać we własnym planie.

## Etap 2: Coach Pro

### Szkic, zatwierdzenie, kalendarz

- `warsztat.mjs`: szkice i szablony trenera, od jednego treningu do 53 tygodni. Szkic nie zawiera żadnego zawodnika, nawet gdy powstał z czyjegoś planu.
- Zatwierdzenie (`wdrozPlan`) zapisuje zwykłe wersje w `plan_biegow`. Drugiego kalendarza nie ma. Zapis dla wielu osób jest jeden: albo wszystko, albo nic.
- Podgląd i zapis liczą to samo jedną funkcją (`uloz`). Wersja planu z podglądu musi być aktualna przy zapisie.
- Cofnięcie zmienia tylko treningi, które są jeszcze przed nami i których nikt nie zmienił. O pozostałych mówi, ile ich zostało.
- Treningu zrobionego albo oznaczonego jako niewykonany nie rusza ani cofnięcie, ani zastąpienie planu (`dotkniete` w `warsztat.mjs`). Trener bez zgody na treningi nie dowiaduje się z tego, co zrobiono: przy nim nietykalny jest cały dzisiejszy dzień.
- Strona z nieaktualną rewizją dostaje odmowę przed wykonaniem polecenia, nigdy po nim. Obejmuje to wszystkie polecenia z `uslugi.trener` i polecenia planu zawodnika (`serwer.mjs`).
- Nowe polecenie trenera wystarczy dopisać do `uslugi.trener`. Próby prywatności i lista decyzji o danych zdrowotnych znajdą je same, a bez decyzji zatrzymają testy.
- Generator (`js/generator-planu.js`) jest ten sam co dotąd. Trener nie podaje w nim bólu zawodnika, bo to dana o zdrowiu.

### Zespół

- `zespol-trenera.mjs`: grupy, notatki, bloki sezonu i panel. Panel liczy się z tej samej strony dziennika, którą trener widzi przy zawodniku.
- Bez zgody na plan lub treningi panel pokazuje brak zgody, a nie zera.
- „Plan” w porównaniach obejmuje plan trenera i własny plan zawodnika. Rubryki różnych aktywności nie są sumowane.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgody | Polecenia z listą osób sprawdzają każdą osobę osobno: relacja i zgoda na plan (`kluczOsoby`) | Klaudiusz II |
| Dane osobowe | Pięć nowych tabel w `mapa-danych.mjs`. Notatki trenera trafiają do kopii danych zawodnika i znikają z jego kontem | Klaudiusz II |
| Notatki | Pole tekstowe może zawierać dane o zdrowiu wpisane przez trenera. Ekran tego odradza, ale nie blokuje. Do oceny | Klaudiusz II, Dyrektor |
| `terminy.mjs` | Nowy port `warsztat` do dopisywania wersji oraz `kolizjaDnia` | Klaudiusz I |

### Ograniczenia

- Ocena biegu FIT z odcinkami (`ocenaBiegu`) ma własną ścieżkę i nie wchodzi do licznika „czeka na odpowiedź”.
- Jedno zatwierdzenie obejmuje do 30 osób i 400 treningów na osobę.
- Wydajność panelu i osoby bez zgody na plan: rozwiązane, patrz „Final Functional Polish”.

## Etap 3: Forma i analiza

- `forma.mjs` to same obliczenia, `analiza.mjs` dokłada bazę i dostęp. Wejściem jest ta sama strona dziennika, którą osoba już widzi. Metodologia: `METODOLOGIA-FORMY.md`.
- Trener potrzebuje zgody na plan i treningi. Odczucia wchodzą do sygnałów tylko z ocen pokazanych temu trenerowi.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgoda na sen, HRV i tętno spoczynkowe | Kategoria `regeneracja` jest w Genesis od fazy III prywatności. Zapis jest zamknięty, dopóki `ZGODY-ZDROWIE.md` nie ma jej zatwierdzonego rozdziału, i wtedy otworzy się sam. Cofnięcie zgody czyści tabelę | Dyrektor, prawnik |
| Wgląd trenera w te pomiary | Zakres jest w Genesis, polecenia i ekranu dla trenera nie ma. Powstaną, gdy zapowie je zatwierdzona treść zgody | Klaudiusz III, po decyzji |

### Ograniczenia

- Oceny biegów FIT z odcinkami nie wchodzą do sygnału o ciężkich treningach.
- Czasy zawodów z poprzedniej aplikacji nie zasilają rekordów. Dawne rekordy widać obok, trzeba je potwierdzić wpisem.
- Obliczenia sprawdzono na danych wymyślonych. Porównania z prawdziwymi zawodnikami nie było.

## Etap 4: Żywienie

- `dziennik-jedzenia.mjs`: jeden odczyt (`zywienie`) i dwa zapisy (`wpisPosilku`, `usunPosilek`). Wpisy stoją dalej w tabeli `zdarzenia`, a nazwa, składniki i wersja w jej kolumnie `tresc`. Drugiego dziennika nie ma, dawny ekran Jedzenie czyta te same wpisy.
- Można uzupełnić, poprawić i usunąć każdy dzień z ostatniego roku. Zmiana i usunięcie wymagają aktualnej wersji, a ponowienie niczego nie dubluje.
- `mikro.mjs`: błonnik, cukry, tłuszcze nasycone, sól, wapń, żelazo, magnez, potas oraz witaminy C, D i B12. Brak wartości nie jest zerem. Suma mówi, z ilu wpisów pochodzi, a przepis podaje składnik tylko wtedy, gdy znają go wszystkie produkty.
- `biblioteka-jedzenia.mjs`: 122 produkty z USDA SR Legacy (domena publiczna) w zestawieniu tempo-food-db 1.0.0, CC BY 4.0. Źródło widać na ekranie. Dziesięć przepisów napisano dla One, a ich wartości wynikają tylko z tych produktów.
- Kuchnia pozwala usunąć produkt i przepis. Produkt użyty w przepisie zostaje, dopóki przepis istnieje. Zapisane posiłki się nie zmieniają.
- Poprawiono wyszukiwarkę w dotychczasowym ekranie Jedzenie. Nie ładowała `js/tekst.mjs`, więc kończyła się błędem.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Dieta u trenera | Ekran i serwer są gotowe i wymagają zakresu `zywienie`. Treść zgody mówi jednak „Trener dziś tych danych w One nie widzi”, więc tam, gdzie obowiązują zgody, wgląd jest zamknięty. Otworzy się po wstawieniu do rozdziału Żywienie zdania z `ZAPOWIEDZ_TRENERA` (`convergence/zdrowie.mjs`) i przyjęciu nowej treści przez osobę. Treści zgody nie zmieniono | Klaudiusz II, Dyrektor |
| Zakres zapisu | Zgoda wymienia posiłki, porcje, produkty, przepisy i cele. Doszły nazwy posiłków i składniki z etykiety. Do oceny, czy dopisać je do treści | Klaudiusz II |
| Pakiet Android | Doszły `mikro.mjs` i `js/tekst.mjs`. Dziennik żywieniowy działa tylko z serwerem | Klaudiusz I |

### Ograniczenia

- Źródło biblioteki nie podaje witamin ani minerałów. Pojawią się tylko z produktów, do których osoba wpisze je z etykiety.
- Węglowodany w bibliotece obejmują błonnik, inaczej niż na etykietach w Unii Europejskiej. Ekran o tym mówi.
- Nie ma marek, kodów kreskowych, zdjęć ani rozpoznawania posiłku. One nie mówi o niedoborach i nie wylicza celu za osobę.

## Etap 5: Samodzielność zawodnika

- `samodzielny.mjs` zapisuje plan z generatora i kopie tygodnia do własnego planu zawodnika (`plan_biegow`, `trener = konto`). Nowego kalendarza nie ma. Po zapisie każdy trening zmienia się tymi samymi poleceniami co dotąd: `wlasnyTrening`, `przesunTrening`, `decyzjaWlasna`. Kopia jednej jednostki to zwykły `wlasnyTrening`.
- Podgląd i zapis liczą to samo. Zapis wymaga podpisu z podglądu i bieżącej wersji planu, a powtórzone kliknięcie rozpoznaje po kluczu. `plany_wlasne` pamięta zakres wersji, żeby całość dało się cofnąć.
- Nie ruszamy dni minionych, treningów wykonanych i oznaczonych jako niewykonane, treningów zmienionych po zapisie ani planu trenera. „Pomiń zajęty dzień” omija też dni zajęte przez trenera.
- `starty_zawodnika` to jedna lista startów osoby. Etap 7 dokłada do niej zapis i wynik, więc kolumny już są. Trener widzi start zapisany w okresie jego obecnej zgody na plan, tak jak własny trening zawodnika.
- Przygotowania to zestawienie planu i dziennika z 12 tygodni przed startem, bez oceny gotowości. Tydzień, który nie nadszedł, nie ma zera. Przewidywany czas jest ten sam co w „Forma i analiza”.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgoda na odczucia | Pytanie o ból w `podgladPlanu` i `zapiszPlan` jest w `NIESIE`, jak w `generator`. Odpowiedzi nie zapisujemy | Klaudiusz II |
| Mapa danych | Dwie nowe tabele: `plany_wlasne`, `starty_zawodnika`. Są w kopii danych i w usuwaniu konta | Klaudiusz II |
| `warsztat.mjs` | Wydzielone `zGeneratora`, `skaluj`, `cofnijWersje`. Zachowanie warsztatu trenera bez zmian | Klaudiusz I |
| `migracja/powrot.mjs` | Własny plan wraca jak dotąd. Raport podaje liczbę startów, które są tylko w One | Klaudiusz I |

### Ograniczenia

- Generator nie zna historii ani zdrowia osoby. Dane z dziennika podpowiada dopiero po kliknięciu.
- Osoba, która jest swoim trenerem, planuje w roli trenera, bo jej plan jest w kalendarzu trenera.
- Dystanse generatora: 5 km, 10 km, półmaraton, maraton.

## Etap 6: Komunikacja

### Jedna skrzynka

- Rozmowa trener–zawodnik zostaje w `zdarzenia` i w dotychczasowych poleceniach (`skrzynka`, `wiadomosc`, `przeczytano`). Doszły do niej tylko zdjęcia i lista rozmów trenera (`rozmowy`), liczona z tej samej tabeli i tego samego stanu odczytu.
- Rozmowy zawodników (`rozmowy.mjs`) otwiera znajomość. O znajomości, blokadach i widoczności profilu decyduje Heritage, a One pyta przez `heritage/znajomi.mjs`, który tylko czyta. Wiadomość należy do jednej znajomości, tak jak wiadomość z trenerem do jednego okresu zgody.
- Pisać można tylko ze znajomym, który nadal jest zawodnikiem tej organizacji i oboje widzą swoje profile.

### Zdjęcia

- Idą przez `/v1/foto` do tego samego dekodera co zdjęcia Heritage. Serwer zapisuje obraz od nowa, bez metadanych. Prawo do rozmowy sprawdzamy przed dekodowaniem, po nim i przy każdym odczycie. Numer zdjęcia nic nie daje osobie spoza rozmowy.
- Zdjęcia w rozmowie nie przechodzą przez moderatora, bo nie są publikacją. Odbiorca może zgłosić wiadomość, a moderator widzi wtedy tę jedną wiadomość bez nazw. Do decyzji autor jej nie skasuje.
- Limity na dobę: 100 wiadomości do zawodników i 20 zdjęć na osobę.

### Powiadomienia

- „Powiadomienia” zbierają to, co One już liczył: `powiadomienia` i `zdarzenia`. Nowego stanu odczytu nie ma. Ustawienia zmieniają liczniki. Kategorii „Konto, trener i zgody” nie da się wyciszyć.
- `push.mjs` i `powiadomienia-sw.js` to gotowy, **nieaktywny** mechanizm. `klub(plik,{telefon})` dostaje port wysyłki, a gospodarz go nie podaje. Bez portu nie zapisujemy telefonów, nie podajemy pracownika powiadomień i nic nie wychodzi na zewnątrz.
- Do telefonu poszedłby sam rodzaj zdarzenia, zaszyfrowany (RFC 8291). Zdanie układa telefon ze stałej listy. Adres telefonu musi należeć do serwera powiadomień Google, Mozilli, Apple albo Microsoftu.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Polityka prywatności | Projekt mówi tylko o wiadomościach z trenerem. Przed Betą trzeba dopisać wiadomości i zdjęcia między zawodnikami oraz wgląd moderatora w zgłoszoną wiadomość. Tekstu nie ruszałem | Klaudiusz II |
| Dane o zdrowiu | Tekst i zdjęcie w rozmowie mogą je zawierać, tak jak dotąd wiadomość do trenera. Nie da się tego rozpoznać, więc nie obejmują ich zgody kategorii. Do oceny | Klaudiusz II |
| Mapa danych | Pięć nowych tabel. Usunięcie konta kasuje obie strony rozmowy | Klaudiusz II |
| `serwer.mjs` | `wyslijZdjecie` przez `/v1/foto`, `powiadomienia` z licznikiem `znajomi` i filtrem ustawień | Klaudiusz I |
| `heritage/spolecznosc.mjs` | Wyłącznie eksport funkcji `bezpieczna` | Klaudiusz I |

### Włączenie telefonu: co musi się wydarzyć

1. Decyzja Dyrektora. 2. Klucze VAPID w konfiguracji serwera, poza repozytorium. 3. Zgoda na ruch wychodzący do serwerów powiadomień przeglądarek (dziś `siec.mjs` go nie wpuszcza). 4. Wpis w polityce prywatności. 5. Próba na prawdziwym iPhonie i Androidzie.

### Ograniczenia

- Nie ma filmów, GIF-ów, rozmów grupowych ani wyszukiwania w rozmowach.
- Zgłosić można wiadomość od zawodnika. Rozmowy z trenerem moderator nie ogląda.
- Powiadomienia na telefon sprawdzono na podstawionym odbiorcy i przykładzie z RFC. Nie na prawdziwym telefonie.

## Etap 7: Zawody i statystyki

- `zawody.mjs` prowadzi kalendarz zawodów organizacji. Dodają i zmieniają go trenerzy, a widzą go wszyscy zawodnicy. Zawody przeniesione z BiegaMy.run stoją w tym samym kalendarzu, tylko do odczytu. Tabela `zawody` nie ma autora ani uczestników, więc usunięcie konta niczego w niej nie zostawia.
- Zapis i wynik to pola startu w `starty_zawodnika` z etapu 5. Drugiej listy startów nie ma. Zapis z kalendarza ma od razu przygotowania, cel i „Ułóż plan do startu”.
- Zapis jest deklaracją w One i nie zgłasza nikogo u organizatora. Wynik wpisuje zawodnik, dlatego nigdzie nie nazywamy go oficjalnym. Czas potwierdzony przez organizatora mają tylko dawne wyniki z BiegaMy.run.
- Listy uczestników nie ma. Trener widzi zapisanych podopiecznych z okresu ich obecnej zgody na plan, a zawodnik widzi tylko siebie. To świadoma zmiana wobec starej aplikacji.
- Zmiana terminu lub odwołanie nie przestawia startu samo. Zawodnik widzi to przy starcie i przyjmuje nowy termin.
- Rekord życiowy to teraz najlepszy z trzech źródeł: wynik z zawodów, bieg z dziennika, wpis ręczny. Źródło zawsze widać. Wynik z zawodów liczy się na dystansie od pełnego do 2% dłuższego, jak bieg z dziennika. Wag obciążenia i wzorów prognozy nie zmieniono.
- Statystyki porównują tylko starty na tym samym dystansie. Kilometry sprzed startu pokazujemy, gdy dziennik obejmuje całe osiem tygodni. Okres sprzed pierwszego wpisu to „brak danych”, a nie zero.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Mapa danych | Tabela `zawody` bez danych osób. Wynik jest w kopii danych i znika z kontem | Klaudiusz II |
| Zgoda na plan | Trener ze zgodą widzi też wynik startu. Do oceny, czy tekst zgody powinien to nazwać | Klaudiusz II |
| `migracja/powrot.mjs` | Bez zmian. Zapisy i wyniki nie wracają do starej aplikacji, a raport podaje liczbę startów tylko w One | Klaudiusz I |

### Ograniczenia

- Nie ma importu zawodów z zewnętrznych kalendarzy ani wyników od organizatorów.
- O zmianie lub odwołaniu zawodów zawodnik dowiaduje się w „Starty”. Osobnego powiadomienia nie ma.
- Porównywarki różnych zawodników nie ma. Wymaga decyzji o zgodach.

## Etap 8: Rozbudowa żywienia

### Biblioteka

- 303 produkty i 34 przepisy. Wartości każdego produktu pochodzą z USDA SR Legacy (domena publiczna) w zestawieniu tempo-food-db 1.0.0, CC BY 4.0. Skrypt brał je po dokładnej nazwie pozycji, a tę nazwę widać przy produkcie.
- Pozycje, którym źródło podaje kilka różnych wartości kalorii lub makroskładników, pominięto. Gdy różni się tylko błonnik, cukier, tłuszcz nasycony lub sól, zostaje „brak danych”.
- Przepisy napisano na potrzeby One. Ich wartości liczą się wyłącznie ze składników biblioteki. Nie skopiowano cudzych opisów ani zdjęć.
- Własny produkt i przepis dodaje dotychczasowe polecenie `kuchnia`. Własny produkt jest podpisany „wartości wpisane przez Ciebie”.

### Jadłospis i zakupy (`jadlospis.mjs`)

- Jadłospis to zamiar, a dziennik jest jeden. „Zjedzone” zapisuje zwykły `wpisPosilku` pod kluczem zaplanowanego posiłku. Stan „zjedzony” wynika z istnienia wpisu, więc usunięcie z dziennika oddaje posiłek do planu, a dwa kliknięcia to jeden wpis.
- Posiłek można zaplanować bez wartości. Suma dnia go nie zeruje, tylko podaje, ile posiłków pomija. „Zjedzone” prosi wtedy o wartości.
- Lista zakupów liczy się z niezjedzonych posiłków przy każdym otwarciu. „Kupione” stoi przy składniku konkretnego posiłku, dlatego nie znika następnego dnia, a dodany później posiłek zostawia na liście samą różnicę.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgoda na żywienie | Jadłospis i zakupy zapisują się tylko ze zgodą „żywienie”, a jej cofnięcie je kasuje. Treść zgody nie wymienia jeszcze zaplanowanych posiłków ani listy zakupów | Klaudiusz II |
| Wgląd trenera | Bez zmian. Zakres „żywienie” nie obejmuje jadłospisu ani zakupów | Klaudiusz II |
| Mapa danych | Nowe tabele: `jadlospis`, `zakupy`. Są w kopii danych, usuwaniu konta i cofnięciu zgody | Klaudiusz II |
| `migracja/powrot.mjs` | Jadłospis i zakupy nie wracają do starej aplikacji. Raport podaje liczbę zaplanowanych posiłków, które są tylko w One | Klaudiusz I |

### Ograniczenia

- Bez marek, kodów kreskowych, zdjęć i dawnej biblioteki przepisów. Potrzebują źródła z prawem do użycia i ruchu wychodzącego.
- Wartości USDA dotyczą żywności z rynku amerykańskiego. Witamin i minerałów biblioteka nie podaje.
- Lista nie przelicza produktów ugotowanych na suche ani gramów na opakowania.
- One nie proponuje jadłospisu ani kalorii. Cel ustawia zawodnik.

## Final Functional Polish

Baza: wspólne złożenie `f796a42fd0fddfb9a9e7c2f581530b960bbefd12`.

### Ból i dyskomfort

- `bol.mjs`: tabela `zgloszenia_bolu`, każda zmiana to nowa wersja. Zawodnik wybiera miejsce, stronę, nasilenie i wpływ na trening, dopisuje opis i sam decyduje, czy pokazać zgłoszenie trenerowi.
- Trener widzi zgłoszenie tylko z zakresem „Ból i dyskomfort”, zgodą na treningi i decyzją zawodnika przy tym wpisie. Odebranie którejkolwiek z nich zamyka całość, razem z historią.
- Powiadomienie jest wewnątrz One: przycisk „Zgłoszenia bólu” z liczbą nowych na starcie trenera i sygnał w Zespole, oba bez miejsca i opisu. Nic nie wychodzi na zewnątrz. Zawodnik widzi, że trener przeczytał.
- One nie ocenia, nie rozpoznaje i nie doradza. Ekran odsyła do lekarza lub fizjoterapeuty, a przy objawach nagłych pod 112.

### Profil sportowy

- `profil-sportowy.mjs`: osobno to, co mówi zawodnik (cel, dystans, staż, dni, pora, nawierzchnie, sprzęt, uwagi), i to, co wynika z dziennika (rok, średnia z pełnych tygodni, rekordy, starty). Liczby pochodzą z tych samych funkcji co „Forma i analiza”.
- Trener czyta go przy zgodzie na plan i treningi. Wagi i tętna maksymalnego nie ma, bo zatwierdzony tekst zgody ich nie obejmuje.

### Porównywarka

- Między zawodnikami: domyślnie wyłączona, tylko wzajemni znajomi, tylko kategorie włączone przez obie strony (kilometry, rekordy). Brak znajomości, blokada, prywatny profil i brak decyzji drugiej strony dają tę samą odmowę, więc niczego nie zdradza.
- Trener porównuje od 2 do 6 podopiecznych ze zgodą na treningi, od początku bieżącego okresu zgody. Wykonanie planu widać tylko przy zgodzie na plan. Zawodnicy tego zestawienia nie widzą.
- Danych o zdrowiu nie ma w żadnym z nich. Brak biegów to „brak biegów”, a nie zero kilometrów.

### Poranny przegląd i wydajność panelu

- `porannyBrief` powstaje z planu i dziennika, bez modelu AI i bez wysyłki. Dane o zdrowiu są w nim pominięte.
- `pamiec-osob.mjs` trzyma policzony wynik osoby do najbliższej zmiany jej danych. Zmianę wykrywają wyzwalacze w bazie, więc nowa tabela z polami `org` i `konto` jest objęta sama. Uprawnienia sprawdzamy na żywo przy każdym odczycie.
- Pierwsze liczenie dużej grupy idzie porcjami i oddaje serwer innym. Pomiar: `node convergence/pomiar-panelu.mjs`, dane syntetyczne, 300 biegów na osobę.

| Osób | Pierwsze wejście przed → po | Następne przed → po | Po zapisie jednej osoby | Najdłuższe zatrzymanie serwera przed → po | Poranny przegląd | Zgłoszenia bólu | Porównanie 6 osób |
|---|---|---|---|---|---|---|---|
| 22 | 976 → 233 ms | 813 → 17 ms | 22 ms | 944 → 60 ms | 20 ms | 7 ms | 44 ms |
| 50 | 1462 → 425 ms | 1526 → 59 ms | 40 ms | 1710 → 65 ms | 33 ms | 12 ms | 49 ms |
| 100 | 3414 → 820 ms | 3328 → 56 ms | 67 ms | 3373 → 74 ms | 61 ms | 35 ms | 62 ms |
| 200 | 6724 → 1801 ms | 6118 → 119 ms | 123 ms | 6689 → 118 ms | 117 ms | 45 ms | 78 ms |

### Nawigacja, nazwy i jednostki

- Ekran otwarty z innego ekranu ma „Wróć · nazwa”, a powrót do tygodnia lub planowania zostaje obok. Menu zawodnika ma pięć stałych grup.
- Dystans treningu to wszędzie kilometry, czas `min:s` lub `h:min:s`, a tempo `min/km`. Metry i sekundy zostają przy odcinkach, bo tak się je zadaje.
- `profil-porownanie.test.mjs` pilnuje, że tydzień zawodnika, panel trenera, raport, profil i porównanie podają te same kilometry.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgoda „Ból i dyskomfort” | Nowa kategoria i zakres `bol` w Genesis. W Becie zapis jest zamknięty (428), dopóki `ZGODY-ZDROWIE.md` nie ma zatwierdzonego rozdziału o tytule „Ból i dyskomfort”. Potem otworzy się sam. Do napisania w tekście: co zapisujemy (miejsce, strona, nasilenie, wpływ, opis, dni), po co, kto widzi, cofnięcie usuwa wszystko | Klaudiusz II, Dyrektor, prawnik Projekt tekstu, pytania i jedno ustalenie: `convergence/PROJEKT-ZGODY-BOL.md`. |
| Porównywarka | Zgoda na widoczność jest osobną decyzją w `zgody_porownan`, nie zakresem Genesis, bo dotyczy znajomych, a nie trenera. Do przejrzenia razem z polityką prywatności | Klaudiusz II |
| Profil sportowy | Pole „Co trener powinien wiedzieć” jest tekstem swobodnym. Ekran prosi, żeby nie wpisywać zdrowia, ale tego nie wymusza | Klaudiusz II |
| Mapa danych | Nowe tabele `zgloszenia_bolu`, `profile_sportowe`, `zgody_porownan`: kopia, usunięcie konta i raport powrotu | Klaudiusz I i II |
| Wpisy na tablicy | Nowy wpis z treningu brzmi „Trening · 12 km”, dawne zostają w metrach | Klaudiusz I |
| Czesław | Może czytać `profilSportowy` i `porannyBrief`, ale dopiero przez bramę AI i jej zgody. Dziś nic nie jest podłączone | integracja Czesława |

### Ograniczenia

- Pamięć panelu żyje w procesie. Po restarcie i przy pierwszym wejściu dnia panel liczy się od nowa.
- Porównanie nie uwzględnia wieku, trasy ani warunków. Rekord wpisany ręcznie jest tylko oznaczony.
- Zgłoszenie bólu nie dociera do trenera, który nie otworzy One.
- Wszystko sprawdzono na danych wymyślonych, w Chromium. Prawdziwego telefonu i osób w tym etapie nie było.

### Checkpointy

| Zakres | SHA | Odbiór |
|---|---|---|
| Panel i poranny przegląd | `41bf2d25dc08eb9c72568689c9e789d9177e93eb` | 1008 testów bez błędów, próba dziennika |
| Ból, profil, porównywarka, nawigacja, jednostki, całe dni | `545f0182091787fec8cc93b44c63a62242a548f9` | 1018 testów bez błędów, próby 31/31 |

Następny commit dodaje tylko testy, usterki kontrolne i ten zapis. Usterki kontrolne tej części: 34, wszystkie wykryte, w tym pięć po dopisaniu testów.

## Checkpointy etapów 4–8

| Etap | SHA | Pełny odbiór |
|---|---|---|
| 4 | `052fe703478fb2aacb92cef415c42c27442734c2` | testy bez błędów, próby 31/31 |
| 5 | `6da44a527cce17da6212432e4c0e0604f48d643e` | 920 testów bez błędów, próby 31/31 |
| 6 | `ee8203f878eb6f511b3b49daf108089617848bba` | 933 testy bez błędów, próby 30/31: próba dziennika szukała dawnego zdania. Poprawiona w następnym wierszu |
| 6 i 7 | `b6f23ad0226521e5abf6a11d1a01a9896b133c03` | 943 testy bez błędów, próby 31/31 |
| 8 | `6cdca8274b54cdd64fb4afe4ab5cee6ec3516711` | 949 testów bez błędów, próby 31/31 |

Dwa testy oznaczone `todo` (odbiór 6b i 7) czekają na decyzje i nie są błędami tych etapów. Usterki kontrolne 144–188: 41 wykrytych od razu, dla czterech dopisano brakujące testy.

## Dawne zapisy i cele startowe (Klaudiusz I)

- Przy przejściu przyszły zapis i cel ze starej aplikacji stają się zwykłym startem w `starty_zawodnika`. Zapis idzie przez listę z `samodzielny.mjs`, więc limit, okres zgody i ekran są wspólne.
- Cel wpisany ręcznie nie ma w starej aplikacji dystansu. `mojeStarty` oddaje taki cel zawodnikowi w polu `dawneCele`, a ekran pyta o dystans. Trener tego pola nie dostaje.

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| `samodzielny.mjs`, `widok-startow.mjs` | Port `dawneCele` i formularz „Uzupełnij dystans”. Zapisują dotychczasowe `zapiszStart` i `zapiszSie` | Klaudiusz III |

## Plan na zegarek (Klaudiusz I)

- `convergence/plan-zegarka.mjs` nie ma własnego planu. Co minutę porównuje kalendarz One z tym, co wysłał, i dosyła różnicę. Ekrany i polecenia planu nie muszą o nim wiedzieć: wystarczy, że zapis trafi do `plan_biegow`.
- Czyta tę samą listę, którą widzi osoba: `terminy.czytaj` i `terminy.wlasne` w sesji zawodnika. Relacja, rola i zgody działają więc bez osobnych zasad.
- Nowy rodzaj biegu albo nowe pole odcinka trzeba dodać w `naZegarek`, inaczej na zegarek pójdzie bez niego.

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Wyjście danych | Nowe: biegi z planu z opisem trenera do intervals.icu, po osobnej zgodzie `intervals-plan-1`. Opis może zawierać wszystko, co trener napisze | Klaudiusz II, do odbioru prywatności |
| Mapa danych | Nowa tabela `intervals_plan`, kolumny planu w `intervals_polaczenia` i `intervals_odwolania` | Klaudiusz II |
| Dawny plan z przejścia | Kroki ze starej aplikacji wchodzą jako odcinki One, gdy ich suma to dokładnie dystans od trenera. Inaczej stoją słowami w opisie | Klaudiusz III |
