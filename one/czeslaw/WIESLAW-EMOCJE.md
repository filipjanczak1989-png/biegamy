# Wiesław: kontrakt emocji (dla Klaudiusza V)

Silnik mówi warstwie animacji, w jakim stanie jest postać przy tej odpowiedzi. Animacja nie interpretuje tekstu.
Kod: `emocja()` w `czeslaw/wieslaw.mjs`, wyjście w `prezentacja.emocja`. To propozycja kontraktu do uzgodnienia: nie mam
bezpośredniego kanału do Klaudiusza V, więc pola i listy są wzięte z polecenia Dyrektora i czekają na jego uwagi.

## Skąd wziąć

Polecenie `czeslaw` z parametrem `powierzchnia` (także `one`) zwraca obok odpowiedzi pole `prezentacja`. Bez parametru odpowiedź
wygląda jak dotąd i emocji nie ma, więc istniejący klienci nie widzą zmiany.

```json
{
  "tresc": "…",
  "zrodlo": "lokalna",
  "puenta": "…",
  "prezentacja": {
    "wersja": 1,
    "powierzchnia": "one",
    "nastroj": "radosny",
    "gest": "kciuk",
    "emocja": {"emotion": "amused", "intensity": 0.6, "gesture": "gentle_head_shake", "speechStyle": "friendly", "humor": true, "pauseBeforeMs": 350},
    "mowa": {"tekst": "…", "przerywalna": true},
    "ekran": {"tresc": "…", "wstep": "…", "puenta": "…"}
  }
}
```

Pola `nastroj` i `gest` to wcześniejszy, uboższy kontrakt (Astra Cloud II). Zostają bez zmian; `emocja` jest nowa i bogatsza.

## Pola

| Pole | Wartości |
|---|---|
| `emotion` | `neutral`, `listening`, `thinking`, `smiling`, `amused`, `proud`, `celebrating`, `concerned`, `serious`, `explaining`, `motivating`, `surprised` |
| `intensity` | 0 do 1 |
| `gesture` | `none`, `nod`, `gentle_head_shake`, `thumbs_up`, `open_hands`, `point`, `hand_on_chin`, `arms_behind_back`, `lean_in`, `calm_hand` |
| `speechStyle` | `friendly`, `calm`, `energetic`, `matter_of_fact` |
| `humor` | czy w odpowiedzi pada żart |
| `pauseBeforeMs` | ile odczekać przed wypowiedzią |

## Kiedy który stan

| Sytuacja | emotion | gesture | Uwagi |
|---|---|---|---|
| ból, nagłe objawy | `serious` | `calm_hand` | głos `calm`, bez humoru, zawsze |
| trudna chwila | `concerned` | `lean_in` | głos `calm`, bez humoru |
| rekord | `celebrating` | `thumbs_up` albo `arms_behind_back` przy żarcie | |
| docinek | `amused` | `gentle_head_shake` | |
| lekki żart | `smiling` | `nod` | |
| propozycja zmiany | `explaining` | `point` | |
| dobry bieg bez żartu | `proud` | `nod` | |
| „tego nie wiem” | `neutral` | `open_hands` | |
| analiza z hipotezą | `thinking` | `hand_on_chin` | |
| analiza | `explaining` | `open_hands` | |
| reszta | `neutral` | `none` | |

Stany `listening`, `motivating` i `surprised` są na liście, ale silnik ich dziś nie wysyła: `listening` należy do klienta (trwa,
gdy człowiek pisze albo mówi), a dla dwóch pozostałych nie ma jeszcze reguł.

## Jeden kontrakt z ekranami

Postać w One ma dwanaście stanów (`stany.mjs`, `INTEGRACJA-ALIVE.md`). Tabela `Z_EMOCJI` zamienia emocję z silnika na stan, więc
paczka grafiki dostaje jeden zestaw nazw, bez drugiego źródła prawdy:

| emotion | stan postaci |
|---|---|
| `neutral` | `mowienie`, a przy „tego nie wiem” `namysl` |
| `listening` | `sluchanie` |
| `thinking` | `namysl` |
| `smiling`, `amused`, `proud`, `surprised` | `radosc` |
| `celebrating` | `gratulacje` |
| `concerned` | `troska` |
| `serious` | `ostrzezenie` |
| `explaining` | `wyjasnianie` |
| `motivating` | `motywowanie` |

Okno w One pyta z `powierzchnia: "one"` i bierze stan właśnie stąd. Bez emocji (starszy klient) stan wynika z kształtu odpowiedzi.

## Prywatność

- Emocja nie zawiera treści odpowiedzi, liczb ani żadnej danej o zdrowiu.
- Na wspólnej powierzchni (lustro, recepcja, robot) odpowiedź o zdrowiu albo trudnej chwili jest zastąpiona zdaniem „To powiem Ci
  na Twoim ekranie”, a emocja jest wtedy `neutral`. Z miny postaci nie może wynikać, o czym była rozmowa.
- Renderer dostaje wyłącznie pole `prezentacja`. Nie potrzebuje i nie dostaje sesji, konta ani odczytów.

## Pytania do Klaudiusza V

1. Czy lista gestów pokrywa to, co postać umie? Brakujące zgłoś, nieużywane usunę.
2. Czy `pauseBeforeMs` ma liczyć serwer, czy woli to robić animacja z długości tekstu?
3. Czy potrzebny jest stan przejściowy „myśli” na czas oczekiwania na odpowiedź? Proponuję, żeby klient sam pokazywał `thinking`
   od wysłania pytania do odpowiedzi.
4. Synchronizacja ust: silnik oddaje tekst do wypowiedzenia w `prezentacja.mowa.tekst`. Fonemów nie liczy.
