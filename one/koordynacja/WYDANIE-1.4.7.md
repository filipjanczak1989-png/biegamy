# One 1.4.7: co nowego, co umie, jak uruchomić i wycofać

Sekwencja 24. Numer i stan: `REJESTR-WYDAN.json` na gałęzi `codex/claudius-master-integration`. Dwie karty odbioru: `WERDYKT-ONE-1.4.7.md` i `WERDYKT-WIESLAW-1.4.7.md`. Wydanie do prób na danych zmyślonych, bez zgody na produkcję.

## Co nowego dla biegacza

- **Pomoc i bezpieczeństwo.** Numery pomocy, przycisk „Coś mi dolega. Wstrzymaj treningi” i świadome wyjaśnienie sprawy. Bez rozmowy, bez AI, na każdym telefonie tej osoby. Numery stoją też na stronie bez internetu.
- **Wiesław jest opcjonalny i wyłączony.** Reszta działa bez niego.
- **Pomiar GPS ma jasną drogę.** „Dzisiaj” → „Zmierz bieg telefonem” wyjaśnia, że mierzy osobna aplikacja na Androida, i przyjmuje z niej bieg z pliku.
- **Jeden bieg, jeden wpis.** Gdy telefon, zegarek i plik mierzyły to samo, One pyta, także przy zegarze przestawionym o 1 do 3 godzin albo zostawionym przy polskiej godzinie w podróży. Wybierasz pomiar, oceny i komentarze zostają.
- **Trening usunięty albo przesunięty w intervals.icu** niczego sam nie kasuje. Widzisz różnicę i wybierasz.
- **Odznaki tygodniowe i miesięczne** liczą się z całej historii według daty treningu, gdy operator to włączy. Zdobyte zostają.
- **„Dzisiaj” czytelniejsze**, z wejściem do pomocy bez szukania w menu.
- **Odznaki z samopoczucia i komentarzy** widzisz tylko Ty, także gdy udostępniasz kolekcję.
- **Plik ze sprzecznym śladem GPS** liczy się w dzienniku, ale sam nie ustanawia rekordu.

## Co nowego pod spodem

Alarm, plan, treningi i wiadomości przeżywają awarię bazy i powrót starszej kopii. Szczegóły i granice: „Odzyskiwanie danych, warstwami” w `FINAL-ASSEMBLY.md`.

## Co działa bez internetu

Plan z ostatniego odczytu (za zgodą i z hasłem, do 14 dni), zaczęty wpis, który nie ginie, i numery pomocy. Zapis czeka na połączenie. Aplikacja na telefon nagrywa bez internetu, a bieg przenosisz plikiem.

## Jak uruchomić

Potrzebne: Git i Node 24. Dane są zmyślone. Nie wystawiaj tego adresu poza komputer.

```bash
git clone --single-branch --branch wydanie/one-1.4.7 https://github.com/filipjanczak1989-png/biegamy.git one-147
cd one-147
git rev-parse HEAD        # ten sam numer co „kandydat” w rejestrze
node one/instaluj.mjs     # raz, potrzebuje internetu
node one/przygotuj.mjs    # „Błędy 0”
node one/product-first/director.mjs   # pełne laboratorium z wyborem osoby
```

Wiesław do prób, w osobnej instalacji: przed ostatnim poleceniem ustaw `BM_WIESLAW=1`. To inny produkt i inny odbiór.

## Zmyślone biegi do próby

```bash
node one/koordynacja/zestaw-probny.mjs probne-biegi
```

Powstają trzy pliki: poranny bieg z telefonu, ten sam z zegarka (FIT) i osobny wieczorny. Kolejność i oczekiwany wynik wypisuje polecenie: dwa biegi w dzienniku, nie trzy. Osoby, plany i zespół daje samo laboratorium.

## Jak zaktualizować i wycofać

**Aktualizacja:** „Dostępna jest nowa wersja BiegaMy.”, potem „Aktualizuj teraz”. **Powrót:** „Przywróć wersję”. Trwający alarm trwa w obu kierunkach, a zamknięty nie wraca. Jeśli operator włączył przeliczenie odznak, przed powrotem do 1.4.6 uruchamia `przed-powrotem` (`heritage/PRZELICZENIE-ODZNAK.md`).

Po powrocie do 1.4.6 wraca też tamto zachowanie: Wiesław jest włączony, a alarm wyjaśnia się tylko w rozmowie z nim.

## Dla Astry Lokalnej

1. Zainstaluj gałąź `wydanie/one-1.4.7` obok poprzedniej, porównaj pełny numer z rejestrem.
2. Uruchom bez `BM_WIESLAW`. W dolnym menu są cztery pozycje: Dzisiaj, Trening, Społeczność, Ja.
3. Dwa telefony: na pierwszym zgłoś „Mam inny ból albo objaw”, na drugim sprawdź „Dzisiaj”, wyjaśnij sprawę, wróć do pierwszego.
4. Wyłącz Wi-Fi w telefonie: strona bez internetu pokazuje numery pomocy.
5. Aktualizacja z 1.4.6 z trwającym alarmem i powrót.
6. Wyniki tylko ze sprzętu. Próby na Linuksie i Windows z serwera testów ich nie zastępują.

## Czego nadal brakuje wobec pierwszego BiegaMy

Dawnych notatek, zdjęć i danych o zdrowiu, kodów produktów, powiadomień na telefon i e-maili, radia, publicznej strony akcji. Dlatego pierwsza aplikacja zostaje włączona. Lista: `FINAL-ASSEMBLY.md` i `PODSTAWY.md`.
