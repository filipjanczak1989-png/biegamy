# Instrukcja integracyjna dla Klaudiusza I

Moduł `wieslaw-lab/` niczego w One nie zmienia. Poniżej jest to, co trzeba by zrobić w cudzych plikach, żeby z niego skorzystać.
Każdy punkt jest osobny i można go wziąć bez pozostałych. Kolejność od najmniejszego ryzyka.

## 0. Co moduł bierze z One (zależności, tylko odczyt)

| Z One | Do czego |
|---|---|
| `one/wymowa.mjs` (`wymowa`) | wymowa liczb, jedno miejsce |
| `one/czeslaw/alarmy.mjs`, `kryzys.mjs`, `bezpieczenstwo.mjs`, `granice.mjs`, `kontrakty.mjs` | objawy, kryzys, stan blokady, teksty |
| `one/czeslaw/rozmowca.mjs` (`odczytajRozumienie`, `sprawdzWypowiedz`, `wolnoWyslac`) | kontrola odpowiedzi modelu |
| `one/czeslaw/lokalne.mjs` (`plaski`, `km`, `czas`), `domysl.mjs` | zapis i lista znaczeń |
| `one/modele/dostawcy.mjs`, `koszt.mjs` | kształt zapytań Claude Haiku i Bielika, cennik |

Zmiana nazw albo zachowania tych eksportów zepsuje testy w `wieslaw-lab/egzamin/`. Warto dopisać je do bramki wydania.

## 1. Voice Pack PL w Native Run (największa wartość, bez sieci i bez modelu)

Dziś `native-run/wzorzec/wieslaw.mjs` i `Teksty.kt` mają po jednym tekście na zdarzenie. Bank daje 341 wariantów w 15 kategoriach.

- Źródło tekstów: `voicepack/bank.mjs`. Dla Kotlina najprościej generować zasób z `voicepack/manifest.json` (identyfikator, tekst, sloty, priorytet, ścieżka nagrania).
  Nie przepisywać ręcznie: dwa źródła tekstów rozjadą się tak jak reguły treningowe.
- Dobór: `voicepack/wybor.mjs`, funkcja `dyrygent`. Wejście to zdarzenie semantyczne z kontraktu Native Run (`start`, `kilometr`, `powyzej-celu`, `utrata-gps`…)
  i kontekst `{gpsPewny, celZatwierdzony, wPauzie, odcinek, sygnalZdrowia}`. Wyjście: `{mow:{id, tekst, mowa, priorytet, przerwij, poKolejce, plik}}` albo `{cisza:powód}`.
- Zasady z `native-run/KOMUNIKATY.md` są zachowane: warstwa głosu nie liczy tempa, nie powtarza z własnego zegara, między utratą a powrotem GPS nie mówi o tempie,
  „poniżej celu” jest informacją. Dyrygent dodaje ciszę: odstęp między uwagami o tempie (rosnący przy powtórkach), brak tego samego tekstu przez 20 minut, tryb cichy, milczenie po sygnale zdrowotnym.
- Zdarzenia, których Native Run dziś nie wysyła, a dyrygent umie: `motywacja` (tik co minutę, dyrygent sam decyduje o ciszy), `marsz`, `ostatnie-metry`, `polowa`, `bezpieczenstwo` z typem.
  To propozycja rozszerzenia kontraktu, do decyzji właściciela Native Run.
- Slotów jest sześć: `{nr}`, `{z}`, `{czas}`, `{tempo}`, `{dystans}`, `{zostalo}`. Wartości buduje `sloty(dane)` z pól kontraktu (`nr`, `z`, `tempo`, `czasKm`, `czas`, `metryRazem`, `metry`, `ms`).
- Dźwięk: `voicepack/tts.mjs` opisuje kolejność (nagranie z paczki, pamięć urządzenia, synteza na urządzeniu, sam tekst) i kontrakt silnika (`dostepny`, `glosy`, `mow`, `przerwij`).
  Po stronie Androida odpowiada mu `TextToSpeech` z głosem polskim działającym bez sieci. Zgodne z `one/koordynacja/KONTRAKT-GLOSU.md`: dźwięk nie opuszcza urządzenia.
- Nagrania: `manifest.json` wymienia 261 tekstów bez slotów (9756 znaków do nagrania) ze ścieżkami `audio/pl/wieslaw-v1/<id>.ogg`. Żadne nagranie nie istnieje i żadnego nie zamówiono.

## 2. Wymowa: dwie luki w `one/wymowa.mjs`

`rdzen/mowa.mjs` poprawia je przed wywołaniem `wymowa()`. Lepiej poprawić u źródła:

| Zapis | Dziś w One | Powinno być |
|---|---|---|
| `Start 30.12` | ułamek „trzydzieści i dwanaście setnych” | „trzydziestego grudnia” (po słowach start, dnia, do, od) |
| `po 1 km` | „po jeden kilometr” | „po kilometrze” |
| `5'30"`, `152 bpm`, `HR` | znaki albo litery | „pięć trzydzieści na kilometr”, „uderzeń na minutę”, „tętno” |

Po przeniesieniu funkcję `uzupelnij` w `rdzen/mowa.mjs` można usunąć. Testy par: `egzamin/mowa.test.mjs`.

## 3. Rozumienie mowy potocznej (`one/czeslaw/silnik.mjs`, `domysl.mjs`)

Znane ograniczenie WIE-06 i WIE-08: reguły One rozumieją część nowych zdań potocznych. W module są trzy rzeczy do przeniesienia, każda osobno:

- `rdzen/tekst.mjs`: `kanon` (skróty biegowe, wypełniacze) i `poprawLiterowki`. Uwaga na dwie pułapki znalezione egzaminem: korektor nie może zmieniać pierwszej litery ani końcówki
  („robota” stawała się „sobotą”, „jutra” „jutrem”, „pobiegnę” „pobiegłem”).
- `rdzen/czas.mjs`: `kiedy` (daty i okresy z mowy potocznej względem podanego dnia).
- `rdzen/rozumienie.mjs`: sprostowania („nie, pojutrze”), elipsy („a w zeszłym?”), zaimki („ile to było kilometrów?”), powrót do tematu, pytanie z samym dniem („co w niedzielę”).

Zestaw 552 zdań z oczekiwaną klasą (`egzamin/wypowiedzi.mjs`) można puścić przez silnik One jako pomiar, bez przenoszenia kodu.

## 4. Model przez bramę (`one/brama-ai.mjs`, serwer)

Adapter (`adapter/modele.mjs`) używa opisu dostawcy z One i przyjmuje dowolny transport. W przeglądarce klucza być nie może, więc w One transportem musi być brama po stronie serwera.

- Do bramy idą tylko dwa zadania: `rozumienie` (ostatnie zdanie i najwyżej cztery wcześniejsze wypowiedzi) i `wypowiedz` (pytanie i gotowe fakty). Nigdy dane, nigdy zdrowie.
- Przed wysłaniem: `straz.spokojnie(konto)`, `wolnoWyslac(tekst)`, budżet konta (`ekonomia/budzet.mjs`). Po odebraniu: `odczytajRozumienie` albo `sprawdzWypowiedz`, filtr wyjścia strażnika, limit długości.
- `adapter/haiku-transport.mjs` jest transportem do prób z Node poza One. Odmawia pracy bez zmiennej `WIESLAW_LAB_PLATNE=tak-place`, klucza i limitu wywołań. Nie był uruchomiony.
- Decyzja Dyrektora z 30.12.2026 obowiązuje: prawdziwe zdania zawodników nie idą do dostawcy bez wyniku próby, treści zgody i przeglądu prawnego.
- Do poprawy w `one/modele/dostawcy.mjs`: stała część zapytania o wypowiedź ma około 274 tokenów, a próg pamięci dostawcy to 512. Znacznik `cache_control` nic tam dziś nie daje.
  Wyjścia: dłuższa stała instrukcja z przykładami stylu (i tak potrzebna do jakości) albo rezygnacja ze znacznika. Szczegóły: `dokumenty/KOSZTY.md`.
- Haiku 5.5 przy odmowie (`stop_reason: refusal`) nie ma zapasowego modelu po stronie serwera. Adapter traktuje odmowę jak awarię i odpowiedź idzie lokalnie.

## 5. Ekonomia w One

- `ekonomia/cache.mjs`: klucz z konta, klasy prywatności, wersji danych i planu, dnia, stylu i wersji banku. W One wersją danych może być znacznik ostatniej synchronizacji, wersją planu identyfikator zatwierdzonego planu.
- `ekonomia/budzet.mjs`: limit dzienny i miesięczny na konto, limit częstości, łączenie równoległych próśb, okno powtórki, bezpiecznik po awariach. Liczniki w One muszą żyć po stronie serwera, bo klient może je wyzerować.

## 6. Pamięć i ustawienia

- `rdzen/pamiec.mjs` trzyma sesję w pamięci procesu. W One odpowiada jej `one/czeslaw/pamiec.mjs` i `watek.mjs`.
- Ustawienia (`gadatliwosc` 0–3, `osobowosc` 0–2, `zwrot`) trzeba odwzorować na `one/czeslaw/preferencje.mjs` i `osobowosci.mjs`. Lista jest zamknięta celowo: nic o zdrowiu.
- Polecenia „co o mnie pamiętasz”, „zapomnij rozmowę”, „zapomnij wszystko o mnie” powinny w One wołać istniejące kasowanie (`one/czeslaw/kasowanie.mjs`).

## 7. Dane i przyszłe funkcje

- Port danych (`rdzen/dane.mjs`, `dostep`) ma sześć metod: `wersja`, `treningi`, `ostatni`, `plan`, `rekordy`, `starty`. W One podstawia się pod nie odczyty silnika (`one/czeslaw/narzedzia.mjs`). Moduł nie ma własnego silnika sportowego: `rdzen/sport.mjs` to formatowanie i sumy z wpisów.
- `przyszlosc/interfejsy.mjs`: `analizaTreninguGlosem`, `podsumowanieOkresu`, `prezentacjaSportowa`, `narracjaReplay`. Wszystkie zwracają scenariusz (segmenty z tekstem i mową) i mają kontrolę `sprawdzScenariusz`, która odrzuca liczbę spoza podanych faktów.
  Mapy (Klaudiusz Cloud II) podłączają się portem `opisTrasy(idTreningu)`, statystyki portem `seria(nazwa, okres)`. Replay bierze oś zdarzeń Native Run.

## Czego nie robić

- Nie kopiować tekstów zdrowotnych do interfejsu przed przeglądem lekarza i psychologa.
- Nie włączać transportu z kluczem w kliencie.
- Nie dopuszczać do tego, żeby rozmowa albo głos zatwierdzały zmianę planu.

## Tura 2

Kontrakty nowych warstw (aktywność, wynik aktywności, studio, Lustro, robot, prezentacja, cache audio, zdarzenia Voice Pack): `TURA2.md`. Trwały magazyn i instrukcja jego podłączenia: `TRWALOSC.md`. Zmiany w `one/`: `PROPOZYCJE.md`.
