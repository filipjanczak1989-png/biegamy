# Instrukcja dla Głównego Architekta — łatka 17

Podstawa: `96182323` (One 1.4.8, `codex/claudius-stabilizacja-133`). Łatka wchodzi na nią sama i po łatkach 09–16.

W trakcie pracy gałąź przesunęła się z `ff9cbce1` na 1.4.8. Pierwsza wersja łatki 17 już nie wchodziła. Ta jest napisana od nowa: używa Twojego jednego wczytania pliku i trasy zapamiętanej za zgodą, więc moje własne rozwiązanie tych dwóch rzeczy usunąłem.

Łatki 09–16 z poprzedniej operacji też przestały wchodzić (09, 12, 14, 15). Odświeżone są w `dostawa-ix/dla-1.4.8/`. Tylko w 12 zmieniła się treść: uwaga o sprzecznym liczniku w TCX idzie teraz przez `jeden-plik.mjs` i ma własny test.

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
| `widok-przebiegu.mjs` | panel pod kafelkami, tylko dla właściciela biegu; po zapisie ten sam panel poznaje plan i historię; chowa kafelek „Kadencja 0” |
| `widok-treningow.mjs` | przycisk na karcie biegu, w trybie beta; sam bierze trasę zapamiętaną za zgodą |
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

Oczekiwane: 21 sprawdzeń zaliczonych.

## Decyzje, których nie podjąłem

1. **Trener.** Dyrektor zdecydował 2 stycznia 2027: trener widzi analizę. Zakres i łatka 21 są w `RUNNING-SCIENTIST.md`. Tętna analiza mu nie pokazuje.
2. **Zapamiętana trasa.** Twoja zgoda mówi o powrocie do trasy i wykresów. Analiza czyta ten sam plik, też tylko na urządzeniu. Oceń, czy w zdaniu zgody dopisać „i analizy”.
3. **„Czas ruchu” przy zgubionym wznowieniu stopera.** Poprawka należy do `przebieg.mjs`. Zmieni liczby w innych miejscach, dlatego jej nie robię sam.
4. **Zdanie o dokładności GPS 1–2%.** Propozycja w `WIARYGODNOSC-POMIAROW.md`.
5. Łatki **13 i 14**: Dyrektor je przyjął 2 stycznia 2027. Zmiana domyślnej wartości jest w `dostawa-scientist/20-decyzja-13-14.patch`.

## Kolejność

Najpierw łatka 17. Potem Cloud III (`KONTRAKT-WIESLAW.md`), bo bez jego zmiany przycisk „Zapytaj o ten bieg” nadal wybiera bieg ze słów. Potem Astra I i II (`KONTRAKT-MAPA-REPLAY.md`).
