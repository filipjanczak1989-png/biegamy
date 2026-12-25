# Kontrakty Wiesława dla ekosystemu BiegaMy

Dla Astry Cloud I, II i III, Astry lokalnej, Klaudiusza IV i dyrektora artystycznego. Wersja kontraktu: 1.
Kod: `one/czeslaw/kontrakty.mjs` (czyste funkcje, bez sieci i bez bazy). Próby: `one/czeslaw-kontrakty.test.mjs`.

Jedna zasada stoi nad wszystkim: **Wiesław jest jeden**. Okno w One, Wiesław Next, lustro, recepcja, World, Studio OS, głos, animacja
i robot dostają tę samą odpowiedź tego samego silnika. Żadna powierzchnia nie ma własnej logiki, własnych danych ani własnych uprawnień.
Różni je tylko to, co wolno pokazać i powiedzieć w danym miejscu.

## 1. Koperta odpowiedzi

To, co wraca z polecenia `czeslaw`. Sprawdza ją `sprawdzOdpowiedz(o)` (pusta lista znaczy: zgodna).

| Pole | Typ | Znaczenie |
|---|---|---|
| `tresc` | tekst | cała odpowiedź, gotowa do pokazania bez własnego układu |
| `zrodlo` | `lokalna`, `model`, `brak` | skąd odpowiedź; `brak` znaczy „nie wiem” |
| `czesci` | lista `{rodzaj, tekst}` | `fakt`, `hipoteza`, `brak`, `rekomendacja`, `uwaga`, `granica`, zawsze w tej kolejności; `brak` (czego w danych nie ma) i `granica` (czego nie wolno wnioskować) doszły w etapie 9 |
| `puenta` | tekst | jedno zdanie od Wiesława; bez liczb, nigdy przy zdrowiu ani przy tekście modelu |
| `zdrowie` | `true` | odpowiedź użyła danych o zdrowiu; nie jest zapisywana |
| `pilne` | `true` | człowiek zgłosił objaw, przy którym trzeba się zatrzymać teraz; zawsze razem z `zdrowie` |
| `propozycja` | `{id, opis}` | zmiana czeka na decyzję człowieka |
| `world` | `{metry, tempo, zrodlo}` | ustawienia treningu dla World; start należy do człowieka |
| `ai` | obiekt | oznaczenie treści wygenerowanej; tylko przy `zrodlo: model` |

Nowe pole to nowa wersja kontraktu. Klient, który dostanie pole, którego nie zna, ma je pominąć, a nie zgadywać.

Okno w One dostaje poza kopertą jeszcze `notatka` (`{od: trener|ty, tekst}`): słowa dopisane do treningu w planie. Napisał je człowiek
do człowieka, więc serwer nie oddaje ich żadnej powierzchni, która poda `powierzchnia`, i nie zapisuje w pamięci rozmowy.

## 2. Powierzchnie

`POWIERZCHNIE` i `dlaPowierzchni(odpowiedz, powierzchnia)`. Dopasowanie niczego nie dopisuje, może tylko ująć.

| Powierzchnia | Prywatna | Ekran | Głos | Zdrowie | Propozycje | Puenta | Kto mówi |
|---|---|---|---|---|---|---|---|
| `one` (okno w One) | tak | tak | nie | tak | tak | tak | asystent, trener, recepcjonista |
| `next` (Wiesław Next) | tak | tak | tak | tak | tak | tak | asystent, trener |
| `world` | tak | tak | tak | nie | nie | tak | komentator, asystent |
| `studio-os` | tak | tak | nie | nie | tak | nie | recepcjonista |
| `lustro` (Smart Mirror) | nie | tak | tak | nie | nie | tak | asystent, komentator |
| `recepcja` | nie | tak | tak | nie | nie | nie | recepcjonista |
| `robot` | nie | nie | tak | nie | nie | tak | asystent, komentator, recepcjonista |

Reguły, których nie wolno obejść po stronie klienta:
- Powierzchnia wspólna (lustro, recepcja, robot) nie niesie danych o zdrowiu. Odpowiedź z nimi zamienia się w zdanie
  „To powiem Ci na Twoim ekranie.” bez żadnej liczby.
- Na powierzchni wspólnej nie zatwierdza się zmian. Propozycja powstaje, ale przyciski są tylko na prywatnym ekranie.
- Tekst modelu nie wychodzi poza prywatny ekran: oznaczenie „wygenerowane przez model” musi być widoczne, a głos go nie niesie.
- Trener nie omawia zespołu ani zawodnika na powierzchni wspólnej. Serwer odmawia (403).

Serwer robi to sam, gdy klient poda `powierzchnia` w poleceniu `czeslaw`: odpowiedź wraca już przycięta, z polem `prezentacja`.
Pole `powierzchnia` nie jest uprawnieniem. Dane i tak należą do pytającego. Chroni przed ludźmi obok.

### Studio jako źródło (`studioOs`, `typ:'asystent'`)

Narzędzie odczytu `studio` pyta Studio OS sesją pytającego i dostaje `{temat, dzien, fakty, propozycja?}`. Tematy: `dzien`, `godziny`, `karnety`, `serwis`, `zajecia`, `trenerzy`, `przychod`, a dla klienta wolne zajęcia, stanowiska i zasady klubu. Lista ról stoi w `studio/asystent.mjs`.

- Fakty nie zawierają nazwisk klientów. `przychod` widzi tylko właściciel i księgowość, zawsze jako symulację.
- Rezerwacja stanowiska to zwykła propozycja: klient zatwierdza ją własną sesją, a kolizję sprawdza Studio OS w chwili zapisu.
- Reguły pytań leżą w `lokalne.mjs`. Czeka na przyjęcie przez Klaudiusza II, bo to jego pliki.

## 3. Kontrakt wizualny (Astra Cloud II, animacja, robot)

`prezentacja(odpowiedz, powierzchnia)` zwraca stan postaci. Animacja, głos i robot **nie interpretują tekstu**, tylko ten stan.

```
{ wersja: 1, powierzchnia, nastroj, gest, akcent, etykiety, zrodlo,
  mowa:  { tekst, przerywalna: true } | null,
  ekran: { tresc, czesci?, puenta?, propozycja? } | null }
```

| Pole | Wartości | Kiedy |
|---|---|---|
| `nastroj` | `neutralny`, `radosny`, `powazny`, `zamyslony` | radosny tylko z puentą; powazny przy zdrowiu albo hipotezie z uwagą; zamyslony przy „nie wiem” |
| `gest` | `brak`, `kciuk`, `wskazanie`, `namysl`, `rozlozone-rece` | wskazanie przy propozycji (pokazuje, gdzie jest decyzja); rozlozone-rece przy „nie wiem” |
| `akcent` | rodzaj części albo `null` | co wyróżnić na ekranie: hipoteza ma zawsze własny podpis |
| `mowa.tekst` | do 400 znaków | na powierzchni wspólnej tylko fakty i rekomendacje, bez hipotez o człowieku |

Wymagania dla projektu wizualnego:
- Cztery rodzaje części muszą być rozróżnialne bez koloru (podpis, ikona, kształt). Hipoteza nie może wyglądać jak fakt.
- Puenta jest osobnym, lżejszym elementem pod odpowiedzią. Nie wolno wstawiać jej w środek treści.
- Odpowiedź z `zdrowie` ma widoczną informację „z danymi o zdrowiu, nie zapisuję”.
- Lustro nie zdradza tonem, że odpowiedź dotyczyła zdrowia: przy odmowie nastrój jest `zamyslony`, nie `powazny`.
- Listy nastrojów i gestów są zamknięte. Nowy gest to nowa wersja kontraktu, a nie decyzja klienta.
- Robot: żaden stan nie uruchamia ruchu w stronę człowieka ani działania w świecie. Gest to poza, nie czynność.
- Mowę zawsze da się przerwać (`przerywalna: true`).

## 4. Komunikacja podczas treningu (Astra Cloud I i III: World, bieżnia, sala)

`komunikatTreningowy(zdarzenie, stan)`. Klient wysyła zdarzenie z trasy, Wiesław odpowiada jednym krótkim zdaniem albo milczy.

```
zdarzenie: { zrodlo: 'world' | 'bieznia' | 'sala', zdarzenie: 'start' | 'postep' | 'meta' | 'stop',
             metry, sekundy, cel?: { metry?, tempo? } }
stan:      { ostatnio }            // to, co oddał poprzedni komunikat; trzyma klient
wynik:     { tekst | null, priorytet: 'niski' | 'wysoki', przerywalny, stan } | null
```

- `start`, `meta` i `stop` padają zawsze i mają wysoki priorytet. `postep` najwyżej raz na 60 sekund czasu sesji, niski priorytet,
  przerywalny: ustępuje muzyce, sygnałom bezpieczeństwa i głosowi prowadzącego zajęcia.
- Z celem tempa: w granicach 3% „Równo”, poza nimi „wolniej” albo „szybciej od planu”. Wiesław nie każe przyspieszać ponad plan,
  który ustawił człowiek.
- Ostatnie 500 metrów do celu: odliczanie dystansu.
- Najwyżej 140 znaków. Żadnych danych osoby poza liczbami tej sesji, żadnych ocen zdrowia i zmęczenia.
- Złe zdarzenie, nieznane źródło albo dodatkowe pole dają `null`: cisza, nie zgadywanie.
- Tętno, moc i kadencja na żywo nie są w kontrakcie. Tętno to dane o zdrowiu i wymaga osobnej decyzji oraz zgody.

Funkcja jest czysta i nie potrzebuje serwera. World i sala mogą ją zaimportować albo przepisać jeden do jednego; próby
z `czeslaw-kontrakty.test.mjs` są wtedy testem zgodności.

## 5. Kto co robi

| Zespół | Dostaje | Czego nie robi |
|---|---|---|
| Astra Cloud II (wizualna) | kopertę, `prezentacja`, wymagania z punktu 3 | nie wyprowadza nastroju z tekstu, nie dodaje gestów |
| Astra Cloud I i III (trening) | `komunikatTreningowy`, pole `world` | nie wysyła tętna, nie omija odstępu, nie uruchamia treningu bez człowieka |
| Wiesław Next | kopertę i polecenia `czeslaw*` z `powierzchnia: 'next'` | nie trzyma własnej pamięci rozmów ani własnych zgód |
| Smart Mirror, recepcja, robot | odpowiedź przyciętą przez serwer | nie pokazuje zdrowia, nie zatwierdza, nie omawia innych osób |
| Studio OS | osobowość recepcjonisty, propozycję `nowe-zajecia` | nie pokazuje nazw klientów w odpowiedziach Wiesława |
| World, Heritage, Studio (Klaudiusz III i IV) | odczyty przez istniejące polecenia serwera | nie budują drugiego silnika odpowiedzi |

## 6. Czego jeszcze nie ma

- Polecenia serwera dla komunikatów treningowych. Dziś to funkcja do zaimportowania; polecenie wymaga wpisu w rejestrze izolacji.
- Rozpoznawania mowy i syntezy. Kontrakt mówi, co powiedzieć, nie jak brzmieć.
- Logowania na lustrze i przy robocie. Dopóki go nie ma, te powierzchnie mogą nosić tylko komentatora i odpowiedzi bez danych osoby.
- Heritage: stara aplikacja jest zamrożona. Wiesław czyta wyłącznie One.

## Dodatek: osobowość Wiesława

- Koperta odpowiedzi ma nowe opcjonalne pole `wstep`: jedno zdanie do 80 znaków, bez cyfr, tylko przy `zrodlo: "lokalna"` i nigdy przy `zdrowie: true`.
- `prezentacja` ma nowe pole `emocja` (`WIESLAW-EMOCJE.md`) oraz `ekran.wstep`. Parametr `powierzchnia` przyjmuje także `one`.
- Na powierzchni wspólnej przy odpowiedzi ukrytej albo zdrowotnej emocja jest zawsze `neutral`.
- Odpowiedź `pilne` na lustrze, w recepcji, w World i przy robocie zamienia się w zdanie „Zatrzymaj się teraz i poproś o pomoc kogoś obok. W nagłym
  wypadku dzwoń pod 112. Resztę powiem na Twoim ekranie.” Samo odesłanie do telefonu byłoby niebezpieczne, a nazwa objawu tam nie pada.
- `powierzchnia: "one"` oddaje też `notatka` (słowa trenera przy treningu). Pozostałe powierzchnie jej nie dostają.
