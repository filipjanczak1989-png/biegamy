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
3. automat: jedna jednostka i jeden pasujący wpis tego dnia. Bieg z zadanym dystansem musi mieć od połowy do dwukrotności tego dystansu.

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

- Dawne treningi inne niż bieg zostają w starej aplikacji.
- Trener nie może zablokować przesuwania. Dzień wolny od trenera odrzuca jednak przesunięcie na ten dzień.
- Mobilność z Czesławem rozlicza się przez jej własny zapis i nie da się jej dopisać we własnym planie.

## Etap 2: Coach Pro

### Szkic, zatwierdzenie, kalendarz

- `warsztat.mjs`: szkice i szablony trenera, od jednego treningu do 53 tygodni. Szkic nie zawiera żadnego zawodnika, nawet gdy powstał z czyjegoś planu.
- Zatwierdzenie (`wdrozPlan`) zapisuje zwykłe wersje w `plan_biegow`. Drugiego kalendarza nie ma. Zapis dla wielu osób jest jeden: albo wszystko, albo nic.
- Podgląd i zapis liczą to samo jedną funkcją (`uloz`). Wersja planu z podglądu musi być aktualna przy zapisie.
- Cofnięcie zmienia tylko treningi, które są jeszcze przed nami i których nikt nie zmienił. O pozostałych mówi, ile ich zostało.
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
- Panel dla 52 osób z planem na 17 tygodni liczył się na maszynie prób ok. 270 ms. Większych zespołów nie mierzono.
- Zawodnik nie zapisze jeszcze planu z generatora we własnym kalendarzu.

## Etap 3: Forma i analiza

- `forma.mjs` to same obliczenia, `analiza.mjs` dokłada bazę i dostęp. Wejściem jest ta sama strona dziennika, którą osoba już widzi. Metodologia: `METODOLOGIA-FORMY.md`.
- Trener potrzebuje zgody na plan i treningi. Odczucia wchodzą do sygnałów tylko z ocen pokazanych temu trenerowi.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| Zgoda na sen, HRV i tętno spoczynkowe | `NIESIE.zapiszRegeneracje` wskazuje kategorię `regeneracja`, której Genesis jeszcze nie ma. `wazna()` dla nieznanej kategorii odpowiada „nie”. Tabela i czyszczenie w `mapa-danych.mjs` czekają. Po dodaniu kategorii do `ZDROWIE` i treści do `ZGODY-ZDROWIE.md` zapis otworzy się sam | Klaudiusz II, Dyrektor |
| Wgląd trenera w te pomiary | Nie istnieje. Wymaga nowego zakresu w Genesis | Klaudiusz II |

### Ograniczenia

- Oceny biegów FIT z odcinkami nie wchodzą do sygnału o ciężkich treningach.
- Czasy zawodów z poprzedniej aplikacji nie zasilają rekordów. Dawne rekordy widać obok, trzeba je potwierdzić wpisem.
- Obliczenia sprawdzono na danych wymyślonych. Porównania z prawdziwymi zawodnikami nie było.
