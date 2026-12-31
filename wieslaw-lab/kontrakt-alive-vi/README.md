# Kontrakt rozmowy 6.0 dla Alive VI (Astra II)

Wersja maszynowa: `kontrakt.json`. Test `kontrakt.test.mjs` (12 prób) sprawdza ją na prawdziwych modułach: gdy kod odejdzie od kontraktu, test pada. W wersji 6.x pola mogą dochodzić, żadne nie znika i nie zmienia znaczenia.

**Podział.** Widok pokazuje stan i przekazuje kliknięcia. Kolejność rozmowy, mikrofon, unieważnianie tur i ochronę prowadzą `one-button/sterownik.mjs`, `one-button/lacze.mjs` i `lets-talk/`. Drugi sterownik po stronie widoku nie jest potrzebny.

## Co zmienić, żeby przejść z rdzenia V na VI

1. `versions.mjs`: przypiąć SHA tej dostawy.
2. `server.mjs`: zamiast `portySportsBrain2` z `sports-brain/most2.mjs` użyć `portySportsBrain3` z `sports-brain/most3.mjs`. **W spakowanej wersji to konieczne**: serwer VI nie importuje już `most2.mjs`, więc `build.mjs` go nie skopiuje. Źródło liczb nazywa się teraz „Sports Brain III Cloud II”.
3. `build.mjs`: do listy kopiowanych plików dodać `sports-brain-3/MANIFEST.json`.

   Trzy zmiany wykonałem na kopii `real-vi` z `7dbd90f7`, zbudowałem paczkę i uruchomiłem z niej `scenarios.py` oraz `memory_test.py`: oba PASS (`wyniki/astra3-viii/alive-vi-paczka/`).
4. Po wyjaśnieniu alarmu pokazywać i czytać **`komunikatOchrony`**, nie `tresc`. `tresc` jest tekstem One i mówi o powrocie do planu. `stanWyjasnienia` odróżnia: `wyjasnione`, `zostala-inna-sprawa`, `nie-zamknieto`. `wznawiaTrening` zawsze ma wartość `false`.

## Zachowanie, które widok ma pokazać

| Sytuacja | Co robi rdzeń | Co robi widok |
|---|---|---|
| Główny przycisk | `kliknij()` zaczyna, wznawia albo kończy, zależnie od stanu | jeden przycisk, opisy w `przycisk.opisy` |
| STOP treningu | `stop()`, działa w każdym stanie i bez sieci | osobny, zawsze widoczny; brak sieci to „bez potwierdzenia”, nie „zatrzymano” |
| Pytanie wpisane | tryby `pisze-glos` i `rozmowa` czytają odpowiedź; mikrofon się nie otwiera | `mowienie: true` przy stanie `gotowy` też znaczy, że lektor mówi |
| Przerwanie | `przerwij()` ucisza i słucha dalej; w trybach pisanych tylko ucisza | przycisk tylko przy `przetwarzam`, `odpowiadam` albo `mowienie` |
| Pauza w zdaniu | urwane „i…”, „bo…” dostaje dłuższą pauzę | nic |
| Cisza | po czasie stan `wstrzymana`, powód `bezczynnosc`; mikrofon zamknięty | „Wróć do rozmowy”; nigdy sam nie wznawia |
| Uśpienie | przerwa zegara ponad 90 s to `wstrzymana`, powód `uspienie`; spóźniona odpowiedź przepada | przy `freeze` i `pagehide` wywołać `uniewaznij('uspienie')` |
| Zmiana konta | tura, mowa i mikrofon poprzedniego konta kończą się, powód `zmiana-konta` | wyczyścić ekran poprzedniej osoby |
| Brak sieci | powód `polaczenie`; tura nie wraca po odzyskaniu sieci | zostawić tekst w polu, zablokować wysyłanie |
| Odpowiedź ze `stale: true` | odpowiedź przepadła | nic nie pokazać i nic nie przeczytać |

**Obecność.** Każda karta potwierdza tylko własne tury (`x-karta`, `x-tura`). Widok nie może wysyłać potwierdzeń za inną kartę ani wyłączać `obecnosc.mjs`. `lacze` zgłasza przez `naLacze`: zaległy STOP, potwierdzony STOP, cofniętą zgodę.

**Pamięć.** `/memory` podaje przy wpisie `zrodlo`, `od`, `zmiana`, `aktualnosc`, `nieaktualneOd` i `zgoda`. Dla „do sprawdzenia” warto pokazać przycisk „To nadal prawda” (akcja `confirm`). Wpis „nieaktualne” to historia, nie błąd. Styl rozmowy: akcja `style`, wartości `zwykly`, `kumpel`, `konkret`, `sluchacz`, `trener`; styl nie zmienia ochrony.

Nieznany powód wstrzymania widok pokazuje jako „Rozmowa wstrzymana”.
