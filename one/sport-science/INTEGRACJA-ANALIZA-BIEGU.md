# Instrukcja dla Głównego Architekta — łatka 17

Podstawa: `ff9cbce1` (`codex/claudius-stabilizacja-133`). Łatka wchodzi na nią sama i po łatkach 09–16.

```bash
git apply --check one/sport-science/dostawa-x/17-analiza-biegu.patch
```

```bash
git apply one/sport-science/dostawa-x/17-analiza-biegu.patch
```

```bash
node --test one/sport-science/panel-biegu.test.mjs
```

## Co zmienia

| Plik | Zmiana |
|---|---|
| `serwer.mjs` | podaje 15 modułów spod `/sport-science/…` |
| `widok-przebiegu.mjs` | panel pod kafelkami, tylko dla właściciela biegu; chowa kafelek „Kadencja 0” |
| `widok-fit.mjs` | po wgraniu otwiera trasę i wykresy |
| `widok-treningow.mjs` | przycisk na karcie biegu, w trybie beta |
| `sport-science/*` | nowe pliki, żaden istniejący nie jest zmieniony |

Bez zmian w bazie, zgodach, wersji i wydaniu. Numer wersji i manifest są po Twojej stronie. Jeśli manifest wylicza pliki serwera, trzeba dopisać 15 modułów.

Cofnięcie:

```bash
git apply -R one/sport-science/dostawa-x/17-analiza-biegu.patch
```

## Pełna próba na ekranie

Wymaga mojej gałęzi obok. Pierwsza ścieżka to katalog `one` z nałożoną łatką.

```bash
node one/sport-science/egzamin/proba-ekranu.mjs /sciezka/do/one
```

Oczekiwane: 17 sprawdzeń zaliczonych.

## Decyzje, których nie podjąłem

1. **Trener.** Czy ma widzieć analizę zawodnika. Teraz nie widzi. Potrzebna jest zgoda obejmująca tętno i historię.
2. **Zapamiętanie pliku.** Teraz plik żyje w pamięci karty, najwyżej cztery. Zapis na telefonie byłby wygodniejszy, ale to trasa i tętno, więc wymaga zgody i kasowania.
3. **„Czas ruchu” przy zgubionym wznowieniu stopera.** Poprawka należy do `przebieg.mjs`. Zmieni liczby w innych miejscach, dlatego jej nie robię sam.
4. **Zdanie o dokładności GPS 1–2%.** Propozycja w `WIARYGODNOSC-POMIAROW.md`.
5. Łatki **13 i 14** z operacji IX nadal czekają na decyzję Dyrektora.

## Kolejność

Najpierw łatka 17. Potem Cloud III (`KONTRAKT-WIESLAW.md`), bo bez jego zmiany przycisk „Zapytaj o ten bieg” nadal wybiera bieg ze słów. Potem Astra I i II (`KONTRAKT-MAPA-REPLAY.md`).
