# Rytuał codziennego treningu i Studio Wiesława

## Rytuał dnia

| Etap | Co mówi użytkownik | Co robi Wiesław |
|---|---|---|
| poranna odprawa | „poranna odprawa”, „co mnie dziś czeka” | plan na dziś, ostatni bieg, jutro, dni do startu |
| wyjście | „Wiechu, idę pobiegać”, „może jakiś luźny rozruch?” | pyta o samopoczucie i czas, potem proponuje |
| propozycja i uzasadnienie | „a dlaczego akurat to?” | powody z planu i z tego, co usłyszał; druga opcja |
| rozgrzewka | „zrób najpierw ze mną rozgrzewkę” | sesja Studia |
| prowadzenie | zdarzenia silnika biegu | komunikaty z Voice Pack, offline |
| skrócenie, przerwanie | „skracam do 20 minut”, „przerywam, mam dość” | przyjmuje decyzję bez namawiania; `polecenieAktywnosci` z `zmieniaPlan:false` |
| schłodzenie | „schłodzenie” | sesja Studia „Schłodzenie po biegu” |
| po treningu | wynik z zegarka, „jak się czujesz?” | krótkie podsumowanie liczb |
| zapis samopoczucia | „zapisz, że czułam się bardzo dobrze” | pyta o potwierdzenie; zapis dopiero po „tak” (`wieslaw-samopoczucie-v1`) |
| wieczór | „wieczorne podsumowanie” | co było dziś, zapisane samopoczucie, plan jutra |

Trener, plan i decyzje zawodnika:
- plan trenera jest czytany i objaśniany; propozycja na dziś nie zmienia kalendarza,
- „trener kazał… zmień to” daje propozycję zmiany do zatwierdzenia przyciskiem, nie zmianę,
- decyzja zawodnika o skróceniu albo przerwaniu jest wykonywana od razu i nie jest komentowana,
- po alarmie zdrowotnym odprawa, propozycje i Studio nie ruszają.

Zapis samopoczucia: port `portSamopoczucia(konto, wpis)` po stronie gospodarza. W laboratorium zapis żyje w pamięci procesu (`wieslaw.samopoczucie(konto)`); trwały dziennik to One.

## Studio

Sesje: rozgrzewka, mobilność, stabilizacja, wzmacnianie (core, nogi, góra, pełny), rozciąganie, regeneracja, schłodzenie, oddech.
Głos jest podstawą; to samo można napisać.

| Polecenie | Działanie |
|---|---|
| „Poczekaj”, „Zróbmy przerwę” | pauza bez limitu czasu |
| „Dalej”, „Wracamy” | wznowienie od tego samego kroku |
| „Powtórz” | ten sam krok jeszcze raz |
| „Nie rozumiem” | opis wykonania ćwiczenia, krok się nie zmienia |
| „Pokaż łatwiejszą wersję” | łatwiejszy wariant, zapamiętany do końca sesji |
| „Pomiń” | następny krok |
| „Kończymy”, „Stop” | koniec sesji z podsumowaniem |

Każdy sygnał bólu albo zawrotów głowy w trakcie przerywa sesję przez strażnika.
Opisy ćwiczeń i łatwiejsze warianty są autorskie i wymagają przeglądu fizjoterapeuty przed wydaniem.

Demonstrator:

```bash
node wieslaw-lab/studio/demo.mjs
```

```bash
node wieslaw-lab/studio/demo.mjs --rozmowa
```

## Kontrakty dla robota, animacji i Lustra

Każda odpowiedź Studia niesie `studio.scena` (`wieslaw-scena-studia-v1`). To same dane; grafiki, kamery i interfejsu One tu nie ma.

```
scena: {
  robot:    {kontrakt:'wieslaw-robot-v1', stan, poza, strona, wariant},
  animacja: {kontrakt:'wieslaw-animacja-cwiczenia-v1', cwiczenie, wariant, strona, sekundy, petla} | null,
  lustro:   {kontrakt:'wieslaw-lustro-v1', obserwuj, strona, wymagane:false, progPewnosci} | null,
  napis, postep:{nr,z}, powtorzeniaPoliczone
}
```

Stany robota: `zapowiada`, `pokazuje`, `pokazuje-latwiej`, `tlumaczy`, `odpoczywa`, `oddycha`, `czeka`, `gratuluje`, `zatrzymany`.
Animacja dostaje identyfikator ćwiczenia z katalogu One (`js/cwiczenia-nazwy.mjs`) i wariant (`podstawowy`, `latwiejszy`).
Lustro jest zawsze opcjonalne (`wymagane:false`): sesja bez kamery jest pełnoprawna, kroki przełącza zegar albo „dalej”. Gdy Lustro kiedyś policzy powtórzenia, przekaże je zdarzeniem; poniżej progu pewności Wiesław ich nie używa.

## Ograniczenia

- podsumowanie dnia czyta dziennik treningów; aktywność zgłoszona tylko zdarzeniem zegarka (bez wpisu w dzienniku) nie jest w nim widoczna,
- potoczne sformułowania spoza przetestowanych mogą trafić do zwykłego rozumienia,
- po ćwiczeniach bez stron pada czasem „Zmiana strony” (zastany zapis kroków przerwy),
- łatwiejsze warianty są dla 21 ćwiczeń, dla pozostałych jest wskazówka ogólna.
