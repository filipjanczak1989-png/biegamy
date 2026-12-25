# Przekazanie dla Klaudiusza I: zawodnik i trener 4.0

Gałąź `codex/athlete-coach-ultimate`. Zawiera w całości `codex/one-grand-convergence-ii` w stanie `810e961c`.

## Stan na dziś

Klaudiusz I przyjął `13d3e55f` i sam naprawił kolejność sprawdzania roli, nazwy dawnych grup oraz dowody izolacji. Ta gałąź zawiera teraz II w stanie `810e961c`. Pięć konfliktów (`analiza.mjs`, `zespol-trenera.mjs`, `izolacja-rejestr.json`, `kandydat.mjs`, `privacy-odbior.test.mjs`) rozwiązano na korzyść wersji z II, bo poprawki były równoważne.

Do przyjęcia zostają wyłącznie testy, próby i dokumenty: dodatkowe testy w `pro4.test.mjs` i `nauka-okresow.test.mjs`, trzy próby niezależne od wielkości liter (`proba.mjs`, `convergence/proba-ekranow.py`, `hosting/przejscie/proba-pwa.py`). W kodzie aplikacji różni się jedna linia: `jadlo.mjs`, gdzie pusty dzień posiłków pokazywał surową datę `2026-12-26`.

### Co jest czerwone w samej II (`810e961c`)

Pełny odbiór złożenia `653b2a97` dał siedem czerwonych testów i cztery czerwone próby. Wszystkie testy padają też na czystej II, a `one-izolacja` na GitHubie jest tam czerwona. Nie poprawiam ich tutaj, bo wynikają z trwających prac w II:

- `karty.test.mjs` (5): test wycina `api` z `panel.mjs` i uruchamia osobno, a `api` używa teraz stałej `DLUGIE`, której w wycinku nie ma. Trzeba dodać ją do kontekstu testu.
- `zgody-osoby.test.mjs` (1): `zgody-ai.mjs` szuka rozdziału „Wiesław”, a `PROJEKT-ZGODY-AI.md` ma nagłówek „Czesław”. To także powód czerwonej `one-izolacja`.
- `zaleznosci.test.mjs` (1): `zaleznosci.mjs` daje „Sesja i Wiesław”, a `POROWNANIE_IX.md` ma „Sesja i Czesław”.
- próba `dziennik`: czeka na „Laboratorium · dane przykładowe”, ekran ma teraz „Pokaz · dane przykładowe”.
- próba `wyglad-jasny`: w jasnym wyglądzie Studio OS (Kalendarz, Na żywo) napisy mają kontrast 2,18. To wada ekranu, nie próby.
- próba `heritage`: po „Wejdź” strona nie kończy wczytywania. Na `eb9cb852` jest zielona, więc zmiana przyszła z II.

Czwarta czerwona próba, `trasa`, padała także przed złożeniem, zaraz po północy, przez datę w `jadlo.mjs`. Ta jest naprawiona.

Reszta strony opisuje drogę do tego stanu.

## Stan przed tą misją

Dziesięć commitów tej gałęzi (osiem bez scaleń) nie weszło do wspólnej historii i żaden nie był przeniesiony ręcznie. W II brakowało 36 plików: warsztatu treningu, teczki, operacji na wielu treningach, centrum startów, wspólnych wskaźników, siłowni zawodnika, sprzętu i eksportu, z testami i dokumentami. Żadna funkcja II nie zniknęła przy złożeniu.

## Złożenie `d9745a8c`

| Plik | Konflikt | Rozwiązanie |
| --- | --- | --- |
| `convergence/proby.mjs`, `serwer.mjs`, `czeslaw.test.mjs` | listy plików i prób | suma obu stron |
| `czeslaw/sport.mjs` | obliczenia | wersja Klaudiusza II plus źródła centralne |
| `widok-trenera.mjs` | filtr strony i filtr osób | oba zostają, zmienna Astry nazywa się `naStronie` |
| `widok-treningow.mjs` | filtr dziennika i nowe narzędzia | oba zostają |

Próby `wyglad-jasny` i `wyglad-ciemny` przeszły na złożeniu, więc ekrany działają z Design System 3.0.

## Co doszło w tej misji

| Moduł | Pliki | Test |
| --- | --- | --- |
| Analiza treningu z pliku i interwały | `przebieg.mjs`, `interwaly.mjs`, `swiat-przebieg.mjs`, `widok-przebiegu.mjs` | `przebieg.test.mjs`, próba `przebieg` |
| Kalendarz z przenoszeniem, sezon | `widok-siatki.mjs`, `sezon.mjs`, `widok-sezonu.mjs`, `widok-okresu.mjs` | `nauka-okresow.test.mjs`, próba `sezon` |
| Zespół w kalendarzu i w liczbach | `zespol-trenera.mjs`, `widok-kalendarza-zespolu.mjs`, `widok-trenera.mjs` | `pro4.test.mjs`, próba `sezon` |
| Trendy i rekordy | `nauka-okresow.mjs`, `rekordy.mjs`, `analiza.mjs`, `widok-trendow.mjs`, `widok-rekordow.mjs` | `nauka-okresow.test.mjs`, `pro4.test.mjs` |
| ICS i FIT Workout | `wymiana.mjs` | `pro4.test.mjs`, `laboratorium-sportu.test.mjs` |
| Odczyty Wiesława | `czeslaw/zespol.mjs`, `czeslaw/narzedzia.mjs`, `czeslaw/osobowosci.mjs`, dwie linie w `czeslaw/silnik.mjs` | `pro4.test.mjs` |
| Laboratorium | `laboratorium-sportu.mjs` (tylko testy, serwer go nie podaje) | `laboratorium-sportu.test.mjs` |

## Na co uważać przy scalaniu

1. **Jedna zmiana w bazie:** kolumna `cele_tygodni` w `bloki_planu`, dodawana przez `ALTER TABLE ADD COLUMN` przy starcie. Istniejące bloki dostają pustą wartość. W `convergence/mapa-danych.mjs` musi stać na końcu listy kolumn.
2. Nowe polecenia: `trendy`, `rekordyOsoby`, `wykonaniaJednostki`, `kalendarzZespolu`, `zestawienieZespolu`, `zapiszSezon`. Są we wszystkich rejestrach izolacji, uprawnień, kształtów i zdrowia.
3. Nowe rodzaje teczki: `fragment`, `wynik`, `widok`. Tabela się nie zmienia.
4. Kontrola silnika Wiesława w `czeslaw.test.mjs` ma na liście nowy plik `zespol.mjs`.
5. `universe-podstawy.test.mjs` działa tylko z głównego katalogu repozytorium.
6. `convergence/mutacje.mjs` ma dwa wzorce, które od zmian w `czeslaw/silnik.mjs` nie trafiają w kod. Nie są moje, zgłaszam.
7. Nowe ekrany widać w ustawieniu Bety. Wygląd nowych ekranów czeka na Astrę II.

## Usterka próby w II, naprawiona tutaj

Na `a05085e7` próba `domyslna` jest czerwona, a na złożeniu także `--telefon`, `--wizyta --kolejka`, `--world`, `ekrany-las-b2` i `ekrany-las-f1`. Design System 3.0 pokazuje nagłówki wersalikami, a `proba.mjs` i `convergence/proba-ekranow.py` szukały tekstu z dokładną wielkością liter. To samo robiła `hosting/przejscie/proba-pwa.py` (`przejscie`). Wszystkie trzy porównują teraz bez względu na wielkość liter. Aplikacja się nie zmieniła. Tę poprawkę warto przyjąć do II niezależnie od reszty.

## Poza II w chwili pisania

`codex/czeslaw-next-intelligence`, `codex/astra-signature-experience`, `codex/studio-os-intelligent-gym`, `codex/world-great-expansion`, `codex/world-living-world`, `codex/czeslaw-alive`. Tych gałęzi nie scalałem.

## Ograniczenia

`OGRANICZENIA-ATHLETE-COACH.md`. Wyniki odbioru: `ATHLETE-COACH-TESTY.md`.
