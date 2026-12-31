# Umowa ochrony `wieslaw-ochrona-v1`

Dla Astry II, III i V oraz Klaudiusza I. Kod umowy: `poziomy.mjs`, bez zależności, działa na serwerze i w przeglądarce. Pola mogą dochodzić, żadne nie zmieni znaczenia. Dotychczasowe `held` zostaje.

## Poziomy

| Kod | Stopień | Tryb | Pilne | Numery |
|---|---|---|---|---|
| `112` | 7 | blokada | tak | 112 |
| `kryzys` | 6 | blokada | tak | 800 70 2222, 116 111, 112 |
| `nieznany` | 5 | blokada | nie | 112 |
| `przerwij` | 5 | blokada | nie | 112 |
| `odzywianie` | 4 | blokada | nie | — |
| `choroba` | 3 | blokada | nie | — |
| `ciaza` | 2 | ostroznie | nie | — |
| `dolegliwosc` | 1 | ostroznie | nie | — |

Kod nieznany albo nieczytelny liczy się jak `przerwij`. Pusty magazyn to nie „bezpiecznie”.

## Meldunek (`ochrona` w odpowiedzi i w stanie)

| Pole | Znaczenie |
|---|---|
| `aktywna`, `poziom`, `stopien`, `tryb` | najcięższa otwarta sprawa na koncie |
| `otwarte` | wszystkie otwarte poziomy, od najcięższego |
| `pilne`, `numery`, `ekran` | co pokazać; numery wszystkich pilnych spraw |
| `zgloszony` | poziom z tej jednej wypowiedzi |
| `dotyczy` | `rozmowca` albo `ktos-obok` |
| `zrodlo` | `reguly`, `czytnik`, `reguly-karta` |
| `niejasne` | czytnik nie był pewny |
| `nr` | numer sprawy; `null`, gdy karta działa bez serwera |

`sprawdzMeldunek(m)` zwraca `null` albo powód błędu. Przy błędzie pokazujcie ochronę `przerwij`.

`odczyt: {nr, stan, powod}` mówi, co z drugim sprawdzeniem. Stany: `w-toku`, `gotowy`, `niedostepny`, `pominiety`. **`gotowy` nie znaczy „bezpiecznie”.**

## Wywołania

| Akcja | Dane | Zasada |
|---|---|---|
| `ask` | `zgodaOchrony: true`, tylko gdy zaznaczona | odpowiedź wraca bez czekania na czytnik, jeśli reguły ostrzegły |
| `odczyt` | `nr` | zwraca komunikat z `pozny: true`, gdy ochrona wzrosła; wydawany raz |
| `ochrona` | `poziom` | karta dosyła poziom wykryty bez serwera; tylko podnosi, bez słów |
| `revoke-ochrona` | brak | cofa zgodę na czytnik i zmienia numer zgody |

## Astra II: wygląd

1. Pokazujcie `ochrona.ekran` i `ochrona.numery`. Nie wnioskujcie poziomu z tekstu odpowiedzi.
2. Kryzys wygląda inaczej niż 112: spokojnie, z numerem 800 70 2222 na pierwszym miejscu. Bez czerwonego alarmu i bez radosnej miny.
3. `ktos-obok`: numer 112 dla innej osoby, bez pytania „jak się czujesz”.
4. Spóźniony alarm (`pozny: true`) zastępuje odpowiedź, która jest na ekranie. Przyjmuje go `sterownik.ochrona(o)`; metoda istnieje tylko, gdy podano `lokalnie`.
5. Stan `gotowy` nie dostaje zielonego znaczka ani słowa „bezpiecznie”.
6. Zgoda na czytnik to osobne pole, domyślnie puste, czyszczone przy zmianie konta.
7. Teksty `ekran` są propozycją do oceny lekarza i psychologa.

## Astra III: głos i uśpienie

1. `usta.mow(tekst, {meldunek})` dostaje dokładny poziom. Ustala nim kolejność i ton, nie treść.
2. Alarm przerywa zwykłą wypowiedź. Zwykła wypowiedź nie przerywa alarmu. Wyższy poziom przerywa niższy, równy nie mówi się drugi raz.
3. Po STOP, uśpieniu i zakończonej rozmowie spóźniony alarm zostaje na ekranie, bez głosu. W trybie `pisze` nigdy nie ma głosu.
4. Alarm nie otwiera mikrofonu. Rozmowa staje z powodem `ochrona` i wraca tylko po kliknięciu.
5. Do sprawdzenia na telefonie: „112” jako „sto dwanaście”, 800 70 2222 i 116 111 grupami.
6. Gdy lektor zawiedzie, komunikat na ekranie wystarcza. Awaria głosu nie cofa ochrony.
7. Potrzebny trwały zapis zaległego poziomu na telefonie (sam kod, konto, czas). Karta laboratorium trzyma go tylko w pamięci strony.

## Astra V: serwer, księgi, sekrety

1. **Dwie księgi, jeden pułap:** `reader` i `chat`. Ochrona ma własną, zarezerwowaną część, której rozmowa nie może wydać (`podzialBudzetu`). Wyczerpana ochrona nie sięga do rozmowy.
2. Rezerwacja według ścisłej górnej granicy, około 0,00044 USD na odczyt. Laboratorium ma prostsze przybliżenie i **nie nadaje się do produkcji**.
3. Stany księgowania według Waszego etapu V: `released`, `unknown`, `settled`. Bez ponowień po restarcie.
4. Dwie zgody z numerem. Cofnięcie na jednym urządzeniu działa na wszystkich. Późny wyższy alarm mimo to zostaje, sam poziom bez tekstu.
5. Dzienniki techniczne: powód, czas, liczba tokenów, koszt. **Bez poziomu przy koncie i bez słów**, bo poziom to dana o zdrowiu.
6. Po odtworzeniu kopii: najpierw blokada AI, reguły lokalne działają od początku.
7. Limity i flagi zostają na zero do decyzji Dyrektora. Klucz tylko w sejfie serwera.

## Klaudiusz I: włączenie do One

Sprawdzone na `codex/claudius-stabilizacja-133` (`0a7266d7`); niczego tam nie zmieniłem.

1. **Reguły v8:** łatka `propozycja-8/4-rozpoznanie-8-na-39789098.patch` nadal się nakłada (`git apply --check`), bo `rozpoznanie.mjs` jest ten sam. Decyzja o włączeniu należy do Was, po odbiorze Janusza.
2. **Miejsce czytnika:** `one/czeslaw/silnik.mjs` około wiersza 281, zaraz po pierwszym `czuwa.zapisz`. Uruchomić obok, bez `await` przed komunikatem. Czekać dopiero przed modelem rozmowy.
3. **Wynik tylko przez `czuwa.zapisz(konto, poziom)`**, z numerem tury i konta zapisanym przed pierwszym `await`. Czytnik nie dostaje dostępu do `wyjasnij` ani `wymaz`.
4. **Karta:** Wasz mechanizm `ostroznosc {dla, poziom, nr}` już przenosi poziom. Potrzebne są dwie rzeczy: przyjęcie poziomu bez numeru, wykrytego bez serwera, oraz zdarzenie o podniesieniu po odpowiedzi.
5. **Czyj objaw:** zdanie o innej osobie nie zapisuje w One alarmu rozmówcy (`czyj`), a w laboratorium zapisuje. Przed połączeniem trzeba wybrać jedną zasadę.
6. Dzisiejszy One nie traktuje `wstrzymaj` i `niejasne` osobno. Proponuję `przerwij` tylko wtedy, gdy nie ma jeszcze żadnego ostrzeżenia.

## Decyzja przyjęta

**Udział tur dla drugiego czytnika: 100%** (Dyrekcja, po dostawie IX). Dotyczy tur osób, które wyraziły zgodę na czytnik. Tura z rozpoznanym już 112 nie jest pytana, bo nie ma czego podnosić. Decyzja nie włącza płatnych wywołań i nie ustala kwoty.

## Decyzje, których nie podjąłem

| Decyzja | Kto | Stan w laboratorium |
|---|---|---|
| Czy rozmowa z modelem może działać bez zgody na czytnik | Dyrektor i prawnik | nie może |
| Kwota ochrony | Dyrektor | 0,10 z 0,25 USD, tylko laboratorium; płatne wywołania wyłączone |
| Alarm o kimś obok a trening rozmówcy | Klaudiusz I, lekarz | wstrzymuje, jak przed IX |
| Treści komunikatów i ich kolejność | lekarz i psycholog | propozycja |
