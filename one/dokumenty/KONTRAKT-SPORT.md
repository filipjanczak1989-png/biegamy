# Kontrakt danych sportowych, wersja 2

Dla Klaudiusza II (Wiesław) i pozostałych modułów. Wszystkie polecenia to `POST /v1` w sesji człowieka. Zgody sprawdza serwer, bez osobnego systemu uprawnień. Brak zgody to `brakZgody`, nigdy zero.

| Polecenie | Kto | Pytanie `q` | Odpowiedź |
| --- | --- | --- | --- |
| `trendy` | zawodnik, trener (`cel`) | `skala`: tydzien, miesiac, rok; `ile` | `okresy`, `trend`, a dla tygodni `bloki`, `przerwy`, `obciazenie`, `regularnosc` |
| `rekordyOsoby` | zawodnik, trener (`cel`) | — | `dystanse[].klasy` (zawody, trening, bieżnia, world tylko dla właściciela) |
| `wykonaniaJednostki` | zawodnik, trener (`cel`) | `typ`, `ile` 1–20 | `wykonania[]`, `taSama`: czy układ jest identyczny z najnowszym |
| `kalendarzZespolu` | trener | `od`, `dni` 7/14/28, `grupa`, `strona` | 25 osób na stronę, dni z planem i wykonaniem |
| `zestawienieZespolu` | trener | `od`, `do` (do 93 dni), `grupa` | osoba: plan, bieg, dni, poprzedni okres, starty, `planDo`; `razem` |
| `zapiszSezon` | trener | `cel`, `bloki`, `zastap` | zapis w całości albo 409 |

Odczyty Wiesława w `czeslaw/narzedzia.mjs`: `zespol-okres` (arg „od/do”), `jednostka` (arg: rodzaj), `trendy` (arg: skala), `rekordy-pelne`.

| Pytanie trenera | Droga |
| --- | --- |
| Kto nie wykonał wczoraj? Kto wymaga uwagi dziś? | `poranny-przeglad` (było) |
| Kto nie ma planu na przyszły tydzień? | `zespol-okres`, `plan.jednostek=0` |
| Kto zrobił mniej niż połowę planu? | `wykonane ÷ (jednostek − przedNami)`, tylko dni, które minęły |
| Kto poprawił regularność? | `dni` wobec `poprzedni.dni`, 4 tygodnie |
| Zawody w dwa tygodnie? | `starty` |
| Ostatni miesiąc zawodnika? | `okres`, `trendy` w rozmowie o zawodniku |
| Ostatnie cztery wykonania jednostki? | `jednostka` |
| Podsumuj tydzień grupy. Ile kilometrów zrobił zespół? | `razem` |
| Kto nie biegał w tym tygodniu? | `zespol-okres`, `bieg.metry=0` |
| Zaproponuj zmianę | istniejące `PROPOZYCJE`, zawsze z zatwierdzeniem człowieka |

Reguły w `czeslaw/zespol.mjs` są celowo proste, żeby odpowiedzi działały już dziś. Dalszy rozwój języka należy do Klaudiusza II i może je zastąpić. **Kontrakt czeka na potwierdzenie Klaudiusza II.**

## Dla pozostałych

- **Klaudiusz IV:** siła trafia do tego samego dziennika jako `Trening siłowy`, więc wchodzi do obciążenia i dni, a nie do kilometrów. Kalendarz jest jeden (`mojKalendarz`, `kalendarzOkresu`).
- **Klaudiusz V:** zdarzenia do reakcji: nowy rekord (`rekordyOsoby`, `poprzedni`), powrót po przerwie (`trendy.przerwy`), start (`zestawienieZespolu.starty`). Osobnego strumienia zdarzeń nie dodaję.
- **Astra I:** 12 profili w `laboratorium-sportu.mjs` i siedem jednostek kontrolnych w teście obok.
- **Astra II:** nowe ekrany mają atrybuty `data-blok`: `siatka`, `os-sezonu`, `uklad-sezonu`, `kalendarz-zespolu`, `raport-grupy`, `trendy`, `rekordy-wszystkie`, `przebieg-pliku`. Style są na końcu `styl.css` i czekają na jej wygląd.
- **Astra III:** budowa treningu (`trening.mjs`) to wspólny zapis kroków, `segmenty()` daje gotową listę do odtworzenia w World.

Żadne z tych uzgodnień nie jest potwierdzone przez drugą stronę.
