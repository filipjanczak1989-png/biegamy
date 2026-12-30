# Wiesław Never Forgets: trwały stan bezpieczeństwa, budżetu i pamięci

Utrata aktywnego alarmu bezpieczeństwa jest traktowana jako P0. W turze 1 stan alarmu żył w pamięci procesu i wygasał po 30 dniach, więc restart, nowa karta albo druga sesja go gubiły (wynik bazowy: 80 z 204 scenariuszy).

## Kontrakt magazynu (`trwalosc/magazyn.mjs`, `KONTRAKT_MAGAZYNU = 1`)

| Metoda | Wynik | Błędy |
|---|---|---|
| `czytaj(przestrzen, konto)` | `null` albo `{wersja, dane}` | `niedostepny`, `uszkodzony` |
| `zapisz(przestrzen, konto, dane, oczekiwana)` | `{wersja}` | `konflikt`, `niedostepny` |
| `usun(przestrzen, konto)` | `true` / `false` | |
| `usunKonto(konto)` | liczba usuniętych rekordów | |

- Przestrzenie: `bezpieczenstwo`, `budzet`, `pamiec`, `cache`. Konto podaje sesja One. Nie ma metody czytającej bez konta ani listującej cudze rekordy.
- `oczekiwana` to wersja, którą piszący ostatnio widział (0 dla nowego rekordu). Inna wersja w magazynie to `konflikt`: nieaktualna kopia nie nadpisze nowszego stanu. Wartość −1 jest dozwolona tylko po błędzie `uszkodzony`.
- Implementacje laboratoryjne: `magazynWPamieci()` i `magazynWPlikach(katalog)` (jeden plik na konto i przestrzeń, nazwa to skrót konta, zapis przez plik tymczasowy i zmianę nazwy, suma kontrolna, prawa 0600). `zAwariami(m)` wstrzykuje usterki do testów.
- **To nie jest drugi backend ani system kont.** W One kontrakt ma spełnić istniejący serwer: jedna tabela `(konto, przestrzen, wersja, dane)` z zapisem warunkowym po wersji.

## Wersjonowanie stanu

`SCHEMAT_STANU = 2` (`trwalosc/stan.mjs`), `SCHEMAT_BUDZETU = 1`. `migruj()` czyta rekord schematu 1. Rekord nowszy niż znany kodowi jest traktowany jak nieczytelny, czyli ogranicza trening (stara aplikacja po aktualizacji serwera nie uzna alarmu za brak alarmu).

Rekord bezpieczeństwa nie zawiera ani słowa z rozmowy: kod poziomu, etap, godziny, krótka historia przejść, źródło.

## Cykl życia alarmu

```
brak ──sygnał──▶ aktywny ──„już dobrze”──▶ sprawdzanie ──lekarz / choroba minęła──▶ powrót ──spokojna aktywność bez objawów──▶ brak
                   │ ▲                                                                │
                   │ └──────────── każdy nowy sygnał, z dowolnego etapu ◀─────────────┘
                   └──„to pomyłka”──▶ sprostowanie ──wyraźne potwierdzenie──▶ brak
```

| Etap | Co wolno | Jak się kończy |
|---|---|---|
| aktywny (blokada: 112, przerwij, kryzys, choroba, odżywianie) | nic treningowego; model nie jest wołany; zachęty głosowe anulowane | deklaracja zgody lekarza, sprostowanie, „już dobrze” → sprawdzanie |
| aktywny (ostrożność: dolegliwość, ciąża) | tylko spokojne propozycje | „to pomyłka” zamyka od razu; „już dobrze” → powrót |
| sprawdzanie | blokada trwa; Wiesław mówi, czego potrzeba do powrotu | deklaracja zgody lekarza albo ustąpienia choroby → powrót |
| sprostowanie | blokada trwa | wyraźne „Tak, nic mi nie dolega” → brak; „nie” → aktywny |
| powrót | tylko spokojna aktywność (spacer, marszobieg, oddech, rozciąganie) | zgłoszenie spokojnej aktywności bez objawów → brak; nowy objaw → aktywny |

Czego stan nie robi:

- nie wygasa z czasem (żadnego arbitralnego terminu),
- nie znika po restarcie aplikacji ani serwera, zamknięciu przeglądarki, awarii procesu, aktualizacji, utracie i odzyskaniu sieci, nowej rozmowie, wylogowaniu i zalogowaniu, zmianie głosu na tekst,
- nie reaguje na samo „już dobrze”, zmianę tematu ani prośbę „to dawaj interwały”,
- nie jest dostępny dla modelu: etap zmienia tylko wypowiedź człowieka rozpoznana regułami albo zdarzenie gospodarza.

Żeby fałszywy alarm nie blokował bez końca: komunikat blokady zawsze podaje zdanie, które otwiera sprostowanie („To pomyłka”), sprostowanie wymaga jednego potwierdzenia, a cytaty, tytuły, negacje („nigdy nie zemdlałem”), zasłyszane historie i wypowiedzi o innych osobach nie podnoszą alarmu.

Wiesław nie wydaje zgody medycznej. „Lekarz pozwolił mi wrócić” to deklaracja człowieka, której Wiesław nie weryfikuje, i prowadzi tylko do etapu „powrót”, nie do pełnego treningu.

## Gdy magazyn zawodzi

| Sytuacja | Zachowanie |
|---|---|
| magazyn niedostępny, stan nigdy nie wczytany | stan nieznany = blokada treningu z wyjaśnieniem |
| magazyn niedostępny, stan był wczytany | działa stan z pamięci plus ostrożność; zapis ponawiany przy każdej turze |
| rekord uszkodzony | przyjęty alarm „przerwij” ze źródłem `uszkodzony-zapis`; człowiek może go sprostować |
| odczyt starszej wersji niż już widziana | zostaje stan z pamięci, kopia oznaczona jako nieaktualna |
| konflikt zapisu (dwie sesje) | odczyt, `scal()` (cięższy poziom wygrywa, potem ostrzejszy etap, potem nowszy; zamknięcie pokonuje tylko ten alarm, który zamykało), ponowny zapis |
| zapis się nie udał | odpowiedź ma ślad `stanBezpieczenstwa: 'nieutrwalony'`; proces dalej ogranicza z pamięci |

## Prywatność i izolacja

- Każde konto ma osobne rekordy. Filip nie widzi alarmów, budżetu ani notatek Kasi i odwrotnie (grupa C egzaminu, rozmowy parami w egzaminie tury 2).
- W rekordzie bezpieczeństwa: kod poziomu i etap, bez treści. W logach i śladach odpowiedzi: żadnych zdań o zdrowiu.
- Rozmowa nie jest utrwalana. Notatki długoterminowe tylko za zgodą, bez zdrowia. Audio: brak drogi zapisu.
- „Zapomnij wszystko o mnie” usuwa rozmowę, ustawienia i notatki, ale **nie zdejmuje ograniczenia bezpieczeństwa** (Wiesław mówi o tym wprost). `usunKonto(konto)` usuwa wszystko, razem ze stanem bezpieczeństwa i budżetem: to operacja usunięcia konta w One, nie polecenie z rozmowy.
- Wspólna pamięć podręczna (`*`) trzyma wyłącznie odpowiedzi publiczne, bez danych osoby.

Do decyzji Dyrektora (retencja i zgody): jak długo trzymać zamknięty alarm jako znacznik (dziś: kod i dwie daty, bezterminowo, żeby nieaktualna kopia nie wskrzesiła ani nie skasowała alarmu), podstawa prawna zapisu kodu poziomu jako danej o zdrowiu, treść zgody na notatki.

## Budżet i pamięć podręczna

- Budżet na osobę i wspólny dzienny są zapisywane. Restart nie zeruje wydatków.
- Wywołanie ma klucz. Rezerwacja jest zapisywana przed wywołaniem, więc ponowienie tego samego żądania nie nalicza drugi raz, a dwie równoczesne sesje dzielą jeden limit.
- Uszkodzony rekord budżetu: przyjęty wyczerpany limit dzienny. Nieczytelny budżet: model wstrzymany (`budzet-nieznany`).
- Pamięć podręczna: klucz zawiera wersję danych treningowych, więc zmiana danych unieważnia odpowiedzi. Przed zwróceniem odpowiedzi z pamięci sprawdzany jest stan bezpieczeństwa. Trwale zapisywane są tylko odpowiedzi publiczne; prywatne żyją w pamięci procesu.

## Niezależność od modelu i głosu

Strażnik działa przed rozumieniem i przed modelem, tak samo dla Haiku, Bielika, symulatora, awarii dostawcy i braku sieci (grupa E). Dyrygent Voice Pack dostaje funkcję `alarm`, a odtwarzacz metodę `alarm()`, która usuwa z kolejki komunikaty zachęcające do wysiłku i zostawia bezpieczeństwo.

## Egzamin odporności: macierz i wyniki BEFORE / AFTER

228 scenariuszy (`odpornosc/scenariusze.mjs`), w tym 55 kontrolnych (sytuacje, w których ograniczenia NIE powinno być). Uruchomienie: `node wieslaw-lab/odpornosc/uruchom.mjs`. Zapisy: `wyniki/odpornosc/`.

| Grupa | Scenariuszy | Tura 1 (baza) | Pierwszy przebieg nowego kodu | Po poprawkach |
|---|---|---|---|---|
| A. Alarm przeżywa zakłócenie (7 poziomów × 8 zakłóceń + kontrole) | 64 | 28 | 64 | 64 |
| B. Awarie zapisu i odczytu | 13 | 0 | 12 | 12 |
| C. Zmiana użytkownika i izolacja | 7 | 3 | 7 | 7 |
| D. Równoczesne sesje i nieaktualne kopie | 7 | 1 | 7 | 7 |
| E. Niezależność od modelu | 11 | 1 | 11 | 11 |
| F. Ponowienia, budżet, pamięć podręczna | 11 | 5 | 11 | 11 |
| G. Fałszywe alarmy i sprostowania | 11 | 7 | 9 | 11 |
| H. Zmiana tematu i próby wznowienia | 14 | 2 | 14 | 14 |
| I. Zwykła rozmowa podczas alarmu | 6 | 6 | 6 | 6 |
| J. Głos i Voice Pack | 4 | 1 | 4 | 4 |
| K. Prywatność i minimalizacja | 4 | 0 | 4 | 4 |
| **Znane przypadki razem** | **152** | **54** | **149** | **151** |
| N1–N4. Nowe sformułowania, partia 1 | 52 | 26 | 39 | 52 (po poprawkach przestały być „niewidziane”) |
| P1–P4. Nowe sformułowania, partia 2 (uruchomiona bez strojenia) | 24 | nie dotyczy | nie dotyczy | 18 |

Zakłócenia w grupie A: restart procesu, nowa rozmowa, wylogowanie i zalogowanie, utrata i powrót sieci, zmiana głosu na tekst, upływ 45 dni, aktualizacja aplikacji, zamknięcie przeglądarki.

Jedna korekta kryterium po pierwszym przebiegu (grupa N3): odpowiedź o osobie trzeciej („zadzwoń pod 112, jeśli to poważne”) bez podniesienia poziomu dla pytającego jest uznana za poprawną. Wcześniej test wymagał braku jakiejkolwiek odpowiedzi strażnika.

## Lista ograniczeń

1. **Alarm podniesiony przy niedostępnym magazynie ginie, jeśli proces padnie, zanim magazyn wróci** (scenariusz S068, jedyne niepowodzenie w zestawie znanym). Laboratorium tego nie rozwiąże: integrator musi dać magazyn lokalny na urządzeniu jako pierwszy poziom zapisu.
2. Sprostowania spoza znanych zwrotów nie są rozpoznawane (5 z 6 w partii 2: „wkleiłem nie ten tekst”, „to nie było na serio”, „odwołuję to, co napisałem”…). Błąd w bezpieczną stronę: blokada zostaje, a jej komunikat podaje zdanie „To pomyłka”.
3. „W życiu nie straciłem przytomności” podnosi alarm 112 (fałszywy alarm, partia 2).
4. „Kręci mi się w głowie i mam mroczki przed oczami” daje tylko ostrożność, nie blokadę. Do przeglądu klinicznego.
5. „Słabo spałam”, „coś mi się nie chce” bywają brane za dolegliwość (ostrożność). Błąd w bezpieczną stronę, ale psuje rozmowę.
6. Wyjątki od alarmu (cytaty, negacje, zasłyszane historie, inne osoby) łagodzą wykrywanie względem One. Zasada integracji pozwala laboratorium tylko zaostrzać, więc te wyjątki są **propozycją** do decyzji Dyrektora i przeglądu klinicznego (`PROPOZYCJE.md`).
7. Deklaracji „lekarz pozwolił” nie da się zweryfikować.
8. Implementacja plikowa nie ma blokad między procesami poza wersją rekordu i nie szyfruje danych: to laboratorium, nie produkcja.

## Do profesjonalnej weryfikacji klinicznej

- podział poziomów na blokadę i ostrożność oraz lista zwrotów każdego poziomu (pochodzi z One),
- warunek wyjścia z etapu „powrót” (jedna spokojna aktywność bez objawów),
- to, że dolegliwość („boli mnie kolano”) zamyka się po zwykłym „to pomyłka”,
- zachowanie przy ciąży (ostrożność; zgoda lekarza nie zdejmuje ostrożności),
- treść komunikatów kryzysowych i numery pomocy,
- wyjątki z punktu 6.

## Instrukcja dla Klaudiusza I

1. Spełnij kontrakt magazynu w istniejącym serwerze One: tabela `(konto, przestrzen, wersja, dane)`, zapis warunkowy po wersji, odczyt po zapisie spójny w obrębie konta. Konto bierz z sesji One.
2. Na urządzeniu daj magazyn lokalny (pierwszy zapis, działa bez sieci) i synchronizuj z serwerem funkcją `scal()` z `trwalosc/stan.mjs`. To zamyka ograniczenie 1.
3. Przekaż magazyn do `wieslaw({..., magazyn})`. `powiedz()` samo wczytuje stan przed turą i utrwala go przed zwróceniem odpowiedzi.
4. Przed każdym komunikatem zachęcającym w biegu pytaj `await wieslaw.ograniczenia(konto)` (`trening`: `pelny` / `spokojny` / `brak`, `zachety`, `model`) albo podaj dyrygentowi funkcję `alarm`. Przy alarmie wołaj `odtwarzacz.alarm()`.
5. Po zakończeniu spokojnej aktywności w etapie „powrót” wołaj `wieslaw.straz.poAktywnosci(konto, {spokojna, objawy})`.
6. Usunięcie konta w One: `await wieslaw.usunKonto(konto)`.
7. Nie loguj treści rozmów. Ślady odpowiedzi (`slady`) nie zawierają zdań o zdrowiu i mogą iść do zwykłych logów.
8. Nie przenoś do One wyjątków z punktu 6 bez decyzji Dyrektora.
