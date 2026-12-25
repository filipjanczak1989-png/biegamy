# Czesław: zmiany we wspólnych plikach

Dla Klaudiusza I (wspólne wydanie) i Klaudiusza III (funkcje sportowe). Ten dokument mówi, co gałąź `codex/one-czeslaw-intelligence`
zmienia poza katalogiem `one/czeslaw/`, żeby scalanie nie było zgadywaniem. Wszystkie zmiany są dopisaniami. Żadna nie usuwa ani nie
zmienia istniejącego zachowania poza laboratorium. Punkt odniesienia: `7afa3e8f2e0a81e26233ac44db3687a4228d02be`.

Aktualną listę daje polecenie:

    git diff 7afa3e8f --stat -- one ':!one/czeslaw' ':!one/czeslaw*.mjs' ':!one/widok-czeslawa.mjs'

## Pliki Klaudiusza III

| Plik | Co doszło | Na co uważać przy scalaniu |
|---|---|---|
| `serwer.mjs` | import mostu; `const czeslaw=tozsamosc?.laboratorium?mostCzeslawa(uslugi):null`; zegar sprzątania co godzinę (zatrzymywany przy zamknięciu serwera); `czeslaw?.sprzataj()` zaraz po odczytaniu żądania; polecenia Czesława w warunku rewizji (409); jedna gałąź w rozdzielaniu poleceń; `/widok-czeslawa.mjs` w plikach statycznych; znacznik `data-czeslaw` w `index.html` | Warunek rewizji i rozdzielanie poleceń to długie linie, w których łatwo o konflikt tekstowy. Kolejność nie ma znaczenia, ważne, żeby oba dopiski przetrwały. `czeslaw.test.mjs` sprawdza cztery z nich wprost. |
| `klub.mjs` | import silnika i pole `czeslaw:host=>…` w zwracanym obiekcie. Tabele `czeslaw_rozmowy` i `czeslaw_propozycje` powstają w bazie klubu przy pierwszym użyciu | Nowe pole nie jest poleceniem i nie trafia do `uslugi.trener`. |
| `panel.mjs` | pozycja „Czesław” w `GRUPY_MENU` („Na dziś”), przycisk w menu zawodnika i w panelu trenera. Wszystkie trzy tylko przy `data-czeslaw` | Próby, które liczą przyciski menu, widzą jeden więcej w laboratorium. Wszystkie 32 próby Chromium przechodzą. |
| `widok.mjs` | trasa `Czesław`, przycisk „Zapytaj Czesława” w pasku pięciu sekcji, napis „Wróć” dla tej trasy; od etapu 3 także „Zapytaj Czesława o zawodnika” w czterech widokach podopiecznego | Pierwszy przycisk jest tylko we własnym widoku (`!cel`), drugi tylko w widoku podopiecznego (`cel`). |
| `convergence/proby.mjs` | próba `czeslaw` na końcu listy | Liczba prób: 32. |

## Pliki wspólne (prywatność i odbiór)

| Plik | Co doszło |
|---|---|
| `convergence/mapa-danych.mjs` | dwie tabele Czesława: kolumny, usuwanie, kopia danych |
| `convergence/izolacja-rejestr.json` | osiem poleceń Czesława; limit odczytów bez podłożonych danych bez zmian |
| `convergence/przeglad-odbioru.mjs` | polecenia mostu doliczone do listy poleceń serwera |
| `convergence-usuwanie.test.mjs` | wiersze obu tabel w danych próbnych |
| `privacy-odbior.test.mjs` | odbiór 16 (izolacja) i 17 (retencja); dane Czesława podłożone w odbiorze 12 |

## Zasady, które zmieniają zachowanie serwera

1. **Sprzątanie przy każdym żądaniu.** W laboratorium serwer przed każdym poleceniem kasuje przeterminowane rozmowy i propozycje
   Czesława. Najwyżej raz na minutę, dwa zapytania po indeksie. Poza laboratorium nic się nie dzieje.
2. **Kasowanie nadpisuje bajty.** Na czas własnego kasowania Czesław włącza na połączeniu klubu `secure_delete` i przywraca poprzednią
   wartość, a potem zrzuca dziennik WAL. Nie zmienia to trwale ustawień połączenia.
3. **Nowe polecenie serwera musi trafić do rejestru izolacji.** To istniejąca bramka, przypominam tylko, że polecenia mostu też jej podlegają.

## Jak dodać Czesławowi nowy odczyt

Czesław nie liczy niczego sam, jeżeli One już to liczy. Nowy odczyt to wpis w `czeslaw/narzedzia.mjs`: nazwa istniejącego polecenia
serwera i lista pól, które wolno z niego wziąć. Jeżeli potrzebnej liczby nie ma w żadnym poleceniu, właściwym miejscem jest moduł
Klaudiusza III, a nie silnik Czesława. Takie braki zapisuję w `czeslaw/SILNIK.md` w części o ograniczeniach.

## Etapy 2–6: co jeszcze doszło poza katalogiem Czesława

- `widok.mjs`: przycisk „Zapytaj Czesława o zawodnika” (etap 3). `widok-czeslawa.mjs`: części z podpisami, odprawa, puenta, propozycje z rozmowy.
- `privacy-odbior.test.mjs`: odbiory 16, 17 i 18; pytania sportowe, prośby o działanie i rozmowa trenera o zawodniku w przeglądzie izolacji.
- `convergence/proba-czeslawa.py`: jedna próba Chromium, rozbudowywana z każdym etapem.
- Żadnych nowych poleceń serwera po etapie 1. Pola `cel` i `powierzchnia` to parametry istniejących poleceń `czeslaw` i `czeslawStart`.
- Czesław woła wyłącznie istniejące polecenia One. Lista jest w `czeslaw/narzedzia.mjs` (`ODCZYTY` i `PROPOZYCJE`). Zmiana kształtu
  odpowiedzi `analiza`, `raportOkresu`, `pomiary`, `tydzienPlanu`, `treningi`, `mojeStarty`, `porannyBrief`, `panelTrenera`, `rozmowy`,
  `studio`, `regeneracja`, `zywienie`, `statystykiStartow` albo `celTygodnia` wymaga sprawdzenia listy pól w tym pliku;
  `czeslaw-sport.test.mjs` i `czeslaw-dzialania.test.mjs` uruchamiają je na prawdziwym serwerze i wykryją rozjazd.
- Liczby, których Czesław potrzebuje, a One nie liczy (różnica tempa wobec poprzednich biegów tego samego rodzaju, rozrzut tempa
  w serii, procent zmiany między okresami), są dziś w `czeslaw/sport.mjs`. Właściwym miejscem na nie jest analityka Klaudiusza III.


## Czesław Next, etap 7: zmiany w plikach, które po mojej dostawie rozwijał Klaudiusz I

Gałąź `codex/czeslaw-next-intelligence` wychodzi z Grand Convergence, więc zawiera wszystkie poprawki Klaudiusza I. Zmieniłem pięć
plików silnika, które on też zmieniał. Niczego nie usunąłem; jego próby przechodzą bez zmian.

- `czeslaw/silnik.mjs`: dotychczasowa kaskada jest teraz funkcją wołaną raz na pytanie; przed nią język i kontekst rozmowy.
- `czeslaw/sport.mjs`: dopytania o interwały (`sesjeZSeria`, porównanie, tętno, propozycja do oceny) przed listą reguł.
- `czeslaw/narzedzia.mjs`: odczyt `plan-wstecz` na istniejącym poleceniu `tydzienPlanu` (parametr `od`), obok `plan-dalej`.
- `czeslaw/osobowosci.mjs`: `plan-wstecz` w analizie asystenta i w odczytach trenera o zawodniku.
- `czeslaw/dzialania.mjs`: rozpoznanie prośby na postaci kanonicznej, nazwy własne nadal z oryginału.
- Nowe pliki: `czeslaw/jezyk.mjs`, `czeslaw/rozmowa.mjs`, `czeslaw-jezyk.test.mjs`. Poza `one/` nic.

Dla Klaudiusza I przy scalaniu: reguły w `lokalne.mjs` i `sport.mjs` dostają teraz tekst kanoniczny (małe litery, bez polskich znaków,
slang zamieniony). Nowa reguła powinna rozpoznawać słowa kanoniczne z `ZAMIANY` w `jezyk.mjs`, na przykład `interwaly`, `rekord`, `tetno`.

Dla Klaudiusza III: porównanie serii między tygodniami (średnie tempo serii, rozrzut) liczy dziś `sport.mjs` z odczytów `pomiary`.
To kandydat do centralnej analityki One razem z liczbami wymienionymi wyżej.

## Czesław Next, etap 8: pliki poza katalogiem Czesława

- `czeslaw-most.mjs`: polecenia `czeslawPamiec`, `czeslawPamietaj`, `czeslawPamiecUsun` (kontrakt w `CZESLAW-PAMIEC.md`). Tylko zawodnik.
- `convergence/mapa-danych.mjs`: tabela `czeslaw_preferencje` (usuwanie z kontem, kopia danych „Co Czesław o Tobie pamięta”).
- `convergence/izolacja-rejestr.json`: `czeslawPamiec` ze znacznikiem (beta), dwa pozostałe jako zmieniające.
- `convergence/uprawnienia-rejestr.json` i `convergence/macierz-rol.mjs`: trzy polecenia z rolami „T--”.
- `moduly.mjs`: lista poleceń i prób modułu Czesława.
- `convergence-usuwanie.test.mjs`: wiersz preferencji w danych podkładanych przed usunięciem konta.
- `czeslaw.test.mjs`: kształt `usunKonto` i `kopia` silnika, lista plików silnika.
- `widok-czeslawa.mjs`: panel „Co Czesław pamięta” (tylko asystent zawodnika). Bez nowych klas CSS; Astra Cloud II może go ostylować
  po selektorach `.cz-pamiec` i `[data-preferencja]`.
- `convergence/proba-czeslawa.py`: krok 4b (preferencje za zgodą, poprawka, odmowa zdrowia, usunięcie).

Dla Klaudiusza I: żadna z tych zmian nie dotyka jego reguł. Dla Klaudiusza III: nic. Dla Klaudiusza IV i Astry: preferencji nie widać
na żadnej powierzchni poza oknem One (lustro, recepcja, World i robot ich nie dostają).

## Czesław Next, etap 9

- Bez nowych poleceń serwera i bez zmian poza katalogiem Czesława, z wyjątkiem `widok-czeslawa.mjs` (podpisy dwóch nowych części).
- **Astra Cloud II, Klaudiusz IV, Astra Cloud I i III:** koperta odpowiedzi ma dwa nowe rodzaje części, `brak` („Czego brakuje”)
  i `granica` („Granice interpretacji”). Kolejność: `fakt`, `hipoteza`, `brak`, `rekomendacja`, `uwaga`, `granica`. Klient, który nie
  zna rodzaju, powinien pokazać go jak `uwaga`. Selektory w oknie One: `[data-czesc=brak]`, `[data-czesc=granica]`.
- **Klaudiusz I:** trzy reguły Pro stoją na liście `REGULY` w `sport.mjs` po World i przed „dlaczego”. Wzorce wymagają wyraźnych słów
  analizy (analiza, przeanalizuj, rozbierz, split, trend, bloki, „po przerwie”, „regeneracja … obciążenie”). Jego próby przechodzą bez zmian.
- **Klaudiusz III:** lista obliczeń do centralnej analityki i lista danych, których One nie ma, jest w `CZESLAW-SPORT.md`.
  `narzedzia.mjs` czyta teraz z `tydzienPlanu` pole `wykonanie` (metry, sekundy), z `pomiary` pola `bilans.przerwy` i `ocena.feel`,
  z `analiza` do pięciu wyników na rekord. Zmiana kształtu tych pól wymaga sprawdzenia listy w `narzedzia.mjs`.

## Czesław Next, etap 10: pliki poza katalogiem Czesława

- `czeslaw-most.mjs`: polecenia `czeslawPodpowiedzi` i `czeslawPodpowiedz` (zawodnik i trener; właściciel 403).
- `convergence/mapa-danych.mjs`, `convergence-usuwanie.test.mjs`: tabela `czeslaw_podpowiedzi`.
- `convergence/izolacja-rejestr.json`, `convergence/uprawnienia-rejestr.json`, `convergence/macierz-rol.mjs`, `moduly.mjs`: wpisy dwóch poleceń.
- `widok-czeslawa.mjs`: sekcja „Czesław podpowiada” (`.cz-podpowiedzi`, `[data-podpowiedz=rodzaj]`). `convergence/proba-czeslawa.py`: krok 4c.
- **Klaudiusz III:** do podpowiedzi „nietypowa realizacja planu” i „niekompletne jednostki” potrzebny jest odczyt zbiorczy o zespole
  (na osobę: realizacja planu z ostatnich 7 dni, liczba jednostek bez odcinków albo celu). Dziś Czesław musiałby czytać plan każdej osoby.
- **Klaudiusz I:** podpowiedzi nie są powiadomieniami. Jeżeli mają trafiać do telefonu, potrzebna jest osobna decyzja i zgoda.

## Operacja „Wiesław”: osobowość (pierwszy checkpoint)

Pełny opis: `WIESLAW-OSOBOWOSC.md`, `WIESLAW-HUMOR.md`, `WIESLAW-EMOCJE.md`, `WIESLAW-INTEGRACJA.md` (kontrakty i wiadomości do zespołu).
Pliki wspólne zmienione w tym checkpoincie: `czeslaw/silnik.mjs`, `sport.mjs`, `sport-pro.mjs`, `glos.mjs`, `jezyk.mjs`, `rozmowa.mjs`,
`preferencje.mjs`, `kontrakty.mjs`, `czeslaw-most.mjs`, `widok-czeslawa.mjs`, `moduly.mjs`, `convergence/mapa-danych.mjs`,
`convergence-usuwanie.test.mjs`, `convergence/proba-czeslawa.py`, `czeslaw.test.mjs`, `czeslaw-pamiec.test.mjs`, `czeslaw-jezyk.test.mjs`.
Nowe: `czeslaw/wieslaw.mjs`, `wieslaw.test.mjs`, `wieslaw-galeria.test.mjs`, tabela `czeslaw_zarty`.
