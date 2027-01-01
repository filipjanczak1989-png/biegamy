# Wiarygodność pomiarów w analizie biegu

Rozszerza `WIARYGODNOSC.md` i `ZASADY-POMIARU.md`. Nie zmienia zasad klasyfikacji, rekordów ani odznak. O tym nadal decyduje One i Astra III.

## Siedem dystansów

Funkcja `dystanse(raport)` podaje je osobno: urządzenia, GPS, poprawiony przez osobę, oficjalny z zawodów, do statystyk, do rekordów, do klasyfikacji. Gdy urządzenie i ślad nie zgadzają się na tyle, że trzeba zapytać osobę, rekord i klasyfikacja mają `null` z dopiskiem „czeka na potwierdzenie osoby”.

## Przypadki

| Przypadek | Co robi analiza |
|---|---|
| 42 195 i 42 192 m | 42 192 m to nie jest pełny maraton; analiza pokazuje liczbę bez zaokrąglania w górę, a o rekordzie decyduje `rekordy.mjs` |
| dwa albo trzy zegarki | rozstrzyga `ten-sam-bieg.mjs`; raport powstaje dla jednego biegu |
| zegarek i telefon | tak samo; źródło dystansu jest nazwane |
| zegar przesunięty o pełne godziny | `ten-sam-bieg.mjs` mówi „może ten sam” i One pyta osobę |
| zegarek przesunięty o 120 i 121 s | wynik jest taki sam; analiza nie ma tu własnego progu |
| GPS stoi, zegarek liczy metry | dystans do wyjaśnienia, bez wniosków o tempie ze śladu |
| GPS pokazuje dwa razy więcej | dystans do wyjaśnienia; zostaje liczba z dziennika |
| kadencja 496 | odrzucona jako błąd odczytu |
| kadencja zapisana samymi zerami | brak pomiaru, nie zero |
| skok GPS | nie tworzy najszybszego odcinka |
| brak trasy | nie ma mapy ani profilu, reszta działa |
| uszkodzone próbki | pominięte i policzone w uwagach |
| brak tętna, przerwa w tętnie | brak albo średnia z czasu, w którym był pomiar; poniżej 90% czasu średnia ma znak „niepewna”, a dryfu nie liczymy |
| poprawka osoby | liczy się liczba osoby; urządzenie obok |
| zmiana źródła, późny plik, poprawka po wczytaniu | nowa wersja biegu, więc analiza liczy się od nowa |
| zgubione wznowienie stopera w FIT | analiza liczy ruch z próbek i mówi o tym |

Analiza nigdy nie pisze, że ktoś oszukał. Nie usuwa danych.

## Błędy, które znalazłem w One

1. **Kadencja 0.** Bieg z pustą kadencją miał na ekranie kafelek „Kadencja 0”. Łatka 17 go chowa.
2. **Zgubione wznowienie stopera.** Gdy w pliku FIT brakuje jednego znacznika „start”, `przebieg.mjs` może uznać resztę biegu za postój. Analiza się przed tym broni, ale kafelek „Czas ruchu” na ekranie nadal bierze liczbę z `przebieg.mjs`. Nie zmieniłem tego, bo to wspólny plik. Trzeba zdecydować.
3. **„GPS myli się zwykle o 1–2%”.** To zdanie jest w `widok-przebiegu.mjs`. Badanie ośmiu zegarków podaje średnio 3,2–6,1% (Gilgen-Ammann 2020). Krótkie trasy w tym badaniu zawyżają wynik, więc nie jest to dowód błędu, ale liczba „1–2%” nie ma u nas źródła. Proponuję: „Dystans pochodzi ze śladu GPS, więc jest przybliżony.”
