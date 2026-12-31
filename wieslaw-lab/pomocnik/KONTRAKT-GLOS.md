# Kontrakt głosu dla Astry II

`wieslaw-glos-v1` • plik `pomocnik/glos.mjs`, działa w przeglądarce

## Podłączenie

```js
const usta = ustaZeStanem(ustaChrome(window), stan => twarz.mowa(stan))
const rozmowa = rozmowaGlosowa({ucho, usta, pytaj, stopTreningu, ustawienia: {tryb: 'pisze'}})
```

Sterownik jest jeden: `one-button/sterownik.mjs`. Astra III ma własny element `one-glos` w One; na jednym ekranie może działać tylko jeden z nich.

## Trzy warianty

| Wariant | `tryb` | Mikrofon | Lektor | STOP rozmowy |
|---|---|---|---|---|
| Piszę i czytam | `pisze` | nigdy | nie | przerywa czekanie na odpowiedź |
| Piszę i słucham | `pisze-glos` | nigdy | tak | dodatkowo ucina lektora |
| Mówię i słucham | `rozmowa` | po kliknięciu | tak | dodatkowo zamyka mikrofon |

STOP treningu to osobny przycisk One. Żaden STOP rozmowy go nie zastępuje.

## Stan mowy do ruchu ust

`{wersja: 1, nr, faza, ruchUst, granice, slowo, kod}`

| `faza` | `ruchUst` | Kiedy |
|---|---|---|
| `przygotowanie` | nie | odczyt zlecony, dźwięku jeszcze nie ma |
| `mowi` | **tak** | dźwięk naprawdę leci |
| `pauza` | nie | lektor wstrzymany |
| `koniec`, `przerwano`, `blad` | nie | odczyt zamknięty |

- **Usta ruszają się tylko przy `ruchUst: true`.** Nie z długości tekstu ani z chwili otrzymania odpowiedzi.
- `slowo: {zdanie, od, dlugosc}` przychodzi, gdy głos podaje granice słów.
- `granice: "brak"` na końcu oznacza głos bez granic. Wolno wtedy animować rytm orientacyjnie, ale nadal tylko przy `ruchUst`.
- Zdarzenia spóźnione i z poprzedniego odczytu nie zmieniają stanu. `nr` rośnie z każdym odczytem.

`znakiOdpowiedzi(odpowiedz)` daje gotowe znaczniki dla twarzy: `cisza`, `ochrona`, `poprawka`, `pamiec`, `ironia`, `powaga`, `zart`. Widok nie powinien interpretować tekstu.

## Co robi sterownik, a co widok

| Sytuacja | Zachowanie | Kto |
|---|---|---|
| Uśpienie, przerwa ponad 90 s, hibernacja | rozmowa wstrzymana, lektor milknie, stara odpowiedź przepada; wykrywa to dwoma zegarami, bez zdarzenia `freeze` | sterownik |
| Powrót po uśpieniu | nic nie rusza samo, potrzebne kliknięcie | sterownik |
| Brak lektora | odpowiedź zostaje na ekranie, stan `blad` / `brak-glosu` | sterownik |
| Utrata mikrofonu albo uprawnień | wstrzymanie z powodem | sterownik |
| **Odłączenie słuchawek** | lektor milknie, mikrofon się zamyka; widok raz woła `pilnujUrzadzen(navigator.mediaDevices, rozmowa)` | `glos.mjs` |
| Wyłączenie Wiesława, cofnięcie zgody, zmiana osoby | wołaj `rozmowa.uniewaznij()` | **widok** |
| Zamknięcie widoku | zakończ sesję; nowy widok zaczyna od ciszy | **widok** |

Bez wywołania `pilnujUrzadzen` lektor po odłączeniu słuchawek może przejść na głośnik. Prawdziwych słuchawek nie sprawdzałem.

## Lokalny polski głos

`ustaLokalne({silnik, odtwarzacz, zapas})` wchodzi w miejsce `ustaChrome`. `silnik`: `{nazwa, gotowy(), syntezuj(zdanie, {glos, sygnal}) → {dzwiek, granice?}}`.

- `silnikNaKomputerze({adres})` łączy się tylko z tym samym komputerem. Każdy inny adres odrzuca.
- Serwer syntezy ma wystawić `GET /stan` → `{gotowy: true, jezyk: "pl"}` i `POST /mow` `{tekst, glos}` → `{dzwiek, granice: [{ms, od, dlugosc}]}`.
- Zapas przejmuje czytanie tylko przed pierwszym dźwiękiem. W połowie odpowiedzi głos się nie zmienia.

Silnika nie wybrałem i nie instalowałem. Adapter sprawdzony na atrapie.
