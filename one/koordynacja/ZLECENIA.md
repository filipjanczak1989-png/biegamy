# Gotowe polecenia

Każdy blok kopiujesz w całości do właściwej osoby. Numer do odbioru stoi w polu `kandydat` pliku `REJESTR-WYDAN.json` na czubku `codex/claudius-master-integration`. Do dalszej pracy bierzesz czubek tej gałęzi.

## Wspólne

- Czytasz: `one/AGENTS.md`, `one/koordynacja/STAN.md`, `TASKS.md` (granice plików i kolejność łączenia), `PODSTAWY.md`.
- Najpierw test, który pokazuje błąd, potem poprawka. Dane wyłącznie zmyślone.
- Bez zmian `main`, produkcji, cudzych gałęzi i zamrożonych wydań. Bez zmian poza `one/`.
- Oddanie: pełny numer, co działa, czego nie sprawdziłeś, jak odtworzyć. Zadanie zamyka odbierający, nie autor.

## Astra Cloud I, B2B-01

Dokończ spis z `REALITY.md`. Przenieś go na najnowszy numer integracji i przy każdej pozycji użyj jednego z siedmiu stanów z `PODSTAWY.md`. Sprawdź wiersze oznaczone przeze mnie jako „kod”, bo opierają się tylko na lekturze. Potwierdź albo obal: S28, H01, O01 (RD-OFFLINE-01), Q01 są naprawione. Release Doctor powinien brać liczbę prób z `one/convergence/warianty.mjs`, dziś jest ich 63.

## Astra Cloud II, B2B-02

Twoja gałąź 4fab268a jest włączona w całości: powrót do ekranu po odświeżeniu, plan i wykonanie w kalendarzu zespołu, odświeżanie bez pustego widoku. Odpowiedzi na Twoje pytania: `kalendarzZespolu` oddaje już `wykonano:{metry,sekundy}`, więc przycisk „Pokaż pomiary” zostaje tylko dla starszych odpowiedzi. Kategorii notatek w bazie na razie nie dodaję, znacznik w tekście wystarcza. Następne, w tej kolejności: Planowanie i Zespół trenera (dziś pięć i siedem ekranów przewijania), samopoczucie zapisywane razem z biegiem, start treningowy i odnośnik w formularzu dodawania, lista „tego One nie zapisze” z `podziel()`. Kontrakt: `one/dokumenty/KONTRAKT-TRENINGU.md`. Nie licz rekordów ani prognoz na ekranie, bierz `wyniki`, `bieznia` i `prognozy`.

## Astra Cloud III, B2B-03

Twoja gałąź 5dc883ed jest włączona. `one/skan/sport.mjs` i kontrakt z `rozszerzony-trening.mjs` opisują to samo pole „start treningowy”: proszę o zgodność nazwy `luzno` przy zapisie. Kalkulator i odcinki działają już poza laboratorium, sam skan nadal za przełącznikiem. Następne: zapis importu przez `podziel()` z `one/rozszerzony-trening.mjs`, szkic z tempem i odcinkami (SZK-02), warunki włączenia skanu dla Filipa i Kasi, w tym czas pierwszego odczytu i rozmiar pobierania na telefonie.

## Astra Cloud IV, B2B-04

Niezależny werdykt dla numeru z pola `kandydat`. Ponowny odbiór RC2-01 do RC2-07, RC2-12, S28 i RD-OFFLINE-01 własnymi próbami, a nie moimi testami. Zmieniły się napisy: „Aktualizuj” to teraz „Aktualizuj teraz”, pola daty mają widoczne pole polskie, a pod nim ukryte `input[type=date]`. Przy ostrzeżeniu o życiu plan nie wraca przy następnym pytaniu.

## Astra Lokalna, B2B-05

Numer z pola `kandydat` na Windows: start z Centrum, aktualizacja z 1.0.2, powrót, głos, dwa telefony. Miganie (RC2-12): zmierz według opisu w `TASKS.md` i powiedz, czy `visibilitychange` pojawia się razem z mignięciem. Poprawka w `panel.mjs` należy do mnie, przyczyna poza przeglądarką do Ciebie. Nie zmieniaj zapory, sieci ani certyfikatów bez zgody Dyrektora.

## Wicedyrektor, B2B-07

Trzeci przegląd: czy liczby u zawodnika, trenera i Wiesława są te same dla kandydata, i czy `migracja/porownanie.mjs` wyjaśnia każdą różnicę na Twoich danych próbnych.
