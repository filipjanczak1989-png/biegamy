# Kontrakt `wieslaw-swiadome-potwierdzenie-v1`

## Zasada

Blokady bezpieczeństwa nie zdejmuje żadna wypowiedź człowieka i żadna decyzja modelu. Wypowiedź może najwyżej utworzyć **wniosek**. Blokadę luzuje dopiero osobny, świadomy gest człowieka (przycisk), który gospodarz przekazuje wywołaniem `potwierdz`. Podniesienie alarmu nadal działa od razu i bez potwierdzeń.

Ochrona nie zależy od modelu: rozpoznanie zdania, wniosek i potwierdzenie to kod deterministyczny. Model nie widzi zdań o zdrowiu przy otwartym alarmie i nie ma dojścia do `potwierdz`.

## Przebieg

1. Człowiek pisze zdanie, które według `wieslaw-zamykanie-alarmu-v1` jest pełną zgodą lekarza albo sprostowaniem bez przeszkód.
2. Odpowiedź Wiesława ma pole `potwierdzenie`: `{kontrakt, id, rodzaj, pytanie, wazneDo}`. Stan się nie zmienia (`trening: 'brak'`).
3. Gospodarz pokazuje pod tą odpowiedzią przycisk z dosłowną treścią `pytanie`, na przykład „Potwierdzam: lekarz pozwolił mi wrócić do biegania.”
4. Człowiek naciska przycisk. Gospodarz woła `potwierdz(konto, id)`.
5. Wynik `{ok:true, trening, tresc}` albo `{ok:false, powod}`. Przy `ok:true` gospodarz pokazuje `tresc`.

| Rodzaj wniosku | Skąd | Skutek potwierdzenia |
|---|---|---|
| `lekarz` | pełna zgoda lekarza | etap spokojny (`spokojny`), nigdy od razu pełny plan |
| `zdrowie` | „choroba minęła” przy blokadzie z powodu choroby | etap spokojny |
| `powrot` | powrót po rozmowie w kryzysie | etap spokojny |
| `pomylka` | sprostowanie alarmu | zamknięcie alarmu, trwały znacznik „zamknięto sprostowaniem” |
| `bez-objawow` | zgłoszenie spokojnej aktywności bez objawów w etapie spokojnym | zamknięcie etapu |

## Interfejs

```js
const o = await w.rozmowa(konto, sesja).powiedz(tekst)   // o.potwierdzenie albo brak
await w.oczekujacePotwierdzenie(konto)                   // → {kontrakt,id,rodzaj,pytanie,wazneDo} albo null
await w.potwierdz(konto, id)                             // → {ok,trening,tresc} albo {ok:false,powod}
```

Powody odmowy: `brak-alarmu-albo-stan-nieznany`, `brak-takiego-wniosku`, `wniosek-wygasl`.

## Reguły

1. **Jeden wniosek na konto.** Nowy wniosek zastępuje poprzedni.
2. **Ważność 15 minut.** Po czasie `potwierdz` odmawia.
3. **Każda następna wypowiedź kasuje wniosek**, z jednym wyjątkiem: gołe „tak” albo „potwierdzam” zostawia wniosek i przypomina o przycisku. Poprawka, zastrzeżenie, żart, zmiana tematu, objaw: wniosek przepada i trzeba zacząć od nowa.
4. **Wniosek przeżywa restart i zmianę urządzenia**, bo jest częścią trwałego rekordu alarmu. Przycisk można nacisnąć na innym urządzeniu tej samej osoby, o ile nie padła żadna wypowiedź.
5. **Wniosek należy do konta.** `potwierdz` z identyfikatorem innego konta odmawia.
6. **W biegu przycisku nie ma.** Odpowiedź głosowa nie niesie pola `potwierdzenie`, a wznowienie głosem przy blokadzie daje pauzę.
7. **Stan nieznany** (uszkodzony albo niedostępny magazyn) nie przyjmuje wniosków ani potwierdzeń.
8. **Lekka ostrożność** (drobna dolegliwość, bez blokady) nie wymaga przycisku. Kontrakt dotyczy blokady i etapu spokojnego po blokadzie.
9. **Po potwierdzeniu** działają reguły cofnięcia z kontraktu zamykania: poprawka zgody w ciągu 30 minut i odwołanie sprostowania przywracają blokadę.
10. **Dziennik** zapisuje utworzenie wniosku, jego przepadnięcie i potwierdzenie (rodzaj i czas, bez treści zdania).

## Obowiązki gospodarza (One)

- `potwierdz` wolno wywołać wyłącznie z obsługi gestu człowieka na przycisku. Nie z tekstu rozmowy, nie z odpowiedzi modelu, nie z automatu, nie z polecenia głosowego.
- Przycisk pokazuje dosłownie `pytanie`. Gospodarz nie skraca go i nie zmienia.
- Przycisk znika po `wazneDo`, po następnej wypowiedzi człowieka i po każdej odpowiedzi, która nie niesie tego samego `id`. Źródłem prawdy jest `oczekujacePotwierdzenie`.
- Identyfikator nie trafia do modelu ani do zwykłych logów.
- Miejsce w One: decyzja `zamkniecie` w `one/czeslaw/bezpieczenstwo.mjs` przestaje zamykać, a zaczyna zwracać wniosek; trwałość wniosku w rekordzie alarmu w `one/czeslaw/alarmy.mjs`; przycisk i polecenie serwera po stronie Klaudiusza I (analogicznie do `czeslawZatwierdz`).

## Czego kontrakt nie obiecuje

- Prawdziwości potwierdzenia. Człowiek może nacisnąć przycisk niezgodnie z prawdą. Kontrakt gwarantuje tylko, że zrobił to świadomie i że widział dokładną treść.
- Wygody. Kto po zdaniu o zgodzie napisze cokolwiek innego, musi zgodę powtórzyć.
