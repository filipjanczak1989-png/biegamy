# Łatki sportowe dla Klaudiusza I

Przygotowane i sprawdzone na `8b58834c` (`codex/claudius-stabilizacja-133`). **Łatki 01, 02 i 03 są już w One. Nie nakładaj ich ponownie**; ich pliki zostały tylko dla porządku. Do przyjęcia są cztery: 04–07.

| Łatka | Co robi | Zgoda |
|---|---|---|
| `04-zegar-z-domu` | pyta także wtedy, gdy zegarek w podróży został na polskiej godzinie; rozwija regułę z łatki 03 | potrzebna: rozszerza przyjętą zasadę |
| `05-odznaki-bez-reguly` | ukrywa 31 odznak, których nie da się zdobyć; posiadacz widzi swoją | potrzebna |
| `06-podpis-czasu` | w pliku CSV trendów podpisuje, z jakiego czasu liczy | wystarczy Twoja |
| `07-odznaki-zdrowotne-prywatne` | odznak z samopoczucia i komentarzy nie widzą inni | mieści się w zasadzie 7 Dyrektora; **najpilniejsza** |

Nakładaj w kolejności numerów. Bez zgody na 04 lub 05 pomiń je: 06 i 07 działają same. Łatka 07 dopisuje test za testem z 05, więc bez 05 dodaj do niej `--exclude=one/heritage-beta.test.mjs`.

## Przyjęcie

W katalogu repozytorium:

```bash
for n in 04-zegar-z-domu 05-odznaki-bez-reguly 06-podpis-czasu 07-odznaki-zdrowotne-prywatne; do git apply --check one/sport-science/dostawa-odznaki/$n.patch && git apply one/sport-science/dostawa-odznaki/$n.patch || break; done
```

Potem testy. Bez `TZ=Europe/Warsaw` testy odznak padają.

```bash
TZ=Europe/Warsaw node --test one/ten-sam-bieg.test.mjs one/jeden-bieg.test.mjs one/heritage-beta.test.mjs one/heritage-most.test.mjs one/odznaki-fakty.test.mjs one/odznaki-okresowe.test.mjs one/rc3-dziennik.test.mjs one/zmiany-zrodla.test.mjs one/wzorce-usterek.test.mjs one/sport-rachunek.test.mjs
```

Zgodność ekranów, trenera i Wiesława oraz 31 przypadków pomiaru na złożonym One (`ONE` to katalog `one` do sprawdzenia):

```bash
ONE=$PWD/one TZ=Europe/Warsaw node --test one/sport-science/zgodnosc-ekranow.test.mjs
```

```bash
ONE=$PWD/one TZ=Europe/Warsaw node one/sport-science/odbior/droga-pomiaru.mjs
```

Ma wyjść 31 z 31. Uruchom też `convergence-beta23` i `hosting-diagnostyka`: u mnie nie kończą się w kontenerze.

## Wycofanie

Te same pliki w odwrotnej kolejności, 07 → 04, tylko te, które zostały nałożone (sprawdzone: po wycofaniu czterech łatek kod jest identyczny z `8b58834c`):

```bash
for n in 07-odznaki-zdrowotne-prywatne 06-podpis-czasu 05-odznaki-bez-reguly 04-zegar-z-domu; do git apply -R one/sport-science/dostawa-odznaki/$n.patch || break; done
```

Żadna z łatek 04–07 nie zmienia bazy danych. Po wycofaniu 04 odpowiedzi osób zostają, a One przestaje pytać o nowe takie pary. Wycofanie 07 przywraca przeciek, więc zostaw ją, jeśli się da.

Przeliczenie 26 odznak to osobny krok operatora: `one/heritage/PRZELICZENIE-ODZNAK.md`, najpierw próba na kopii.

## Szczegóły 03 i 04

One pyta, gdy zgadza się wszystko naraz: ten sam rodzaj, dystans do 5% albo 300 m, czas do 1% albo 10 sekund, oba starty z urządzenia i nie są to dwa zapisy z telefonu. Przy 03 starty dzielą 1, 2 albo 3 godziny, ±2 minuty. Przy 04 dzieli je dokładnie różnica między strefą biegu a Polską, do 14 godzin.

One nigdy nie łączy samo. Po odpowiedzi „osobny trening” nie pyta ponownie. Par, które już są w dzienniku, nie rusza.
