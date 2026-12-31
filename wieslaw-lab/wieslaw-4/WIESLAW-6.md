# THE REAL WIESŁAW VI • SOMEONE YOU WANT TO TALK TO

Kontynuacja Wiesława V (`3279b02d19feefb3417751a7297e0fc08b872757`). Wszystko w `wieslaw-lab/`. Domyślny wariant: `dluga` (decyzja Dyrektora). Model: wyłącznie Haiku, w tej dostawie nieuruchamiany.

## Najpierw granica dowodów

| Sprawdzone tutaj | Nieznane, INCOMPLETE |
|---|---|
| co kod wysyła do modelu i czego nie wysyła | czy żywy Haiku rozmawia naturalnie |
| anulowanie, zgody, pamięć, ochrona, jeden przycisk | fizyczny mikrofon, głośnik, uśpienie prawdziwego laptopa |
| rozmiar żądań i szacunek kosztu z tekstów | rachunek dostawcy i pamięć podręczna |
| Chromium na Linuksie z atrapami | Chrome na Windows, głosy Adam i Paulina |

Każdy wynik niżej pochodzi z atrap i danych zmyślonych. **Żaden nie ocenia jakości odpowiedzi modelu.**

## Co się zmieniło

| Etap | Przed (V) | Teraz |
|---|---|---|
| I. Prywatność | STOP bez sieci przy drugiej karcie: model wołany, odpowiedź w historii (Astra III, 6/6). „Usuń całą pamięć” przy wstrzymanym czytniku: odpowiedź wracała i była czytana (2/2) | potwierdza wyłącznie karta, która zaczęła turę; usunięcie i zmiana zgody unieważniają starsze tury. Te same próby: 0 wywołań, 0 wpisów, 0 odczytów |
| II. Liczby | Sports Brain II | Sports Brain III `91455b15`: wiele lat, fakty i hipotezy osobno, poprawka zastępuje wynik; zgoda sprawdzana przed odczytem, po zmianie i przy budowie historii |
| III. Osobowość | „tempo ballady” albo „plan pracy” trafiały do kalkulatora lub planu | zwykła rozmowa idzie do rozmowy; pięć stylów; sprzeciw, żart, sukces, niechęć i „tylko bez kazań” są osobnymi sygnałami |
| IV. Pamięć | jedna wersja faktu, stara znikała | źródło, data, aktualność i zgoda przy każdym wpisie; dawne miejsce, praca, trener i cel zostają jako historia i idą do modelu tylko przy pytaniu o przeszłość |
| V. Rozmowa | kontrakt opisany w tekście | `kontrakt-alive-vi/`: kontrakt 6.0 z testem; powrót z uśpienia; osobny komunikat po wyjaśnieniu alarmu |
| VI. Koszt | to samo zdanie bywało w żądaniu dwa razy; każde pytanie o bieganie dołączało wszystkie działy One | bez powtórzeń; tylko dział, o który chodzi |

**Anulowanie a koszt.** Tura anulowana przed wywołaniem modelu nie kosztuje. Jeżeli wywołanie już wyszło, dostawca może je policzyć i księga to zapisuje; odpowiedź i tak przepada. Tego kosztu nie da się cofnąć i nigdzie tego nie obiecujemy.

## Wyniki

| Próba | Wynik |
|---|---|
| Testy modułu | 483/483 |
| Porównania na niezmienionym One 1.4.6 | 120/120 |
| Astra III VIII, 18 prób bez zmian, jej układ widoku | 18/18 |
| Astra III VIII, 18 prób z Alive VI `6c82db59` na tym rdzeniu | 18/18 |
| Jej bramka `9116ad77` z adaptacją, którą uznała za zasadną | HTTP 11/11, widok 27/27, mowa 12/12 |
| Jej ściślejszy tester offline | 2/2 i 2/2 |
| Skrypty Astry II (`real-vi` z `7dbd90f7`), paczka zbudowana z trzema zmianami opisanymi w kontrakcie | oba PASS |
| Próby w Chromium: głos, widok Alive III, widok III | 31/31, 23/23, 22/22 |
| Rozmowy: 6 osób, 6 tematów, 360 wypowiedzi | 341 zgodnie z założoną drogą, 19 odstępstw |
| Dwa lata relacji, warianty `dluga` i `zwiezla` | wszystkie próby zaliczone |

Rozmowy: pierwszy przebieg miał 146 odstępstw i jest zachowany (`wyniki/rozmowy-6/pierwszy-przebieg-b2d68010.jsonl`). Założoną drogę pisałem sam i na tych samych zdaniach poprawiałem kod, więc wynik 341/360 pokazuje usunięte błędy, a nie skuteczność na nowych zdaniach. Pozostałe odstępstwa to trzy zdania zatrzymywane przez ochronę lub regułę cudzych danych (niżej) oraz ich skutki.

Surowe zapisy: `wyniki/astra3-vii/`, `wyniki/astra3-viii/`, `wyniki/rozmowy-6/`, `wyniki/ekonomia-6/`, `wyniki/idiomy-6/`.

Testy i próby Astry III wykonano na kodzie z `f011bf0a0d2728f1807e6cbf3259a698433ebf0f`; późniejsze zapisy zmieniają tylko dokumenty, wyniki i skład paczki. Z rozpakowanej paczki przeszło 234/234 testów oraz te same trzy próby w Chromium.

## Koszt

Rozmowa trzymiesięczna, 162 wywołania, bez pamięci podręcznej, ta sama metoda co w V. Ceny Haiku 0,10 i 0,50 USD za milion tokenów.

| Wariant | V, znaki | VI, znaki | VI, USD | Zmiana | Sondy pamięci |
|---|---|---|---|---|---|
| **`dluga` (domyślny)** | 1 143 335 | 1 114 060 | 0,0555 | −2,6% | 29/30 |
| `zwiezla` | 708 774 | 717 250 | 0,0375 | +1,2% | 29/30 |

- Oszczędność w `dluga` jest mała, bo około 70% wejścia to instrukcja charakteru, a jej miałem nie ruszać. `zwiezla` lekko urosła: wspomnienia niosą teraz datę i aktualność.
- Katalog narzędzi: zero tokenów, model nie dostaje żadnych definicji. Obliczenia są lokalne.
- Prawdziwą rezerwą jest pamięć podręczna dostawcy: prognoza dla `dluga` to 0,0237 USD zamiast 0,0555, bez zmiany ani jednego słowa charakteru. Uruchamia ją `Haiku.ps1 -Cache`. **Niepotwierdzone na żywo.**
- Sesja godzinna `dluga`: 0,032 USD bez pamięci podręcznej, przy jednej wymianie co 40 s.

## Do decyzji integratora: zwykłe zdania włączają alarm

Reguł ochrony nie zmieniałem. W 24 zwrotach potocznych bez zagrożenia alarm zdrowotny włączyło **14, tak samo w laboratorium i w nominowanym One 1.4.6** (`wyniki/idiomy-6/idiomy.json`). Zdania dobrałem jako trudne, więc to nie jest odsetek z normalnej rozmowy.

Najważniejsze: **„Źle mnie zrozumiałeś.”** otwiera sprawę zdrowotną i ukrywa plan. To zdanie padnie przy pierwszej pomyłce Wiesława. Inne: „Wszystko leci mi z rąk.”, „Mam to w nosie.”, „Mam głowę pełną pomysłów.”, „Szef siedzi mi na głowie.”. W ćwiczeniach także „Córka narysowała mnie z trzema rękami.” i „Autobus uciekł mi sprzed nosa.”. Osobno: „Babcia zrobiła start w nowym mieszkaniu…” uruchamia regułę cudzych danych.

Zalecenie: zacząć od „źle mnie/cię/to zrozumieć”, z nowym bankiem zdań. Zestaw G pokazał jednocześnie 51 przeoczonych zagrożeń na 135, więc luzowanie bez pomiaru czułości byłoby błędem.

## Instrukcje

### Astra II
`kontrakt-alive-vi/README.md`: cztery zmiany przy przejściu na rdzeń VI i tabela zachowań.

### Astra III
Zamknięte do niezależnego potwierdzenia: P0-1 (STOP bez sieci przy kilku kartach) i P0-2 („usuń całą pamięć” w trakcie czytnika). Polecenia z `viii/README.md` bez zmian, SHA tej dostawy zamiast `3279b02d`. Przydatna byłaby próba, której nie zrobiłem: prawdziwe uśpienie systemu w trakcie tury.

### Astra Lokalna (Windows)
1. Rozpakować paczkę, uruchomić `Start-Wieslaw.cmd` (symulator, 0 USD) albo `Start-Glos.cmd` (tryby głosu, test lektora). Kroki próby sprzętowej: `GLOS.md`. Dodatkowo uśpić laptop na dwie minuty w trakcie rozmowy: po powrocie ma być „Rozmowa wstrzymana”, mikrofon zamknięty.
2. **Ślepy odbiór `dluga` i `zwiezla`, płatny, dopiero po zgodzie Dyrektora.** W katalogu `wieslaw-lab\slepy-odbior`:

```
.\Slepy-Haiku.ps1 -DpapiFile C:\sciezka\klucz.dpapi -Wyniki C:\wyniki\slepy-1
```

   Dziesięć zmyślonych rozmów, 46 wywołań w próbie na sucho, limit 0,10 USD i 100 wywołań. Szacunek: około 0,01 USD. Powstają `arkusz.md` (strony L i P w losowej kolejności), `oceny.csv`, `klucz.json` i `pomiar.json`. Sędzia wypełnia oceny **przed** otwarciem klucza, potem:

```
node policz.mjs C:\wyniki\slepy-1
```

   Czternaście punktów to mało. Wynik wskaże wyraźną różnicę, małej nie rozstrzygnie; lepiej, żeby oceniały dwie osoby.

### Klaudiusz I
Nic do włączenia bez decyzji. Do rozstrzygnięcia: fałszywe alarmy wyżej i tekst One po zamknięciu alarmu, który mówi o powrocie do planu (laboratorium podaje obok `komunikatOchrony`, One nietknięte).

### Cloud II: SB3-01
`pakietDlaModelu(wynik)` dla `na_kilometr`, `na_stadionie` i `co_gdyby`, liczonych od wyniku z dziennika, oznacza zakres `pytanie` zamiast `sport`. Bez zgody sportowej liczba z dziennika mogłaby przejść. Zamknięte w `sports-brain/most3.mjs`; wasz plik jest nietknięty. Nowszego Sports Brain IV (`af30d3d2`) nie integrowałem, zlecenie wskazuje `91455b15`.

## Ograniczenia

1. Sygnały ironii, żartu, sprzeciwu i tematu są słownikowe. Nowe sformułowania mogą im umknąć; wtedy zostaje instrukcja i model.
2. „Do sprawdzenia” po 365 dniach i 730 dni dla dawnych faktów to moje założenia, do decyzji Dyrektora.
3. Widok w paczce to Alive III. Alive VI buduje Astra II.
4. Zestaw pytań do ślepego odbioru jest jawny, więc nie nadaje się na egzamin końcowy.
