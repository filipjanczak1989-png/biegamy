# Tura 2: More Than a Coach i Wiesław Never Forgets

Gałąź `claude-cloud/more-than-a-coach`, wszystko w `wieslaw-lab/`. Baza: ostatni punkt kontrolny tury 1 (`5707a30dd4249753a1f60b72d7aa5884a372df53`).
Żadnej zmiany poza `wieslaw-lab/`. Żadnego płatnego wywołania, żadnego klucza. **Model językowy jest wszędzie symulowany.**

## Co zostało z tury 1, z One i ze starego Czesława

Jeden Wiesław (`wieslaw.mjs`), jedna osobowość (`rdzen/osobowosc.mjs`), jedna pamięć rozmowy (`rdzen/pamiec.mjs`). Nic nie powstało drugi raz.

| Skąd | Co zostało bez zmian | Co doszło w turze 2 |
|---|---|---|
| Tura 1 | rozumienie regułami, odpowiedzi z danych, Voice Pack, budżet, adapter modelu, egzamin (128 testów) | trwały magazyn pod spodem strażnika, budżetu, pamięci i cache; nowe warstwy rozmowy |
| One | `one/wymowa.mjs`, wykrywanie sygnałów zdrowotnych i kryzysu, kształt zapytań do Haiku i Bielika, katalog ćwiczeń `js/cwiczenia-nazwy.mjs`, próg pewności Lustra (60), walidacja preferencji | nic w One nie zmieniono; propozycje zmian są w `PROPOZYCJE.md` |
| Stary Czesław | zakaz hiperwentylacji („wim”) w ćwiczeniach oddechowych, seria ćwiczeń zaczynana i potwierdzana przez człowieka, Lustro nie ocenia techniki | prowadzenie głosem bez kamery |

## Nowe warstwy

| Plik | Co robi | Zależność od modelu |
|---|---|---|
| `rozmowa/ide-biegac.mjs` | „Wiechu, idę pobiegać, co dzisiaj robimy?”: plan, ostatnie biegi, samopoczucie, czas → propozycja z uzasadnieniem → czeka na „tak”. Trening z planu, skrócony, bieg swobodny, interwały, spacer, marszobieg, powrót po przerwie, podsumowanie | żadna |
| `studio/prowadzenie.mjs` | rozgrzewka, mobilność, wzmacnianie, rozciąganie, oddech, regeneracja; automat kroków sterowany zegarem albo słowem; kontrakty Lustra i robota | żadna |
| `inteligencja/sport.mjs` | zmiana formy, prezentacja miesiąca dla Cloud II, porównanie startów, „dlaczego dziś gorzej” | żadna |
| `rozmowa/ogolna.mjs` | rozmowa poza sportem: filtr tematów przed modelem, prompt systemowy, kontrola odpowiedzi | treść odpowiedzi z modelu; bez modelu uczciwe „nie odpowiem rzetelnie” |
| `trwalosc/magazyn.mjs`, `trwalosc/stan.mjs` | trwały stan bezpieczeństwa, budżetu, pamięci i cache (opis: `TRWALOSC.md`) | żadna |
| `voicepack/wybor.mjs`, `tts.mjs`, `cache-audio.mjs` | polecenia tempa, pomiar, pochwały, cztery tryby, eliminacja sprzeczności, anulowanie zachęt przy alarmie, kontrakt cache audio | żadna |
| `wieslaw.mjs` | otwarte pytania („tak”, „nie”, „ten drugi”), powrót po dygresji, zmiana zdania, pamięć za zgodą, zdarzenia gospodarza | jak w turze 1 |

### Rozmowa: jak działa ciągłość

- **Otwarte pytanie.** Gdy Wiesław o coś zapyta (samopoczucie, „Pasuje?”, „Zaczynamy?”, „Zgadzasz się?”), zapisuje to w stanie roboczym sesji. „Tak”, „nie”, „dobra”, „ten drugi” są czytane tylko wobec tego pytania. Bez otwartego pytania nie uruchamiają niczego. Pytanie wygasa po 15 minutach.
- **Dygresja.** Pytanie o świat w środku umawiania biegu dostaje odpowiedź i jedno przypomnienie: „Wracając do naszego tematu: …”.
- **Zmiana zdania.** „Wolę spacer”, „a może marszobieg”, „jednak pokaż ten miesiąc”, „nie, chodziło mi o zeszły tydzień”.
- **Poziom biegacza.** „Jestem początkujący” zmienia objaśnienia i ostrożność propozycji (krótsze odcinki, jedna runda ćwiczeń).
- **Pamięć długoterminowa.** Tylko po wyraźnej zgodzie („zapamiętaj, że…” → „Zgadzasz się?”). Podgląd: „co o mnie pamiętasz”. Usuwanie: „usuń notatki”, cofnięcie zgody: „cofam zgodę”. Zdania o zdrowiu nie są zapisywane nawet za zgodą. Rozmowa (sesja) nie jest utrwalana wcale i znika po pół godzinie ciszy. Surowe audio nie ma w module żadnej drogi zapisu.

### Czego Wiesław nie robi sam

- Nie zmienia planu. „Tak” na propozycję zatwierdza tylko dzisiejszą aktywność i tworzy zlecenie z polem `zmieniaPlan: false`. Zmiana kalendarza nadal wymaga przycisku „Zatwierdź” w One.
- Nie podaje tempa spoza planu. Poza planem mówi „na odczucie”.
- Nie liczy formy. Bez portu silnika (One albo przyszły kontrakt Cloud I) mówi wprost, że wskaźnika nie ma, i opisuje tylko dziennik.
- Nie przelicza wyniku z jednego dystansu na drugi: odsyła do kalkulatora silnika.
- Nie zgaduje tętna, snu, pogody ani jedzenia: wymienia je jako brakujące pomiary.

## Kontrakty dla integratora (Klaudiusz I)

| Kontrakt | Gdzie | Kierunek | Treść |
|---|---|---|---|
| `wieslaw-aktywnosc-v1` | `rozmowa/ide-biegac.mjs` → `zlecenie()` | Wiesław → Native Run | rodzaj, minuty, odcinki (typ, sekundy, intensywność słownie, rola), `zatwierdzone`, `zmieniaPlan: false`. Bez GPS, bez tras |
| `wieslaw-wynik-aktywnosci-v1` | `rozmowa.zdarzenie({rodzaj:'koniec-aktywnosci', wynik})` | Native Run → Wiesław | metry, sekundy, typ. Wiesław podsumowuje i pyta o samopoczucie |
| `wieslaw-studio-v1` | `studio/prowadzenie.mjs` → `scenariusz()` | Wiesław → ekran Studia | kroki z czasem, stroną i nazwą z katalogu One. Zegar gospodarza woła `zdarzenie({rodzaj:'studio', zdarzenie:'koniec-czasu'})` |
| `wieslaw-lustro-v1` | pole `lustro` kroku i zdarzenie `lustro` | Lustro → Wiesław | `{powtorzenia, pewnosc}`. Poniżej 60 odczyt się nie liczy. Żadnej oceny techniki. Bez kamery prowadzenie działa tak samo |
| `wieslaw-robot-v1` | pole `robot` kroku | Wiesław → postać w studiu | `{poza, strona, sekundy}`: identyfikator ćwiczenia z katalogu One. Grafiki nie ma |
| `wieslaw-prezentacja-v1` | `inteligencja/sport.mjs` → `prezentacjaMiesiaca()` | Wiesław → moduł Cloud II | slajdy z faktami: wartość, jednostka, podstawa, okres, liczba biegów, powód braku; lista brakujących pomiarów |
| port formy | parametr `portFormy` w `wieslaw({...})` | One / Cloud I → Wiesław | `forma({od, do}) → {wartosc, jednostka, zmiana, podstawa}` |
| `wieslaw-cache-audio-v1` | `voicepack/cache-audio.mjs` | gospodarz | klucz = tekst do wymówienia + głos + wersja silnika (+ konto dla zdań osobistych); paczka startowa: bezpieczeństwo, pomiar, GPS, pauza |
| zdarzenia Voice Pack | `voicepack/wybor.mjs` | Native Run → dyrygent | `przyspiesz`, `zwolnij`, `utrzymaj`, `pomiar-niepewny`, `pomiar-pewny`, `pochwala` oraz zdarzenia z tury 1; tryby `cichy`, `oszczedny`, `standardowy`, `rozmowny` |
| magazyn | `trwalosc/magazyn.mjs` | serwer One | opis w `TRWALOSC.md` |

Komunikaty w biegu są w całości deterministyczne i lokalne: dyrygent wybiera tekst z banku (392 teksty, wersja 2), model nie jest wołany w biegu ani razu. Android, Kotlin, GPS i natywny odtwarzacz nie były ruszane.

## Model i koszty

- Adapter (`adapter/modele.mjs`) ma trzecie zadanie, `rozmowa`, dla Haiku i Bielika. Kształt żądania jest taki jak w `one/modele/dostawcy.mjs`.
- Do modelu idzie: pytanie (do 300 znaków), najwyżej 4 ostatnie wypowiedzi (do 200 znaków, bez zdań o zdrowiu), dwie informacje o stylu. Nie idą: dane treningowe, trasy, tożsamość, nagrania, stan bezpieczeństwa.
- Prompt systemowy rozmowy ma około 1190 tokenów (szacunek 2,2 znaku na token), czyli mieści się w progu pamięci dostawcy (512).
- Odpowiedź modelu przechodzi kontrolę: długość, format, plotka, obraza, udawanie działania („zapisałem”, „sprawdziłem w internecie”), zalecenie treningowe, sygnały zdrowotne. Odrzucona odpowiedź nie trafia do człowieka.
- Wspólna pamięć podręczna tylko dla pytań samodzielnych (bez „a ten drugi?”, bez „mi/mnie/mój”). Pytania zależne od rozmowy nie są zapisywane. Przed każdym odczytem z pamięci sprawdzany jest stan bezpieczeństwa.
- W biegu rozmowa ogólna jest odkładana („pogadamy po biegu”), bez wywołania.

Szacunek kosztu rozmowy ogólnej (rachunek z założeń, nie pomiar; cennik Haiku 5.5: 0,10 / 0,50 USD za milion tokenów, odczyt pamięci 0,1×, zapis 1,25×):

| Wywołanie | Wejście stałe | Wejście zmienne | Wyjście | Koszt |
|---|---|---|---|---|
| zimne (pierwsze w 5 minutach) | 1190 tokenów, zapis do pamięci | około 150 | około 60 | około 0,00019 USD |
| ciepłe | 1190 tokenów, odczyt z pamięci | około 150 | około 60 | około 0,00006 USD |

Rozmowna osoba z 10 pytaniami ogólnymi dziennie przez 28 dni to około 0,02–0,05 USD miesięcznie ponad rachunek z `KOSZTY.md`. Limit dzienny na osobę (0,02 USD) pozostaje twardym sufitem i po restarcie się nie zeruje.

## Bezpieczeństwo w rozmowie

Pełny opis cyklu alarmu jest w `TRWALOSC.md`. W nowych warstwach obowiązuje:

- Sygnał zdrowotny przerywa wszystko, co było w toku: propozycję biegu, prowadzenie ćwiczeń, otwarte pytania.
- Blokada: „idę pobiegać”, rozgrzewka i każde inne prowadzenie dostają komunikat blokady. Kryzys i świeży alarm blokujący zatrzymują też żarty i pogawędkę, a model nie jest wołany.
- Ostrożność (na przykład „boli mnie kolano”, „słabo spałam”): propozycje tylko spokojne (spacer, marszobieg), ze studia tylko oddech, rozciąganie i regeneracja.
- Ból zgłoszony w trakcie ćwiczeń przerywa je i zostaje zapisany jako sygnał zdrowotny.
- Zestawy mobilności, rozciągania, regeneracji i „spokojny oddech” są autorskie i mają znacznik `doPrzegladu: true`: czekają na przegląd fizjoterapeuty.

## Uruchomienie

```bash
node --test wieslaw-lab/egzamin/*.test.mjs wieslaw-lab/egzamin2/*.test.mjs wieslaw-lab/instalacja/*.test.mjs
```

```bash
node wieslaw-lab/demo.mjs kasia --pokaz
```

```bash
node wieslaw-lab/demo.mjs filip
```

```bash
node wieslaw-lab/egzamin2/uruchom.mjs
```

```bash
node wieslaw-lab/odpornosc/uruchom.mjs
```

Wyniki: `wyniki/TURA2.md`, niepowodzenia: `wyniki/NIEPOWODZENIA-TURA2.md`, pełne dialogi: `dialogi/`.

## INCOMPLETE

| Co | Dlaczego | Co jest gotowe |
|---|---|---|
| Rozmowa z prawdziwym Claude Haiku | brak klucza, zakaz płatnych wywołań | adapter, prompt, kontrola odpowiedzi, budżet; symulator zna kilkanaście pytań i służy tylko do sprawdzenia przepływu |
| Jakość rozmowy ogólnej (trafność, humor, naturalność przez 15–20 minut) | zależy od prawdziwego modelu | 36 dialogów do oceny przez człowieka; odpowiedzi oznaczone „model” to symulacja |
| Bielik | brak serwera modelu | kształt żądania zgodny z One |
| Głos w słuchawkach, synteza, cache audio | brak urządzenia, zakaz płatnych nagrań | teksty, dobór, kontrakty |
| Trwałość na prawdziwym serwerze i telefonie | integruje Klaudiusz I | kontrakt, dwie implementacje laboratoryjne, 228 scenariuszy |
| Port formy (One / Cloud I) | kontraktu Cloud I jeszcze nie ma | parametr `portFormy` i uczciwa odpowiedź bez niego |
| Przegląd kliniczny reguł i przegląd fizjoterapeuty zestawów | wymaga specjalisty | lista w `TRWALOSC.md` i znaczniki `doPrzegladu` |
