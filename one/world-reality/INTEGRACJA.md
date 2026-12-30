# Propozycja integracji dla Klaudiusza I

Nic z tego nie jest zrobione we wspólnych plikach. Demonstrator działa sam i nie wymaga żadnej zmiany poza `one/world-reality/`.

## Co można wziąć bez zmian

1. `one/world-reality/sesja.mjs` jako silnik trybu „trening na nagraniu”. Nie importuje niczego z One poza testem zgodności szlaków.
2. Kontrakt `biegamy-trasa-filmowa-v1` jako opis nagrania trasy.
3. Kontrakt `biegamy-trening-na-nagraniu-v1` jako wynik sesji.

## Decyzje, które należą do integratora

1. **Wejście do trybu.** Propozycja: w Centrum World osobny kafel „Trening na nagraniu” obok World 2.0. Wspólny `one/world/index.html` i `start.mjs` zostają bez zmian do tej decyzji.
2. **Gdzie trafia wynik.** `podsumowanie().doStatystyk.metry` to wyłącznie metry z pomiaru. Propozycja: sesja z samą symulacją nie tworzy treningu w dzienniku; sesja z pomiarem tworzy trening o rodzaju „bieżnia” z dystansem `doStatystyk.metry`, a metry symulowane zostają tylko w opisie. Zapis i synchronizacja są poza tym modułem.
3. **Źródło prędkości.** Silnik przyjmuje `{tryb:'pomiar', pomiar: m/s}` raz na około sekundę. Skąd weźmie się pomiar (czujnik kroku, bieżnia FTMS w trybie tylko do odczytu, telefon), to osobna decyzja i osobny odbiór na urządzeniu. Silnik niczego nie wysyła do sprzętu.
4. **Plan z One.** `TRENINGI` to przykłady. Kroki z `one/odcinki.mjs` da się przełożyć jeden do jednego (`metry` albo `sekundy`, `tempo`, przerwa jako krok bez tempa). Uwaga z RC XV: `rozpisz().sekundy` dla 3 × 1000 m z przerwami to suma przerw, nie czas treningu; `czasTreningu` tutaj liczy przerwy osobno, a całość podaje jako przedział.
5. **Prowadzący.** `PROWADZACY` ma trzy neutralne miejsca. Podmiana na Filipa, Kasię i Wiesława wymaga zasobów z prawami do wizerunku i głosu oraz decyzji, czy zdania mówi silnik rozmów. `obraz().prowadzacy` daje różnicę w metrach i zdanie; integrator może zdanie pominąć.
6. **Nagrania.** Sześć plików to rysunki laboratoryjne (9,3 MB). Do produktu powinny trafić prawdziwe nagrania z repozytorium zasobów, nie z repozytorium kodu. Wymagania dla nagrania: klatka kluczowa najwyżej co 0,5 s (płynne przewijanie), oś `{t, d}` z zapisu GPS albo z koła pomiarowego, obraz bez twarzy i tablic.
7. **Powrót do przerwanej sesji.** Stan sesji jest zwykłym obiektem; zapis co kilka sekund do pamięci urządzenia i pytanie przy starcie wystarczą. Nie zrobione, bo trwały zapis należy do One.
8. **Zasady World.** Zachowane: bez nadrabiania dystansu, pauza po przerwie w odświeżaniu dłuższej niż 1 s, żadnego sterowania sprzętem.

## Testy do listy CI

```bash
node --test one/world-reality/sesja.test.mjs
```

Odbiór w przeglądarce (`odbior/przegladarka.mjs`) trwa około 4 minut i wymaga Chromium; nie proponuję go do każdego wypchnięcia.
