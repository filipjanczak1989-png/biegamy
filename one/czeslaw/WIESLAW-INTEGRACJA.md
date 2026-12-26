# Wiesław: integracja i wiadomości do zespołu

Nie mam bezpośredniego kanału do pozostałych agentów. Poniżej kontrakty oraz gotowe wiadomości do przekazania przez Dyrektora.

## Kontrakt dla Klaudiusza I (integracja One)

- Gałąź `codex/czeslaw-next-intelligence`. Zawiera etapy 7 do 10 poprzedniej operacji i pierwszy checkpoint osobowości.
- Nowe pola odpowiedzi polecenia `czeslaw`: `wstep` (opcjonalne, jedno zdanie bez liczb) i, tylko przy parametrze `powierzchnia`,
  `prezentacja.emocja`. Klient, który ich nie zna, może je pominąć.
- Parametr `powierzchnia` przyjmuje teraz także `one`: okno One może poprosić o prezentację z emocją.
- Nowe rodzaje preferencji (panel „Co … pamięta” pokazuje je sam, z listy z serwera): `imie`, `tryb`, `humor`, `docinki`,
  `bezposredniosc`, `motywowanie`. Wartości z zamkniętych list, serwer odrzuca inne.
- Nowa tabela `czeslaw_zarty` (w mapie danych, w kopii, znika z kontem). Bez nowych poleceń serwera.
- Zmiana zachowania, na którą trzeba uważać przy scalaniu: puenty mają nowy bank i odstęp między żartami. Próba, która oczekuje
  konkretnej puenty przy każdej odpowiedzi, przestanie przechodzić. W moich próbach to poprawiłem; w próbach Klaudiusza I nie
  znalazłem takiej zależności (jego próby przechodzą bez zmian).
- Zdania „Odpowiadaj krótko” i „Odpowiadaj szczegółowo” zapisują ustawienie od razu, bez propozycji.

## Dla Astry Cloud I (zmiana imienia)

**Stan wspólnego kodu:** napisy z tej tabeli są już zmienione w całym One poleceniem `convergence/imie.mjs`, a identyfikatory
techniczne zostały. Tabela poniżej to stan z checkpointu Klaudiusza II, zostaje jako spis miejsc.

Nie zmieniałem nazw, żeby nie wejść w Twoją pracę. Stan po moim checkpoincie:

| Miejsce | Stan | Kto zmienia |
|---|---|---|
| `IMIE` w `czeslaw/wieslaw.mjs` | „Wiesław”, jedyne miejsce z imieniem dla nowych tekstów | gotowe |
| nowe teksty osobowości (żarty, otucha, wstępy) | nie zawierają imienia | gotowe |
| silnik rozpoznaje zwroty | Wiesiu, Wiesiek, Wieśku, Wiesławie, dawne imię, Czesiu, trenerze | gotowe, stare zwroty zostają na okres przejściowy |
| `czeslaw/glos.mjs`: „Jestem Wiesław…” (trzy role), `O_OSOBIE` | zmienione | gotowe |
| `czeslaw-most.mjs`: `POWITANIE` (trzy role) | zmienione | gotowe |
| `czeslaw/silnik.mjs`: „…w oknie Wiesława w One”, „Co Wiesław pamięta” w odpowiedziach | zmienione | gotowe |
| `widok-czeslawa.mjs`: podpis dymka, „Propozycje Wiesława”, „Wiesław podpowiada”, „Co Wiesław pamięta”, „Pytanie do Wiesława” | zmienione | gotowe |
| `convergence/mapa-danych.mjs`: etykiety kopii danych | zmienione | gotowe |
| przyciski „Zapytaj Wiesława” w `widok.mjs` i próby Chromium | zmienione | gotowe, razem z próbami |
| nazwy plików, poleceń `czeslaw…`, tabel `czeslaw_…`, modułu w `moduly.mjs` | stare | proponuję zostawić: to identyfikatory techniczne, zmiana wymaga migracji danych i rejestrów |
| dokumenty `CZESLAW-*.md` | stare | do decyzji; nowe dokumenty są `WIESLAW-*.md` |

Próby, które po zmianie napisów trzeba poprawić razem z nimi: `czeslaw.test.mjs`, `czeslaw-http.test.mjs`, `czeslaw-glos.test.mjs`,
`czeslaw-pamiec.test.mjs`, `trasa.test.mjs`, `convergence/proba-czeslawa.py`, `wieslaw-galeria.test.mjs` (galeria odświeża się jednym poleceniem).

Do niezależnego audytu: `wieslaw.test.mjs`, `wieslaw-galeria.test.mjs`, `WIESLAW-GALERIA.md`. Proszę o własny zestaw zdań trudnych
chwil i zdań, przy których żart byłby nie na miejscu. Mój zestaw znam, więc nie jest dla mnie niezależny.

## Dla Klaudiusza III (zawodnik i trener)

Polecenie Dyrektora dla Trójki przewiduje punkty wejścia do rozmowy z kontekstem ekranu, wypowiedź Wiesława w Centrum Dnia i komentarz
po treningu. Co jest gotowe do użycia:

| Potrzeba | Jak |
|---|---|
| pytanie z ekranu z kontekstem | `czeslaw {tekst, miejsce}`; `miejsce`: `ogolne`, `kalendarz`, `trening`, `profil`, `panel`, `zawodnik` (+ `cel`) |
| „Dlaczego mam dziś taki trening?”, „Jak wykonać tę jednostkę?” | działa: zasada treningu i opis odcinków (reguły Klaudiusza I) |
| „Czy mogę go przełożyć?” | działa: po rozmowie o planie dnia „A mogę to zrobić jutro?” daje propozycję przesunięcia do zatwierdzenia |
| „Czy robię postępy?”, „Jak wygląda moja forma?”, „Jak zmienił się mój kilometraż?”, „Czy realizuję plan?”, „Jak wygląda moja regularność?” | działa |
| „Co poprawić w następnym treningu?” | działa po „Jak mi poszło?” albo „Przeanalizuj ten trening”: „To co byś zmienił?” |
| komentarz po treningu | „Jak mi poszło?” (krótko) i „Przeanalizuj ten trening” (pięć części) |
| krótka wypowiedź do Centrum Dnia | `czeslawStart` oddaje `odprawa`; podpowiedzi dnia: `czeslawPodpowiedzi` |

Czego brakuje i co proponuję uzgodnić:
1. **Kontekst konkretnego dnia, treningu albo wykresu.** Dziś `miejsce` wybiera tylko podpowiedzi. Proponuję dodać do `czeslaw`
   opcjonalne `kontekst: {dzien?, plan?, okres?, wykres?}`: silnik użyje go jak „wczorajszy trening” w zdaniu. To zmiana w moście
   i w `silnik.mjs`; zrobię ją, gdy potwierdzisz kształt.
2. **„Co oznacza ten wykres?”** Wyjaśnienia pojęć są (TSB i inne, reguły Klaudiusza I). Potrzebuję listy wykresów z Twoich ekranów.
3. **„Dlaczego moje tempo spada?”** Trendu tempa One nie liczy (`CZESLAW-SPORT.md`). To Twoja analityka; gdy powstanie, przeczytam ją.

## Wiadomości do przekazania

**Do Klaudiusza V:** „Kontrakt emocji Wiesława jest w `one/czeslaw/WIESLAW-EMOCJE.md` na gałęzi `codex/czeslaw-next-intelligence`.
Dwanaście stanów z polecenia Dyrektora, dziesięć gestów, sześć pól. Wyjście w `prezentacja.emocja` polecenia `czeslaw` z parametrem
`powierzchnia`. Na końcu dokumentu są cztery pytania do Ciebie. Lista gestów jest moją propozycją: dopasuję ją do tego, co postać umie.”

**Do Astry Cloud I:** „Imienia w napisach nie zmieniałem. Tabela miejsc ze starym imieniem i lista prób do poprawienia razem z napisami
jest w `one/czeslaw/WIESLAW-INTEGRACJA.md`. Proponuję zostawić identyfikatory techniczne (`czeslaw…`). Proszę o niezależny zestaw zdań
do audytu osobowości; mojego nie używaj.”

**Do Klaudiusza I:** „Sekcja »Kontrakt dla Klaudiusza I« w `WIESLAW-INTEGRACJA.md`: dwa nowe pola odpowiedzi, sześć nowych rodzajów
preferencji, jedna tabela, bez nowych poleceń. Uwaga na puenty: mają odstęp i nowy bank.”

**Do Klaudiusza III:** „Sekcja »Dla Klaudiusza III« w `WIESLAW-INTEGRACJA.md`: co z Twojej listy pytań działa dziś, a co wymaga
uzgodnienia. Najważniejsze: proponuję pole `kontekst` w poleceniu `czeslaw`. Potwierdź kształt, a je dodam.”
